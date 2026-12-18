import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatStudentDisplayName, SEAT_LABELS } from "@/lib/edition";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.union([
  z.object({
    mode: z.literal("single").optional(),
    firstName: z.string().trim().min(1).max(60),
    lastName: z.string().trim().max(60).default(""),
    grade: z.string().trim().max(30).default("Grade 5"),
    classroomId: z.string().min(1),
    notes: z.string().trim().max(300).default(""),
  }),
  z.object({
    mode: z.literal("paste"),
    classroomId: z.string().min(1),
    grade: z.string().trim().max(30).default("Grade 5"),
    rawNames: z.string().min(1).max(4000),
  }),
]);

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  const db = getDb();
  const [classrooms, students] = await Promise.all([
    db.classroom.findMany({
      where: { institutionId: session.institutionId, active: true },
      orderBy: [{ sortOrder: "asc" }],
    }),
    db.student.findMany({
      where: { institutionId: session.institutionId, active: true },
      include: {
        avatar: true,
        enrollments: { include: { classroom: true } },
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
  ]);

  return jsonNoStore({
    institution: session.institution,
    classrooms: classrooms.map((c) => ({ id: c.id, name: c.name, room: c.room })),
    students: students.map((s) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      displayName: formatStudentDisplayName(
        s.firstName,
        s.lastName,
        session.institution.maskNamesOnDisplay,
      ),
      grade: s.grade,
      notes: s.notes,
      pointsBalance: s.pointsBalance,
      totalPointsEarned: s.totalPointsEarned,
      species: s.avatar?.species || "cat",
      deskLevel: s.avatar?.deskLevel || 1,
      hideOnDisplay: s.avatar?.hideOnDisplay || false,
      enrollments: s.enrollments.map((e) => ({
        classroomId: e.classroomId,
        classroomName: e.classroom.name,
        seatLabel: e.seatLabel,
      })),
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = createSchema.parse(await request.json());
    const db = getDb();
    const classroom = await db.classroom.findFirst({
      where: { id: body.classroomId, institutionId: session.institutionId, active: true },
    });
    if (!classroom) return jsonNoStore({ error: "Classroom not found." }, 404);

    const existingEnrollments = await db.enrollment.findMany({
      where: { institutionId: session.institutionId, classroomId: classroom.id },
      select: { seatLabel: true },
    });
    const usedSeats = new Set(existingEnrollments.map((e) => e.seatLabel).filter(Boolean));
    const pickSeat = () => {
      const next = SEAT_LABELS.find((s) => !usedSeats.has(s)) || "";
      if (next) usedSeats.add(next);
      return next;
    };

    const entries: Array<{ firstName: string; lastName: string; grade: string; notes: string }> =
      body.mode === "paste"
        ? body.rawNames
            .split(/\r?\n|,|;/)
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 40)
            .map((line) => {
              const parts = line.split(/\s+/);
              return {
                firstName: parts[0] || line,
                lastName: parts.slice(1).join(" "),
                grade: body.grade,
                notes: "",
              };
            })
        : [
            {
              firstName: body.firstName,
              lastName: body.lastName,
              grade: body.grade,
              notes: body.notes,
            },
          ];

    const speciesCycle = ["cat", "pony", "monkey"] as const;
    const createdIds: string[] = [];

    await db.$transaction(async (tx) => {
      for (let i = 0; i < entries.length; i++) {
        const item = entries[i];
        const species = speciesCycle[i % speciesCycle.length];
        const stu = await tx.student.create({
          data: {
            institutionId: session.institutionId,
            firstName: item.firstName,
            lastName: item.lastName,
            grade: item.grade,
            notes: item.notes,
          },
        });
        createdIds.push(stu.id);
        await tx.enrollment.create({
          data: {
            institutionId: session.institutionId,
            classroomId: classroom.id,
            studentId: stu.id,
            seatLabel: pickSeat(),
          },
        });
        await tx.studentAvatar.create({
          data: {
            institutionId: session.institutionId,
            studentId: stu.id,
            species,
            deskLevel: 1,
            equippedItemsJson: "[]",
          },
        });
        await tx.avatarItemUnlock.create({
          data: {
            institutionId: session.institutionId,
            studentId: stu.id,
            itemType: "species",
            itemKey: species,
            costPoints: 0,
          },
        });
      }
    });

    emitRealtimeRefresh(session.institutionId, { kind: "roster", classroomId: classroom.id });
    return jsonNoStore({ ok: true, createdCount: createdIds.length, ids: createdIds }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid student input." }, 400);
    }
    return jsonNoStore({ error: "Failed to add student." }, 500);
  }
}

import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { serviceDateInTimezone } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { formatStudentDisplayName } from "@/lib/edition";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createQuizSchema = z.object({
  classroomId: z.string().min(1),
  title: z.string().min(1).max(120),
  subject: z.string().min(1).max(60).default("Math"),
  quizDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  maxScore: z.number().int().min(1).max(1000).default(100),
});

const patchQuizSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_meta"),
    quizId: z.string().min(1),
    title: z.string().min(1).max(120).optional(),
    subject: z.string().min(1).max(60).optional(),
    maxScore: z.number().int().min(1).max(1000).optional(),
  }),
  z.object({
    action: z.literal("save_scores"),
    quizId: z.string().min(1),
    scores: z
      .array(
        z.object({
          studentId: z.string().min(1),
          score: z.number().min(0).max(1000).nullable(),
          note: z.string().max(160).optional(),
        }),
      )
      .max(100),
  }),
]);

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  const url = new URL(request.url);
  const classroomId = url.searchParams.get("classroomId") || "";
  const db = getDb();

  const classrooms = await db.classroom.findMany({
    where: { institutionId: session.institutionId, active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const activeClassroomId = classroomId || classrooms[0]?.id || "";
  if (!activeClassroomId) {
    return jsonNoStore({ classrooms: [], activeClassroomId: "", students: [], quizzes: [] });
  }

  const [enrollments, quizzes] = await Promise.all([
    db.enrollment.findMany({
      where: { institutionId: session.institutionId, classroomId: activeClassroomId },
      include: { student: true },
      orderBy: [{ seatLabel: "asc" }, { createdAt: "asc" }],
    }),
    db.quiz.findMany({
      where: { institutionId: session.institutionId, classroomId: activeClassroomId },
      include: { scores: true },
      orderBy: [{ quizDate: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  return jsonNoStore({
    classrooms: classrooms.map((c) => ({ id: c.id, name: c.name })),
    activeClassroomId,
    students: enrollments
      .filter((e) => e.student.active)
      .map((e) => ({
        id: e.student.id,
        firstName: e.student.firstName,
        lastName: e.student.lastName,
        fullName: `${e.student.firstName} ${e.student.lastName}`.trim(),
        displayName: formatStudentDisplayName(
          e.student.firstName,
          e.student.lastName,
          session.institution.maskNamesOnDisplay,
        ),
        grade: e.student.grade,
        seatLabel: e.seatLabel,
      })),
    quizzes: quizzes.map((q) => ({
      id: q.id,
      title: q.title,
      subject: q.subject,
      quizDate: q.quizDate,
      maxScore: q.maxScore,
      scores: q.scores.map((s) => ({
        studentId: s.studentId,
        score: s.score,
        note: s.note,
      })),
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = createQuizSchema.parse(await request.json());
    const db = getDb();
    const classroom = await db.classroom.findFirst({
      where: { id: body.classroomId, institutionId: session.institutionId, active: true },
    });
    if (!classroom) return jsonNoStore({ error: "Classroom not found." }, 404);

    const quiz = await db.quiz.create({
      data: {
        institutionId: session.institutionId,
        classroomId: classroom.id,
        title: body.title.trim(),
        subject: body.subject.trim(),
        quizDate: body.quizDate || serviceDateInTimezone(session.institution.timezone),
        maxScore: body.maxScore,
      },
    });

    return jsonNoStore({ ok: true, id: quiz.id }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid quiz payload." }, 400);
    }
    return jsonNoStore({ error: "Failed to create quiz." }, 500);
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = patchQuizSchema.parse(await request.json());
    const db = getDb();
    const quiz = await db.quiz.findFirst({
      where: { id: body.quizId, institutionId: session.institutionId },
    });
    if (!quiz) return jsonNoStore({ error: "Quiz not found." }, 404);

    if (body.action === "update_meta") {
      await db.quiz.update({
        where: { id: quiz.id },
        data: {
          ...(body.title !== undefined ? { title: body.title.trim() } : {}),
          ...(body.subject !== undefined ? { subject: body.subject.trim() } : {}),
          ...(body.maxScore !== undefined ? { maxScore: body.maxScore } : {}),
        },
      });
      return jsonNoStore({ ok: true });
    }

    // Validate student ownership before batch upsert
    const studentIds = body.scores.map((s) => s.studentId);
    const owned = await db.student.findMany({
      where: { institutionId: session.institutionId, id: { in: studentIds } },
      select: { id: true },
    });
    const ownedSet = new Set(owned.map((s) => s.id));

    await db.$transaction(async (tx) => {
      for (const item of body.scores) {
        if (!ownedSet.has(item.studentId)) continue;
        if (item.score !== null && item.score > quiz.maxScore) {
          throw new Error(`Score ${item.score} exceeds max score ${quiz.maxScore}.`);
        }
        await tx.quizScore.upsert({
          where: { quizId_studentId: { quizId: quiz.id, studentId: item.studentId } },
          create: {
            institutionId: session.institutionId,
            quizId: quiz.id,
            studentId: item.studentId,
            score: item.score,
            note: (item.note || "").trim(),
          },
          update: {
            score: item.score,
            note: (item.note || "").trim(),
          },
        });
      }
    });

    emitRealtimeRefresh(session.institutionId, { kind: "quiz", quizId: quiz.id });
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid quiz update." }, 400);
    }
    if (err instanceof Error && err.message.includes("exceeds max score")) {
      return jsonNoStore({ error: err.message }, 400);
    }
    return jsonNoStore({ error: "Failed to update quiz." }, 500);
  }
}

import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { serviceDateInTimezone } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("attendance"),
    classroomId: z.string().min(1),
    serviceDate: z.string().optional(),
    studentId: z.string().min(1),
    attendance: z.enum(["pending", "arrived", "departed", "absent"]),
  }),
  z.object({
    action: z.literal("checkin_all"),
    classroomId: z.string().min(1),
    serviceDate: z.string().optional(),
  }),
  z.object({
    action: z.literal("toggle_task"),
    classroomId: z.string().min(1),
    serviceDate: z.string().optional(),
    studentId: z.string().min(1),
    taskKey: z.enum(["dictationDone", "recitationDone", "homeworkDone", "practiceDone"]),
    value: z.boolean(),
  }),
  z.object({
    action: z.literal("away"),
    classroomId: z.string().min(1),
    serviceDate: z.string().optional(),
    studentId: z.string().min(1),
    awayMode: z.enum(["none", "recite", "ask_teacher"]),
  }),
  z.object({
    action: z.literal("warn"),
    classroomId: z.string().min(1),
    serviceDate: z.string().optional(),
    studentId: z.string().min(1),
  }),
]);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = schema.parse(await request.json());
    const db = getDb();
    const serviceDate =
      body.serviceDate && /^\d{4}-\d{2}-\d{2}$/.test(body.serviceDate)
        ? body.serviceDate
        : serviceDateInTimezone(session.institution.timezone);

    const classroom = await db.classroom.findFirst({
      where: { id: body.classroomId, institutionId: session.institutionId, active: true },
    });
    if (!classroom) return jsonNoStore({ error: "Classroom not found." }, 404);

    if (body.action === "checkin_all") {
      const enrollments = await db.enrollment.findMany({
        where: { institutionId: session.institutionId, classroomId: classroom.id },
        select: { studentId: true },
      });
      await db.$transaction(async (tx) => {
        for (const enr of enrollments) {
          await tx.sessionLog.upsert({
            where: {
              classroomId_serviceDate_studentId: {
                classroomId: classroom.id,
                serviceDate,
                studentId: enr.studentId,
              },
            },
            create: {
              institutionId: session.institutionId,
              classroomId: classroom.id,
              serviceDate,
              studentId: enr.studentId,
              attendance: "arrived",
            },
            update: { attendance: "arrived" },
          });
        }
      });
      emitRealtimeRefresh(session.institutionId, { kind: "session", classroomId: classroom.id });
      return jsonNoStore({ ok: true });
    }

    const stu = await db.student.findFirst({
      where: { id: body.studentId, institutionId: session.institutionId, active: true },
    });
    if (!stu) return jsonNoStore({ error: "Student not found." }, 404);

    const whereUnique = {
      classroomId_serviceDate_studentId: {
        classroomId: classroom.id,
        serviceDate,
        studentId: stu.id,
      },
    };

    if (body.action === "attendance") {
      await db.sessionLog.upsert({
        where: whereUnique,
        create: {
          institutionId: session.institutionId,
          classroomId: classroom.id,
          serviceDate,
          studentId: stu.id,
          attendance: body.attendance,
          awayMode: body.attendance === "arrived" ? "none" : "none",
        },
        update: {
          attendance: body.attendance,
          ...(body.attendance !== "arrived" ? { awayMode: "none", awaySinceAt: null } : {}),
        },
      });
    } else if (body.action === "toggle_task") {
      await db.sessionLog.upsert({
        where: whereUnique,
        create: {
          institutionId: session.institutionId,
          classroomId: classroom.id,
          serviceDate,
          studentId: stu.id,
          attendance: "arrived",
          [body.taskKey]: body.value,
        },
        update: {
          attendance: "arrived",
          [body.taskKey]: body.value,
        },
      });
    } else if (body.action === "away") {
      await db.sessionLog.upsert({
        where: whereUnique,
        create: {
          institutionId: session.institutionId,
          classroomId: classroom.id,
          serviceDate,
          studentId: stu.id,
          attendance: "arrived",
          awayMode: body.awayMode,
          awaySinceAt: body.awayMode === "none" ? null : new Date(),
        },
        update: {
          attendance: "arrived",
          awayMode: body.awayMode,
          awaySinceAt: body.awayMode === "none" ? null : new Date(),
        },
      });
    } else if (body.action === "warn") {
      await db.sessionLog.upsert({
        where: whereUnique,
        create: {
          institutionId: session.institutionId,
          classroomId: classroom.id,
          serviceDate,
          studentId: stu.id,
          attendance: "arrived",
          warningCount: 1,
        },
        update: {
          warningCount: { increment: 1 },
        },
      });
    }

    emitRealtimeRefresh(session.institutionId, {
      kind: "session",
      classroomId: classroom.id,
      studentId: stu.id,
    });
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid session update." }, 400);
    }
    return jsonNoStore({ error: "Failed to update session state." }, 500);
  }
}

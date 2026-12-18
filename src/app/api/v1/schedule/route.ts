import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  classroomId: z.string().min(1),
  dayOfWeek: z.number().int().min(1).max(7),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  title: z.string().min(1).max(100),
  subject: z.string().max(60).optional(),
  notes: z.string().max(300).optional(),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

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
  const slots = activeClassroomId
    ? await db.scheduleSlot.findMany({
        where: { institutionId: session.institutionId, classroomId: activeClassroomId },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      })
    : [];

  return jsonNoStore({
    classrooms: classrooms.map((c) => ({
      id: c.id,
      name: c.name,
      room: c.room,
      timeRange: c.timeRange,
      gradeBand: c.gradeBand,
    })),
    activeClassroomId,
    slots: slots.map((s) => ({
      id: s.id,
      classroomId: s.classroomId,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      title: s.title,
      subject: s.subject,
      notes: s.notes,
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

    const slot = await db.scheduleSlot.create({
      data: {
        institutionId: session.institutionId,
        classroomId: classroom.id,
        dayOfWeek: body.dayOfWeek,
        startTime: body.startTime,
        endTime: body.endTime,
        title: body.title.trim(),
        subject: (body.subject || "Study Hall").trim(),
        notes: (body.notes || "").trim(),
      },
    });

    emitRealtimeRefresh(session.institutionId, { kind: "schedule", classroomId: classroom.id });
    return jsonNoStore({ ok: true, id: slot.id }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid schedule slot." }, 400);
    }
    return jsonNoStore({ error: "Failed to save schedule slot." }, 500);
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = deleteSchema.parse(await request.json());
    const db = getDb();
    const deleted = await db.scheduleSlot.deleteMany({
      where: { id: body.id, institutionId: session.institutionId },
    });
    if (deleted.count === 0) return jsonNoStore({ error: "Schedule slot not found." }, 404);
    emitRealtimeRefresh(session.institutionId, { kind: "schedule" });
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid request." }, 400);
    }
    return jsonNoStore({ error: "Failed to delete schedule slot." }, 500);
  }
}

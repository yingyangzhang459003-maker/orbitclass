import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";

const patchSchema = z.object({
  firstName: z.string().trim().min(1).max(60).optional(),
  lastName: z.string().trim().max(60).optional(),
  grade: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(300).optional(),
  hideOnDisplay: z.boolean().optional(),
  classroomId: z.string().optional(),
  seatLabel: z.string().max(8).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const { id } = await context.params;
    const body = patchSchema.parse(await request.json());
    const db = getDb();

    const existing = await db.student.findFirst({
      where: { id, institutionId: session.institutionId },
    });
    if (!existing) return jsonNoStore({ error: "Student not found." }, 404);

    await db.$transaction(async (tx) => {
      if (
        body.firstName !== undefined ||
        body.lastName !== undefined ||
        body.grade !== undefined ||
        body.notes !== undefined
      ) {
        await tx.student.update({
          where: { id: existing.id },
          data: {
            ...(body.firstName !== undefined ? { firstName: body.firstName } : {}),
            ...(body.lastName !== undefined ? { lastName: body.lastName } : {}),
            ...(body.grade !== undefined ? { grade: body.grade } : {}),
            ...(body.notes !== undefined ? { notes: body.notes } : {}),
          },
        });
      }
      if (body.hideOnDisplay !== undefined) {
        await tx.studentAvatar.upsert({
          where: { studentId: existing.id },
          create: {
            institutionId: session.institutionId,
            studentId: existing.id,
            species: "cat",
            deskLevel: 1,
            hideOnDisplay: body.hideOnDisplay,
          },
          update: { hideOnDisplay: body.hideOnDisplay },
        });
      }
      if (body.classroomId && body.seatLabel !== undefined) {
        await tx.enrollment.updateMany({
          where: {
            institutionId: session.institutionId,
            classroomId: body.classroomId,
            studentId: existing.id,
          },
          data: { seatLabel: body.seatLabel },
        });
      }
    });

    emitRealtimeRefresh(session.institutionId, { kind: "roster", studentId: existing.id });
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid student update." }, 400);
    }
    return jsonNoStore({ error: "Failed to update student." }, 500);
  }
}

/**
 * Permanent hard delete of a student record and all cascading child records
 * (enrollments, session logs, points ledger, avatar unlocks, quiz scores).
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();
  if (session.role !== "admin") {
    return jsonNoStore({ error: "Administrator access required." }, 403);
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = await db.student.findFirst({
    where: { id, institutionId: session.institutionId },
  });
  if (!existing) return jsonNoStore({ error: "Student not found." }, 404);

  await db.$transaction(async (tx) => {
    await tx.student.delete({ where: { id: existing.id } });
    await tx.auditLog.create({
      data: {
        institutionId: session.institutionId,
        actorUserId: session.userId,
        action: "student.hard_delete",
        entityType: "Student",
        entityId: existing.id,
        summary: "Permanently erased student record and associated history.",
      },
    });
  });

  emitRealtimeRefresh(session.institutionId, { kind: "roster", studentId: existing.id });
  return jsonNoStore({ ok: true, deletedId: existing.id });
}

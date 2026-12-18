import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { serviceDateInTimezone } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";

const schema = z.object({
  classroomId: z.string().min(1),
  serviceDate: z.string().optional(),
  mode: z.enum(["self_study", "focus", "dictation", "break"]).optional(),
  timerStatus: z.enum(["idle", "running", "paused"]).optional(),
  timerDurationSec: z.number().int().min(60).max(7200).optional(),
  timerRemainingSec: z.number().int().min(0).max(7200).optional(),
  blackboardHeadline: z.string().max(120).optional(),
  blackboardItems: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        text: z.string().min(1).max(160),
        done: z.boolean(),
      }),
    )
    .max(6)
    .optional(),
  memoContent: z.string().max(2000).optional(),
  memoOpen: z.boolean().optional(),
  leaderboardOpen: z.boolean().optional(),
  holidayMode: z.enum(["auto", "christmas", "off"]).optional(),
});

export async function PATCH(request: Request) {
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

    if (body.holidayMode) {
      await db.institution.update({
        where: { id: session.institutionId },
        data: { holidayMode: body.holidayMode },
      });
    }

    const updateData: Record<string, unknown> = {};
    if (body.mode !== undefined) updateData.mode = body.mode;
    if (body.timerStatus !== undefined) {
      updateData.timerStatus = body.timerStatus;
      updateData.timerStartedAt = body.timerStatus === "running" ? new Date() : null;
    }
    if (body.timerDurationSec !== undefined) updateData.timerDurationSec = body.timerDurationSec;
    if (body.timerRemainingSec !== undefined) updateData.timerRemainingSec = body.timerRemainingSec;
    if (body.blackboardHeadline !== undefined) updateData.blackboardHeadline = body.blackboardHeadline;
    if (body.blackboardItems !== undefined) {
      updateData.blackboardItemsJson = JSON.stringify(body.blackboardItems);
    }
    if (body.memoContent !== undefined) updateData.memoContent = body.memoContent;
    if (body.memoOpen !== undefined) updateData.memoOpen = body.memoOpen;
    if (body.leaderboardOpen !== undefined) updateData.leaderboardOpen = body.leaderboardOpen;

    await db.classroomState.upsert({
      where: {
        classroomId_serviceDate: {
          classroomId: classroom.id,
          serviceDate,
        },
      },
      create: {
        institutionId: session.institutionId,
        classroomId: classroom.id,
        serviceDate,
        mode: (body.mode as string) || "self_study",
        timerStatus: (body.timerStatus as string) || "idle",
        timerDurationSec: body.timerDurationSec ?? 1500,
        timerRemainingSec: body.timerRemainingSec ?? body.timerDurationSec ?? 1500,
        timerStartedAt: body.timerStatus === "running" ? new Date() : null,
        blackboardHeadline: body.blackboardHeadline ?? `${classroom.name} · Study Session`,
        blackboardItemsJson: JSON.stringify(body.blackboardItems ?? []),
        memoContent: body.memoContent ?? "",
        memoOpen: body.memoOpen ?? false,
        leaderboardOpen: body.leaderboardOpen ?? true,
      },
      update: updateData,
    });

    emitRealtimeRefresh(session.institutionId, { kind: "classroom", classroomId: classroom.id });
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid classroom state." }, 400);
    }
    return jsonNoStore({ error: "Failed to update classroom state." }, 500);
  }
}

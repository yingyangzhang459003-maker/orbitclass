import { z } from "zod";
import {
  canonicalEmail,
  getSession,
  hashPassword,
  jsonNoStore,
  unauthorizedResponse,
} from "@/lib/auth";
import { COMMON_TIMEZONES, isValidTimezone } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_institution"),
    name: z.string().min(2).max(100),
    timezone: z.string().min(2).max(60),
    maskNamesOnDisplay: z.boolean(),
    holidayMode: z.enum(["auto", "christmas", "off"]),
  }),
  z.object({
    action: z.literal("create_user"),
    name: z.string().min(1).max(80),
    email: z.string().email().max(120),
    role: z.enum(["admin", "teacher"]),
    password: z.string().min(8).max(128),
  }),
  z.object({
    action: z.literal("toggle_user"),
    userId: z.string().min(1),
    active: z.boolean(),
  }),
  z.object({
    action: z.literal("create_classroom"),
    name: z.string().min(1).max(80),
    room: z.string().max(40).optional(),
    timeRange: z.string().max(40).optional(),
    gradeBand: z.string().max(40).optional(),
  }),
]);

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  const db = getDb();
  const [users, classrooms] = await Promise.all([
    db.user.findMany({
      where: { institutionId: session.institutionId },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
        mustChangePassword: true,
        createdAt: true,
      },
    }),
    db.classroom.findMany({
      where: { institutionId: session.institutionId, active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { _count: { select: { enrollments: true } } },
    }),
  ]);

  return jsonNoStore({
    currentUser: {
      id: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
    },
    institution: session.institution,
    timezones: COMMON_TIMEZONES,
    users: users.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
    })),
    classrooms: classrooms.map((c) => ({
      id: c.id,
      name: c.name,
      room: c.room,
      timeRange: c.timeRange,
      gradeBand: c.gradeBand,
      studentCount: c._count.enrollments,
    })),
  });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = patchSchema.parse(await request.json());
    const db = getDb();

    if (body.action === "update_institution") {
      if (!isValidTimezone(body.timezone)) {
        return jsonNoStore({ error: "Please select a valid IANA timezone." }, 400);
      }
      await db.institution.update({
        where: { id: session.institutionId },
        data: {
          name: body.name.trim(),
          timezone: body.timezone,
          maskNamesOnDisplay: body.maskNamesOnDisplay,
          holidayMode: body.holidayMode,
        },
      });
      emitRealtimeRefresh(session.institutionId, { kind: "settings" });
      return jsonNoStore({ ok: true });
    }

    if (body.action === "create_classroom") {
      const count = await db.classroom.count({ where: { institutionId: session.institutionId } });
      const created = await db.classroom.create({
        data: {
          institutionId: session.institutionId,
          name: body.name.trim(),
          room: (body.room || `Room 10${count + 1}`).trim(),
          timeRange: (body.timeRange || "15:30 - 18:00").trim(),
          gradeBand: (body.gradeBand || "Grades 3-8").trim(),
          sortOrder: count + 1,
        },
      });
      emitRealtimeRefresh(session.institutionId, { kind: "settings" });
      return jsonNoStore({ ok: true, id: created.id }, 201);
    }

    if (session.role !== "admin") {
      return jsonNoStore({ error: "Only center admins can manage staff accounts." }, 403);
    }

    if (body.action === "create_user") {
      const email = canonicalEmail(body.email);
      const exists = await db.user.findUnique({ where: { email } });
      if (exists) {
        return jsonNoStore({ error: "An account with this email already exists." }, 409);
      }
      const created = await db.user.create({
        data: {
          institutionId: session.institutionId,
          email,
          name: body.name.trim(),
          role: body.role,
          passwordHash: await hashPassword(body.password),
          mustChangePassword: true,
        },
      });
      return jsonNoStore({ ok: true, id: created.id }, 201);
    }

    // toggle_user
    if (body.userId === session.userId) {
      return jsonNoStore({ error: "You cannot deactivate your own account." }, 400);
    }
    const updated = await db.user.updateMany({
      where: { id: body.userId, institutionId: session.institutionId },
      data: {
        active: body.active,
        sessionVersion: { increment: 1 },
      },
    });
    if (updated.count === 0) return jsonNoStore({ error: "User not found." }, 404);
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid settings request." }, 400);
    }
    return jsonNoStore({ error: "Failed to save settings." }, 500);
  }
}

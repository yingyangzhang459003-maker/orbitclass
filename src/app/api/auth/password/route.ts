import { z } from "zod";
import { getSession, hashPassword, jsonNoStore, setSessionCookie, unauthorizedResponse, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").max(128),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = schema.parse(await request.json());
    const db = getDb();
    const user = await db.user.findFirst({
      where: { id: session.userId, institutionId: session.institutionId, active: true },
    });
    if (!user) return unauthorizedResponse();

    const ok = await verifyPassword(body.currentPassword, user.passwordHash);
    if (!ok) {
      return jsonNoStore({ error: "Current password is incorrect." }, 400);
    }

    const nextHash = await hashPassword(body.newPassword);
    const updated = await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: nextHash,
        mustChangePassword: false,
        sessionVersion: { increment: 1 },
      },
    });
    await setSessionCookie(updated);
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid password input." }, 400);
    }
    return jsonNoStore({ error: "Failed to update password." }, 500);
  }
}

import { z } from "zod";
import { canonicalEmail, jsonNoStore, setSessionCookie, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const db = getDb();
    const user = await db.user.findUnique({
      where: { email: canonicalEmail(body.email) },
      include: { institution: true },
    });
    if (!user || !user.active) {
      return jsonNoStore({ error: "Invalid email or password." }, 401);
    }
    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      return jsonNoStore({ error: "Invalid email or password." }, 401);
    }
    await setSessionCookie(user);
    return jsonNoStore({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
      institution: {
        id: user.institution.id,
        name: user.institution.name,
        timezone: user.institution.timezone,
        maskNamesOnDisplay: user.institution.maskNamesOnDisplay,
        holidayMode: user.institution.holidayMode,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: "Please enter a valid email and password." }, 400);
    }
    return jsonNoStore({ error: "Sign-in failed." }, 500);
  }
}

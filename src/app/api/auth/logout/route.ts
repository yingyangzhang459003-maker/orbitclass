import { clearSessionCookie, jsonNoStore } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  await clearSessionCookie();
  return jsonNoStore({ ok: true });
}

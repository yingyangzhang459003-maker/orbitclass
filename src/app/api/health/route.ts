import { jsonNoStore } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    await db.$queryRawUnsafe("SELECT 1");
    return jsonNoStore({ ok: true, edition: "community", service: "orbitclass" });
  } catch (err) {
    return jsonNoStore(
      { ok: false, error: err instanceof Error ? err.message : "Database unavailable" },
      503,
    );
  }
}

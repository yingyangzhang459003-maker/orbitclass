import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    const url = new URL(request.url);
    if (url.searchParams.get("optional") === "1") {
      return jsonNoStore({ user: null, institution: null });
    }
    return unauthorizedResponse();
  }
  return jsonNoStore({
    user: {
      id: session.userId,
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      mustChangePassword: session.mustChangePassword,
      institution: session.institution,
    },
    institution: session.institution,
  });
}

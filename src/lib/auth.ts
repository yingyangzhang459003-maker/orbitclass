import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { getDb } from "./db";
import { getSessionSecret } from "./secret";

const COOKIE_NAME = "orbitclass_session";
const SESSION_VERSION = "oc1";
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const BCRYPT_ROUNDS = 12;

type SessionPayload = {
  v: 1;
  userId: string;
  institutionId: string;
  sessionVersion: number;
  exp: number;
};

export type ActiveSession = {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "teacher";
  mustChangePassword: boolean;
  institutionId: string;
  institution: {
    id: string;
    name: string;
    timezone: string;
    maskNamesOnDisplay: boolean;
    holidayMode: string;
  };
};

export function canonicalEmail(value: string): string {
  return value.normalize("NFKC").trim().toLowerCase();
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!/^\$2[aby]\$1[0-4]\$/.test(hash)) return Promise.resolve(false);
  return bcrypt.compare(plain, hash);
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", getSessionSecret()).update(encodedPayload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function encodeToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${SESSION_VERSION}.${body}.${sign(body)}`;
}

function decodeToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== SESSION_VERSION) return null;
  const [, body, sig] = parts;
  if (!body || !sig || !safeEqual(sig, sign(body))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<SessionPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.userId !== "string" ||
      typeof parsed.institutionId !== "string" ||
      typeof parsed.sessionVersion !== "number" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

async function shouldSetSecureCookie(): Promise<boolean> {
  if (process.env.SESSION_COOKIE_SECURE === "true") return true;
  if (process.env.SESSION_COOKIE_SECURE === "false") return false;
  try {
    const reqHeaders = await headers();
    const proto = reqHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    if (proto === "https") return true;
    if (proto === "http") return false;
    const origin = reqHeaders.get("origin")?.trim().toLowerCase() || "";
    if (origin.startsWith("https://")) return true;
    if (origin.startsWith("http://")) return false;
  } catch {
    // Non-request context
  }
  return false;
}

export async function setSessionCookie(user: {
  id: string;
  institutionId: string;
  sessionVersion: number;
}): Promise<void> {
  const token = encodeToken({
    v: 1,
    userId: user.id,
    institutionId: user.institutionId,
    sessionVersion: user.sessionVersion,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await shouldSetSecureCookie(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const payload = decodeToken(cookieStore.get(COOKIE_NAME)?.value);
  if (payload) {
    const db = getDb();
    await db.user.updateMany({
      where: { id: payload.userId, sessionVersion: payload.sessionVersion },
      data: { sessionVersion: { increment: 1 } },
    });
  }
  cookieStore.delete(COOKIE_NAME);
}

export async function getSession(): Promise<ActiveSession | null> {
  const cookieStore = await cookies();
  const payload = decodeToken(cookieStore.get(COOKIE_NAME)?.value);
  if (!payload) return null;

  const db = getDb();
  const user = await db.user.findUnique({
    where: { id: payload.userId },
    include: { institution: true },
  });

  if (
    !user ||
    !user.active ||
    user.institutionId !== payload.institutionId ||
    user.sessionVersion !== payload.sessionVersion
  ) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role === "admin" ? "admin" : "teacher",
    mustChangePassword: user.mustChangePassword,
    institutionId: user.institutionId,
    institution: {
      id: user.institution.id,
      name: user.institution.name,
      timezone: user.institution.timezone,
      maskNamesOnDisplay: user.institution.maskNamesOnDisplay,
      holidayMode: user.institution.holidayMode,
    },
  };
}

export function jsonNoStore(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function unauthorizedResponse(): Response {
  return jsonNoStore({ error: "Please sign in to continue." }, 401);
}

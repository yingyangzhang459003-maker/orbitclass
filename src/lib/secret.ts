import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const globalForSecret = globalThis as unknown as {
  orbitSessionSecret?: string;
};

const WEAK_MARKERS = ["change-me", "changeme", "example", "replace-me", "default-secret", "your-secret"];

function isStrongSecret(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 32) return false;
  if (new Set(trimmed).size < 12) return false;
  const lower = trimmed.toLowerCase();
  return !WEAK_MARKERS.some((marker) => lower.includes(marker));
}

/**
 * Returns the HMAC session secret. Never falls back to a hardcoded string:
 * if SESSION_SECRET is unset, generates and persists a 32-byte random secret
 * inside the persistent data directory on first boot.
 */
export function getSessionSecret(): string {
  if (globalForSecret.orbitSessionSecret) {
    return globalForSecret.orbitSessionSecret;
  }

  const envSecret = process.env.SESSION_SECRET?.trim() || "";
  if (envSecret) {
    if (!isStrongSecret(envSecret)) {
      throw new Error("SESSION_SECRET must be at least 32 high-entropy characters and not a placeholder.");
    }
    globalForSecret.orbitSessionSecret = envSecret;
    return envSecret;
  }

  const dataDir = process.env.ORBITCLASS_DATA_DIR
    ? path.resolve(process.env.ORBITCLASS_DATA_DIR)
    : path.resolve(process.cwd(), "data");
  const secretFile = path.join(dataDir, ".orbitclass-secret");

  if (existsSync(secretFile)) {
    const persisted = readFileSync(secretFile, "utf8").trim();
    if (isStrongSecret(persisted)) {
      globalForSecret.orbitSessionSecret = persisted;
      return persisted;
    }
  }

  mkdirSync(dataDir, { recursive: true });
  const generated = randomBytes(32).toString("base64url");
  writeFileSync(secretFile, `${generated}\n`, { encoding: "utf8", mode: 0o600 });
  try {
    chmodSync(secretFile, 0o600);
  } catch {
    // Windows filesystems ignore POSIX chmod
  }
  globalForSecret.orbitSessionSecret = generated;
  return generated;
}

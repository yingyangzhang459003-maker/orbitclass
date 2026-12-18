import { mkdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import BetterSqlite3 from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  orbitPrisma?: PrismaClient;
};

export function resolveDatabaseUrl(rawUrl = process.env.DATABASE_URL || "file:./data/orbitclass.db"): string {
  if (!rawUrl.startsWith("file:")) return rawUrl;
  const filePart = rawUrl.slice("file:".length);
  if (!filePart || filePart.startsWith(":memory:")) return rawUrl;
  const abs = path.isAbsolute(filePart) ? filePart : path.resolve(process.cwd(), filePart);
  mkdirSync(path.dirname(abs), { recursive: true });
  return `file:${abs.replace(/\\/g, "/")}`;
}

function enableWalIfExists(url: string, timeoutMs: number): void {
  if (!url.startsWith("file:")) return;
  const filePart = url.slice("file:".length);
  if (!filePart || filePart.startsWith(":memory:")) return;
  try {
    if (!existsSync(filePart) || !statSync(filePart).isFile()) return;
    const raw = new BetterSqlite3(filePart, { timeout: timeoutMs });
    try {
      raw.pragma("journal_mode = WAL");
    } finally {
      raw.close();
    }
  } catch {
    // Non-fatal during initial schema creation
  }
}

export function getDb(): PrismaClient {
  if (!globalForPrisma.orbitPrisma) {
    const url = resolveDatabaseUrl();
    const timeout = Number(process.env.ORBITCLASS_SQLITE_TIMEOUT_MS) || 15_000;
    enableWalIfExists(url, timeout);

    const baseAdapter = new PrismaBetterSqlite3({ url, timeout });
    const adapter = {
      provider: baseAdapter.provider,
      adapterName: baseAdapter.adapterName,
      async connect() {
        const conn = await baseAdapter.connect();
        await conn.executeScript("PRAGMA foreign_keys = ON;");
        return conn;
      },
      connectToShadowDb() {
        return baseAdapter.connectToShadowDb();
      },
    } as unknown as PrismaBetterSqlite3;

    globalForPrisma.orbitPrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.orbitPrisma;
}

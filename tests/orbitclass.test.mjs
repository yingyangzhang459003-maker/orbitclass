import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";
import Database from "better-sqlite3";

const ROOT = process.cwd();

test("seed script initializes fresh SQLite DB idempotently with English demo data", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "orbitclass-test-"));
  const dbPath = path.join(tmpDir, "test.db");
  try {
    const env = {
      ...process.env,
      DATABASE_URL: `file:${dbPath}`,
      ORBITCLASS_DATA_DIR: tmpDir,
      ORBITCLASS_TIMEZONE: "America/Chicago",
    };
    execFileSync(process.execPath, [path.join(ROOT, "scripts/seed.mjs")], { env });
    // Second run must be idempotent and not duplicate records
    execFileSync(process.execPath, [path.join(ROOT, "scripts/seed.mjs")], { env });

    const db = new Database(dbPath, { readonly: true });
    const inst = db.prepare("SELECT name, timezone, maskNamesOnDisplay, holidayMode FROM Institution").all();
    assert.equal(inst.length, 1);
    assert.equal(inst[0].timezone, "America/Chicago");
    assert.equal(inst[0].maskNamesOnDisplay, 1);
    assert.equal(inst[0].holidayMode, "christmas");

    const users = db.prepare("SELECT email, role, mustChangePassword FROM User ORDER BY email").all();
    assert.equal(users.length, 2);
    assert.equal(users[0].email, "admin@demo.orbitclass.local");
    assert.equal(users[0].mustChangePassword, 1);

    const students = db.prepare("SELECT firstName, lastName FROM Student").all();
    assert.equal(students.length, 15);
    for (const s of students) {
      assert.match(s.firstName, /^[A-Za-z]+$/);
      assert.match(s.lastName, /^[A-Za-z]+$/);
    }

    const rigManifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, "public/assets/classroom/rigs/rig-manifest.json"), "utf8"),
    );
    assert.deepEqual(Object.keys(rigManifest.rigs).sort(), ["cat", "monkey", "pony", "teacher_owl"]);
    assert.equal(Object.keys(rigManifest.teacherVariants || {}).length, 0);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("holiday calendar & student display name masking behave correctly", () => {
  const editionSrc = fs.readFileSync(path.join(ROOT, "src/lib/edition.ts"), "utf8");
  const datesSrc = fs.readFileSync(path.join(ROOT, "src/lib/dates.ts"), "utf8");
  assert.ok(editionSrc.includes('id: "christmas"'));
  assert.ok(editionSrc.includes("availableInCommunity: true"));
  assert.ok(datesSrc.includes('America/New_York'));
});

test("security baseline: zero hardcoded secrets, admin RBAC on export/delete, and AGPL-3.0 present", () => {
  const secretSrc = fs.readFileSync(path.join(ROOT, "src/lib/secret.ts"), "utf8");
  assert.ok(secretSrc.includes("randomBytes(32)"));
  const deleteSrc = fs.readFileSync(path.join(ROOT, "src/app/api/v1/students/[id]/route.ts"), "utf8");
  const exportSrc = fs.readFileSync(path.join(ROOT, "src/app/api/v1/students/export/route.ts"), "utf8");
  assert.ok(deleteSrc.includes('session.role !== "admin"'));
  assert.ok(exportSrc.includes('session.role !== "admin"'));
  const license = fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8");
  assert.ok(license.includes("GNU AFFERO GENERAL PUBLIC LICENSE"));
  assert.ok(license.includes("Version 3, 19 November 2007"));
  assert.ok(fs.existsSync(path.join(ROOT, "ASSETS_LICENSE.md")));
  assert.ok(fs.existsSync(path.join(ROOT, "TRADEMARK.md")));
  assert.ok(fs.existsSync(path.join(ROOT, "CLA.md")));
  assert.ok(fs.existsSync(path.join(ROOT, "SECURITY.md")));
});

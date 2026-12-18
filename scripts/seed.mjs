import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";

function resolveDbFile() {
  const url = process.env.DATABASE_URL || "file:./data/orbitclass.db";
  const raw = url.startsWith("file:") ? url.slice(5) : url;
  const full = path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  return full;
}

const id = () => crypto.randomBytes(12).toString("hex");
const nowIso = () => new Date().toISOString();

function formatDateInTz(tz) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "12";
  const d = parts.find((p) => p.type === "day")?.value ?? "18";
  return `${y}-${m}-${d}`;
}

async function main() {
  const dbPath = resolveDbFile();
  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");

  const initSqlPath = path.resolve(process.cwd(), "prisma/init.sql");
  if (fs.existsSync(initSqlPath)) {
    db.exec(fs.readFileSync(initSqlPath, "utf8"));
  }

  const existing = db.prepare("SELECT id FROM Institution LIMIT 1").get();
  if (existing) {
    console.log("OrbitClass database already initialized. Skipping demo seed.");
    db.close();
    return;
  }

  const tz = process.env.ORBITCLASS_TIMEZONE || "America/New_York";
  const today = formatDateInTz(tz);
  const now = nowIso();

  const instId = id();
  const adminId = id();
  const teacherId = id();
  const classAId = id();
  const classBId = id();

  const adminPass = process.env.ORBITCLASS_SEED_ADMIN_PASSWORD || "orbitclass-admin-2026";
  const teacherPass = process.env.ORBITCLASS_SEED_TEACHER_PASSWORD || "orbitclass-teacher-2026";
  const [adminHash, teacherHash] = await Promise.all([
    bcrypt.hash(adminPass, 12),
    bcrypt.hash(teacherPass, 12),
  ]);

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO Institution (id, name, timezone, maskNamesOnDisplay, holidayMode, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(instId, "Maple Grove Learning Center", tz, 1, "christmas", now, now);

    db.prepare(
      `INSERT INTO User (id, institutionId, email, name, role, passwordHash, mustChangePassword, sessionVersion, active, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(adminId, instId, "admin@demo.orbitclass.local", "Alex Morgan", "admin", adminHash, 1, 0, 1, now, now);

    db.prepare(
      `INSERT INTO User (id, institutionId, email, name, role, passwordHash, mustChangePassword, sessionVersion, active, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(teacherId, instId, "teacher@demo.orbitclass.local", "Hannah Brooks", "teacher", teacherHash, 1, 0, 1, now, now);

    db.prepare(
      `INSERT INTO Classroom (id, institutionId, name, room, timeRange, gradeBand, sortOrder, active, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(classAId, instId, "After-School Study Lab A", "Room 101", "15:30 - 18:00", "Grades 5-7", 1, 1, now, now);

    db.prepare(
      `INSERT INTO Classroom (id, institutionId, name, room, timeRange, gradeBand, sortOrder, active, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(classBId, instId, "STEM & Homework Club B", "Room 102", "16:00 - 18:30", "Grades 7-8", 2, 1, now, now);

    const demoStudents = [
      { first: "Emma", last: "Carter", grade: "Grade 6", seat: "A1", species: "cat", desk: 2, items: ["acc_glasses", "acc_star_scarf"], pts: 145, total: 225, arrived: true, d: 1, r: 1, h: 1, p: 1, away: "none" },
      { first: "Liam", last: "Nguyen", grade: "Grade 6", seat: "A2", species: "pony", desk: 2, items: ["acc_scroll_ribbon"], pts: 110, total: 190, arrived: true, d: 1, r: 1, h: 1, p: 0, away: "none" },
      { first: "Sophia", last: "Patel", grade: "Grade 7", seat: "A3", species: "monkey", desk: 2, items: ["acc_orbit_ring"], pts: 185, total: 275, arrived: true, d: 1, r: 1, h: 1, p: 1, away: "none" },
      { first: "Noah", last: "Kim", grade: "Grade 5", seat: "A4", species: "cat", desk: 1, items: ["acc_compass_prop"], pts: 75, total: 120, arrived: true, d: 1, r: 0, h: 1, p: 0, away: "recite" },
      { first: "Olivia", last: "Martinez", grade: "Grade 6", seat: "A5", species: "pony", desk: 1, items: ["acc_star_scarf"], pts: 90, total: 140, arrived: true, d: 1, r: 1, h: 0, p: 0, away: "none" },
      { first: "Ethan", last: "Brooks", grade: "Grade 7", seat: "B1", species: "monkey", desk: 2, items: ["acc_glasses"], pts: 120, total: 200, arrived: true, d: 1, r: 1, h: 1, p: 0, away: "none" },
      { first: "Ava", last: "Thompson", grade: "Grade 5", seat: "B2", species: "cat", desk: 1, items: [], pts: 60, total: 95, arrived: true, d: 0, r: 1, h: 1, p: 0, away: "none" },
      { first: "Lucas", last: "Bennett", grade: "Grade 6", seat: "B3", species: "pony", desk: 1, items: ["acc_compass_prop"], pts: 80, total: 130, arrived: true, d: 1, r: 0, h: 0, p: 0, away: "ask_teacher" },
      { first: "Mia", last: "Foster", grade: "Grade 7", seat: "B4", species: "cat", desk: 2, items: ["acc_orbit_ring", "acc_glasses"], pts: 165, total: 245, arrived: true, d: 1, r: 1, h: 1, p: 1, away: "none" },
      { first: "Mason", last: "Rivera", grade: "Grade 5", seat: "B5", species: "monkey", desk: 1, items: [], pts: 55, total: 85, arrived: true, d: 1, r: 0, h: 1, p: 0, away: "none" },
      { first: "Chloe", last: "Adams", grade: "Grade 6", seat: "C1", species: "pony", desk: 1, items: ["acc_star_scarf"], pts: 70, total: 110, arrived: true, d: 0, r: 1, h: 0, p: 0, away: "none" },
      { first: "Owen", last: "Hayes", grade: "Grade 7", seat: "C2", species: "cat", desk: 1, items: [], pts: 45, total: 65, arrived: false, d: 0, r: 0, h: 0, p: 0, away: "none" },
    ];

    const insertStudent = db.prepare(
      `INSERT INTO Student (id, institutionId, firstName, lastName, grade, notes, pointsBalance, totalPointsEarned, active, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    );
    const insertEnrollment = db.prepare(
      `INSERT INTO Enrollment (id, institutionId, classroomId, studentId, seatLabel, createdAt)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const insertAvatar = db.prepare(
      `INSERT INTO StudentAvatar (id, institutionId, studentId, species, deskLevel, equippedItemsJson, hideOnDisplay, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    );
    const insertUnlock = db.prepare(
      `INSERT OR IGNORE INTO AvatarItemUnlock (id, institutionId, studentId, itemType, itemKey, costPoints, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertLedger = db.prepare(
      `INSERT INTO PointLedger (id, institutionId, studentId, delta, reason, category, actorUserId, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertSession = db.prepare(
      `INSERT INTO SessionLog (id, institutionId, classroomId, serviceDate, studentId, attendance, dictationDone, recitationDone, homeworkDone, practiceDone, awayMode, awaySinceAt, warningCount, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    );

    const studentIds = [];
    for (const s of demoStudents) {
      const sid = id();
      studentIds.push({ id: sid, name: `${s.first} ${s.last}` });
      insertStudent.run(sid, instId, s.first, s.last, s.grade, "", s.pts, s.total, now, now);
      insertEnrollment.run(id(), instId, classAId, sid, s.seat, now);
      insertAvatar.run(id(), instId, sid, s.species, s.desk, JSON.stringify(s.items), now);

      insertUnlock.run(id(), instId, sid, "species", "cat", 0, now);
      insertUnlock.run(id(), instId, sid, "species", "pony", 0, now);
      if (s.species === "monkey") {
        insertUnlock.run(id(), instId, sid, "species", "monkey", 30, now);
      }
      insertUnlock.run(id(), instId, sid, "desk", "desk_lv1", 0, now);
      if (s.desk >= 2) {
        insertUnlock.run(id(), instId, sid, "desk", "desk_lv2", 50, now);
      }
      for (const item of s.items) {
        insertUnlock.run(id(), instId, sid, "accessory", item, 20, now);
      }
      insertLedger.run(id(), instId, sid, s.total, "Term study check-ins & homework streaks", "reward", adminId, now);
      insertSession.run(
        id(),
        instId,
        classAId,
        today,
        sid,
        s.arrived ? "arrived" : "pending",
        s.d,
        s.r,
        s.h,
        s.p,
        s.away,
        s.away !== "none" ? now : null,
        now,
      );
    }

    // Seed 3 students in Classroom B so class switching feels real
    const classBStudents = [
      { first: "Aiden", last: "Walker", grade: "Grade 8", seat: "A1", species: "monkey", pts: 95, total: 140 },
      { first: "Grace", last: "Collins", grade: "Grade 7", seat: "A2", species: "cat", pts: 130, total: 175 },
      { first: "Henry", last: "Reed", grade: "Grade 8", seat: "A3", species: "pony", pts: 85, total: 115 },
    ];
    for (const s of classBStudents) {
      const sid = id();
      insertStudent.run(sid, instId, s.first, s.last, s.grade, "", s.pts, s.total, now, now);
      insertEnrollment.run(id(), instId, classBId, sid, s.seat, now);
      insertAvatar.run(id(), instId, sid, s.species, 1, "[]", now);
      insertUnlock.run(id(), instId, sid, "species", "cat", 0, now);
      insertUnlock.run(id(), instId, sid, "species", "pony", 0, now);
      if (s.species === "monkey") insertUnlock.run(id(), instId, sid, "species", "monkey", 30, now);
      insertUnlock.run(id(), instId, sid, "desk", "desk_lv1", 0, now);
    }

    // Seed weekly schedule for Monday-Friday
    const insertSchedule = db.prepare(
      `INSERT INTO ScheduleSlot (id, institutionId, classroomId, dayOfWeek, startTime, endTime, title, subject, notes, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (let dow = 1; dow <= 5; dow++) {
      insertSchedule.run(id(), instId, classAId, dow, "15:30", "16:15", "Silent Homework Block", "Core Subjects", "Check planner & finish math worksheets", now, now);
      insertSchedule.run(id(), instId, classAId, dow, "16:20", "17:00", "Vocabulary Dictation & Reading Check", "English", "1-on-1 teacher verification", now, now);
      insertSchedule.run(id(), instId, classAId, dow, "17:10", "17:55", "Practice Drills & Quiz Review", "Math", "Targeted error-log corrections", now, now);
    }

    // Seed initial blackboard state for Classroom A
    db.prepare(
      `INSERT INTO ClassroomState (id, institutionId, classroomId, serviceDate, mode, timerStatus, timerDurationSec, timerRemainingSec, timerStartedAt, blackboardHeadline, blackboardItemsJson, memoContent, memoOpen, leaderboardOpen, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id(),
      instId,
      classAId,
      today,
      "self_study",
      "idle",
      1500,
      1500,
      null,
      "After-School Study · 4 Lights = +20 Pts",
      JSON.stringify([
        { id: "b1", text: "15:30 · Finish Math & English homework", done: true },
        { id: "b2", text: "16:20 · Unit 4 spelling & reading check", done: false },
        { id: "b3", text: "17:10 · Error-log practice drills", done: false },
      ]),
      "Unit 4 Spelling Check:\n1. architecture\n2. hypothesis\n3. equivalent\n4. photosynthesis\n5. perseverance",
      0,
      1,
      now,
    );

    // Seed one sample weekly quiz with scores
    const quizId = id();
    db.prepare(
      `INSERT INTO Quiz (id, institutionId, classroomId, title, subject, quizDate, maxScore, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(quizId, instId, classAId, "Week 14 Algebra & Fractions Check", "Math", today, 100, now);

    const insertScore = db.prepare(
      `INSERT INTO QuizScore (id, institutionId, quizId, studentId, score, note, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const sampleScores = [96, 88, 99, 82, 91, 87, 79, 84, 95, 76, 89, null];
    studentIds.forEach((stu, idx) => {
      insertScore.run(
        id(),
        instId,
        quizId,
        stu.id,
        sampleScores[idx] ?? null,
        sampleScores[idx] && sampleScores[idx] >= 95 ? "Top accuracy" : "",
        now,
      );
    });
  });

  tx();
  db.close();
  console.log("OrbitClass demo database seeded successfully:", dbPath);
  console.log("Demo Admin:   admin@demo.orbitclass.local /", adminPass);
  console.log("Demo Teacher: teacher@demo.orbitclass.local /", teacherPass);
}

main().catch((err) => {
  console.error("Failed to seed OrbitClass database:", err);
  process.exit(1);
});

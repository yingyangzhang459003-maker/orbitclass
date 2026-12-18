-- CreateTable
CREATE TABLE IF NOT EXISTS "Institution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "maskNamesOnDisplay" BOOLEAN NOT NULL DEFAULT true,
    "holidayMode" TEXT NOT NULL DEFAULT 'auto',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'teacher',
    "passwordHash" TEXT NOT NULL,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "sessionVersion" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Classroom" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "room" TEXT NOT NULL DEFAULT 'Room 101',
    "timeRange" TEXT NOT NULL DEFAULT '15:30 - 18:00',
    "gradeBand" TEXT NOT NULL DEFAULT 'Grades 3-8',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Classroom_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Student" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL DEFAULT '',
    "grade" TEXT NOT NULL DEFAULT 'Grade 5',
    "notes" TEXT NOT NULL DEFAULT '',
    "pointsBalance" INTEGER NOT NULL DEFAULT 0,
    "totalPointsEarned" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Student_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Enrollment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "seatLabel" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Enrollment_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Enrollment_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Enrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "StudentAvatar" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "species" TEXT NOT NULL DEFAULT 'cat',
    "deskLevel" INTEGER NOT NULL DEFAULT 1,
    "equippedItemsJson" TEXT NOT NULL DEFAULT '[]',
    "hideOnDisplay" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudentAvatar_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AvatarItemUnlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "itemKey" TEXT NOT NULL,
    "costPoints" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AvatarItemUnlock_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PointLedger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'reward',
    "actorUserId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PointLedger_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ScheduleSlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT 'Study Hall',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SessionLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "serviceDate" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "attendance" TEXT NOT NULL DEFAULT 'pending',
    "dictationDone" BOOLEAN NOT NULL DEFAULT false,
    "recitationDone" BOOLEAN NOT NULL DEFAULT false,
    "homeworkDone" BOOLEAN NOT NULL DEFAULT false,
    "practiceDone" BOOLEAN NOT NULL DEFAULT false,
    "awayMode" TEXT NOT NULL DEFAULT 'none',
    "awaySinceAt" DATETIME,
    "warningCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SessionLog_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ClassroomState" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "serviceDate" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'self_study',
    "timerStatus" TEXT NOT NULL DEFAULT 'idle',
    "timerDurationSec" INTEGER NOT NULL DEFAULT 1500,
    "timerRemainingSec" INTEGER NOT NULL DEFAULT 1500,
    "timerStartedAt" DATETIME,
    "blackboardHeadline" TEXT NOT NULL DEFAULT 'After-School Study Session',
    "blackboardItemsJson" TEXT NOT NULL DEFAULT '[]',
    "memoContent" TEXT NOT NULL DEFAULT 'Vocabulary Quiz: Unit 4
Reading Check: Chapter 3',
    "memoOpen" BOOLEAN NOT NULL DEFAULT false,
    "leaderboardOpen" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Quiz" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT 'Math',
    "quizDate" TEXT NOT NULL,
    "maxScore" INTEGER NOT NULL DEFAULT 100,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "QuizScore" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "score" REAL,
    "note" TEXT NOT NULL DEFAULT '',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "QuizScore_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuizScore_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "institutionId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "User_institutionId_active_idx" ON "User"("institutionId", "active");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Classroom_institutionId_active_sortOrder_idx" ON "Classroom"("institutionId", "active", "sortOrder");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Student_institutionId_active_idx" ON "Student"("institutionId", "active");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Enrollment_institutionId_classroomId_idx" ON "Enrollment"("institutionId", "classroomId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Enrollment_institutionId_studentId_idx" ON "Enrollment"("institutionId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Enrollment_classroomId_studentId_key" ON "Enrollment"("classroomId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "StudentAvatar_studentId_key" ON "StudentAvatar"("studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentAvatar_institutionId_idx" ON "StudentAvatar"("institutionId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AvatarItemUnlock_institutionId_studentId_idx" ON "AvatarItemUnlock"("institutionId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AvatarItemUnlock_studentId_itemType_itemKey_key" ON "AvatarItemUnlock"("studentId", "itemType", "itemKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PointLedger_institutionId_studentId_createdAt_idx" ON "PointLedger"("institutionId", "studentId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PointLedger_institutionId_createdAt_idx" ON "PointLedger"("institutionId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ScheduleSlot_institutionId_classroomId_dayOfWeek_idx" ON "ScheduleSlot"("institutionId", "classroomId", "dayOfWeek");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SessionLog_institutionId_classroomId_serviceDate_idx" ON "SessionLog"("institutionId", "classroomId", "serviceDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SessionLog_institutionId_studentId_idx" ON "SessionLog"("institutionId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "SessionLog_classroomId_serviceDate_studentId_key" ON "SessionLog"("classroomId", "serviceDate", "studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ClassroomState_institutionId_serviceDate_idx" ON "ClassroomState"("institutionId", "serviceDate");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ClassroomState_classroomId_serviceDate_key" ON "ClassroomState"("classroomId", "serviceDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Quiz_institutionId_classroomId_quizDate_idx" ON "Quiz"("institutionId", "classroomId", "quizDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "QuizScore_institutionId_quizId_idx" ON "QuizScore"("institutionId", "quizId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "QuizScore_quizId_studentId_key" ON "QuizScore"("quizId", "studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_institutionId_createdAt_idx" ON "AuditLog"("institutionId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_institutionId_entityType_entityId_idx" ON "AuditLog"("institutionId", "entityType", "entityId");

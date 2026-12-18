import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { dayOfWeekFromDate, formatDisplayDate, serviceDateInTimezone } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { formatStudentDisplayName, SEAT_LABELS } from "@/lib/edition";
import { getRealtimeVersion } from "@/lib/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  const url = new URL(request.url);
  const requestedClassId = url.searchParams.get("classroomId") || "";
  const serviceDate =
    url.searchParams.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("date") || "")
      ? (url.searchParams.get("date") as string)
      : serviceDateInTimezone(session.institution.timezone);

  const db = getDb();
  const classrooms = await db.classroom.findMany({
    where: { institutionId: session.institutionId, active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { enrollments: true } },
    },
  });

  const activeClassroom =
    classrooms.find((c) => c.id === requestedClassId) ?? classrooms[0] ?? null;

  if (!activeClassroom) {
    return jsonNoStore({
      version: getRealtimeVersion(),
      serviceDate,
      serviceDateLabel: formatDisplayDate(serviceDate, session.institution.timezone),
      institution: session.institution,
      classrooms: [],
      activeClassroom: null,
      classroomState: null,
      students: [],
      leaderboard: [],
      scheduleToday: [],
    });
  }

  const [enrollments, sessionLogs, stateRow, allStudents, scheduleToday] = await Promise.all([
    db.enrollment.findMany({
      where: { institutionId: session.institutionId, classroomId: activeClassroom.id },
      include: {
        student: {
          include: {
            avatar: true,
            unlocks: true,
          },
        },
      },
      orderBy: [{ seatLabel: "asc" }, { createdAt: "asc" }],
    }),
    db.sessionLog.findMany({
      where: {
        institutionId: session.institutionId,
        classroomId: activeClassroom.id,
        serviceDate,
      },
    }),
    db.classroomState.findUnique({
      where: {
        classroomId_serviceDate: {
          classroomId: activeClassroom.id,
          serviceDate,
        },
      },
    }),
    db.student.findMany({
      where: { institutionId: session.institutionId, active: true },
      include: { avatar: true },
      orderBy: [{ totalPointsEarned: "desc" }, { pointsBalance: "desc" }, { firstName: "asc" }],
    }),
    db.scheduleSlot.findMany({
      where: {
        institutionId: session.institutionId,
        classroomId: activeClassroom.id,
        dayOfWeek: dayOfWeekFromDate(serviceDate),
      },
      orderBy: [{ startTime: "asc" }],
    }),
  ]);

  const logByStudent = new Map(sessionLogs.map((l) => [l.studentId, l]));
  const usedSeats = new Set<string>();
  const activeEnrollments = enrollments.filter((e) => e.student.active);

  const students = activeEnrollments.map((enr) => {
    const stu = enr.student;
    let seatLabel = enr.seatLabel;
    if (!seatLabel || usedSeats.has(seatLabel)) {
      seatLabel = SEAT_LABELS.find((s) => !usedSeats.has(s)) || "";
    }
    if (seatLabel) usedSeats.add(seatLabel);

    const log = logByStudent.get(stu.id);
    const avatar = stu.avatar;
    const equippedItems = avatar ? safeParseJson<string[]>(avatar.equippedItemsJson, []) : [];
    const unlocks = stu.unlocks.map((u) => `${u.itemType}:${u.itemKey}`);
    const dictationDone = log?.dictationDone ?? false;
    const recitationDone = log?.recitationDone ?? false;
    const homeworkDone = log?.homeworkDone ?? false;
    const practiceDone = log?.practiceDone ?? false;
    const allTasksDone = dictationDone && recitationDone && homeworkDone && practiceDone;

    return {
      studentId: stu.id,
      firstName: stu.firstName,
      lastName: stu.lastName,
      displayName: formatStudentDisplayName(
        stu.firstName,
        stu.lastName,
        session.institution.maskNamesOnDisplay,
      ),
      fullName: `${stu.firstName} ${stu.lastName}`.trim(),
      grade: stu.grade,
      seatLabel,
      pointsBalance: stu.pointsBalance,
      totalPointsEarned: stu.totalPointsEarned,
      species: (avatar?.species || "cat") as "cat" | "pony" | "monkey",
      deskLevel: Math.min(2, Math.max(1, avatar?.deskLevel ?? 1)),
      equippedItems,
      unlocks,
      hideOnDisplay: avatar?.hideOnDisplay ?? false,
      attendance: (log?.attendance || "pending") as "pending" | "arrived" | "departed" | "absent",
      dictationDone,
      recitationDone,
      homeworkDone,
      practiceDone,
      allTasksDone,
      awayMode: (log?.awayMode || "none") as "none" | "recite" | "ask_teacher",
      awaySinceAt: log?.awaySinceAt ? log.awaySinceAt.toISOString() : null,
      warningCount: log?.warningCount ?? 0,
    };
  });

  const classroomState = stateRow
    ? {
        mode: stateRow.mode,
        timerStatus: stateRow.timerStatus,
        timerDurationSec: stateRow.timerDurationSec,
        timerRemainingSec: stateRow.timerRemainingSec,
        timerStartedAt: stateRow.timerStartedAt ? stateRow.timerStartedAt.toISOString() : null,
        blackboardHeadline: stateRow.blackboardHeadline,
        blackboardItems: safeParseJson<Array<{ id: string; text: string; done: boolean }>>(
          stateRow.blackboardItemsJson,
          [],
        ),
        memoContent: stateRow.memoContent,
        memoOpen: stateRow.memoOpen,
        leaderboardOpen: stateRow.leaderboardOpen,
      }
    : {
        mode: "self_study",
        timerStatus: "idle",
        timerDurationSec: 1500,
        timerRemainingSec: 1500,
        timerStartedAt: null,
        blackboardHeadline:
          scheduleToday[0]?.title || `${activeClassroom.name} · Study Session`,
        blackboardItems: scheduleToday.map((slot) => ({
          id: slot.id,
          text: `${slot.startTime}-${slot.endTime} · ${slot.title}`,
          done: false,
        })),
        memoContent: "Dictation & Key Notes\n1. Check daily vocabulary list\n2. Review quiz corrections",
        memoOpen: false,
        leaderboardOpen: true,
      };

  const classStudentIds = new Set(students.map((s) => s.studentId));
  const leaderboard = allStudents.map((stu, idx) => ({
    rank: idx + 1,
    studentId: stu.id,
    displayName: formatStudentDisplayName(
      stu.firstName,
      stu.lastName,
      session.institution.maskNamesOnDisplay,
    ),
    grade: stu.grade,
    species: (stu.avatar?.species || "cat") as "cat" | "pony" | "monkey",
    pointsBalance: stu.pointsBalance,
    totalPointsEarned: stu.totalPointsEarned,
    inActiveClass: classStudentIds.has(stu.id),
  }));

  return jsonNoStore({
    version: getRealtimeVersion(),
    serviceDate,
    serviceDateLabel: formatDisplayDate(serviceDate, session.institution.timezone),
    institution: session.institution,
    classrooms: classrooms.map((c) => ({
      id: c.id,
      name: c.name,
      room: c.room,
      timeRange: c.timeRange,
      gradeBand: c.gradeBand,
      studentCount: c._count.enrollments,
    })),
    activeClassroom: {
      id: activeClassroom.id,
      name: activeClassroom.name,
      room: activeClassroom.room,
      timeRange: activeClassroom.timeRange,
      gradeBand: activeClassroom.gradeBand,
    },
    classroomState,
    students,
    leaderboard,
    scheduleToday: scheduleToday.map((s) => ({
      id: s.id,
      startTime: s.startTime,
      endTime: s.endTime,
      title: s.title,
      subject: s.subject,
    })),
  });
}

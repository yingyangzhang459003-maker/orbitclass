export type AuthUser = {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "teacher";
  mustChangePassword: boolean;
  institution: {
    id: string;
    name: string;
    timezone: string;
    maskNamesOnDisplay: boolean;
    holidayMode: string;
  };
};

export type TodayStudent = {
  studentId: string;
  firstName: string;
  lastName: string;
  displayName: string;
  fullName: string;
  grade: string;
  seatLabel: string;
  pointsBalance: number;
  totalPointsEarned: number;
  species: "cat" | "pony" | "monkey";
  deskLevel: number;
  equippedItems: string[];
  unlocks: string[];
  hideOnDisplay: boolean;
  attendance: "pending" | "arrived" | "departed" | "absent";
  dictationDone: boolean;
  recitationDone: boolean;
  homeworkDone: boolean;
  practiceDone: boolean;
  allTasksDone: boolean;
  awayMode: "none" | "recite" | "ask_teacher";
  awaySinceAt: string | null;
  warningCount: number;
};

export type TodayClassroomState = {
  mode: "self_study" | "focus" | "dictation" | "break";
  timerStatus: "idle" | "running" | "paused";
  timerDurationSec: number;
  timerRemainingSec: number;
  timerStartedAt: string | null;
  blackboardHeadline: string;
  blackboardItems: Array<{ id: string; text: string; done: boolean }>;
  memoContent: string;
  memoOpen: boolean;
  leaderboardOpen: boolean;
};

export type LeaderboardEntry = {
  rank: number;
  studentId: string;
  displayName: string;
  grade: string;
  species: "cat" | "pony" | "monkey";
  pointsBalance: number;
  totalPointsEarned: number;
  inActiveClass: boolean;
};

export type TodayPayload = {
  version: number;
  serviceDate: string;
  serviceDateLabel: string;
  institution: AuthUser["institution"];
  classrooms: Array<{
    id: string;
    name: string;
    room: string;
    timeRange: string;
    gradeBand: string;
    studentCount: number;
  }>;
  activeClassroom: {
    id: string;
    name: string;
    room: string;
    timeRange: string;
    gradeBand: string;
  } | null;
  classroomState: TodayClassroomState | null;
  students: TodayStudent[];
  leaderboard: LeaderboardEntry[];
  scheduleToday: Array<{
    id: string;
    startTime: string;
    endTime: string;
    title: string;
    subject: string;
  }>;
};

export async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

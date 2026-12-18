"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing,
  Check,
  ChevronDown,
  Clock,
  Crown,
  Keyboard,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  SquarePen,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  AuthUser,
  LeaderboardEntry,
  TodayPayload,
  TodayStudent,
} from "@/lib/client-api";
import { apiJson } from "@/lib/client-api";
import {
  CLOUD_EARLY_ACCESS_URL,
  DESK_TIERS,
  GITHUB_REPO_URL,
  HOLIDAY_THEMES,
  STARTER_ACCESSORIES,
  STARTER_SPECIES,
  TASK_KEYS,
  resolveCommunityHoliday,
} from "@/lib/edition";
import { playDisciplineAlertChime, playTimerBell } from "./audio-chime";
import { ChristmasStageDecor, ChristmasStudentMotion } from "./holiday-stage-decor";
import { PixiClassroomStage } from "./pixi-classroom-stage";
import {
  ASK_TEACHER_SPOTS,
  RECITE_SPOTS,
  SEAT_POSITIONS,
  STAGE_H,
  STAGE_SCALE,
  STAGE_W,
} from "./seat-layout";

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function clampText(text: string, maxChars: number): string {
  const trimmed = text.trim();
  return trimmed.length > maxChars ? `${trimmed.slice(0, maxChars - 1)}…` : trimmed;
}

const TIMER_PRESETS = [
  { label: "15m", sec: 900 },
  { label: "25m", sec: 1500 },
  { label: "35m", sec: 2100 },
  { label: "45m", sec: 2700 },
  { label: "10m Break", sec: 600 },
] as const;

export function LiveClassroomDisplay({
  data,
  user,
  onRefresh,
  onSelectClassroom,
  onExitDisplay,
}: {
  data: TodayPayload;
  user: AuthUser;
  onRefresh: () => Promise<void>;
  onSelectClassroom: (id: string) => void;
  onExitDisplay: () => void;
}) {
  const classroom = data.activeClassroom;
  const state = data.classroomState;
  const holiday = useMemo(
    () => resolveCommunityHoliday(data.serviceDate, data.institution.holidayMode),
    [data.serviceDate, data.institution.holidayMode],
  );
  const isChristmas = holiday?.id === "christmas";

  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [warnFlashId, setWarnFlashId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Modals & Popovers
  const [boardModalOpen, setBoardModalOpen] = useState(false);
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [awayModalOpen, setAwayModalOpen] = useState(false);
  const [holidayMenuOpen, setHolidayMenuOpen] = useState(false);
  const [teacherMenuOpen, setTeacherMenuOpen] = useState(false);
  const [boardTab, setBoardTab] = useState<"class" | "school">("school");
  const [memoEditing, setMemoEditing] = useState(false);

  // Local editor drafts
  const [headlineDraft, setHeadlineDraft] = useState(state?.blackboardHeadline ?? "");
  const [itemsDraft, setItemsDraft] = useState(
    (state?.blackboardItems ?? []).map((it) => it.text).join("\n"),
  );
  const [memoDraft, setMemoDraft] = useState(state?.memoContent ?? "");
  const [customPts, setCustomPts] = useState("10");
  const [customReason, setCustomReason] = useState("Great focus & neat work");

  // Live countdown ticker synced with server timerStartedAt
  const [nowMs, setNowMs] = useState(() => Date.now());
  const timerStatus = state?.timerStatus ?? "idle";
  const timerStartedAt = state?.timerStartedAt ?? null;
  const timerRemainingBase = state?.timerRemainingSec ?? 1500;

  const displaySec = useMemo(() => {
    if (timerStatus !== "running" || !timerStartedAt) {
      return timerRemainingBase;
    }
    const elapsed = Math.floor((nowMs - new Date(timerStartedAt).getTime()) / 1000);
    return Math.max(0, timerRemainingBase - Math.max(0, elapsed));
  }, [timerStatus, timerStartedAt, timerRemainingBase, nowMs]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      mq.removeEventListener("change", handler);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (timerStatus !== "running" || !timerStartedAt) return;
    let oneMinRung = false;
    let doneRung = false;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      const elapsed = Math.floor((current - new Date(timerStartedAt).getTime()) / 1000);
      const rem = Math.max(0, timerRemainingBase - Math.max(0, elapsed));
      if (rem === 60 && !muted && !oneMinRung) {
        oneMinRung = true;
        playTimerBell(false);
      }
      if (rem === 0 && !muted && !doneRung) {
        doneRung = true;
        playTimerBell(true);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [timerStatus, timerStartedAt, timerRemainingBase, muted]);

  const showToast = useCallback((msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const visibleStudents = useMemo(
    () => data.students.filter((s) => !s.hideOnDisplay),
    [data.students],
  );
  const studentBySeat = useMemo(() => {
    const m = new Map<string, TodayStudent>();
    for (const s of visibleStudents) {
      if (s.seatLabel) m.set(s.seatLabel, s);
    }
    return m;
  }, [visibleStudents]);

  const selectedStudent = useMemo(
    () => data.students.find((s) => s.studentId === selectedStudentId) ?? null,
    [data.students, selectedStudentId],
  );

  const arrivedCount = useMemo(
    () => visibleStudents.filter((s) => s.attendance === "arrived").length,
    [visibleStudents],
  );
  const allDoneCount = useMemo(
    () => visibleStudents.filter((s) => s.allTasksDone).length,
    [visibleStudents],
  );

  const awayStudents = useMemo(
    () => visibleStudents.filter((s) => s.attendance === "arrived" && s.awayMode !== "none"),
    [visibleStudents],
  );
  const askingCount = useMemo(
    () => awayStudents.filter((s) => s.awayMode === "ask_teacher").length,
    [awayStudents],
  );
  const reciteStudents = useMemo(
    () => awayStudents.filter((s) => s.awayMode === "recite"),
    [awayStudents],
  );
  const askStudents = useMemo(
    () => awayStudents.filter((s) => s.awayMode === "ask_teacher"),
    [awayStudents],
  );

  const leaderboardRows: LeaderboardEntry[] = useMemo(() => {
    const list =
      boardTab === "class"
        ? data.leaderboard.filter((row) => row.inActiveClass)
        : data.leaderboard;
    return list.slice(0, 6);
  }, [data.leaderboard, boardTab]);

  async function patchState(patch: Record<string, unknown>, toastMsg?: string) {
    if (!classroom) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/classroom-state", {
        method: "PATCH",
        body: JSON.stringify({
          classroomId: classroom.id,
          serviceDate: data.serviceDate,
          ...patch,
        }),
      });
      await onRefresh();
      if (toastMsg) showToast(toastMsg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function runSessionAction(payload: Record<string, unknown>, toastMsg?: string) {
    if (!classroom) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/session", {
        method: "POST",
        body: JSON.stringify({
          classroomId: classroom.id,
          serviceDate: data.serviceDate,
          ...payload,
        }),
      });
      await onRefresh();
      if (toastMsg) showToast(toastMsg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  async function runPointsAction(payload: Record<string, unknown>, toastMsg?: string) {
    setBusy(true);
    try {
      await apiJson("/api/v1/points", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await onRefresh();
      if (toastMsg) showToast(toastMsg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Points update failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleFocusTimer() {
    if (!state) return;
    if (state.timerStatus === "running") {
      await patchState({
        timerStatus: "paused",
        timerRemainingSec: displaySec,
      });
    } else {
      const nextRem = displaySec <= 0 ? state.timerDurationSec : displaySec;
      await patchState({
        mode: state.mode === "self_study" ? "focus" : state.mode,
        timerStatus: "running",
        timerRemainingSec: nextRem,
      });
    }
  }

  async function handleSendDisciplineWarning(stu: TodayStudent) {
    if (!muted) playDisciplineAlertChime();
    setWarnFlashId(stu.studentId);
    window.setTimeout(() => {
      setWarnFlashId((prev) => (prev === stu.studentId ? null : prev));
    }, 3200);
    await runSessionAction(
      { action: "warn", studentId: stu.studentId },
      `Attention alert sent to ${stu.displayName}`,
    );
  }

  async function handleSaveBlackboard() {
    const lines = itemsDraft
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4);
    const prevByText = new Map((state?.blackboardItems ?? []).map((it) => [it.text, it.done]));
    await patchState(
      {
        blackboardHeadline: headlineDraft.trim() || "After-School Study Session",
        blackboardItems: lines.map((text, idx) => ({
          id: `item-${idx + 1}`,
          text,
          done: prevByText.get(text) ?? false,
        })),
      },
      "Blackboard updated",
    );
    setBoardModalOpen(false);
  }

  async function handleToggleBlackboardItem(itemId: string) {
    if (!state) return;
    const next = state.blackboardItems.map((it) =>
      it.id === itemId ? { ...it, done: !it.done } : it,
    );
    await patchState({ blackboardItems: next });
  }

  // Classroom TV Kiosk keyboard shortcuts (ignored while typing inside inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        setSelectedStudentId(null);
        setBoardModalOpen(false);
        setTimerModalOpen(false);
        setAwayModalOpen(false);
        setShortcutsOpen(false);
        setHolidayMenuOpen(false);
        setTeacherMenuOpen(false);
        return;
      }
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        setMuted((v) => !v);
      } else if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        const order = ["christmas", "auto", "off"] as const;
        const curIdx = order.indexOf(
          (data.institution.holidayMode as (typeof order)[number]) || "christmas",
        );
        const nextMode = order[(curIdx + 1) % order.length];
        patchState(
          { holidayMode: nextMode },
          nextMode === "christmas"
            ? "Christmas sample skin enabled"
            : nextMode === "auto"
              ? "Auto holiday calendar enabled"
              : "Switched to daily classroom theme",
        );
      } else if (e.code === "Space" && !selectedStudentId && !boardModalOpen) {
        e.preventDefault();
        handleToggleFocusTimer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const modeChipLabel =
    state?.mode === "focus"
      ? "Focus Block · Quiet Mode"
      : state?.mode === "dictation"
        ? "Dictation Check"
        : state?.mode === "break"
          ? "Short Break"
          : "Self-Study · Verification Open";

  const memoOpen = state?.memoOpen ?? false;
  const leaderboardOpen = (state?.leaderboardOpen ?? true) && !memoOpen;

  if (!classroom || !state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F0EFEA] text-[#1E2A24] p-8">
        <div className="bg-white rounded-2xl border border-[#E3DFD4] p-8 max-w-md text-center shadow-sm">
          <h2 className="text-xl font-bold mb-2">No Active Classroom Yet</h2>
          <p className="text-sm text-[#5A6961] mb-4">
            Create a classroom in Settings to launch the live study display.
          </p>
          <button
            type="button"
            onClick={onExitDisplay}
            className="px-4 py-2 rounded-xl bg-[#22392F] text-white text-sm font-semibold"
          >
            Back to Study Hall
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#ECEAE2] flex items-center justify-center relative select-none">
      {/* 16:9 Stage Container */}
      <div
        className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] overflow-hidden shadow-2xl bg-[#F7F5EE]"
        data-orbit-stage="1"
        data-holiday-active={holiday?.id ?? "none"}
      >
        {/* Layer 1: Classroom Base Architecture SVG (Wall, Floor, Corridor, Blackboard, Furniture) */}
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          className="absolute inset-0 w-full h-full"
          aria-label="OrbitClass Classroom Display"
        >
          <defs>
            <linearGradient id="oc-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isChristmas ? "#F8F6EF" : "#FAF8F2"} />
              <stop offset="100%" stopColor={isChristmas ? "#EFECE2" : "#F3EFE4"} />
            </linearGradient>
            <linearGradient id="oc-board" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#264035" />
              <stop offset="100%" stopColor="#1C3128" />
            </linearGradient>
            <linearGradient id="oc-corridor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isChristmas ? "#E6EFEA" : "#EAF0EC"} />
              <stop offset="100%" stopColor={isChristmas ? "#DCE7E1" : "#E1EAE4"} />
            </linearGradient>
            <radialGradient id="oc-shadow">
              <stop offset="0%" stopColor="#3B342A" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#3B342A" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Top Wall (0..294) */}
          <rect x="0" y="0" width={STAGE_W} height="294" fill="url(#oc-wall)" />
          <rect x="0" y="294" width={STAGE_W} height="10" fill="#DDD5C5" />

          {/* Main Study Floor & Left Recitation Corridor */}
          <rect x="0" y="304" width="380" height="776" fill="url(#oc-corridor)" />
          <line x1="380" y1="304" x2="380" y2="1080" stroke="#D3DDD6" strokeWidth="2" />
          <rect x="380" y="304" width="1540" height="776" fill="#F9F7F1" />

          {/* Subtle Warm Wood Plank Lines */}
          {[430, 560, 690, 820, 950].map((ly) => (
            <line
              key={ly}
              x1="380"
              y1={ly}
              x2="1920"
              y2={ly}
              stroke="#ECE7DA"
              strokeWidth="1.5"
            />
          ))}

          {/* Top-Left Class Header & 4 Task Lights Legend */}
          <g transform="translate(36 58)">
            <text x="0" y="30" fontSize="27.5" fontWeight="800" fill="#1F2D27">
              {clampText(classroom.name, 28)}
            </text>
            <text x="0" y="60" fontSize="17" fontWeight="600" fill="#64746C">
              {classroom.room} · {classroom.timeRange}
            </text>
            {/* 4 Task Lights Legend (compact width < 380px so it never touches teacher podium) */}
            <g transform="translate(0 92)">
              {TASK_KEYS.map((task, idx) => (
                <g key={task.key} transform={`translate(${idx * 93} 0)`}>
                  <circle cx="9.5" cy="0" r="9.5" fill="#2E9E6A" />
                  <text
                    x="9.5"
                    y="4"
                    fontSize="11.5"
                    fontWeight="800"
                    textAnchor="middle"
                    fill="#FFFFFF"
                  >
                    {task.short}
                  </text>
                  <text x="23" y="4.5" fontSize="13" fontWeight="700" fill="#3E4E46">
                    {task.label}
                  </text>
                </g>
              ))}
            </g>
            <text x="0" y="130" fontSize="13.5" fill="#74837B">
              Click a desk for 4 lights, alerts &amp; shop
            </text>
          </g>

          {/* Top-Right Completion Counter */}
          <g transform="translate(1720 68)">
            <text x="0" y="12" fontSize="19" fontWeight="700" fill="#5F6E66">
              All 4 Lights
            </text>
            <text x="0" y="76" fontSize="64" fontWeight="800" fill="#22392F" className="oc-tabular">
              {allDoneCount}
            </text>
            <text x="86" y="74" fontSize="30" fontWeight="600" fill="#7D8C84">
              / {visibleStudents.length}
            </text>
            <g transform="translate(2 98)">
              {Array.from({ length: Math.min(12, visibleStudents.length) }, (_, idx) => {
                const filled = idx < allDoneCount;
                const col = idx % 6;
                const row = Math.floor(idx / 6);
                return (
                  <circle
                    key={idx}
                    cx={col * 22 + 8}
                    cy={row * 22 + 8}
                    r="6.5"
                    fill={filled ? "#EAB942" : "#DDD9CE"}
                  />
                );
              })}
            </g>
          </g>

          {/* Main Green Blackboard (x=520, y=20, w=1160, h=252) */}
          <g>
            <rect x="516" y="30" width="1168" height="252" rx="14" fill="#000" opacity="0.1" />
            <rect x="510" y="14" width="1180" height="264" rx="14" fill="#7A6450" />
            <rect x="520" y="20" width="1160" height="252" rx="8" fill="url(#oc-board)" />
            <rect x="560" y="278" width="1080" height="9" rx="3" fill="#8C7560" />
            <rect x="640" y="273" width="34" height="7" rx="2" fill="#F4F2EA" />
            <rect x="688" y="273" width="22" height="7" rx="2" fill="#F3CD5B" />

            {/* Left clickable blackboard agenda */}
            <g
              onClick={() => {
                setHeadlineDraft(state.blackboardHeadline);
                setItemsDraft(state.blackboardItems.map((it) => it.text).join("\n"));
                setBoardModalOpen(true);
              }}
              style={{ cursor: "pointer" }}
              data-blackboard-edit="1"
            >
              <rect x="532" y="30" width="790" height="232" rx="8" fill="transparent" />
              <text x="564" y="64" fontSize="21" fontWeight="600" fill="#A9BBB0">
                {data.serviceDateLabel}
                {isChristmas ? "  ·  🎄 Christmas Classroom" : ""}
              </text>
              <g transform="translate(1152 42)">
                <rect
                  width="136"
                  height="28"
                  rx="14"
                  fill="#274739"
                  stroke="#5F8B78"
                  strokeWidth="1.2"
                />
                <text
                  x="68"
                  y="19"
                  fontSize="14"
                  fontWeight="700"
                  textAnchor="middle"
                  fill="#D6E8DD"
                >
                  ✎ Edit Board
                </text>
              </g>
              <text x="564" y="112" fontSize="29" fontWeight="800" fill="#F4F6EF">
                {clampText(state.blackboardHeadline, 48)}
              </text>
              <rect x="564" y="124" width="92" height="4.5" rx="2.2" fill="#F3CD5B" />
              {state.blackboardItems.slice(0, 3).map((item, idx) => {
                const rowY = 164 + idx * 36;
                return (
                  <g
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleBlackboardItem(item.id);
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    <circle
                      cx="575"
                      cy={rowY - 7}
                      r="10"
                      fill={item.done ? "#7FD1B0" : "#244235"}
                      stroke={item.done ? "#7FD1B0" : "#8FB59F"}
                      strokeWidth="1.6"
                    />
                    <text
                      x="575"
                      y={rowY - 2.5}
                      fontSize="12"
                      fontWeight="800"
                      textAnchor="middle"
                      fill={item.done ? "#183026" : "#DCE5DE"}
                    >
                      {item.done ? "✓" : idx + 1}
                    </text>
                    <text
                      x="596"
                      y={rowY}
                      fontSize="19.5"
                      fontWeight="500"
                      fill={item.done ? "#8FA89B" : "#E1EAE4"}
                      textDecoration={item.done ? "line-through" : undefined}
                    >
                      {clampText(item.text, 62)}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Vertical divider */}
            <line
              x1="1322"
              y1="52"
              x2="1322"
              y2="240"
              stroke="#F3F5EE"
              strokeOpacity="0.15"
              strokeWidth="2"
            />

            {/* Right clickable timer zone */}
            <g
              onClick={() => setTimerModalOpen(true)}
              style={{ cursor: "pointer" }}
              data-blackboard-timer="1"
            >
              <rect x="1334" y="30" width="334" height="232" rx="8" fill="transparent" />
              <g transform="translate(1352 46)">
                <rect
                  width="298"
                  height="38"
                  rx="19"
                  fill={state.mode === "focus" ? "#F3CD5B" : "#2F5546"}
                  stroke={state.mode === "focus" ? undefined : "#5E8B78"}
                  strokeWidth="1.4"
                />
                <circle
                  cx="20"
                  cy="19"
                  r="5.5"
                  fill={state.mode === "focus" ? "#22392F" : "#7FD1B0"}
                />
                <text
                  x="34"
                  y="24.5"
                  fontSize="17"
                  fontWeight="700"
                  fill={state.mode === "focus" ? "#22392F" : "#E8F2EC"}
                >
                  {modeChipLabel}
                </text>
              </g>
              <text
                x="1352"
                y="204"
                fontSize="108"
                fontWeight="800"
                fill="#F3CD5B"
                className="oc-tabular"
              >
                {formatClock(displaySec)}
              </text>
              <text x="1356" y="244" fontSize="19" fill="#A9BBB0">
                {state.timerStatus === "running"
                  ? "Timer running"
                  : state.timerStatus === "paused"
                    ? "Paused"
                    : "Session preset"}
              </text>
              <text
                x="1654"
                y="244"
                fontSize="16"
                fontWeight="700"
                textAnchor="end"
                fill="#9BB2A5"
              >
                ⚙ Adjust
              </text>
            </g>
          </g>

          {/* Left Corridor Bookshelf & Water Cooler (hidden when Christmas tree occupies the slot) */}
          <g transform="translate(40 330)">
            <ellipse cx="150" cy="110" rx="150" ry="14" fill="url(#oc-shadow)" />
            <rect x="0" y="0" width="180" height="104" rx="8" fill="#E9E2D4" />
            <rect
              x="0"
              y="0"
              width="180"
              height="104"
              rx="8"
              fill="none"
              stroke="#D5CBB8"
              strokeWidth="2"
            />
            <path d="M6 50 h168" stroke="#D5CBB8" strokeWidth="3" />
            {[
              ["#5BA8E6", 12, 18],
              ["#D9577A", 26, 22],
              ["#F3C24C", 40, 16],
              ["#6F9566", 54, 20],
              ["#5462B2", 68, 24],
              ["#E0583F", 98, 18],
              ["#2C9A92", 112, 22],
            ].map(([c, xx, hh]) => (
              <rect
                key={String(xx)}
                x={Number(xx)}
                y={46 - Number(hh) - 6}
                width="12"
                height={Number(hh) + 6}
                rx="1.5"
                fill={String(c)}
              />
            ))}
            {[
              ["#F3C24C", 14],
              ["#5BA8E6", 30],
              ["#2C9A92", 46],
              ["#D9577A", 70],
              ["#7A6A58", 86],
            ].map(([c, xx]) => (
              <rect key={String(xx)} x={Number(xx)} y="70" width="14" height="28" rx="1.5" fill={String(c)} />
            ))}
            {!holiday?.hideWaterCooler && (
              <g data-water-cooler="1" transform="translate(222 0)">
                <rect
                  x="0"
                  y="12"
                  width="58"
                  height="92"
                  rx="10"
                  fill="#F7F9F8"
                  stroke="#D3DBD8"
                  strokeWidth="2"
                />
                <rect x="6" y="-30" width="46" height="44" rx="14" fill="#CFE6F4" opacity="0.9" />
                <rect x="14" y="40" width="30" height="20" rx="4" fill="#E3E9E7" />
                <circle cx="20" cy="30" r="4" fill="#5BA8E6" />
                <circle cx="38" cy="30" r="4" fill="#E0583F" />
              </g>
            )}
          </g>

          {/* Recite Corner Sign & Rugs */}
          <g transform="translate(292 560)">
            <ellipse cx="4" cy="28" rx="44" ry="7" fill="url(#oc-shadow)" />
            <path d="M-36 26 L-28 -40 M36 26 L28 -40" stroke="#8C7560" strokeWidth="5" strokeLinecap="round" />
            <rect x="-54" y="-74" width="108" height="52" rx="7" fill="#22392F" stroke="#7A6450" strokeWidth="4" />
            <text x="0" y="-51" fontSize="14.5" fontWeight="700" textAnchor="middle" fill="#F3CD5B">
              RECITE
            </text>
            <text x="0" y="-33" fontSize="14" fontWeight="700" textAnchor="middle" fill="#F3F5EE">
              CORNER
            </text>
          </g>

          <ellipse cx="145" cy="706" rx="72" ry="18" fill="#D5E4DC" stroke="#B6CFC2" strokeWidth="2" />
          <ellipse cx="255" cy="836" rx="72" ry="18" fill="#D5E4DC" stroke="#B6CFC2" strokeWidth="2" />

          {/* Bottom-Left Lounge Beanbag & Plant */}
          <g>
            <ellipse cx="130" cy="1000" rx="90" ry="14" fill="url(#oc-shadow)" />
            <path
              d="M60 990 Q52 930 104 922 Q150 900 190 940 Q214 972 196 996 Q130 1010 60 990 Z"
              fill="#9FC7B8"
            />
            <path
              d="M78 960 Q120 940 176 958"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
            <g transform="translate(300 1000)">
              <ellipse cx="4" cy="4" rx="34" ry="7" fill="url(#oc-shadow)" />
              <path d="M-18 0 h36 l-4 -34 h-28z" fill="#E7E1D6" />
              <path
                d="M0 -34 Q-30 -60 -22 -96 Q-2 -70 0 -34 Q6 -82 28 -104 Q30 -60 0 -34"
                fill="#5E9B5B"
              />
            </g>
          </g>

          {/* Empty seat dashed frames so teachers always see the 5x4 grid */}
          {SEAT_POSITIONS.map((slot) => {
            if (studentBySeat.has(slot.seatLabel)) return null;
            return (
              <g key={slot.seatLabel} transform={`translate(${slot.x} ${slot.y})`}>
                <rect
                  x="-76"
                  y="-30"
                  width="152"
                  height="64"
                  rx="14"
                  fill="#F3EFE5"
                  fillOpacity="0.65"
                  stroke="#D7D0C0"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                />
                <text
                  x="0"
                  y="7"
                  fontSize="16"
                  fontWeight="600"
                  textAnchor="middle"
                  fill="#9BA59F"
                >
                  Open {slot.seatLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Layer 2: Real PixiJS 8 WebGL Skeletal Characters, Accessories, Desks & Teacher Owl */}
        <PixiClassroomStage
          students={visibleStudents}
          mode={state.mode}
          reducedMotion={reducedMotion}
        />

        {/* Layer 3: Interactive Seat Cards, Away Badges & Christmas 6-Slot Overlay SVG */}
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Teacher Owl label pill (positioned cleanly above Santa hat) */}
          <g transform={`translate(456 ${isChristmas ? 124 : 154})`}>
            <rect
              x="-62"
              y="-14"
              width="124"
              height="28"
              rx="14"
              fill="#FFFFFF"
              stroke="#D5DDDA"
              strokeWidth="1.5"
            />
            <text x="0" y="5.5" fontSize="15.5" fontWeight="700" textAnchor="middle" fill="#2A3B33">
              {clampText(user.name, 14)}
            </text>
          </g>

          {/* 6-slot Christmas Holiday Overlay (only when Christmas Demo or Dec 20-26 is active) */}
          {isChristmas && (
            <ChristmasStageDecor askingCount={askingCount} reducedMotion={reducedMotion} />
          )}

          {/* Student seat interactive overlays (nameplate, 4 task lights, check-in button, holiday shiver) */}
          {SEAT_POSITIONS.map((slot) => {
            const stu = studentBySeat.get(slot.seatLabel);
            if (!stu) return null;
            const arrived = stu.attendance === "arrived";
            const departed = stu.attendance === "departed";
            const isSelected = selectedStudentId === stu.studentId;
            const isFlashing = warnFlashId === stu.studentId;

            const lights = [
              { short: "D", done: stu.dictationDone },
              { short: "R", done: stu.recitationDone },
              { short: "H", done: stu.homeworkDone },
              { short: "P", done: stu.practiceDone },
            ];

            return (
              <g
                key={stu.studentId}
                transform={`translate(${slot.x} ${slot.y}) scale(${STAGE_SCALE})`}
                className="pointer-events-auto"
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedStudentId(stu.studentId)}
                data-student-seat={slot.seatLabel}
              >
                {/* Invisible hit box covering character + desk */}
                <rect x="-102" y="-128" width="204" height="198" rx="18" fill="transparent" />

                {/* Selection or discipline warning highlight ring */}
                {(isSelected || isFlashing) && (
                  <rect
                    x="-102"
                    y="-124"
                    width="204"
                    height="190"
                    rx="18"
                    fill={isFlashing ? "#D95D4C" : "#2E9E6A"}
                    fillOpacity={isFlashing ? 0.16 : 0.08}
                    stroke={isFlashing ? "#D95D4C" : "#2E9E6A"}
                    strokeWidth="3.2"
                  />
                )}

                {/* Christmas student cocoa + shiver lines & cold breath when seated */}
                {isChristmas && arrived && stu.awayMode === "none" && (
                  <ChristmasStudentMotion index={slot.index} reducedMotion={reducedMotion} />
                )}

                {/* Nameplate + 4 task lights */}
                <g transform="translate(0 28)">
                  <rect
                    x="-104"
                    y="-18"
                    width="208"
                    height="36"
                    rx="10"
                    fill="#FCFCFA"
                    stroke={isSelected ? "#2E9E6A" : stu.allTasksDone ? "#E4B844" : "#DAD5C7"}
                    strokeWidth={isSelected || stu.allTasksDone ? 2.2 : 1.3}
                  />
                  {stu.allTasksDone && (
                    <text x="-90" y="6" fontSize="15" textAnchor="middle">
                      ⭐
                    </text>
                  )}
                  <text
                    x={stu.allTasksDone ? -78 : -94}
                    y="6"
                    fontSize="17"
                    fontWeight="700"
                    fill="#1F2B30"
                  >
                    {clampText(stu.displayName, 11)}
                  </text>
                  {lights.map((light, li) => {
                    const cx = 32 + li * 21;
                    return (
                      <g key={light.short}>
                        <circle
                          cx={cx}
                          cy="0"
                          r="8.8"
                          fill={light.done ? "#2E9E6A" : "#FFFFFF"}
                          stroke={light.done ? "#2E9E6A" : "#BCC5C1"}
                          strokeWidth="1.8"
                        />
                        <text
                          x={cx}
                          y="3.8"
                          fontSize="10.5"
                          fontWeight="800"
                          textAnchor="middle"
                          fill={light.done ? "#FFFFFF" : "#8A9691"}
                        >
                          {light.short}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Compact status pill under nameplate */}
                <g
                  transform="translate(0 54)"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!arrived) {
                      runSessionAction(
                        { action: "attendance", studentId: stu.studentId, attendance: "arrived" },
                        `${stu.displayName} checked in`,
                      );
                    } else {
                      setSelectedStudentId(stu.studentId);
                    }
                  }}
                >
                  <rect
                    x="-54"
                    y="-12"
                    width="108"
                    height="24"
                    rx="12"
                    fill={
                      arrived
                        ? stu.awayMode === "recite"
                          ? "#FEF3DC"
                          : stu.awayMode === "ask_teacher"
                            ? "#E5F0FA"
                            : "#E5F5EC"
                        : departed
                          ? "#F3EAE0"
                          : "#FFFFFF"
                    }
                    stroke={
                      arrived
                        ? stu.awayMode === "recite"
                          ? "#D9952B"
                          : stu.awayMode === "ask_teacher"
                            ? "#4682B4"
                            : "#84C5A3"
                        : "#C7D0CC"
                    }
                    strokeWidth="1.4"
                  />
                  <text
                    x="0"
                    y="4.5"
                    fontSize="12.5"
                    fontWeight="700"
                    textAnchor="middle"
                    fill={
                      arrived
                        ? stu.awayMode === "recite"
                          ? "#9C6108"
                          : stu.awayMode === "ask_teacher"
                            ? "#225884"
                            : "#1F6E49"
                        : "#52615A"
                    }
                  >
                    {arrived
                      ? stu.awayMode === "recite"
                        ? "Reciting"
                        : stu.awayMode === "ask_teacher"
                          ? "At Podium"
                          : `${stu.pointsBalance} pts`
                      : departed
                        ? "Departed"
                        : "+ Check In"}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Floating name tags for students currently standing in Recite Corner or Ask Teacher */}
          {reciteStudents.map((stu, idx) => {
            const spot = RECITE_SPOTS[idx % RECITE_SPOTS.length];
            return (
              <g
                key={`recite-tag-${stu.studentId}`}
                transform={`translate(${spot.x} ${spot.y + 18})`}
                className="pointer-events-auto"
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedStudentId(stu.studentId)}
              >
                <rect x="-58" y="-13" width="116" height="26" rx="13" fill="#22392F" opacity="0.92" />
                <text x="0" y="4.5" fontSize="13.5" fontWeight="700" textAnchor="middle" fill="#FFFFFF">
                  {clampText(stu.displayName, 12)}
                </text>
              </g>
            );
          })}

          {askStudents.map((stu, idx) => {
            const spot = ASK_TEACHER_SPOTS[idx % ASK_TEACHER_SPOTS.length];
            return (
              <g
                key={`ask-tag-${stu.studentId}`}
                transform={`translate(${spot.x} ${spot.y + 18})`}
                className="pointer-events-auto"
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedStudentId(stu.studentId)}
              >
                <rect x="-58" y="-13" width="116" height="26" rx="13" fill="#2B5B84" opacity="0.94" />
                <text x="0" y="4.5" fontSize="13.5" fontWeight="700" textAnchor="middle" fill="#FFFFFF">
                  {clampText(stu.displayName, 12)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Layer 4: Right-Side Docked Widgets (Dictation Mini-Board & Festive Star Leaderboard) */}
        <div className="absolute top-[28.6%] right-[1.1%] w-[19.2%] flex flex-col gap-2.5 z-20">
          {/* Dictation Mini-Board */}
          <div className="rounded-2xl overflow-hidden shadow-lg border border-[#3E6454] bg-[#20382E] text-[#EDF3EF]">
            <div className="px-3 py-2 flex items-center justify-between bg-[#192D24] border-b border-white/10">
              <button
                type="button"
                onClick={() =>
                  patchState({
                    memoOpen: !memoOpen,
                    ...(memoOpen ? {} : { leaderboardOpen: false }),
                  })
                }
                className="text-xs font-bold tracking-wide text-[#F3CD5B] flex items-center gap-1.5"
              >
                <SquarePen className="w-3.5 h-3.5" />
                Dictation Board
              </button>
              <div className="flex items-center gap-1">
                {memoOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!memoEditing) setMemoDraft(state.memoContent);
                      setMemoEditing((v) => !v);
                    }}
                    className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold"
                  >
                    {memoEditing ? "Done" : "Edit"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    patchState({
                      memoOpen: !memoOpen,
                      ...(memoOpen ? {} : { leaderboardOpen: false }),
                    })
                  }
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold"
                >
                  {memoOpen ? "Hide" : "Open"}
                </button>
              </div>
            </div>
            {memoOpen && (
              <div className="p-3">
                {memoEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={memoDraft}
                      onChange={(e) => setMemoDraft(e.target.value)}
                      rows={6}
                      className="w-full rounded-lg bg-[#16271F] border border-white/20 p-2 text-xs text-white focus:outline-none focus:border-[#F3CD5B]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        await patchState({ memoContent: memoDraft }, "Dictation notes saved");
                        setMemoEditing(false);
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#F3CD5B] text-[#1E2E26] text-xs font-bold"
                    >
                      Save Notes
                    </button>
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#E9F1EC] min-h-[120px] max-h-[260px] overflow-y-auto">
                    {state.memoContent || "Click Edit to add vocabulary words or dictation prompts."}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* Festive Red-Gold Star Leaderboard (auto-collapses when Dictation Mini-Board opens) */}
          <div className="rounded-2xl overflow-hidden shadow-lg border border-[#D49539] bg-gradient-to-b from-[#9E2622] via-[#7E1B1A] to-[#591112] text-[#FFF7E2]">
            <div className="px-3 py-2 flex items-center justify-between border-b border-[#F3CD5B]/30 bg-black/15">
              <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#FFE082]">
                <Trophy className="w-3.5 h-3.5 text-[#F3CD5B]" />
                Star Leaderboard
              </div>
              <button
                type="button"
                onClick={() => patchState({ leaderboardOpen: !leaderboardOpen })}
                className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold"
              >
                {leaderboardOpen ? "Hide" : "Show"}
              </button>
            </div>
            {leaderboardOpen && (
              <div className="p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-1 bg-black/20 p-1 rounded-xl text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setBoardTab("school")}
                    className={`py-1 rounded-lg transition ${
                      boardTab === "school"
                        ? "bg-[#F3CD5B] text-[#5B1814]"
                        : "text-[#FFE7B8] hover:bg-white/10"
                    }`}
                  >
                    Center ({data.leaderboard.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardTab("class")}
                    className={`py-1 rounded-lg transition ${
                      boardTab === "class"
                        ? "bg-[#F3CD5B] text-[#5B1814]"
                        : "text-[#FFE7B8] hover:bg-white/10"
                    }`}
                  >
                    Class ({visibleStudents.length})
                  </button>
                </div>

                <div className="space-y-1.5 max-h-[245px] overflow-y-auto pr-0.5">
                  {leaderboardRows.map((row, idx) => {
                    const medal =
                      idx === 0
                        ? "bg-[#F5C542] text-[#532E04]"
                        : idx === 1
                          ? "bg-[#DCE3EA] text-[#2B3742]"
                          : idx === 2
                            ? "bg-[#D99459] text-[#452004]"
                            : "bg-white/15 text-[#FFE7C4]";
                    return (
                      <div
                        key={row.studentId}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-black/20 border border-[#F3CD5B]/15"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 ${medal}`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{row.displayName}</div>
                            <div className="text-[10px] text-[#FFDCA3]/80">{row.grade}</div>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-[#FFE082] oc-tabular shrink-0">
                          {row.totalPointsEarned} pts
                        </span>
                      </div>
                    );
                  })}
                </div>

                <a
                  href={CLOUD_EARLY_ACCESS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center text-[10px] font-semibold text-[#FFE082]/90 bg-black/25 hover:bg-black/35 rounded-lg py-1.5 px-2 transition"
                >
                  <Crown className="w-3 h-3 inline mr-1 text-[#F3CD5B]" />
                  Seasonal Mythic Companions in Cloud Edition →
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Left Away Queue Trigger Pill */}
        <div className="absolute bottom-[2.2%] left-[1.6%] z-20">
          <button
            type="button"
            onClick={() => setAwayModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 border border-[#D8D3C6] shadow-md text-xs font-bold text-[#22392F] hover:bg-white transition"
          >
            <Users className="w-3.5 h-3.5 text-[#2E9E6A]" />
            Away Queue ({awayStudents.length})
          </button>
        </div>

        {/* Bottom-Right Minimal Control Capsule + Hover Teacher Menu */}
        <div className="absolute bottom-[2.2%] right-[1.4%] z-30 flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-white/95 backdrop-blur border border-[#DDD7C9] shadow-lg">
            {/* Classroom Switcher */}
            <select
              aria-label="Switch classroom"
              value={classroom.id}
              onChange={(e) => onSelectClassroom(e.target.value)}
              className="text-xs font-bold text-[#1F2D27] bg-[#F5F3EC] border border-[#E2DDD0] rounded-xl px-2.5 py-1.5 focus:outline-none"
            >
              {data.classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.studentCount})
                </option>
              ))}
            </select>

            {/* Start / Pause Focus Timer */}
            <button
              type="button"
              onClick={handleToggleFocusTimer}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#22392F] text-white text-xs font-bold hover:bg-[#1B2E26] transition"
            >
              {state.timerStatus === "running" ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Focus
                </>
              )}
            </button>

            {/* Check In All */}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runSessionAction({ action: "checkin_all" }, "All enrolled students checked in")
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#E7F6EE] text-[#1D6B46] text-xs font-bold hover:bg-[#D4EEDF] transition"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Check In All ({arrivedCount}/{visibleStudents.length})
            </button>

            {/* Holiday Theme Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setHolidayMenuOpen((v) => !v);
                  setTeacherMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  isChristmas
                    ? "bg-[#FFF3E0] text-[#9A3A20] border-[#F0C89B]"
                    : "bg-[#F5F3EC] text-[#45544C] border-[#E2DDD0]"
                }`}
                data-holiday-picker="1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isChristmas ? "Christmas" : "Daily"}
                <ChevronDown className="w-3 h-3" />
              </button>

              {holidayMenuOpen && (
                <div className="absolute bottom-11 right-0 w-72 rounded-2xl bg-white border border-[#DED9CB] shadow-2xl p-3 text-left z-40 oc-fade-in">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] mb-2">
                    Holiday Skin Engine
                  </div>
                  <div className="grid grid-cols-3 gap-1 mb-3">
                    {(
                      [
                        { id: "christmas", label: "🎄 Demo" },
                        { id: "auto", label: "Auto" },
                        { id: "off", label: "Daily" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={async () => {
                          await patchState(
                            { holidayMode: opt.id },
                            opt.id === "christmas"
                              ? "Christmas sample skin enabled"
                              : opt.id === "auto"
                                ? "Auto holiday calendar enabled"
                                : "Switched to daily classroom theme",
                          );
                          setHolidayMenuOpen(false);
                        }}
                        className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                          data.institution.holidayMode === opt.id
                            ? "bg-[#22392F] text-white border-[#22392F]"
                            : "bg-[#F7F5EE] text-[#33433B] border-[#E4DFD3] hover:bg-[#EFECE2]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A877F] mb-1.5">
                    Included in OrbitClass Cloud (9 More Packs)
                  </div>
                  <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto mb-2">
                    {HOLIDAY_THEMES.filter((h) => !h.availableInCommunity).map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-[#F7F5EE] text-[11px] text-[#66756D]"
                      >
                        <span className="truncate">
                          {h.emoji} {h.name}
                        </span>
                        <Lock className="w-3 h-3 shrink-0 text-[#A79E8D]" />
                      </div>
                    ))}
                  </div>
                  <a
                    href={CLOUD_EARLY_ACCESS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-center py-1.5 rounded-xl bg-[#FFF4D6] text-[#7D5205] text-xs font-bold hover:bg-[#FEE8AE] transition"
                  >
                    Unlock All 10 Holiday Packs →
                  </a>
                </div>
              )}
            </div>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className="p-1.5 rounded-xl bg-[#F5F3EC] text-[#45544C] hover:bg-[#EAE6DA]"
              title={muted ? "Unmute alerts (M)" : "Mute alerts (M)"}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Fullscreen TV Kiosk Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-xl bg-[#F5F3EC] text-[#45544C] hover:bg-[#EAE6DA]"
              title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen TV mode (F)"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Shortcuts Cheatsheet */}
            <button
              type="button"
              onClick={() => setShortcutsOpen((v) => !v)}
              className="p-1.5 rounded-xl bg-[#F5F3EC] text-[#45544C] hover:bg-[#EAE6DA]"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            {/* Teacher Operations Hover/Click Menu */}
            <div
              className="relative"
              onMouseEnter={() => {
                setTeacherMenuOpen(true);
                setHolidayMenuOpen(false);
              }}
              onMouseLeave={() => setTeacherMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setTeacherMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F3EC] border border-[#E2DDD0] text-xs font-bold text-[#1E2A24] hover:bg-[#ECE8DC]"
              >
                Teacher Menu
                <ChevronDown className="w-3 h-3" />
              </button>
              {teacherMenuOpen && (
                <div className="absolute bottom-10 right-0 w-52 pt-2 z-40">
                  <div className="rounded-2xl bg-white border border-[#DED9CB] shadow-2xl p-1.5 flex flex-col gap-0.5 text-xs font-semibold text-[#23322B]">
                    <button
                      type="button"
                      onClick={onExitDisplay}
                      className="text-left px-3 py-2 rounded-xl hover:bg-[#F4F2EA]"
                    >
                      Teacher Console View
                    </button>
                    <Link
                      href="/students"
                      target="_blank"
                      className="px-3 py-2 rounded-xl hover:bg-[#F4F2EA]"
                    >
                      Students &amp; CSV Export ↗
                    </Link>
                    <Link
                      href="/schedule"
                      target="_blank"
                      className="px-3 py-2 rounded-xl hover:bg-[#F4F2EA]"
                    >
                      Weekly Schedule ↗
                    </Link>
                    <Link
                      href="/exams"
                      target="_blank"
                      className="px-3 py-2 rounded-xl hover:bg-[#F4F2EA]"
                    >
                      Weekly Quizzes ↗
                    </Link>
                    <Link
                      href="/settings"
                      target="_blank"
                      className="px-3 py-2 rounded-xl hover:bg-[#F4F2EA]"
                    >
                      Center Settings &amp; Staff ↗
                    </Link>
                    <div className="my-1 border-t border-[#ECE8DD]" />
                    <a
                      href={GITHUB_REPO_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl text-[11px] text-[#617068] hover:bg-[#F4F2EA]"
                    >
                      AGPL-3.0 Source Code ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Toast Banner */}
        {statusBanner && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1F342B] text-white text-xs font-semibold shadow-xl oc-fade-in">
            {statusBanner}
          </div>
        )}

        {/* Modal 1: Student Action & Points Shop Drawer */}
        {selectedStudent && (
          <div
            className="absolute inset-0 z-40 bg-black/30 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => setSelectedStudentId(null)}
          >
            <div
              className="w-full max-w-xl rounded-3xl bg-white border border-[#E2DDD0] shadow-2xl p-5 text-[#1E2A24] oc-fade-in max-h-[88vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EEEAE0]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#E7F5ED] text-[#1E6C47] text-xs font-bold">
                      Seat {selectedStudent.seatLabel}
                    </span>
                    <h3 className="text-lg font-extrabold">{selectedStudent.fullName}</h3>
                    <span className="text-xs text-[#64736B]">{selectedStudent.grade}</span>
                  </div>
                  <div className="text-xs text-[#5E6E66] mt-1">
                    Wallet: <strong className="text-[#1F2D27]">{selectedStudent.pointsBalance} pts</strong>{" "}
                    · Lifetime earned: {selectedStudent.totalPointsEarned} pts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStudentId(null)}
                  className="p-1.5 rounded-xl hover:bg-[#F3F1EA]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Attendance & Discipline Alert */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { key: "arrived", label: "Check In" },
                    { key: "departed", label: "Departed" },
                    { key: "absent", label: "Absent" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runSessionAction(
                        {
                          action: "attendance",
                          studentId: selectedStudent.studentId,
                          attendance: opt.key,
                        },
                        `Marked ${selectedStudent.displayName} as ${opt.label}`,
                      )
                    }
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      selectedStudent.attendance === opt.key
                        ? "bg-[#22392F] text-white border-[#22392F]"
                        : "bg-[#F7F5EE] text-[#35443C] border-[#E4DFD2] hover:bg-[#EDE9DE]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSendDisciplineWarning(selectedStudent)}
                  className="py-2 rounded-xl text-xs font-bold bg-[#FDECE9] text-[#B3392A] border border-[#F2C3BC] hover:bg-[#FADBD6] inline-flex items-center justify-center gap-1"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  3s Alert ({selectedStudent.warningCount})
                </button>
              </div>

              {/* 4 Task Lights Verification */}
              <div className="mt-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] mb-2">
                  4 Task Lights (All 4 Green = Session Complete)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TASK_KEYS.map((task) => {
                    const done = selectedStudent[task.key];
                    return (
                      <button
                        key={task.key}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runSessionAction({
                            action: "toggle_task",
                            studentId: selectedStudent.studentId,
                            taskKey: task.key,
                            value: !done,
                          })
                        }
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-between transition ${
                          done
                            ? "bg-[#2E9E6A] text-white border-[#2E9E6A]"
                            : "bg-white text-[#33433B] border-[#DCD7CA] hover:bg-[#F6F4ED]"
                        }`}
                      >
                        <span>{task.label}</span>
                        <span className="w-5 h-5 rounded-full bg-black/10 flex items-center justify-center">
                          {done ? <Check className="w-3.5 h-3.5" /> : task.short}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Away Queue Controls */}
              <div className="mt-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] mb-2">
                  Classroom Movement
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "none", label: "At Seat" },
                      { key: "recite", label: "Recite Corner" },
                      { key: "ask_teacher", label: "Ask Teacher" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runSessionAction({
                          action: "away",
                          studentId: selectedStudent.studentId,
                          awayMode: m.key,
                        })
                      }
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        selectedStudent.awayMode === m.key
                          ? "bg-[#22392F] text-white border-[#22392F]"
                          : "bg-[#F7F5EE] text-[#35443C] border-[#E4DFD2]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Award Points + Wallet Redemption Shop */}
              <div className="mt-5 pt-4 border-t border-[#EEEAE0]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#64736B]">
                    Points &amp; Companion Shop (Spend Wallet to Unlock)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[5, 10, 20].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runPointsAction(
                            {
                              action: "award",
                              studentId: selectedStudent.studentId,
                              delta,
                              reason: customReason || "Classroom reward",
                            },
                            `Awarded +${delta} pts to ${selectedStudent.displayName}`,
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#FFF4D6] border border-[#F0D284] text-[#784F05] text-xs font-extrabold hover:bg-[#FEE8AD]"
                      >
                        +{delta} pts
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom award form */}
                <div className="flex items-center gap-2 mb-4">
                  <input
                    type="number"
                    value={customPts}
                    onChange={(e) => setCustomPts(e.target.value)}
                    className="w-20 rounded-xl border border-[#DDD7C9] px-2.5 py-1.5 text-xs font-bold"
                    placeholder="Pts"
                  />
                  <input
                    type="text"
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    className="flex-1 rounded-xl border border-[#DDD7C9] px-3 py-1.5 text-xs"
                    placeholder="Reason (e.g. Completed homework cleanly)"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const delta = Number.parseInt(customPts, 10);
                      if (!delta || Number.isNaN(delta)) return;
                      runPointsAction(
                        {
                          action: "award",
                          studentId: selectedStudent.studentId,
                          delta,
                          reason: customReason || "Teacher adjustment",
                        },
                        `Updated ${selectedStudent.displayName} (${delta > 0 ? "+" : ""}${delta} pts)`,
                      );
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#22392F] text-white text-xs font-bold"
                  >
                    Apply
                  </button>
                </div>

                {/* Starter Companions (3 in Community) */}
                <div className="text-[11px] font-semibold text-[#5A6961] mb-1.5">
                  Starter Companions (3 included · 7 more in Cloud)
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {STARTER_SPECIES.map((sp) => {
                    const owned =
                      sp.costPoints === 0 ||
                      selectedStudent.unlocks.includes(`species:${sp.id}`);
                    const active = selectedStudent.species === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runPointsAction(
                            {
                              action: "buy_or_equip_species",
                              studentId: selectedStudent.studentId,
                              species: sp.id,
                            },
                            `${selectedStudent.displayName} switched to ${sp.name}`,
                          )
                        }
                        className={`p-2 rounded-xl border text-left transition ${
                          active
                            ? "border-[#2E9E6A] bg-[#E8F6EE]"
                            : "border-[#E3DFD4] bg-[#FAF8F3] hover:bg-[#F2EFE6]"
                        }`}
                      >
                        <div className="text-xs font-bold">{sp.name}</div>
                        <div className="text-[11px] text-[#64736B]">
                          {active ? "Active" : owned ? "Owned · Equip" : `${sp.costPoints} pts`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 5 Starter Accessories across 5 slots */}
                <div className="text-[11px] font-semibold text-[#5A6961] mb-1.5">
                  Accessories (5 starter slots)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                  {STARTER_ACCESSORIES.map((acc) => {
                    const owned = selectedStudent.unlocks.includes(`accessory:${acc.id}`);
                    const equipped = selectedStudent.equippedItems.includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runPointsAction(
                            {
                              action: "buy_or_toggle_accessory",
                              studentId: selectedStudent.studentId,
                              accessoryId: acc.id,
                            },
                            equipped
                              ? `Unequipped ${acc.name}`
                              : `Equipped ${acc.name}`,
                          )
                        }
                        className={`p-2 rounded-xl border text-left transition ${
                          equipped
                            ? "border-[#2E9E6A] bg-[#E8F6EE]"
                            : "border-[#E3DFD4] bg-[#FAF8F3] hover:bg-[#F2EFE6]"
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{acc.name}</div>
                        <div className="text-[10px] text-[#64736B]">
                          {equipped
                            ? "Equipped ✓"
                            : owned
                              ? "Owned · Wear"
                              : `${acc.costPoints} pts · ${acc.slot}`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Desk Tiers (Lv1-2 Community, Lv3-5 Cloud) */}
                <div className="text-[11px] font-semibold text-[#5A6961] mb-1.5">
                  Desk Upgrades (Lv1–2 Community · Lv3–5 Cloud)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {DESK_TIERS.map((tier) => {
                    const active = selectedStudent.deskLevel === tier.level;
                    const owned =
                      tier.costPoints === 0 ||
                      selectedStudent.unlocks.includes(`desk:desk_lv${tier.level}`);
                    if (tier.cloudOnly) {
                      return (
                        <a
                          key={tier.level}
                          href={CLOUD_EARLY_ACCESS_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl border border-dashed border-[#DDD6C6] bg-[#F8F6F0] text-left opacity-75 hover:opacity-100"
                        >
                          <div className="text-xs font-bold flex items-center justify-between">
                            <span>Lv{tier.level}</span>
                            <Lock className="w-3 h-3 text-[#9B8F7C]" />
                          </div>
                          <div className="text-[10px] text-[#7A877F] truncate">
                            {tier.name} (Cloud)
                          </div>
                        </a>
                      );
                    }
                    return (
                      <button
                        key={tier.level}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runPointsAction(
                            {
                              action: "buy_or_equip_desk",
                              studentId: selectedStudent.studentId,
                              deskLevel: tier.level,
                            },
                            `Switched to ${tier.name}`,
                          )
                        }
                        className={`p-2 rounded-xl border text-left ${
                          active
                            ? "border-[#2E9E6A] bg-[#E8F6EE]"
                            : "border-[#E3DFD4] bg-[#FAF8F3] hover:bg-[#F2EFE6]"
                        }`}
                      >
                        <div className="text-xs font-bold">
                          Lv{tier.level} · {tier.name.split(" ")[0]}
                        </div>
                        <div className="text-[10px] text-[#64736B]">
                          {active ? "Active" : owned ? "Owned · Equip" : `${tier.costPoints} pts`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal 2: Edit Blackboard Agenda */}
        {boardModalOpen && (
          <div
            className="absolute inset-0 z-40 bg-black/35 flex items-center justify-center p-4"
            onClick={() => setBoardModalOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-[#E2DDD0] oc-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold">Edit Classroom Blackboard</h3>
                <button type="button" onClick={() => setBoardModalOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#4C5C54] mb-1">
                    Session Headline
                  </label>
                  <input
                    value={headlineDraft}
                    onChange={(e) => setHeadlineDraft(e.target.value)}
                    className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4C5C54] mb-1">
                    Agenda Items (one per line, up to 4)
                  </label>
                  <textarea
                    rows={4}
                    value={itemsDraft}
                    onChange={(e) => setItemsDraft(e.target.value)}
                    className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBoardModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#F3F1EA] text-[#45544C]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveBlackboard}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#22392F] text-white"
                  >
                    Save Blackboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal 3: Focus Timer & Mode Controls */}
        {timerModalOpen && (
          <div
            className="absolute inset-0 z-40 bg-black/35 flex items-center justify-center p-4"
            onClick={() => setTimerModalOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-[#E2DDD0] oc-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#2E9E6A]" />
                  Focus Timer &amp; Mode
                </h3>
                <button type="button" onClick={() => setTimerModalOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {(
                  [
                    { id: "self_study", label: "Self-Study" },
                    { id: "focus", label: "Quiet Focus" },
                    { id: "dictation", label: "Dictation" },
                    { id: "break", label: "Short Break" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patchState({ mode: m.id })}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      state.mode === m.id
                        ? "bg-[#22392F] text-white border-[#22392F]"
                        : "bg-[#F7F5EE] text-[#35443C] border-[#E4DFD2]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] mb-2">
                Duration Presets
              </div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {TIMER_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      patchState(
                        {
                          timerStatus: "idle",
                          timerDurationSec: p.sec,
                          timerRemainingSec: p.sec,
                        },
                        `Timer set to ${p.label}`,
                      )
                    }
                    className="py-2 rounded-xl text-xs font-bold bg-[#F7F5EE] border border-[#E3DFD4] hover:bg-[#ECE8DD]"
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    patchState({
                      timerStatus: "idle",
                      timerRemainingSec: state.timerDurationSec,
                    })
                  }
                  className="py-2 rounded-xl text-xs font-bold bg-[#F7F5EE] border border-[#E3DFD4] inline-flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await handleToggleFocusTimer();
                  setTimerModalOpen(false);
                }}
                className="w-full py-2.5 rounded-xl bg-[#22392F] text-white text-xs font-bold"
              >
                {state.timerStatus === "running" ? "Pause Countdown" : "Start Countdown"}
              </button>
            </div>
          </div>
        )}

        {/* Modal 4: Away Queue (Grouped by Grade with One-Click Return to Seat) */}
        {awayModalOpen && (
          <div
            className="absolute inset-0 z-40 bg-black/35 flex items-center justify-center p-4"
            onClick={() => setAwayModalOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-[#E2DDD0] oc-fade-in max-h-[82vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-extrabold">Away Queue ({awayStudents.length})</h3>
                  <p className="text-xs text-[#64736B]">
                    Students currently at the Recite Corner or asking the teacher
                  </p>
                </div>
                <button type="button" onClick={() => setAwayModalOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              {awayStudents.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6B7A72]">
                  All checked-in students are currently at their seats.
                </div>
              ) : (
                <div className="space-y-3">
                  {Array.from(new Set(awayStudents.map((s) => s.grade))).map((grade) => (
                    <div key={grade}>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] mb-1.5">
                        {grade}
                      </div>
                      <div className="space-y-1.5">
                        {awayStudents
                          .filter((s) => s.grade === grade)
                          .map((stu) => (
                            <div
                              key={stu.studentId}
                              className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8F6F0] border border-[#E7E2D6]"
                            >
                              <div>
                                <div className="text-sm font-bold">{stu.displayName}</div>
                                <div className="text-[11px] text-[#64736B]">
                                  Seat {stu.seatLabel} ·{" "}
                                  {stu.awayMode === "recite" ? "Recite Corner" : "Asking Teacher"}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  runSessionAction(
                                    {
                                      action: "away",
                                      studentId: stu.studentId,
                                      awayMode: "none",
                                    },
                                    `${stu.displayName} returned to seat`,
                                  )
                                }
                                className="px-3 py-1.5 rounded-xl bg-[#2E9E6A] text-white text-xs font-bold hover:bg-[#268458]"
                              >
                                Done · Return to Seat
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {/* Modal 5: TV Kiosk Keyboard Shortcuts */}
        {shortcutsOpen && (
          <div
            className="absolute inset-0 z-40 bg-black/35 flex items-center justify-center p-4"
            onClick={() => setShortcutsOpen(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-[#E2DDD0] oc-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-[#2E9E6A]" />
                  Classroom TV Shortcuts
                </h3>
                <button type="button" onClick={() => setShortcutsOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  ["F", "Toggle fullscreen TV Kiosk mode"],
                  ["Space", "Start / pause Focus Countdown"],
                  ["H", "Cycle Holiday Skin (Christmas / Auto / Daily)"],
                  ["M", "Mute / unmute 3s chime & bells"],
                  ["?", "Toggle this shortcuts panel"],
                  ["Esc", "Close active modal"],
                ].map(([k, desc]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between py-1.5 border-b border-[#F1EDE3] last:border-none"
                  >
                    <span className="text-[#495850]">{desc}</span>
                    <kbd className="px-2 py-0.5 rounded-md bg-[#F4F2EA] border border-[#DDD7C9] font-mono font-bold text-[#22392F]">
                      {k}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

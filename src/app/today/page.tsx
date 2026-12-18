"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BellRing,
  Check,
  MonitorPlay,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/orbit/app-shell";
import { playDisciplineAlertChime } from "@/components/orbit/audio-chime";
import { LiveClassroomDisplay } from "@/components/orbit/live-classroom-display";
import { apiJson, type AuthUser, type TodayPayload } from "@/lib/client-api";
import { TASK_KEYS, resolveCommunityHoliday } from "@/lib/edition";

function TodayWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const displayMode = searchParams.get("mode") === "display";

  const [user, setUser] = useState<AuthUser | null>(null);
  const [classroomId, setClassroomId] = useState<string>("");
  const [data, setData] = useState<TodayPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(
    async (targetClassId?: string) => {
      const cid = targetClassId ?? classroomId;
      const query = cid ? `?classroomId=${encodeURIComponent(cid)}` : "";
      const payload = await apiJson<TodayPayload>(`/api/v1/today${query}`);
      setData(payload);
      if (!cid && payload.activeClassroom) {
        setClassroomId(payload.activeClassroom.id);
      }
    },
    [classroomId],
  );

  useEffect(() => {
    apiJson<{ user: AuthUser }>("/api/auth/me")
      .then((res) => {
        setUser(res.user);
        return loadData("");
      })
      .catch(() => router.replace("/"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // Live SSE sync across teacher tablets and classroom wall TV
  useEffect(() => {
    if (!user) return;
    const es = new EventSource("/api/v1/stream");
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as { type?: string };
        if (parsed.type === "refresh") {
          loadData().catch(() => {});
        }
      } catch {
        // Ignore heartbeat packets
      }
    };
    return () => es.close();
  }, [user, loadData]);

  async function handleSelectClassroom(id: string) {
    setClassroomId(id);
    try {
      await loadData(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to switch classroom.");
    }
  }

  async function quickAction(payload: Record<string, unknown>) {
    if (!data?.activeClassroom) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/session", {
        method: "POST",
        body: JSON.stringify({
          classroomId: data.activeClassroom.id,
          serviceDate: data.serviceDate,
          ...payload,
        }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function quickAward(studentId: string, delta: number) {
    setBusy(true);
    try {
      await apiJson("/api/v1/points", {
        method: "POST",
        body: JSON.stringify({
          action: "award",
          studentId,
          delta,
          reason: "Teacher console reward",
        }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reward failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!user || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F0EFEA] text-sm font-semibold text-[#5A6961]">
        Loading OrbitClass classroom...
      </div>
    );
  }

  if (displayMode) {
    return (
      <LiveClassroomDisplay
        data={data}
        user={user}
        onRefresh={() => loadData()}
        onSelectClassroom={handleSelectClassroom}
        onExitDisplay={() => router.push("/today")}
      />
    );
  }

  const holiday = resolveCommunityHoliday(data.serviceDate, data.institution.holidayMode);
  const arrivedCount = data.students.filter((s) => s.attendance === "arrived").length;
  const completedCount = data.students.filter((s) => s.allTasksDone).length;

  return (
    <AppShell
      user={user}
      title={data.activeClassroom?.name || "Study Hall"}
      subtitle={`${data.serviceDateLabel} · ${data.activeClassroom?.room ?? ""} · Timezone: ${data.institution.timezone}`}
      actions={
        <>
          <select
            value={data.activeClassroom?.id || ""}
            onChange={(e) => handleSelectClassroom(e.target.value)}
            className="rounded-xl bg-white border border-[#DDD7C9] px-3 py-2 text-xs font-bold"
          >
            {data.classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.studentCount})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => quickAction({ action: "checkin_all" })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E7F6EE] text-[#1C6B46] text-xs font-bold border border-[#BFE4CE] hover:bg-[#D5EEDF]"
          >
            <UserCheck className="w-4 h-4" />
            Check In All
          </button>
          <button
            type="button"
            onClick={() => router.push("/today?mode=display")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22392F] text-white text-xs font-bold hover:bg-[#192B23] shadow-sm"
          >
            <MonitorPlay className="w-4 h-4 text-[#F3CD5B]" />
            Launch 16:9 Live Display
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl bg-[#FDECE9] border border-[#F2C3BC] px-4 py-2.5 text-xs font-semibold text-[#A93426]">
          {error}
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E3DFD4] p-4">
          <div className="text-xs font-semibold text-[#64736B]">Checked In</div>
          <div className="text-2xl font-extrabold mt-1 oc-tabular">
            {arrivedCount} <span className="text-sm font-medium text-[#7D8C84]">/ {data.students.length}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E3DFD4] p-4">
          <div className="text-xs font-semibold text-[#64736B]">All 4 Lights Complete</div>
          <div className="text-2xl font-extrabold mt-1 text-[#2E9E6A] oc-tabular">
            {completedCount}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E3DFD4] p-4">
          <div className="text-xs font-semibold text-[#64736B]">Active Holiday Skin</div>
          <div className="text-base font-extrabold mt-1.5 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#D9952B]" />
            {holiday ? `${holiday.emoji} ${holiday.name} Demo` : "Daily Classroom"}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E3DFD4] p-4">
          <div className="text-xs font-semibold text-[#64736B]">Display Privacy Mode</div>
          <div className="text-base font-extrabold mt-1.5">
            {data.institution.maskNamesOnDisplay ? "Masked (First + Initial)" : "Full Names"}
          </div>
        </div>
      </div>

      {/* Fast Teacher Verification Roster */}
      <div className="rounded-2xl bg-white border border-[#E3DFD4] shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#ECE8DD] flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Today&apos;s Student Check-In &amp; 4-Light Roster</h2>
          <span className="text-xs text-[#64736B]">Updates sync live to the classroom wall TV</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5EE] text-[#5B6B63] border-b border-[#E7E3D7]">
              <tr>
                <th className="py-2.5 px-4 font-bold">Seat</th>
                <th className="py-2.5 px-4 font-bold">Student</th>
                <th className="py-2.5 px-4 font-bold">Status</th>
                <th className="py-2.5 px-4 font-bold">4 Task Lights</th>
                <th className="py-2.5 px-4 font-bold">Wallet</th>
                <th className="py-2.5 px-4 font-bold text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE2]">
              {data.students.map((stu) => (
                <tr key={stu.studentId} className="hover:bg-[#FAF9F4]">
                  <td className="py-3 px-4 font-bold text-[#22392F]">{stu.seatLabel}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#1E2A24]">{stu.fullName}</div>
                    <div className="text-[11px] text-[#6B7A72]">
                      Display: {stu.displayName} · {stu.grade}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        quickAction({
                          action: "attendance",
                          studentId: stu.studentId,
                          attendance: stu.attendance === "arrived" ? "departed" : "arrived",
                        })
                      }
                      className={`px-2.5 py-1 rounded-full font-bold text-[11px] border ${
                        stu.attendance === "arrived"
                          ? "bg-[#E7F6EE] text-[#1D6B46] border-[#BBE2CC]"
                          : "bg-[#F5F3EC] text-[#5B6B63] border-[#DDD7C9]"
                      }`}
                    >
                      {stu.attendance === "arrived"
                        ? "Present"
                        : stu.attendance === "departed"
                          ? "Departed"
                          : "Check In"}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      {TASK_KEYS.map((task) => {
                        const done = stu[task.key];
                        return (
                          <button
                            key={task.key}
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              quickAction({
                                action: "toggle_task",
                                studentId: stu.studentId,
                                taskKey: task.key,
                                value: !done,
                              })
                            }
                            className={`px-2 py-1 rounded-lg font-bold border inline-flex items-center gap-1 ${
                              done
                                ? "bg-[#2E9E6A] text-white border-[#2E9E6A]"
                                : "bg-white text-[#5B6B63] border-[#D7D2C5] hover:bg-[#F5F3EC]"
                            }`}
                          >
                            {done && <Check className="w-3 h-3" />}
                            {task.label}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-bold oc-tabular">{stu.pointsBalance} pts</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => quickAward(stu.studentId, 10)}
                        className="px-2.5 py-1 rounded-lg bg-[#FFF4D6] text-[#7D5205] border border-[#F0D284] font-bold hover:bg-[#FEE8AE]"
                      >
                        +10 pts
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          playDisciplineAlertChime();
                          quickAction({ action: "warn", studentId: stu.studentId });
                        }}
                        className="p-1.5 rounded-lg bg-[#FDECE9] text-[#B3392A] border border-[#F2C3BC] hover:bg-[#FADBD6]"
                        title="Send 3-second attention chime"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

export default function TodayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F0EFEA] text-sm text-[#5A6961]">
          Loading study hall...
        </div>
      }
    >
      <TodayWorkspaceInner />
    </Suspense>
  );
}

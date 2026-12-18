"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/orbit/app-shell";
import { apiJson, type AuthUser } from "@/lib/client-api";

const DAYS = [
  { id: 1, label: "Monday" },
  { id: 2, label: "Tuesday" },
  { id: 3, label: "Wednesday" },
  { id: 4, label: "Thursday" },
  { id: 5, label: "Friday" },
  { id: 6, label: "Saturday" },
  { id: 7, label: "Sunday" },
] as const;

type ScheduleResponse = {
  classrooms: Array<{ id: string; name: string }>;
  activeClassroomId: string;
  slots: Array<{
    id: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    title: string;
    subject: string;
    notes: string;
  }>;
};

export default function SchedulePage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<ScheduleResponse | null>(null);
  const [classroomId, setClassroomId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState("15:30");
  const [endTime, setEndTime] = useState("16:15");
  const [title, setTitle] = useState("");
  const [subject] = useState("Study Hall");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (cid?: string) => {
    const id = cid ?? classroomId;
    const query = id ? `?classroomId=${encodeURIComponent(id)}` : "";
    const res = await apiJson<ScheduleResponse>(`/api/v1/schedule${query}`);
    setData(res);
    if (!id && res.activeClassroomId) setClassroomId(res.activeClassroomId);
  }, [classroomId]);

  useEffect(() => {
    apiJson<{ user: AuthUser }>("/api/auth/me")
      .then((res) => {
        setUser(res.user);
        return load("");
      })
      .catch(() => router.replace("/"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !classroomId) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/schedule", {
        method: "POST",
        body: JSON.stringify({
          classroomId,
          dayOfWeek,
          startTime,
          endTime,
          title: title.trim(),
          subject: subject.trim() || "Study Hall",
        }),
      });
      setTitle("");
      await load(classroomId);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    try {
      await apiJson("/api/v1/schedule", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      await load(classroomId);
    } finally {
      setBusy(false);
    }
  }

  if (!user || !data) return null;

  return (
    <AppShell
      user={user}
      title="Weekly Study Schedule"
      subtitle="Define recurring time blocks that automatically populate your classroom blackboard each day."
      actions={
        <select
          value={classroomId}
          onChange={(e) => {
            setClassroomId(e.target.value);
            load(e.target.value);
          }}
          className="rounded-xl bg-white border border-[#DDD7C9] px-3 py-2 text-xs font-bold"
        >
          {data.classrooms.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      }
    >
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-white border border-[#E3DFD4] p-4 mb-6 grid sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Day</label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(Number(e.target.value))}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs bg-white"
          >
            {DAYS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Start</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">End</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Session Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Math Homework & Vocabulary Check"
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="py-2 px-4 rounded-xl bg-[#22392F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Block
        </button>
      </form>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const items = data.slots.filter((s) => s.dayOfWeek === day.id);
          return (
            <div key={day.id} className="rounded-2xl bg-white border border-[#E3DFD4] p-4 shadow-sm">
              <div className="text-sm font-extrabold text-[#22392F] pb-2 border-b border-[#EFECE2]">
                {day.label}
              </div>
              {items.length === 0 ? (
                <div className="py-5 text-xs text-[#8A9790]">No sessions scheduled</div>
              ) : (
                <div className="mt-3 space-y-2">
                  {items.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#F8F6F0] border border-[#EAE5D8]"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-[#2E9E6A] oc-tabular">
                          {slot.startTime} – {slot.endTime} · {slot.subject}
                        </div>
                        <div className="text-xs font-bold text-[#1E2A24] mt-0.5">{slot.title}</div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(slot.id)}
                        className="p-1 rounded-lg text-[#9D4032] hover:bg-[#FDECE9]"
                        title="Remove slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}

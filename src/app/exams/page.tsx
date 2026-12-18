"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save } from "lucide-react";
import { AppShell } from "@/components/orbit/app-shell";
import { apiJson, type AuthUser } from "@/lib/client-api";

type QuizzesResponse = {
  classrooms: Array<{ id: string; name: string }>;
  activeClassroomId: string;
  students: Array<{
    id: string;
    fullName: string;
    displayName: string;
    grade: string;
    seatLabel: string;
  }>;
  quizzes: Array<{
    id: string;
    title: string;
    subject: string;
    quizDate: string;
    maxScore: number;
    scores: Array<{ studentId: string; score: number | null; note: string }>;
  }>;
};

export default function ExamsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<QuizzesResponse | null>(null);
  const [classroomId, setClassroomId] = useState("");
  const [selectedQuizId, setSelectedQuizId] = useState("");

  // Create quiz draft
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState("Math");
  const [newMaxScore, setNewMaxScore] = useState("100");

  // Edit active quiz maxScore & student scores
  const [editMaxScore, setEditMaxScore] = useState("100");
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hydrateQuizDrafts = useCallback(
    (quiz: QuizzesResponse["quizzes"][number] | null | undefined) => {
      if (!quiz) return;
      setEditMaxScore(String(quiz.maxScore));
      const sMap: Record<string, string> = {};
      const nMap: Record<string, string> = {};
      for (const row of quiz.scores) {
        sMap[row.studentId] = row.score === null ? "" : String(row.score);
        nMap[row.studentId] = row.note || "";
      }
      setScoreDrafts(sMap);
      setNoteDrafts(nMap);
    },
    [],
  );

  const load = useCallback(
    async (cid?: string, preferQuizId?: string) => {
      const id = cid ?? classroomId;
      const query = id ? `?classroomId=${encodeURIComponent(id)}` : "";
      const res = await apiJson<QuizzesResponse>(`/api/v1/quizzes${query}`);
      setData(res);
      if (!id && res.activeClassroomId) setClassroomId(res.activeClassroomId);
      const nextQuiz =
        res.quizzes.find((q) => q.id === (preferQuizId ?? selectedQuizId)) ??
        res.quizzes[0] ??
        null;
      setSelectedQuizId(nextQuiz?.id ?? "");
      hydrateQuizDrafts(nextQuiz);
    },
    [classroomId, selectedQuizId, hydrateQuizDrafts],
  );

  useEffect(() => {
    apiJson<{ user: AuthUser }>("/api/auth/me")
      .then((res) => {
        setUser(res.user);
        return load("");
      })
      .catch(() => router.replace("/"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const activeQuiz = useMemo(
    () => data?.quizzes.find((q) => q.id === selectedQuizId) ?? null,
    [data, selectedQuizId],
  );

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !classroomId) return;
    setBusy(true);
    try {
      const created = await apiJson<{ id: string }>("/api/v1/quizzes", {
        method: "POST",
        body: JSON.stringify({
          classroomId,
          title: newTitle.trim(),
          subject: newSubject.trim() || "Math",
          maxScore: Number.parseInt(newMaxScore, 10) || 100,
        }),
      });
      setNewTitle("");
      setNotice("Weekly quiz created.");
      await load(classroomId, created.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateMaxScore() {
    if (!activeQuiz) return;
    const parsed = Number.parseInt(editMaxScore, 10);
    if (!parsed || parsed < 1) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/quizzes", {
        method: "PATCH",
        body: JSON.stringify({
          action: "update_meta",
          quizId: activeQuiz.id,
          maxScore: parsed,
        }),
      });
      setNotice(`Updated max score to ${parsed}.`);
      await load(classroomId);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveScores() {
    if (!activeQuiz || !data) return;
    setBusy(true);
    setNotice(null);
    try {
      const scores = data.students.map((stu) => {
        const raw = (scoreDrafts[stu.id] ?? "").trim();
        return {
          studentId: stu.id,
          score: raw === "" ? null : Number(raw),
          note: noteDrafts[stu.id] ?? "",
        };
      });
      await apiJson("/api/v1/quizzes", {
        method: "PATCH",
        body: JSON.stringify({
          action: "save_scores",
          quizId: activeQuiz.id,
          scores,
        }),
      });
      setNotice("Scores saved.");
      await load(classroomId);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to save scores.");
    } finally {
      setBusy(false);
    }
  }

  if (!user || !data) return null;

  return (
    <AppShell
      user={user}
      title="Weekly Quizzes & Scores"
      subtitle="Create assessments, adjust max scores anytime, and batch-enter class results."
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
      {notice && (
        <div className="mb-4 rounded-xl bg-[#E7F6EE] border border-[#BBE2CC] px-4 py-2.5 text-xs font-semibold text-[#1D6B46]">
          {notice}
        </div>
      )}

      {/* New Quiz Form */}
      <form
        onSubmit={handleCreateQuiz}
        className="rounded-2xl bg-white border border-[#E3DFD4] p-4 mb-6 grid sm:grid-cols-5 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Quiz Title</label>
          <input
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Week 15 Geometry Checkpoint"
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Subject</label>
          <input
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Max Score</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={newMaxScore}
            onChange={(e) => setNewMaxScore(e.target.value)}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="py-2 px-4 rounded-xl bg-[#22392F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          New Quiz
        </button>
      </form>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Quiz List */}
        <div className="lg:col-span-4 space-y-2">
          {data.quizzes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setSelectedQuizId(q.id);
                hydrateQuizDrafts(q);
              }}
              className={`w-full text-left p-3.5 rounded-2xl border transition ${
                q.id === selectedQuizId
                  ? "bg-[#22392F] text-white border-[#22392F]"
                  : "bg-white text-[#1E2A24] border-[#E3DFD4] hover:bg-[#F7F5EE]"
              }`}
            >
              <div className="text-xs font-extrabold">{q.title}</div>
              <div
                className={`text-[11px] mt-1 ${
                  q.id === selectedQuizId ? "text-[#C5D8CD]" : "text-[#64736B]"
                }`}
              >
                {q.subject} · {q.quizDate} · Max {q.maxScore} pts
              </div>
            </button>
          ))}
        </div>

        {/* Active Quiz Score Entry */}
        <div className="lg:col-span-8">
          {activeQuiz ? (
            <div className="rounded-2xl bg-white border border-[#E3DFD4] overflow-hidden shadow-sm">
              <div className="p-4 border-b border-[#ECE8DD] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold">{activeQuiz.title}</div>
                  <div className="text-xs text-[#64736B]">
                    {activeQuiz.subject} · {activeQuiz.quizDate}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-[#4A5A52]">Max Score:</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={editMaxScore}
                    onChange={(e) => setEditMaxScore(e.target.value)}
                    className="w-20 rounded-lg border border-[#DDD7C9] px-2 py-1 text-xs font-bold"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUpdateMaxScore}
                    className="px-2.5 py-1 rounded-lg bg-[#F3F1EA] border border-[#DDD7C9] text-xs font-bold hover:bg-[#E7E3D7]"
                  >
                    Update Max
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveScores}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#22392F] text-white text-xs font-bold"
                  >
                    <Save className="w-3.5 h-3.5 text-[#F3CD5B]" />
                    Save All Scores
                  </button>
                </div>
              </div>

              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5EE] text-[#5B6B63] border-b border-[#E7E3D7]">
                  <tr>
                    <th className="py-2.5 px-4 font-bold">Seat</th>
                    <th className="py-2.5 px-4 font-bold">Student</th>
                    <th className="py-2.5 px-4 font-bold w-32">
                      Score (/{activeQuiz.maxScore})
                    </th>
                    <th className="py-2.5 px-4 font-bold">Teacher Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE2]">
                  {data.students.map((stu) => (
                    <tr key={stu.id}>
                      <td className="py-2.5 px-4 font-bold text-[#22392F]">{stu.seatLabel}</td>
                      <td className="py-2.5 px-4 font-semibold">{stu.fullName}</td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={activeQuiz.maxScore}
                          value={scoreDrafts[stu.id] ?? ""}
                          onChange={(e) =>
                            setScoreDrafts((prev) => ({ ...prev, [stu.id]: e.target.value }))
                          }
                          placeholder="—"
                          className="w-24 rounded-lg border border-[#DDD7C9] px-2.5 py-1 text-xs font-bold oc-tabular"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={noteDrafts[stu.id] ?? ""}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [stu.id]: e.target.value }))
                          }
                          placeholder="Optional note"
                          className="w-full rounded-lg border border-[#DDD7C9] px-2.5 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-[#E3DFD4] p-10 text-center text-sm text-[#64736B]">
              Create your first quiz above to start recording scores.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

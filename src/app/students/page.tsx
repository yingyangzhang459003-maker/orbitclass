"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import { AppShell } from "@/components/orbit/app-shell";
import { apiJson, type AuthUser } from "@/lib/client-api";

type StudentRow = {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  notes: string;
  pointsBalance: number;
  totalPointsEarned: number;
  species: string;
  deskLevel: number;
  hideOnDisplay: boolean;
  enrollments: Array<{ classroomId: string; classroomName: string; seatLabel: string }>;
};

type StudentsResponse = {
  classrooms: Array<{ id: string; name: string }>;
  students: StudentRow[];
};

export default function StudentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<StudentsResponse | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [grade, setGrade] = useState("Grade 6");
  const [classroomId, setClassroomId] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiJson<StudentsResponse>("/api/v1/students");
    setData(res);
    if (!classroomId && res.classrooms[0]) setClassroomId(res.classrooms[0].id);
  }, [classroomId]);

  useEffect(() => {
    apiJson<{ user: AuthUser }>("/api/auth/me")
      .then((res) => {
        setUser(res.user);
        return load();
      })
      .catch(() => router.replace("/"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim()) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/students", {
        method: "POST",
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          grade: grade.trim() || "Grade 6",
          classroomId: classroomId || undefined,
        }),
      });
      setFirstName("");
      setLastName("");
      setNotice("Student added to roster.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function handleBulkImport() {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    setBusy(true);
    try {
      const students = lines.map((line) => {
        const parts = line.split(/[,\t]+|\s+/);
        return {
          firstName: parts[0] || line,
          lastName: parts.slice(1).join(" "),
          grade: grade.trim() || "Grade 6",
        };
      });
      const res = await apiJson<{ created: number }>("/api/v1/students", {
        method: "POST",
        body: JSON.stringify({
          classroomId: classroomId || undefined,
          students,
        }),
      });
      setBulkText("");
      setShowBulk(false);
      setNotice(`Imported ${res.created} student(s).`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function toggleHide(stu: StudentRow) {
    setBusy(true);
    try {
      await apiJson(`/api/v1/students/${stu.id}`, {
        method: "PATCH",
        body: JSON.stringify({ hideOnDisplay: !stu.hideOnDisplay }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function handleHardDelete(stu: StudentRow) {
    const ok = window.confirm(
      `Permanently delete ${stu.firstName} ${stu.lastName} and erase all check-in logs, points history, and quiz scores? This cannot be undone.`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      await apiJson(`/api/v1/students/${stu.id}`, { method: "DELETE" });
      setNotice(`Permanently erased ${stu.firstName} ${stu.lastName}.`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!user || !data) return null;

  return (
    <AppShell
      user={user}
      title="Students & Privacy Controls"
      subtitle="Manage student roster, bulk-paste names, export CSV data, or permanently delete a student record."
      actions={
        <>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDD7C9] text-xs font-bold hover:bg-[#F5F3EC]"
          >
            <Upload className="w-3.5 h-3.5" />
            Bulk Paste Names
          </button>
          {user.role === "admin" && (
            <button
              type="button"
              onClick={() => {
                window.location.href = "/api/v1/students/export";
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22392F] text-white text-xs font-bold hover:bg-[#192B23]"
            >
              <Download className="w-3.5 h-3.5 text-[#F3CD5B]" />
              Export Roster CSV
            </button>
          )}
        </>
      }
    >
      {notice && (
        <div className="mb-4 rounded-xl bg-[#E7F6EE] border border-[#BBE2CC] px-4 py-2.5 text-xs font-semibold text-[#1D6B46]">
          {notice}
        </div>
      )}

      {/* Quick Add Form */}
      <form
        onSubmit={handleAddSingle}
        className="rounded-2xl bg-white border border-[#E3DFD4] p-4 mb-5 grid sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">First Name</label>
          <input
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="e.g. Clara"
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Last Name</label>
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="e.g. Chen"
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Grade</label>
          <input
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#4A5A52] mb-1">Classroom</label>
          <select
            value={classroomId}
            onChange={(e) => setClassroomId(e.target.value)}
            className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs bg-white"
          >
            {data.classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="py-2 px-4 rounded-xl bg-[#22392F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Student
        </button>
      </form>

      {showBulk && (
        <div className="rounded-2xl bg-white border border-[#E3DFD4] p-4 mb-5 space-y-3">
          <div className="text-xs font-bold">
            Paste one student per line (First Last) to enroll into the selected classroom
          </div>
          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={"Maya Lin\nDaniel Ortiz\nNora Evans"}
            className="w-full rounded-xl border border-[#DDD7C9] p-3 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulk(false)}
              className="px-3 py-1.5 rounded-xl bg-[#F3F1EA] text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleBulkImport}
              className="px-4 py-1.5 rounded-xl bg-[#22392F] text-white text-xs font-bold"
            >
              Import Students
            </button>
          </div>
        </div>
      )}

      {/* Roster Table */}
      <div className="rounded-2xl bg-white border border-[#E3DFD4] overflow-hidden shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F5EE] text-[#5B6B63] border-b border-[#E7E3D7]">
            <tr>
              <th className="py-2.5 px-4 font-bold">Student</th>
              <th className="py-2.5 px-4 font-bold">Grade</th>
              <th className="py-2.5 px-4 font-bold">Classrooms &amp; Seat</th>
              <th className="py-2.5 px-4 font-bold">Companion &amp; Points</th>
              <th className="py-2.5 px-4 font-bold text-right">Privacy &amp; Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE2]">
            {data.students.map((stu) => (
              <tr key={stu.id} className="hover:bg-[#FAF9F4]">
                <td className="py-3 px-4 font-bold">
                  {stu.firstName} {stu.lastName}
                </td>
                <td className="py-3 px-4 text-[#5A6961]">{stu.grade}</td>
                <td className="py-3 px-4">
                  {stu.enrollments.map((e) => (
                    <span
                      key={e.classroomId}
                      className="inline-block mr-1.5 px-2 py-0.5 rounded-md bg-[#F3F1EA] text-[11px] font-semibold"
                    >
                      {e.classroomName} · {e.seatLabel}
                    </span>
                  ))}
                </td>
                <td className="py-3 px-4 text-[#5A6961]">
                  <span className="capitalize font-semibold text-[#1E2A24]">{stu.species}</span> ·{" "}
                  Desk Lv{stu.deskLevel} ·{" "}
                  <strong className="oc-tabular">{stu.pointsBalance} pts</strong>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => toggleHide(stu)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold ${
                        stu.hideOnDisplay
                          ? "bg-[#FFF4D6] text-[#7D5205] border-[#F0D284]"
                          : "bg-white text-[#4A5A52] border-[#DDD7C9]"
                      }`}
                    >
                      {stu.hideOnDisplay ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Hidden
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Visible
                        </>
                      )}
                    </button>
                    {user.role === "admin" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleHardDelete(stu)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDECE9] text-[#B3392A] border border-[#F2C3BC] font-semibold hover:bg-[#FADBD6]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hard Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

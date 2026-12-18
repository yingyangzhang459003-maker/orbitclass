"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Plus, Save, Shield, Sparkles } from "lucide-react";
import { AppShell } from "@/components/orbit/app-shell";
import { apiJson, type AuthUser } from "@/lib/client-api";
import { CLOUD_EARLY_ACCESS_URL, HOLIDAY_THEMES } from "@/lib/edition";

type SettingsResponse = {
  currentUser: { id: string; email: string; name: string; role: "admin" | "teacher" };
  institution: AuthUser["institution"];
  timezones: string[];
  users: Array<{
    id: string;
    email: string;
    name: string;
    role: string;
    active: boolean;
    mustChangePassword: boolean;
  }>;
  classrooms: Array<{
    id: string;
    name: string;
    room: string;
    timeRange: string;
    gradeBand: string;
    studentCount: number;
  }>;
};

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<SettingsResponse | null>(null);

  const [instName, setInstName] = useState("");
  const [timezone, setTimezone] = useState("America/New_York");
  const [maskNames, setMaskNames] = useState(true);
  const [holidayMode, setHolidayMode] = useState("christmas");

  // New classroom draft
  const [className, setClassName] = useState("");
  const [classRoom, setClassRoom] = useState("Room 103");
  const classTime = "15:30 - 18:00";

  // New staff draft
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<"teacher" | "admin">("teacher");
  const [staffPassword, setStaffPassword] = useState("");

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [me, res] = await Promise.all([
      apiJson<{ user: AuthUser }>("/api/auth/me"),
      apiJson<SettingsResponse>("/api/v1/settings"),
    ]);
    setUser(me.user);
    setData(res);
    setInstName(res.institution.name);
    setTimezone(res.institution.timezone);
    setMaskNames(res.institution.maskNamesOnDisplay);
    setHolidayMode(res.institution.holidayMode);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiJson<{ user: AuthUser }>("/api/auth/me"),
      apiJson<SettingsResponse>("/api/v1/settings"),
    ])
      .then(([me, res]) => {
        if (!active) return;
        setUser(me.user);
        setData(res);
        setInstName(res.institution.name);
        setTimezone(res.institution.timezone);
        setMaskNames(res.institution.maskNamesOnDisplay);
        setHolidayMode(res.institution.holidayMode);
      })
      .catch(() => {
        if (active) router.replace("/");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function saveInstitution(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiJson("/api/v1/settings", {
        method: "PATCH",
        body: JSON.stringify({
          action: "update_institution",
          name: instName,
          timezone,
          maskNamesOnDisplay: maskNames,
          holidayMode,
        }),
      });
      setNotice("Center settings saved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function addClassroom(e: React.FormEvent) {
    e.preventDefault();
    if (!className.trim()) return;
    setBusy(true);
    try {
      await apiJson("/api/v1/settings", {
        method: "PATCH",
        body: JSON.stringify({
          action: "create_classroom",
          name: className.trim(),
          room: classRoom.trim(),
          timeRange: classTime.trim(),
        }),
      });
      setClassName("");
      setNotice("Classroom created.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiJson("/api/v1/settings", {
        method: "PATCH",
        body: JSON.stringify({
          action: "create_user",
          name: staffName.trim(),
          email: staffEmail.trim(),
          role: staffRole,
          password: staffPassword,
        }),
      });
      setStaffName("");
      setStaffEmail("");
      setStaffPassword("");
      setNotice("Staff account created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleUser(userId: string, active: boolean) {
    setBusy(true);
    try {
      await apiJson("/api/v1/settings", {
        method: "PATCH",
        body: JSON.stringify({ action: "toggle_user", userId, active }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!user || !data) return null;

  return (
    <AppShell
      user={user}
      title="Center Settings & Staff"
      subtitle="Configure timezone, classroom display privacy, holiday skin mode, rooms, and teacher accounts."
    >
      {notice && (
        <div className="mb-4 rounded-xl bg-[#E7F6EE] border border-[#BBE2CC] px-4 py-2.5 text-xs font-semibold text-[#1D6B46]">
          {notice}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl bg-[#FDECE9] border border-[#F2C3BC] px-4 py-2.5 text-xs font-semibold text-[#A93426]">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Center Preferences */}
        <form
          onSubmit={saveInstitution}
          className="lg:col-span-7 rounded-2xl bg-white border border-[#E3DFD4] p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Shield className="w-4 h-4 text-[#2E9E6A]" />
            Center Profile, Timezone &amp; Privacy
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#4A5A52] mb-1">Center Name</label>
              <input
                required
                value={instName}
                onChange={(e) => setInstName(e.target.value)}
                className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A5A52] mb-1">IANA Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs bg-white"
              >
                {data.timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A5A52] mb-1">
              Holiday Skin Engine (Community Edition includes Christmas Demo)
            </label>
            <select
              value={holidayMode}
              onChange={(e) => setHolidayMode(e.target.value)}
              className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs bg-white"
            >
              <option value="christmas">🎄 Christmas Sample Theme (Always On for Demo)</option>
              <option value="auto">Auto by Center Date (Christmas active Dec 20–26)</option>
              <option value="off">Daily Classroom Theme Only</option>
            </select>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8F6F0] border border-[#EAE5D8] cursor-pointer">
            <input
              type="checkbox"
              checked={maskNames}
              onChange={(e) => setMaskNames(e.target.checked)}
              className="mt-0.5"
            />
            <div>
              <div className="text-xs font-bold">
                Mask student last names on live TV display (First + Initial, e.g. Emma C.)
              </div>
              <div className="text-[11px] text-[#64736B]">
                Recommended for FERPA/COPPA/GDPR-aware classrooms where visitors or cameras can view the display.
              </div>
            </div>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22392F] text-white text-xs font-bold"
          >
            <Save className="w-3.5 h-3.5 text-[#F3CD5B]" />
            Save Center Settings
          </button>
        </form>

        {/* OrbitClass Cloud Edition Comparison Card */}
        <div className="lg:col-span-5 rounded-2xl bg-[#22392F] text-[#F4F6F0] p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-[#F3CD5B] mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              OrbitClass Cloud Edition
            </div>
            <h3 className="text-base font-extrabold">
              Want Zero-Maintenance Cloud Hosting + All 10 Holiday Packs?
            </h3>
            <p className="text-xs text-[#C8D8CE] mt-2 leading-relaxed">
              Community Edition gives you the full self-hosted classroom engine forever. Upgrade to
              OrbitClass Cloud when you want managed backups, parent reports, multi-campus analytics,
              and our full 340-asset hand-illustrated catalog.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-1.5 text-[11px]">
              {HOLIDAY_THEMES.filter((h) => !h.availableInCommunity).map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between px-2 py-1 rounded-lg bg-white/10"
                >
                  <span>
                    {h.emoji} {h.name}
                  </span>
                  <Lock className="w-3 h-3 text-[#F3CD5B]/70" />
                </div>
              ))}
            </div>
          </div>
          <a
            href={CLOUD_EARLY_ACCESS_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-5 block text-center py-2.5 rounded-xl bg-[#F3CD5B] text-[#1D2E26] text-xs font-extrabold hover:bg-[#F7DA7F] transition"
          >
            Join Cloud Early Access ($29/mo · $249/school yr) →
          </a>
        </div>

        {/* Classrooms */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E3DFD4] p-5 shadow-sm">
          <h3 className="text-sm font-extrabold mb-3">Classrooms ({data.classrooms.length})</h3>
          <div className="space-y-2 mb-4">
            {data.classrooms.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8F6F0] border border-[#EAE5D8] text-xs"
              >
                <div>
                  <div className="font-bold">{c.name}</div>
                  <div className="text-[11px] text-[#64736B]">
                    {c.room} · {c.timeRange}
                  </div>
                </div>
                <span className="font-bold text-[#2E9E6A]">{c.studentCount} students</span>
              </div>
            ))}
          </div>
          <form onSubmit={addClassroom} className="grid sm:grid-cols-3 gap-2">
            <input
              required
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="New classroom name"
              className="rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
            />
            <input
              value={classRoom}
              onChange={(e) => setClassRoom(e.target.value)}
              placeholder="Room"
              className="rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="py-2 px-3 rounded-xl bg-[#22392F] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Room
            </button>
          </form>
        </div>

        {/* Staff Accounts */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E3DFD4] p-5 shadow-sm">
          <h3 className="text-sm font-extrabold mb-3">Staff Accounts ({data.users.length})</h3>
          <div className="space-y-2 mb-4">
            {data.users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8F6F0] border border-[#EAE5D8] text-xs"
              >
                <div>
                  <div className="font-bold">
                    {u.name}{" "}
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#E6ECE8] text-[#22392F]">
                      {u.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64736B]">{u.email}</div>
                </div>
                {user.role === "admin" && u.id !== user.userId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleUser(u.id, !u.active)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      u.active
                        ? "bg-white text-[#9D4032] border-[#E7C6C0]"
                        : "bg-[#E7F6EE] text-[#1D6B46] border-[#BBE2CC]"
                    }`}
                  >
                    {u.active ? "Disable" : "Re-enable"}
                  </button>
                )}
              </div>
            ))}
          </div>

          {user.role === "admin" && (
            <form onSubmit={addStaff} className="grid sm:grid-cols-2 gap-2">
              <input
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Teacher name"
                className="rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
              />
              <input
                required
                type="email"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="teacher@yourcenter.org"
                className="rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
              />
              <input
                required
                type="password"
                minLength={8}
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                placeholder="Temporary password (8+ chars)"
                className="rounded-xl border border-[#DDD7C9] px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as "teacher" | "admin")}
                  className="rounded-xl border border-[#DDD7C9] px-2 py-2 text-xs bg-white"
                >
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#22392F] text-white text-xs font-bold"
                >
                  Add Staff
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/orbit/app-shell";
import { apiJson, type AuthUser } from "@/lib/client-api";

export default function PasswordPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiJson<{ user: AuthUser }>("/api/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => router.replace("/"));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await apiJson("/api/auth/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMessage("Password updated. All other sessions have been signed out.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      const me = await apiJson<{ user: AuthUser }>("/api/auth/me");
      setUser(me.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <AppShell
      user={user}
      title="Change Password"
      subtitle="Update your account password (minimum 8 characters)."
    >
      <div className="max-w-md rounded-2xl bg-white border border-[#E3DFD4] p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#3E4E46] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#3E4E46] mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#3E4E46] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DDD7C9] px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-[#FDECE9] text-[#A93426] px-3 py-2 text-xs font-semibold">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-xl bg-[#E7F6EE] text-[#1D6B46] px-3 py-2 text-xs font-semibold">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-[#22392F] text-white text-sm font-bold hover:bg-[#192B23]"
          >
            {saving ? "Updating..." : "Save New Password"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}

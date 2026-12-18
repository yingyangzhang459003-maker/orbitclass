"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, MonitorPlay, ShieldCheck, Sparkles } from "lucide-react";
import { apiJson } from "@/lib/client-api";
import { CLOUD_EARLY_ACCESS_URL, GITHUB_REPO_URL } from "@/lib/edition";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@demo.orbitclass.local");
  const [password, setPassword] = useState("orbitclass-admin-2026");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me?optional=1", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) router.replace("/today?mode=display");
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiJson("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.replace("/today?mode=display");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F0EFEA] text-[#1E2A24] flex flex-col">
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid md:grid-cols-12 rounded-3xl overflow-hidden shadow-xl border border-[#E2DDD0] bg-white">
          {/* Left Hero Brand Column */}
          <div className="md:col-span-6 bg-[#22392F] text-[#F5F6F0] p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#F3CD5B] mb-6">
                <Sparkles className="w-3.5 h-3.5" />
                OrbitClass Community Edition · AGPL-3.0
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
                The Live Classroom OS for After-School Study Halls
              </h1>
              <p className="text-sm text-[#C8D8CE] mt-3 leading-relaxed">
                Replace noisy spreadsheets and silent whiteboards with a live 16:9 study display,
                4-light homework verification, focus timers, point wallets, and seasonal skins.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-[#E1ECE5]">
                <li className="flex items-center gap-2">
                  <MonitorPlay className="w-4 h-4 text-[#F3CD5B] shrink-0" />
                  PixiJS 8 animated seating chart (5×4 fixed desks + away queues)
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#7FD1B0] shrink-0" />
                  Privacy-ready display masking, CSV export &amp; hard-delete built in
                </li>
                <li className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#F3CD5B] shrink-0" />
                  Zero hardcoded secrets · Self-host in 2 minutes with Docker
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-[#BDD0C4]">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-white"
              >
                GitHub Source
              </a>
              <a
                href={CLOUD_EARLY_ACCESS_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[#F3CD5B] hover:underline font-semibold"
              >
                Explore Cloud Edition (10 Holidays + Parent Portal) →
              </a>
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="md:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
            <h2 className="text-xl font-extrabold tracking-tight">Teacher &amp; Admin Sign In</h2>
            <p className="text-xs text-[#5E6D65] mt-1">
              Sign in to launch the classroom display or manage today&apos;s session.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D4C44] mb-1">Email</label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C6] bg-[#FAF9F5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#22392F]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3D4C44] mb-1">Password</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C6] bg-[#FAF9F5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#22392F]"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-[#FDECE9] border border-[#F2C3BC] px-3.5 py-2 text-xs font-semibold text-[#A93426]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#22392F] hover:bg-[#192B23] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Enter Classroom"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 rounded-2xl bg-[#F7F5EE] border border-[#E5E0D4] p-3.5 text-xs space-y-2">
              <div className="font-bold text-[#3D4C44]">Seeded Demo Accounts</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail("admin@demo.orbitclass.local");
                    setPassword("orbitclass-admin-2026");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#DDD7C9] text-[11px] font-semibold hover:bg-[#EFECE3]"
                >
                  Fill Center Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("teacher@demo.orbitclass.local");
                    setPassword("orbitclass-teacher-2026");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#DDD7C9] text-[11px] font-semibold hover:bg-[#EFECE3]"
                >
                  Fill Classroom Teacher
                </button>
              </div>
              <p className="text-[11px] text-[#6B7A72]">
                Change seeded passwords under Settings or Password after your first local login.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

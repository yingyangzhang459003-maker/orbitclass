<div align="center">

# OrbitClass

### The Self-Hosted Classroom OS for Tutoring Centers & After-School Study Halls

**No subscriptions to save your classroom layout. No school-district web filter blocks. No student data harvesting or parent upsell pop-ups.**

Turn any classroom TV or projector into a calm, animated 16:9 study-hall operating system — with a PixiJS 8 seating chart, 4-light homework checkoffs, focus timers, point wallets, privacy-masked display names, and a 6-slot holiday skin engine.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-22392F.svg)](./LICENSE)
[![Release v1.2.0](https://img.shields.io/badge/Release-v1.2.0-2E9E6A.svg)](https://github.com/yingyangzhang459003-maker/orbitclass/releases)
[![Docker Compose](https://img.shields.io/badge/Docker_Compose-Single_Container-2496ED.svg)](./docker-compose.yml)
[![Play Live Sandbox](https://img.shields.io/badge/▶_Play_60s_Interactive_Sandbox-No_Install-F3CD5B.svg?labelColor=22392F)](https://yingyangzhang459003-maker.github.io/orbitclass/#sandbox)

<br />

<a href="https://yingyangzhang459003-maker.github.io/orbitclass/#sandbox">
  <img src="./docs/media/ph-hero-demo.gif" alt="OrbitClass Christmas Live Classroom Display Demo" width="900" />
</a>

<br />

**[🎮 Play 60-Second Interactive Sandbox (Zero Install)](https://yingyangzhang459003-maker.github.io/orbitclass/#sandbox)** · [Quick Start (Docker)](#quick-start-with-docker) · [Compare Alternatives](#how-orbitclass-compares) · [Self-Hosting &amp; Kiosk Guide](./SELF_HOSTING.md) · [Changelog](./CHANGELOG.md) · [Discussions](https://github.com/yingyangzhang459003-maker/orbitclass/discussions)

*⭐ If OrbitClass helps your classroom or tutoring center, starring the repo helps other teachers and self-hosters discover it.*

</div>

---

## Why We Built OrbitClass

Talk to teachers or after-school tutoring directors and you hear the same three frustrations over and over:

1. **Web whiteboard tools** (like Classroomscreen) lock saving your daily layouts behind a subscription — or get blocked outright by school district IT filters.
2. **Gamified behavior apps** (like ClassDojo) push parent Plus upsell prompts and require cloud-hosted student accounts — a recurring friction point for privacy-conscious schools and independent tutoring centers.
3. **Tutoring business suites** (like TutorBird or Teachworks) are built for invoicing and calendars at the front desk — inside the actual study room, teachers still shout reminders and track homework on paper.

**OrbitClass runs 100% locally on your own hardware** (laptop, Mac mini, Raspberry Pi, or $99 mini-PC) on the classroom TV while teachers check off tasks from any tablet on your LAN:

- **Live 5×4 Fixed Seating Stage (PixiJS 8 WebGL, 30 fps capped)** — Each student gets an animated study companion at their own desk, plus real-time movement to the **Recite / Reading Corner** or **Teacher Podium**.
- **4-Light Homework Checkoff (`D · R · H · P`)** — Track **Dictation / Spelling**, **Recitation / Reading Check**, **Homework**, and **Practice Drills** at a glance. All 4 green lights earn a gold completion star on the desk nameplate.
- **TV Kiosk Controls, Blackboard & Focus Timers** — 15/25/35/45-minute focus presets with 1-minute and finish bells, editable chalkboard agenda, side-docked Dictation Board (auto-folds leaderboard), and built-in TV keyboard shortcuts (`F` fullscreen, `Space` timer, `H` holiday skin, `M` mute, `?` help).
- **3-Second Attention Chime** — Hall monitors or teachers can trigger a clear 3-second Web Audio chime and seat pulse for distracted students even when they are not looking at the screen.
- **Wallet-Based Point Economy & Star Leaderboard** — Teachers award points (`+5/+10/+20` or custom) into an immutable ledger; students spend their balance to unlock companions, accessories, and desk upgrades (atomic SQLite anti-overdraft transactions).
- **6-Slot Holiday Skin Engine (Christmas Sample Included)** — Automatically decorates 6 classroom zones (top pine garlands with twinkling lights, podium hot cocoa, blackboard chalk art, water cooler swapped for a twinkling Christmas tree & gifts, lounge snowman, teacher Santa hat, plus subtle shivering animations).
- **Privacy-First Classroom Defaults** — Wall TV masks student last names (`Emma C.`) out of the box, supports per-student display opt-out, exports CSV with formula-injection protection, and provides admin-only cascading **Hard Delete** to permanently erase student records.

---

## How OrbitClass Compares

| Dimension | **OrbitClass Community** | **Classroomscreen** | **ClassDojo** | **TutorBird / Teachworks** |
| :--- | :---: | :---: | :---: | :---: |
| **Core Focus** | Live classroom TV OS + study workflow | Browser whiteboard widgets | Behavior points + parent feed | Front-desk billing & scheduling |
| **Save Unlimited Layouts & Rosters** | ✅ Free forever (local SQLite) | ❌ Paid Pro ([~$36/yr](https://www.classroomscreen.com/pricing)) | ✅ Cloud account | ✅ Paid subscription |
| **Runs Offline / Immune to IT Web Filters** | ✅ 100% self-hosted on LAN | ❌ Cloud website | ❌ Cloud app | ❌ Cloud SaaS |
| **Zero Student Tracking / Zero Parent Upsell** | ✅ Local DB, zero telemetry | ⚠️ Cloud hosted | ❌ Frequent Plus prompts | ✅ No ads, paid SaaS |
| **TV Display Name Masking + Hard Delete** | ✅ Built-in default (`Emma C.`) | ❌ Manual | ❌ Cloud profile | N/A (not a classroom TV) |
| **Cost** | **$0 forever (AGPL-3.0)** | Free limited / [$36/yr Pro](https://www.classroomscreen.com/pricing) | Free + Plus upsells | Paid SaaS (per-tutor / volume tiers) |

*Classroomscreen Pro pricing verified from [classroomscreen.com/pricing](https://www.classroomscreen.com/pricing) (Dec 2026). OrbitClass pairs cleanly alongside front-desk billing tools like TutorBird or Teachworks — they handle invoices and scheduling, OrbitClass runs the study room.*

---

## Quick Start with Docker

Single container with embedded SQLite (`WAL` mode) — **no external PostgreSQL/Redis server required**:

```bash
git clone https://github.com/yingyangzhang459003-maker/orbitclass.git
cd orbitclass
docker compose up -d
```

Open **`http://localhost:3000`** in your browser.

On first launch, OrbitClass automatically:
1. Generates a unique cryptographically random 32-byte session secret inside the persistent `/data` volume (`0600` permissions, zero hardcoded secrets).
2. Initializes the SQLite database (`WAL` mode) and seeds a sample English learning center (**Maple Grove Learning Center**) with 15 students and the **Christmas sample theme** active.

### Default Local Demo Credentials

| Role | Email | Default Password |
| :--- | :--- | :--- |
| **Center Admin** | `admin@demo.orbitclass.local` | `orbitclass-admin-2026` |
| **Classroom Teacher** | `teacher@demo.orbitclass.local` | `orbitclass-teacher-2026` |

> **Security notice:** Both seeded accounts display a reminder banner to change passwords before exposing OrbitClass on a network. Override seed passwords via `ORBITCLASS_SEED_ADMIN_PASSWORD` and `ORBITCLASS_SEED_TEACHER_PASSWORD` in `.env` (see [`.env.example`](./.env.example)).
>
> **Deploying to a classroom TV or LAN?** See **[`SELF_HOSTING.md`](./SELF_HOSTING.md)** for Windows/Raspberry Pi auto-boot Kiosk scripts, Caddy HTTPS templates, and zero-downtime SQLite `.backup` cron jobs.

### Run Locally Without Docker (Node.js 20+)

```bash
npm install
npx prisma generate
npm run db:seed
npm run dev
```

---

## Screenshots

| Christmas Sample Skin (6-Slot Live Display) | Daily Classroom Mode |
| :---: | :---: |
| ![Christmas Display](./docs/media/screen-christmas.png) | ![Daily Classroom](./docs/media/screen-daily.png) |

| Teacher Study Hall Console | Students & Privacy Controls (Admin-Only CSV & Hard Delete) |
| :---: | :---: |
| ![Teacher Console](./docs/media/screen-console.png) | ![Students Privacy](./docs/media/screen-students.png) |

---

## Community Edition vs OrbitClass Cloud

Our Open-Core rule is simple: **everything you need inside the classroom is free and open-source forever; managed cloud hosting, parent portals, multi-campus analytics, and our full 340-asset seasonal art studio fund ongoing development.**

| Capability | Community Edition (Self-Hosted, Free) | OrbitClass Cloud ($29/mo or $249/school yr) |
| :--- | :---: | :---: |
| **Live 16:9 Seating Display (PixiJS 8, 5×4 seats)** | ✅ Full engine + TV Kiosk shortcuts | ✅ Full engine |
| **Attendance, 4-Light Tracking, Focus Timers & Blackboard** | ✅ Included | ✅ Included |
| **Dictation Board, Away Queue, 3s Attention Chime** | ✅ Included | ✅ Included |
| **Points Wallet, Ledger, Redemption Engine & Leaderboard** | ✅ Included | ✅ Included |
| **Weekly Schedule & Weekly Quiz Score Entry** | ✅ Included | ✅ Included |
| **Privacy Controls (Name Masking, Admin CSV Export, Hard Delete)** | ✅ Included | ✅ Included + Signed DPA & Audit Export |
| **Study Companions (Animated Rigs)** | 3 starters (`Cat`, `Pony`, `Monkey`) | **10+ species** incl. seasonal mythic editions |
| **Accessories & Desk Upgrades** | 5 starter accessories · Desks Lv1–2 | **20+ items** · Desks Lv1–5 · Teacher Owl Wardrobe |
| **6-Slot Holiday Skin Engine** | Engine + **Christmas** sample theme | **All 10 auto-switching holiday packs** |
| **Parent Portal & Daily Homework Reports** | ❌ | ✅ Magic-link parent cards, quiz trends & AI weekly summaries |
| **Multi-Campus Director Dashboard & Managed Backups** | ❌ (Single center, self-managed) | ✅ Zero-ops hosting, auto-updates & daily encrypted backups |

### Preview: OrbitClass Cloud 10-Holiday Art Studio

<img src="./docs/media/cloud-holidays-preview.jpg" alt="OrbitClass Cloud 10 Holiday Themes Preview" width="900" />

- **Try it now without installing:** [Play the 60-Second Interactive Sandbox](https://yingyangzhang459003-maker.github.io/orbitclass/#sandbox)
- **Want OrbitClass Cloud ($29/mo or $249/school year) or the $39 Self-Host Setup Kit?**
  - [Request Early Access](https://github.com/yingyangzhang459003-maker/orbitclass/issues/new?template=cloud-early-access.yml) · [Join GitHub Discussions](https://github.com/yingyangzhang459003-maker/orbitclass/discussions)

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router, `output: "standalone"`) + React 19 + TypeScript + Tailwind CSS 4
- **Stage Renderer:** PixiJS 8 (WebGL 2D skeletal animation, 30 fps capped, incremental diffing per seat, automatic SVG/PNG fallback)
- **Database:** SQLite via Prisma 7 + `better-sqlite3` (`WAL` mode, zero external database server required)
- **Realtime Sync:** Built-in Server-Sent Events (`/api/v1/stream`) pushing live updates across teacher tablets and wall TVs
- **Auth & Security:** `bcryptjs` (12 rounds), HMAC-SHA256 signed `HttpOnly` cookies with runtime-generated secrets, `sessionVersion` revocation, strict `admin` RBAC on CSV export & hard delete

---

## Licensing, Assets & Trademarks

- **Source Code:** Licensed under **GNU AGPL-3.0-only** — see [`LICENSE`](./LICENSE).
- **Starter Artwork (`public/assets/classroom/`):** Governed by [`ASSETS_LICENSE.md`](./ASSETS_LICENSE.md) (usable inside your OrbitClass instance; standalone extraction/resale prohibited).
- **Trademarks & Contributions:** Governed by [`TRADEMARK.md`](./TRADEMARK.md), [`CLA.md`](./CLA.md), [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`CHANGELOG.md`](./CHANGELOG.md), and [`SECURITY.md`](./SECURITY.md).

---

## Community & Acknowledgements

- Looking to contribute? Browse our [`good first issue`](https://github.com/yingyangzhang459003-maker/orbitclass/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) tasks or share your classroom setup in [GitHub Discussions](https://github.com/yingyangzhang459003-maker/orbitclass/discussions).
- Thanks to the self-hosting and open-source developer community — including [LINUX DO](https://linux.do/) — for early feedback and testing.

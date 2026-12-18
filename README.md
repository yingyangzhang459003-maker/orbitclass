<div align="center">

# OrbitClass

### The Open-Source Classroom OS for Tutoring Centers & After-School Study Halls

**Turn any classroom TV or projector into a calm, live study-hall operating system** — with a PixiJS 8 animated seating chart, 4-light homework verification, focus timers, point wallets, privacy-first display masking, and a 6-slot holiday skin engine.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-22392F.svg)](./LICENSE)
[![Docker Ready](https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED.svg)](./Dockerfile)
[![Live Showcase](https://img.shields.io/badge/Live_Showcase-GitHub_Pages-F3CD5B.svg?labelColor=22392F)](https://yingyangzhang459003-maker.github.io/orbitclass/)
[![Cloud Early Access](https://img.shields.io/badge/OrbitClass_Cloud-Early_Access-D95D4C.svg)](https://github.com/yingyangzhang459003-maker/orbitclass/issues/new?template=cloud-early-access.yml)

<br />

<img src="./docs/media/orbitclass-christmas-demo.gif" alt="OrbitClass Christmas Live Classroom Display Demo" width="900" />

<br />

[Live Showcase &amp; Comparison](https://yingyangzhang459003-maker.github.io/orbitclass/) · [Quick Start (2 min)](#quick-start-with-docker-2-minutes) · [Community vs Cloud](#community-edition-vs-orbitclass-cloud) · [Join Discussions](https://github.com/yingyangzhang459003-maker/orbitclass/discussions)

</div>

---

## Why OrbitClass?

Most software for after-school centers is built like an accounting spreadsheet — invoicing and attendance tables that sit hidden on a front-desk PC. **Inside the study room, teachers still shout reminders, scribble on dry-erase boards, and chase missing homework.**

OrbitClass runs **in front of the class on a 16:9 wall TV** while teachers tap updates from any tablet or laptop:

- **Live 5×4 Fixed Seating Stage (PixiJS 8 WebGL, 30 fps capped)** — Students see their animated study companion at their own desk, plus real-time movement to the **Recite Corner** or **Teacher Podium** when checking off work.
- **4-Light Homework Verification (`D · R · H · P`)** — Track **Dictation**, **Recitation**, **Homework**, and **Practice** at a glance. All 4 green lights award a gold completion star on the desk nameplate.
- **Built-In Blackboard, Dictation Mini-Board & Focus Timers** — 15/25/35/45-minute focus presets with 1-minute and finish chimes, editable chalkboard agenda, and a side-docked Dictation Board that automatically folds the leaderboard so desks are never covered.
- **3-Second Discipline Attention Chime** — Hall monitors or teachers can trigger a clear 3-second Web Audio alert and seat highlight for distracted students even when they are not looking at the screen.
- **Wallet-Based Point Economy & Star Leaderboard** — Teachers award points (`+5/+10/+20` or custom) with an immutable ledger; students spend their balance to unlock companions, accessories, and desk upgrades (atomic anti-overdraft transactions).
- **6-Slot Holiday Skin Engine (Christmas Sample Included)** — Automatically swaps classroom decor across 6 zones (top garlands with twinkling lights, podium hot cocoa, blackboard chalk art, water-cooler replaced by a twinkling Christmas tree & gifts, lounge snowman, teacher Santa hat, plus subtle cold-shiver animations).
- **Privacy-First Classroom Defaults** — One-click display name masking (`Emma C.` instead of full names on wall TVs), per-student display opt-out, CSV roster export (with spreadsheet formula neutralization), and permanent hard-delete for student records.

---

## Quick Start with Docker (2 Minutes)

```bash
git clone https://github.com/yingyangzhang459003-maker/orbitclass.git
cd orbitclass
docker compose up -d
```

Open **`http://localhost:3000`** in your browser.

On first launch, OrbitClass automatically:
1. Generates a unique cryptographically random 32-byte session secret inside the persistent `/data` volume (zero hardcoded secrets).
2. Initializes the SQLite database (`WAL` mode) and seeds a sample English learning center (**Maple Grove Learning Center**) with 15 students and the **Christmas sample theme** enabled.

### Default Local Demo Credentials

| Role | Email | Default Password |
| :--- | :--- | :--- |
| **Center Admin** | `admin@demo.orbitclass.local` | `orbitclass-admin-2026` |
| **Classroom Teacher** | `teacher@demo.orbitclass.local` | `orbitclass-teacher-2026` |

> **Security notice:** Both seeded accounts display a banner prompting you to change passwords before exposing OrbitClass on a network. You can also override seed passwords via `ORBITCLASS_SEED_ADMIN_PASSWORD` and `ORBITCLASS_SEED_TEACHER_PASSWORD` in `.env` (see [`.env.example`](./.env.example)).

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

| Teacher Study Hall Console | Students & Privacy Controls (CSV Export + Hard Delete) |
| :---: | :---: |
| ![Teacher Console](./docs/media/screen-console.png) | ![Students Privacy](./docs/media/screen-students.png) |

---

## Community Edition vs OrbitClass Cloud

Our Open-Core philosophy is simple: **everything you need inside the classroom is free and open-source forever; cloud hosting, parent portals, multi-campus analytics, and our full 340-asset art studio fund ongoing development.**

| Capability | Community Edition (Self-Hosted, Free) | OrbitClass Cloud ($29/mo or $249/school yr) |
| :--- | :---: | :---: |
| **Live 16:9 Seating Display (PixiJS 8, 5×4 seats)** | ✅ Full engine | ✅ Full engine |
| **Attendance, 4-Light Tracking, Focus Timers & Blackboard** | ✅ Included | ✅ Included |
| **Dictation Board, Away Queue, 3s Discipline Chime** | ✅ Included | ✅ Included |
| **Points Wallet, Ledger, Redemption Engine & Leaderboard** | ✅ Included | ✅ Included |
| **Weekly Schedule & Weekly Quiz Score Entry** | ✅ Included | ✅ Included |
| **Privacy Controls (Name Masking, CSV Export, Hard Delete)** | ✅ Included | ✅ Included + Signed DPA & Audit Export |
| **Study Companions (Animated Rigs)** | 3 starters (`Cat`, `Pony`, `Monkey`) | **10+ species** incl. seasonal mythic editions |
| **Accessories & Desk Upgrades** | 5 starter accessories · Desks Lv1–2 | **20+ items** · Desks Lv1–5 · Teacher Owl Wardrobe |
| **6-Slot Holiday Skin Engine** | Engine + **Christmas** sample theme | **All 10 auto-switching holiday packs** (New Year, Lunar New Year, Easter, Earth Day, Mother's Day, Children's Day, Teachers' Day, Halloween, Thanksgiving, Christmas) |
| **Parent Portal & Daily Homework Reports** | ❌ | ✅ Magic-link parent cards, quiz trends & AI weekly summaries |
| **Multi-Campus Director Dashboard & Managed Backups** | ❌ (Single center, self-managed) | ✅ Zero-ops hosting, auto-updates & daily encrypted backups |

### Preview: OrbitClass Cloud 10-Holiday Asset Studio

<img src="./docs/media/cloud-holidays-preview.jpg" alt="OrbitClass Cloud 10 Holiday Themes Preview" width="900" />

- **Interested in OrbitClass Cloud ($29/mo or $249/school year) or the $39 Self-Host Setup Kit?**
  - [Request Early Access via GitHub Issue](https://github.com/yingyangzhang459003-maker/orbitclass/issues/new?template=cloud-early-access.yml)
  - [Join Community Q&A in GitHub Discussions](https://github.com/yingyangzhang459003-maker/orbitclass/discussions)

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router, `output: "standalone"`) + React 19 + TypeScript + Tailwind CSS 4
- **Stage Renderer:** PixiJS 8 (WebGL 2D skeletal animation, 30 fps capped, incremental diffing per seat, automatic SVG/PNG fallback)
- **Database:** SQLite via Prisma 7 + `better-sqlite3` (WAL mode, zero external database server required)
- **Realtime Sync:** Built-in Server-Sent Events (`/api/v1/stream`) pushing live updates across teacher tablets and wall TVs
- **Auth & Security:** `bcryptjs` (12 rounds), HMAC-SHA256 signed `HttpOnly` cookies with runtime-generated secrets, server-side `sessionVersion` revocation, per-institution scoping on every query

---

## Licensing, Assets & Trademarks

- **Source Code:** Licensed under **GNU AGPL-3.0-only** — see [`LICENSE`](./LICENSE). If you run a modified network version, AGPL-3.0 Section 13 requires offering the modified source code to your users.
- **Starter Artwork (`public/assets/classroom/`):** Governed by [`ASSETS_LICENSE.md`](./ASSETS_LICENSE.md). You may use the bundled starter artwork inside your OrbitClass installation, but standalone extraction, resale, or redistribution outside OrbitClass is not permitted.
- **Trademarks:** **OrbitClass** name and logos are governed by [`TRADEMARK.md`](./TRADEMARK.md).
- **Contributions:** Pull requests are welcome! Contributors agree to [`CLA.md`](./CLA.md) so we can keep Community Edition open while sustaining Cloud Edition. See [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`SECURITY.md`](./SECURITY.md).

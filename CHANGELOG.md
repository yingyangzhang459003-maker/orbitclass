# Changelog

All notable changes to **OrbitClass Community Edition** are documented in this file.

## [1.2.0] - 2026-12-21

### Added
- **60-Second Sandbox Conversion Bar & Deploy Modal (`docs/index.html`)**: Added a non-intrusive bottom bar inside the zero-install browser sandbox with a one-click **Deploy Your Own (Docker)** modal (`<dialog>` with copyable commands and quick links to `SELF_HOSTING.md` and Issues) plus a direct **Star on GitHub** CTA.
- **GitHub Discovery & SEO**: Added `Classroomscreen` & `ClassDojo` self-hosted alternative keywords across repository metadata, 20 GitHub Topics, and GitHub Pages title/description tags.
- **`CHANGELOG.md`** and initial `good first issue` community contribution tracks.

### Changed
- **Honest Docker & Competitor Fact-Checking (`README.md` & `docs/index.html`)**: Updated Docker badge to reflect single-container Docker Compose builds accurately (pre-built `ghcr.io` workflow template remains in `scripts/ci-and-docker.workflow.yml`), added direct verification link for Classroomscreen Pro pricing (`classroomscreen.com/pricing`), and removed unverified third-party pricing ranges and claims.
- Added community acknowledgements section in `README.md`.

## [1.1.0] - 2026-12-18

### Added
- **Zero-Install 60-Second Interactive Browser Sandbox** (`docs/index.html`) with live `D·R·H·P` and K-12 `R·M·L·E` light toggles, focus timer, point wallet, scarf/desk redemption, privacy name masking, 3-second Web Audio attention chime, and toggleable Christmas 6-slot skin.
- **TV Kiosk Keyboard Shortcuts** (`F` fullscreen, `Space` focus timer, `H` holiday skin cycle, `M` mute, `?` shortcut help overlay).
- **`SELF_HOSTING.md`** covering Windows/Linux/Raspberry Pi Kiosk auto-boot scripts, Caddy HTTPS reverse-proxy templates, and zero-downtime SQLite `.backup` cron jobs.
- Open Graph social preview card (`docs/media/og-cover.png`), animated hero demo (`docs/media/ph-hero-demo.gif`), and competitor comparison table.

## [1.0.0] - 2026-12-18

### Added
- Initial public open-source release under **GNU AGPL-3.0-only**.
- Live 16:9 5×4 seating display powered by PixiJS 8 WebGL (capped at 30 fps) with real-time Server-Sent Events (`/api/v1/stream`) teacher-tablet sync.
- 4-light homework tracking, focus timers, dictation mini-board, away/recite queue, 3-second Web Audio chime, immutable wallet ledger, and Star leaderboard.
- 6-slot Holiday Skin Engine with complete Christmas sample theme included.
- Privacy-first defaults: masked wall TV names (`Emma C.`), per-student display opt-out, admin-only CSV export with formula-injection protection, and admin-only cascading Hard Delete.

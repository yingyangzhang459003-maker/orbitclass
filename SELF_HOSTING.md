# Self-Hosting OrbitClass in Real Classrooms

This guide covers running **OrbitClass Community Edition** reliably on a classroom laptop, Mac mini, Raspberry Pi (ARM64), or $99 mini-PC — including **local-network HTTPS**, **full-screen classroom TV kiosk mode**, and **zero-downtime SQLite backups**.

> **Why teachers self-host OrbitClass:** Unlike browser SaaS screens that require recurring subscriptions to save layouts or get blocked by school district web filters, OrbitClass runs 100% on your own hardware inside your local network with **zero external tracking or cloud dependencies**.

---

## 1. Quick Deployment (Docker Compose — x86_64 & ARM64)

```bash
git clone https://github.com/yingyangzhang459003-maker/orbitclass.git
cd orbitclass
cp .env.example .env
# Edit .env to set your center's IANA timezone (e.g. America/Chicago, Europe/London, Australia/Sydney)
docker compose up -d
```

Verify health:

```bash
curl -fsS http://127.0.0.1:3000/api/health
# {"ok":true,"app":"orbitclass","edition":"community"}
```

All persistent data lives inside the Docker volume mounted at `/data`:
- `/data/orbitclass.db` — SQLite database (`WAL` mode)
- `/data/.orbitclass-secret` — Auto-generated 32-byte signing key (`0600` permissions)

---

## 2. Classroom TV Kiosk Mode (Auto-Boot Full-Screen, No Sleep)

OrbitClass's Live Display (`/today?mode=display`) is built for 16:9 classroom TVs and projectors, with built-in keyboard shortcuts:

| Shortcut | Action |
| :--- | :--- |
| **`F`** | Toggle full-screen TV mode |
| **`Space`** | Start / Pause the Focus Countdown timer |
| **`H`** | Cycle Holiday Skin (`Christmas Demo` → `Auto` → `Daily`) |
| **`M`** | Mute / Unmute 3-second attention chime & timer bells |
| **`?`** | Toggle keyboard shortcuts overlay |

### Windows Mini-PC Auto-Launch (Microsoft Edge Kiosk)

Create a shortcut in `shell:startup` (`Win + R` → `shell:startup`) pointing to:

```bat
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --kiosk http://localhost:3000/today?mode=display --edge-kiosk-type=fullscreen --no-first-run
```

Disable screen sleep during teaching hours:
```powershell
powercfg /change monitor-timeout-ac 0
powercfg /change standby-timeout-ac 0
```

### Linux / Raspberry Pi Kiosk Auto-Launch (Chromium)

```bash
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --autoplay-policy=no-user-gesture-required \
  http://localhost:3000/today?mode=display
```

---

## 3. LAN & Domain HTTPS with Caddy (Recommended)

When teachers connect from iPads or laptops on your center Wi-Fi, running behind HTTPS lets browsers enforce `Secure` session cookies and clean audio playback.

### Example `Caddyfile` (Public Domain with Automatic Let's Encrypt)

```caddyfile
study.yourlearningcenter.org {
    reverse_proxy 127.0.0.1:3000 {
        flush_interval -1
    }
}
```

### Example `Caddyfile` (Classroom LAN Only with Internal TLS)

```caddyfile
orbitclass.local {
    tls internal
    reverse_proxy 127.0.0.1:3000 {
        flush_interval -1
    }
}
```

> **Note:** `flush_interval -1` ensures Server-Sent Events (`/api/v1/stream`) push instant updates from teacher tablets to the wall TV without proxy buffering.

Set `SESSION_COOKIE_SECURE=true` in `.env` whenever serving exclusively over HTTPS.

---

## 4. Zero-Downtime Automated SQLite Backups

Because OrbitClass runs SQLite in `WAL` mode, **never copy `orbitclass.db` with `cp` while the container is writing**. Use SQLite's online `.backup` command or a safe snapshot cron job:

```bash
#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR="/var/backups/orbitclass"
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"

# Safe hot backup directly from Docker volume
docker run --rm \
  -v orbitclass_orbitclass_data:/data:ro \
  -v "$BACKUP_DIR:/backup" \
  keinos/sqlite3 \
  sqlite3 /data/orbitclass.db ".backup '/backup/orbitclass-$STAMP.db'"

# Retain the latest 30 daily backups
find "$BACKUP_DIR" -name "orbitclass-*.db" -mtime +30 -delete
```

Add to crontab (`crontab -e`) to run nightly at 22:30 after dismissal:

```cron
30 22 * * * /usr/local/bin/backup-orbitclass.sh >> /var/log/orbitclass-backup.log 2>&1
```

---

## 5. Updating OrbitClass Safely

```bash
cd orbitclass
git pull origin main
docker compose up -d --build
```

Your SQLite database and session secret inside the named volume `orbitclass_data` remain untouched across container rebuilds.

---

## 6. Privacy & Compliance Checklist for Learning Centers

Before projecting OrbitClass in a room where parents or visitors may look at the screen:
1. Change both seeded demo passwords immediately under **`/password`**.
2. Keep **Mask student last names on live TV display** enabled under **`/settings`** (displays `Emma C.` instead of full names).
3. Use the per-student **Visible / Hidden** toggle under **`/students`** for any student whose family prefers opting out of the shared board.
4. When a student leaves your center, an **Administrator** can click **Export Roster CSV** for archives and **Hard Delete** to permanently erase all attendance, points, and quiz rows.

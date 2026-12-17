# ReignedSupreme — Full Deployment Guide (Windows)

This guide is written for a Windows PC with limited RAM, using Docker Desktop with
the **WSL2 backend**. Every step is optimised to keep Docker's total memory usage
under **600 MB** while running all three services in the background.

> If you're on a Mac, use `DeploymentSteps.md` instead — this file is Windows-only.

---

## Table of Contents

1. [How This Setup Is Optimised](#1-how-this-setup-is-optimised)
2. [System Requirements](#2-system-requirements)
3. [Step 1 — Enable WSL2](#step-1--enable-wsl2)
4. [Step 2 — Install Docker Desktop](#step-2--install-docker-desktop)
5. [Step 3 — Limit Docker Desktop's Own Resource Usage](#step-3--limit-docker-desktops-own-resource-usage)
6. [Step 4 — Verify Docker Is Ready](#step-4--verify-docker-is-ready)
7. [Step 5 — Understand the Project Files](#step-5--understand-the-project-files)
8. [Step 6 — Check Your .env File](#step-6--check-your-env-file)
9. [Step 7 — First-Time Build and Start](#step-7--first-time-build-and-start)
10. [Step 8 — Verify Everything Is Running](#step-8--verify-everything-is-running)
11. [Daily Usage — Start and Stop](#daily-usage--start-and-stop)
12. [Viewing Logs](#viewing-logs)
13. [After Changing Code](#after-changing-code)
14. [Managing the Database](#managing-the-database)
15. [Stopping Everything](#stopping-everything)
16. [Full Reset (Start Fresh)](#full-reset-start-fresh)
17. [Port Reference](#port-reference)
18. [Troubleshooting](#troubleshooting)
19. [Quick Reference Card](#quick-reference-card)

---

## 1. How This Setup Is Optimised

The standard setup uses a Vite dev server for the frontend which alone consumes
~400 MB of RAM. This guide replaces it with nginx — a production-grade web server
that uses ~5 MB of RAM. Here is the full comparison:

| Component | Old Setup (Dev Mode) | This Setup (Optimised) |
|-----------|---------------------|------------------------|
| Frontend | Vite dev server — ~400 MB | nginx static files — ~5 MB |
| Backend | Node.js — no limit | Node.js — capped at 256 MB |
| MongoDB | No limit (can grab 500 MB+) | Capped at 256 MB, cache 150 MB |
| Docker Desktop (WSL2 VM) | No limit | Capped at 2 GB via `.wslconfig` |
| **Total Docker RAM** | **~1.5 GB+ (no ceiling)** | **~600 MB (hard ceiling)** |

Memory caps are enforced in `docker-compose.yml` so containers can never exceed
their limit regardless of load. On Windows, Docker Desktop runs everything inside
a WSL2 virtual machine, so there is one extra cap to set — the VM's own ceiling —
covered in Step 3.

---

## 2. System Requirements

- Windows 10 version 2004+ (Build 19041+) or Windows 11
- At least 4 GB RAM (works on 8 GB PC comfortably with this setup)
- At least 5 GB free disk space
- Administrator access (required for WSL2 and Docker Desktop install)
- Virtualization enabled in BIOS/UEFI (enabled by default on most PCs; Hyper-V/VBS
  or "Virtualization Technology" / "Intel VT-x" / "AMD-V")

Check your Windows version:

```powershell
winver
```

---

## Step 1 — Enable WSL2

Docker Desktop on Windows needs WSL2 (Windows Subsystem for Linux) as its backend.

Open **PowerShell as Administrator** (right-click Start → "Windows Terminal (Admin)"
or "PowerShell (Admin)") and run:

```powershell
wsl --install
```

This enables the required Windows features, downloads the WSL2 Linux kernel, and
installs Ubuntu as the default distro. Takes 3–5 minutes.

**Restart your PC** when prompted — this step is required before continuing.

After restarting, verify WSL2 is active:

```powershell
wsl --status
```

Expected output includes `Default Version: 2`. If it shows version 1, run:

```powershell
wsl --set-default-version 2
```

---

## Step 2 — Install Docker Desktop

Download Docker Desktop for Windows from the official site and run the installer:

```
https://www.docker.com/products/docker-desktop/
```

During installation, make sure **"Use WSL 2 instead of Hyper-V"** is checked
(this is the default on supported systems).

After it finishes:

1. Launch **Docker Desktop** from the Start Menu
2. A whale icon appears in your system tray (bottom-right, near the clock)
3. Wait until the Docker Desktop window shows **"Engine running"** (green dot,
   bottom-left)
4. Accept the terms and skip or complete the optional sign-in screen

> Docker Desktop must be running before any `docker` command will work.
> After the first launch it can start automatically when Windows boots if you
> enable "Start Docker Desktop when you log in" in Settings → General.

---

## Step 3 — Limit Docker Desktop's Own Resource Usage

This is the most important performance step. On Windows, Docker Desktop runs
inside a WSL2 virtual machine (`vmmem` / `Vmmem` process) which by default can
grow to use most of your PC's RAM. You cap it with a `.wslconfig` file.

1. Close Docker Desktop completely (right-click tray icon → **Quit Docker Desktop**)
2. Open PowerShell (not as Administrator — your normal user) and run:

```powershell
notepad "$env:USERPROFILE\.wslconfig"
```

3. Click **Yes** if prompted to create a new file. Paste in:

```ini
[wsl2]
memory=2GB
processors=2
swap=512MB
```

4. Save and close Notepad
5. Restart WSL2 so the new limits take effect:

```powershell
wsl --shutdown
```

6. Reopen Docker Desktop from the Start Menu

After this, the WSL2 VM backing Docker Desktop will never use more than 2 GB of
your PC's RAM total (containers + the Docker engine combined), equivalent to the
Resources limit on Mac/Hyper-V.

> Alternative: if you installed Docker Desktop with the Hyper-V backend instead
> of WSL2, set the same limits via Docker Desktop → **Settings (gear icon) →
> Resources** → Memory: 2 GB, CPUs: 2, Swap: 512 MB → **Apply & Restart**.

---

## Step 4 — Verify Docker Is Ready

Open PowerShell (or Command Prompt / Windows Terminal) and run both of these:

```powershell
docker --version
docker compose version
```

Expected output (versions may differ slightly):

```
Docker version 26.x.x, build xxxxxxx
Docker Compose version v2.x.x
```

If both print version numbers, Docker is ready.

---

## Step 5 — Understand the Project Files

```
ReignedSupreme\
├── docker-compose.yml               ← Controls all 3 containers + memory limits
├── DeploymentSteps.md                ← Mac guide
├── DeploymentStepsWindows.md         ← This file
│
├── ReignedSupremeBackend\
│   ├── Dockerfile                   ← Builds the Node.js backend image
│   ├── .dockerignore                ← Excludes node_modules, .env from image
│   ├── .env                         ← Your secrets (never commit this to Git)
│   └── server.js                    ← Backend entry point
│
└── ReignedSupremeFrontend\
    ├── Dockerfile                   ← Two-stage build: compile → nginx
    ├── nginx.conf                   ← nginx config for React Router support
    ├── .dockerignore                ← Excludes node_modules, dist from image
    └── src\                         ← React source code
```

### How the frontend Dockerfile works (two stages)

**Stage 1 (builder):** Uses Node.js to run `npm run build`. This compiles your
TypeScript and React code into plain HTML/JS/CSS files inside a `dist/` folder.
Node.js is then discarded — it is not in the final image.

**Stage 2 (nginx):** Copies only the `dist/` folder into a tiny nginx image.
nginx serves these static files. Total RAM: ~5 MB instead of ~400 MB.

> **Note on paths:** Docker image contents always use Linux-style forward
> slashes regardless of host OS, so Dockerfiles and `docker-compose.yml` don't
> need any Windows-specific changes. Only your Windows shell commands below use
> backslashes.

---

## Step 6 — Check Your .env File

Open the file at `ReignedSupremeBackend\.env` and confirm it exists and has content:

```powershell
Get-Content ~\ReignedSupreme\ReignedSupremeBackend\.env
```

It should look like this (your JWT_SECRET will differ):

```
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/GoalTracker
JWT_SECRET=your-secret-here
JWT_EXPIRES_IN=48h
CORS_ORIGIN=http://localhost:3000
```

> **Do not change MONGODB_URI in .env.** The `docker-compose.yml` automatically
> overrides it to `mongodb://mongo:27017/GoalTracker` inside Docker so the
> backend finds the MongoDB container. Your `.env` stays unchanged so you can
> also run the backend locally without Docker if needed.

---

## Step 7 — First-Time Build and Start

This is done only once (or after a full reset).

### Navigate to the project folder

```powershell
cd ~\ReignedSupreme
```

Confirm you are in the right place:

```powershell
dir
```

You should see: `ReignedSupremeBackend  ReignedSupremeFrontend  docker-compose.yml`

### Build the images and start all containers

```powershell
docker compose up -d --build
```

What each flag does:
- `up` — create and start containers
- `-d` — run in background (detached), returns your terminal to you
- `--build` — build Docker images from your Dockerfiles first

**This first run takes 5–10 minutes** because Docker is:
- Downloading the Node.js image for the build stage (~170 MB, used only during build)
- Downloading the nginx image (~10 MB, used at runtime)
- Downloading the MongoDB image (~250 MB)
- Installing all npm packages inside the images
- Compiling your TypeScript/React code

You will see a lot of output. It ends with something like:

```
[+] Running 3/3
 ✔ Container reignedsupreme-mongo     Started
 ✔ Container reignedsupreme-backend   Started
 ✔ Container reignedsupreme-frontend  Started
```

### Wait 15 seconds

Give the backend time to connect to MongoDB on first boot.

---

## Step 8 — Verify Everything Is Running

### Check all three containers are up

```powershell
docker compose ps
```

All three must show `running`:

```
NAME                       STATUS    PORTS
reignedsupreme-mongo       running   27017/tcp
reignedsupreme-backend     running   0.0.0.0:3000->3000/tcp
reignedsupreme-frontend    running   0.0.0.0:5157->80/tcp
```

### Check memory usage (confirm caps are working)

```powershell
docker stats --no-stream
```

This shows current RAM usage per container. You should see all three well under
their limits:

```
NAME                       MEM USAGE / LIMIT
reignedsupreme-mongo       ~80MB / 256MB
reignedsupreme-backend     ~60MB / 256MB
reignedsupreme-frontend    ~5MB / 64MB
```

### Open the app in your browser

```
http://localhost:5157
```

Your React app should load immediately.

---

## Daily Usage — Start and Stop

After the first-time build, you only ever need two commands.

### Start all containers (when you want to use the app)

```powershell
cd ~\ReignedSupreme
docker compose up -d
```

No `--build` flag needed. All three containers start in under 5 seconds.

### Stop all containers (when done)

```powershell
docker compose down
```

Your database data is kept safe. The containers are simply removed (they rebuild
instantly from cached images next time).

### Check if containers are running at any time

```powershell
docker compose ps
```

---

## Viewing Logs

### Watch all containers together (live)

```powershell
docker compose logs -f
```

Press **Ctrl+C** to stop watching. This does NOT stop the containers.

### Watch only the backend

```powershell
docker compose logs -f backend
```

### Watch only the frontend (nginx access logs)

```powershell
docker compose logs -f frontend
```

### Watch only MongoDB

```powershell
docker compose logs -f mongo
```

### See the last 50 lines without following

```powershell
docker compose logs --tail=50 backend
```

---

## After Changing Code

### Frontend changes (React / TypeScript)

The frontend is now served as pre-built static files. There is no hot reload.
After changing any file in `ReignedSupremeFrontend\src\`, you must rebuild:

```powershell
docker compose up -d --build frontend
```

This rebuilds only the frontend image and restarts only that container.
Backend and MongoDB keep running uninterrupted. Takes about 60–90 seconds.

> **Tip for active frontend development:** If you are making many rapid frontend
> changes in a session, run the Vite dev server locally outside Docker on the
> side (`cd ReignedSupremeFrontend; npm run dev`) while your backend and
> MongoDB containers are running. Switch back to the Docker-served frontend
> when you are done coding.

### Backend changes (Node.js)

Node.js does not hot-reload. After changing any file in `ReignedSupremeBackend\`:

```powershell
docker compose restart backend
```

Restarts only the backend in ~3 seconds.

### After adding a new npm package to backend

```powershell
docker compose up -d --build backend
```

### After adding a new npm package to frontend

```powershell
docker compose up -d --build frontend
```

---

## Managing the Database

### Your data is safe between restarts

MongoDB data is stored in a Docker volume named `mongo_data`. Running
`docker compose down` does NOT delete it. Data is only lost if you run the
full reset (Section below).

### Connect with MongoDB Compass (GUI)

Connection string for MongoDB Compass:

```
mongodb://localhost:27017
```

Database name: `GoalTracker`

### Open the MongoDB shell inside the container

```powershell
docker exec -it reignedsupreme-mongo mongosh
```

Type `exit` to leave the shell.

---

## Stopping Everything

### Normal stop — keeps your data

```powershell
docker compose down
```

Removes containers but keeps the `mongo_data` volume. Start again with
`docker compose up -d`.

### Pause without removing containers

```powershell
docker compose stop
```

Resume with `docker compose start`.

---

## Full Reset (Start Fresh)

Only use this if something is completely broken and you want to wipe everything.

> **Warning:** This permanently deletes all your MongoDB data. Export anything
> important from MongoDB Compass before running this.

```powershell
cd ~\ReignedSupreme
docker compose down -v --rmi local
```

What this does:
- `-v` — deletes the `mongo_data` volume (all database data deleted)
- `--rmi local` — deletes the images built from your Dockerfiles

Then rebuild from scratch:

```powershell
docker compose up -d --build
```

---

## Port Reference

| Service | URL to open in browser or use in tools |
|---------|----------------------------------------|
| **Frontend** | http://localhost:5157 |
| **Backend API** | http://localhost:3000 |
| **MongoDB** | localhost:27017 (for Compass / shell) |

---

## Troubleshooting

### "Cannot connect to the Docker daemon" / "error during connect"

Docker Desktop is not running. Open it from the Start Menu and wait for the
status to show "Engine running" (green dot), then retry.

### "WSL 2 installation is incomplete" or Docker fails to start

Run the WSL2 update and restart:

```powershell
wsl --update
wsl --shutdown
```

Then reopen Docker Desktop.

### Backend container keeps restarting / crashes on start

Check the backend logs:

```powershell
docker compose logs backend
```

Most common cause: MongoDB is still initialising when the backend tries to
connect. Fix:

```powershell
docker compose restart backend
```

### "Port is already in use" error for port 3000 or 5157

Something else on your PC is using that port. Find and kill it:

```powershell
# For port 3000
netstat -ano | findstr :3000

# For port 5157
netstat -ano | findstr :5157
```

Note the PID (last column in the output) and run:

```powershell
taskkill /PID <PID> /F
```

Then start containers again:

```powershell
docker compose up -d
```

### Frontend loads but the page is blank or shows old data

The frontend was rebuilt and the browser cached the old version. Hard-refresh:
**Ctrl+Shift+R** in Chrome/Edge/Firefox.

### Frontend loads but API calls fail (login/data does not work)

The backend is not running or crashed. Check:

```powershell
docker compose ps
docker compose logs backend
```

If backend shows `exited`, restart it:

```powershell
docker compose restart backend
```

### Changes to .env not picked up

Restart the backend to reload environment variables:

```powershell
docker compose up -d backend
```

### Memory usage looks higher than expected / `Vmmem` process using lots of RAM

Check which container is over its limit:

```powershell
docker stats --no-stream
```

If a container is hitting its cap, it may be getting OOM-killed and restarting.
You can raise a specific limit in `docker-compose.yml` under
`deploy.resources.limits.memory`.

If the whole `Vmmem` process (visible in Task Manager) is using more RAM than
expected, confirm your `.wslconfig` from Step 3 is in place and run:

```powershell
wsl --shutdown
```

then reopen Docker Desktop to force the VM to restart with the new cap.

### Completely stuck — nothing works

Run the full reset (see Full Reset section above). If Docker itself seems
broken, also try `wsl --shutdown` followed by restarting Docker Desktop.

---

## Quick Reference Card

```powershell
# ── ONE TIME ONLY ──────────────────────────────────────────
wsl --install                         # 1. Enable WSL2 (then restart PC)
# Install Docker Desktop from docker.com, launch it, wait for "Engine running"
notepad "$env:USERPROFILE\.wslconfig" # 2. Add memory=2GB, processors=2, swap=512MB
wsl --shutdown                        # Apply the new limits
# Reopen Docker Desktop
cd ~\ReignedSupreme
docker compose up -d --build          # 3. Build images and start (5–10 min)

# ── EVERY DAY ──────────────────────────────────────────────
docker compose up -d                  # Start all containers (5 sec)
docker compose down                   # Stop all containers

# ── AFTER CODE CHANGES ─────────────────────────────────────
docker compose up -d --build frontend   # Rebuild frontend
docker compose restart backend          # Reload backend

# ── MONITORING ─────────────────────────────────────────────
docker compose ps                     # Check what is running
docker stats --no-stream              # Check RAM usage per container
docker compose logs -f backend        # Watch backend logs live
```

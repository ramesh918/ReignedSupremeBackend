
\]`
# ReignedSupreme — Full Deployment Guide

This guide is written for a Mac with limited RAM. Every step is optimised to keep
Docker's total memory usage under **600 MB** while running all three services in
the background.

---

## Table of Contents

1. [How This Setup Is Optimised](#1-how-this-setup-is-optimised)
2. [System Requirements](#2-system-requirements)
3. [Step 1 — Install Docker Desktop](#step-1--install-docker-desktop)
4. [Step 2 — Limit Docker Desktop's Own Resource Usage](#step-2--limit-docker-desktops-own-resource-usage)
5. [Step 3 — Verify Docker Is Ready](#step-3--verify-docker-is-ready)
6. [Step 4 — Understand the Project Files](#step-4--understand-the-project-files)
7. [Step 5 — Check Your .env File](#step-5--check-your-env-file)
8. [Step 6 — First-Time Build and Start](#step-6--first-time-build-and-start)
9. [Step 7 — Verify Everything Is Running](#step-7--verify-everything-is-running)
10. [Daily Usage — Start and Stop](#daily-usage--start-and-stop)
11. [Viewing Logs](#viewing-logs)
12. [After Changing Code](#after-changing-code)
13. [Managing the Database](#managing-the-database)
14. [Stopping Everything](#stopping-everything)
15. [Full Reset (Start Fresh)](#full-reset-start-fresh)
16. [Port Reference](#port-reference)
17. [Troubleshooting](#troubleshooting)
18. [Quick Reference Card](#quick-reference-card)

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
| Docker Desktop | No limit | Capped at 2 GB via Settings |
| **Total Docker RAM** | **~1.5 GB+ (no ceiling)** | **~600 MB (hard ceiling)** |

Memory caps are enforced in `docker-compose.yml` so containers can never exceed
their limit regardless of load.

---

## 2. System Requirements

- Mac with macOS 12 (Monterey) or later
- At least 4 GB RAM (works on 8 GB Mac comfortably with this setup)
- At least 5 GB free disk space
- Homebrew installed

Check if Homebrew is installed:

```bash
brew --version
```

If not installed, run:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

---

## Step 1 — Install Docker Desktop

Open Terminal and run:

```bash
brew install --cask docker
```

This downloads and installs Docker Desktop (~600 MB). Takes 2–5 minutes.

After it finishes:

1. Open **Finder → Applications → Docker** (or Cmd+Space → type "Docker" → Enter)
2. A whale icon appears in your Mac menu bar (top-right area)
3. Wait until hovering over the whale shows **"Docker Desktop is running"**
4. Click **Accept** on the terms screen if it appears

> Docker Desktop must be running before any `docker` command will work.
> After the first launch it starts automatically when your Mac boots — you
> do not need to open it manually again.

---

## Step 2 — Limit Docker Desktop's Own Resource Usage

This is the most important performance step. By default Docker Desktop can take
as much RAM as it wants from your Mac. You must cap it manually.

1. Open Docker Desktop (click the whale icon in the menu bar → **Dashboard**)
2. Click the **gear icon** (top-right) to open Settings
3. Click **Resources** in the left sidebar
4. Set the following values:

| Setting | Set It To |
|---------|-----------|
| **CPUs** | **2** |
| **Memory** | **2 GB** |
| **Swap** | **512 MB** |
| **Disk image size** | leave as default |

5. Click **Apply & Restart** at the bottom

After this Docker Desktop itself will never use more than 2 GB of your Mac's RAM
total (containers + the Docker engine combined).

---

## Step 3 — Verify Docker Is Ready

Open Terminal and run both of these:

```bash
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

## Step 4 — Understand the Project Files

```
ReignedSupreme/
├── docker-compose.yml              ← Controls all 3 containers + memory limits
├── DeploymentSteps.md              ← This file
│
├── ReignedSupremeBackend/
│   ├── Dockerfile                  ← Builds the Node.js backend image
│   ├── .dockerignore               ← Excludes node_modules, .env from image
│   ├── .env                        ← Your secrets (never commit this to Git)
│   └── server.js                   ← Backend entry point
│
└── ReignedSupremeFrontend/
    ├── Dockerfile                  ← Two-stage build: compile → nginx
    ├── nginx.conf                  ← nginx config for React Router support
    ├── .dockerignore               ← Excludes node_modules, dist from image
    └── src/                        ← React source code
```

### How the frontend Dockerfile works (two stages)

**Stage 1 (builder):** Uses Node.js to run `npm run build`. This compiles your
TypeScript and React code into plain HTML/JS/CSS files inside a `dist/` folder.
Node.js is then discarded — it is not in the final image.

**Stage 2 (nginx):** Copies only the `dist/` folder into a tiny nginx image.
nginx serves these static files. Total RAM: ~5 MB instead of ~400 MB.

---

## Step 5 — Check Your .env File

Open the file at `ReignedSupremeBackend/.env` and confirm it exists and has content:

```bash
cat ~/ReignedSupreme/ReignedSupremeBackend/.env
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

## Step 6 — First-Time Build and Start

This is done only once (or after a full reset).

### Navigate to the project folder

```bash
cd ~/ReignedSupreme
```

Confirm you are in the right place:

```bash
ls
```

You should see: `ReignedSupremeBackend  ReignedSupremeFrontend  docker-compose.yml`

### Build the images and start all containers

```bash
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

## Step 7 — Verify Everything Is Running

### Check all three containers are up

```bash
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

```bash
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

```bash
cd ~/ReignedSupreme
docker compose up -d
```

No `--build` flag needed. All three containers start in under 5 seconds.

### Stop all containers (when done)

```bash
docker compose down
```

Your database data is kept safe. The containers are simply removed (they rebuild
instantly from cached images next time).

### Check if containers are running at any time

```bash
docker compose ps
```

---

## Viewing Logs

### Watch all containers together (live)

```bash
docker compose logs -f
```

Press **Ctrl+C** to stop watching. This does NOT stop the containers.

### Watch only the backend

```bash
docker compose logs -f backend
```

### Watch only the frontend (nginx access logs)

```bash
docker compose logs -f frontend
```

### Watch only MongoDB

```bash
docker compose logs -f mongo
```

### See the last 50 lines without following

```bash
docker compose logs --tail=50 backend
```

---

## After Changing Code

### Frontend changes (React / TypeScript)

The frontend is now served as pre-built static files. There is no hot reload.
After changing any file in `ReignedSupremeFrontend/src/`, you must rebuild:

```bash
docker compose up -d --build frontend
```

This rebuilds only the frontend image and restarts only that container.
Backend and MongoDB keep running uninterrupted. Takes about 60–90 seconds.

> **Tip for active frontend development:** If you are making many rapid frontend
> changes in a session, run the Vite dev server locally outside Docker on the
> side (`cd ReignedSupremeFrontend && npm run dev`) while your backend and
> MongoDB containers are running. Switch back to the Docker-served frontend
> when you are done coding.

### Backend changes (Node.js)

Node.js does not hot-reload. After changing any file in `ReignedSupremeBackend/`:

```bash
docker compose restart backend
```

Restarts only the backend in ~3 seconds.

### After adding a new npm package to backend

```bash
docker compose up -d --build backend
```

### After adding a new npm package to frontend

```bash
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

```bash
docker exec -it reignedsupreme-mongo mongosh
```

Type `exit` to leave the shell.

---

## Stopping Everything

### Normal stop — keeps your data

```bash
docker compose down
```

Removes containers but keeps the `mongo_data` volume. Start again with
`docker compose up -d`.

### Pause without removing containers

```bash
docker compose stop
```

Resume with `docker compose start`.

---

## Full Reset (Start Fresh)

Only use this if something is completely broken and you want to wipe everything.

> **Warning:** This permanently deletes all your MongoDB data. Export anything
> important from MongoDB Compass before running this.

```bash
cd ~/ReignedSupreme
docker compose down -v --rmi local
```

What this does:
- `-v` — deletes the `mongo_data` volume (all database data deleted)
- `--rmi local` — deletes the images built from your Dockerfiles

Then rebuild from scratch:

```bash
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

### "Cannot connect to the Docker daemon"

Docker Desktop is not running. Open it from Applications and wait for the whale
icon in the menu bar to become active, then retry.

### Backend container keeps restarting / crashes on start

Check the backend logs:

```bash
docker compose logs backend
```

Most common cause: MongoDB is still initialising when the backend tries to
connect. Fix:

```bash
docker compose restart backend
```

### "Port is already in use" error for port 3000 or 5157

Something else on your Mac is using that port. Find and kill it:

```bash
# For port 3000
lsof -i :3000

# For port 5157
lsof -i :5157
```

Note the PID from the output and run:

```bash
kill -9 <PID>
```

Then start containers again:

```bash
docker compose up -d
```

### Frontend loads but the page is blank or shows old data

The frontend was rebuilt and the browser cached the old version. Hard-refresh:
**Cmd+Shift+R** in Chrome/Safari/Firefox.

### Frontend loads but API calls fail (login/data does not work)

The backend is not running or crashed. Check:

```bash
docker compose ps
docker compose logs backend
```

If backend shows `exited`, restart it:

```bash
docker compose restart backend
```

### Changes to .env not picked up

Restart the backend to reload environment variables:

```bash
docker compose up -d backend
```

### Memory usage looks higher than expected

Check which container is over its limit:

```bash
docker stats --no-stream
```

If a container is hitting its cap, it may be getting OOM-killed and restarting.
You can raise a specific limit in `docker-compose.yml` under
`deploy.resources.limits.memory`.

### Completely stuck — nothing works

Run the full reset (see Full Reset section above).

---

## Quick Reference Card

```bash
# ── ONE TIME ONLY ──────────────────────────────────────────
brew install --cask docker          # 1. Install Docker Desktop
# Open Docker Desktop from Applications and wait for whale icon
# Go to Settings → Resources → set Memory to 2 GB → Apply & Restart
cd ~/ReignedSupreme
docker compose up -d --build        # 2. Build images and start (5–10 min)

# ── EVERY DAY ──────────────────────────────────────────────
docker compose up -d                # Start all containers (5 sec)
docker compose down                 # Stop all containers

# ── AFTER CODE CHANGES ─────────────────────────────────────
docker compose up -d --build frontend   # Rebuild frontend
docker compose restart backend          # Reload backend

# ── MONITORING ─────────────────────────────────────────────
docker compose ps                   # Check what is running
docker stats --no-stream            # Check RAM usage per container
docker compose logs -f backend      # Watch backend logs live
```

# ReignedSupreme — Local Setup Guide (Windows, No Docker)

This guide is for Windows users who do **not** want to install Docker. Instead,
you install MongoDB directly on your PC and run the backend and frontend as
plain Node.js processes in two terminal windows.

> If you'd rather use Docker, see `DeploymentStepsWindows.md` instead. This file
> skips Docker entirely — MongoDB, the backend, and the frontend all run
> natively on Windows.

---

## Table of Contents

1. [How This Differs From the Docker Setup](#1-how-this-differs-from-the-docker-setup)
2. [System Requirements](#2-system-requirements)
3. [Step 1 — Install Node.js](#step-1--install-nodejs)
4. [Step 2 — Install MongoDB Community Server](#step-2--install-mongodb-community-server)
5. [Step 3 — Start MongoDB](#step-3--start-mongodb)
6. [Step 4 — Check Your .env File](#step-4--check-your-env-file)
7. [Step 5 — Install Backend Dependencies and Run It](#step-5--install-backend-dependencies-and-run-it)
8. [Step 6 — Install Frontend Dependencies and Run It](#step-6--install-frontend-dependencies-and-run-it)
9. [Step 7 — Verify Everything Is Running](#step-7--verify-everything-is-running)
10. [Daily Usage — Start and Stop](#daily-usage--start-and-stop)
11. [After Changing Code](#after-changing-code)
12. [Managing the Database](#managing-the-database)
13. [Port Reference](#port-reference)
14. [Troubleshooting](#troubleshooting)
15. [Quick Reference Card](#quick-reference-card)

---

## 1. How This Differs From the Docker Setup

No containers, no memory caps, no `docker-compose.yml` involved at all. You run
three things directly on Windows:

| Component | How it runs here |
|-----------|-------------------|
| MongoDB | Installed as a native Windows Service — starts automatically |
| Backend | `node server.js` in a terminal window, via `npm start` |
| Frontend | Vite dev server (`npm run dev`) in a second terminal window |

This uses more RAM than the Docker+nginx setup (Vite dev server alone is
~300–400 MB), but it's simpler to set up if you don't want Docker Desktop/WSL2
running in the background. Closing a terminal window stops that service.

---

## 2. System Requirements

- Windows 10 or Windows 11
- At least 4 GB RAM free
- At least 2 GB free disk space (mostly for MongoDB + node_modules)
- Administrator access (required for the MongoDB installer and Windows Service)

---

## Step 1 — Install Node.js

Download the **LTS** installer from the official site and run it:

```
https://nodejs.org/
```

Accept the defaults during install (this also installs `npm`).

Verify the install in PowerShell:

```powershell
node --version
npm --version
```

Expected output: something like `v20.x.x` and `10.x.x`.

---

## Step 2 — Install MongoDB Community Server

Download the MongoDB Community Server **MSI installer** for Windows:

```
https://www.mongodb.com/try/download/community
```

Run the installer and during setup:

1. Choose **Complete** setup type
2. Keep **"Install MongoD as a Service"** checked (this makes MongoDB start
   automatically in the background — no terminal window needed for it)
3. Service Name: leave as default (`MongoDB`)
4. You can skip installing **MongoDB Compass** (GUI) if prompted, or keep it
   checked if you want a visual tool to browse your data later

Finish the installer. MongoDB is now installed and running as a Windows Service
on the default port `27017`.

---

## Step 3 — Start MongoDB

If you kept "Install MongoD as a Service" checked, MongoDB is **already running**
and starts automatically every time Windows boots — no action needed.

Verify it's running in PowerShell:

```powershell
Get-Service MongoDB
```

Expected output:

```
Status   Name               DisplayName
------   ----               -----------
Running  MongoDB            MongoDB Server
```

If `Status` shows `Stopped`, start it:

```powershell
Start-Service MongoDB
```

> **No installer service option?** If you installed MongoDB without the Windows
> Service option, you'll need to start it manually every time:
> ```powershell
> & "C:\Program Files\MongoDB\Server\<version>\bin\mongod.exe" --dbpath="C:\data\db"
> ```
> Keep that terminal window open while you work. Creating the service during
> install (Step 2) avoids this entirely.

---

## Step 4 — Check Your .env File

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

This already points at `127.0.0.1:27017` — the default address for a locally
installed MongoDB. **No changes needed** here for this no-Docker setup (this is
the opposite of the Docker guide, where `docker-compose.yml` overrides this value
to reach a container instead).

---

## Step 5 — Install Backend Dependencies and Run It

Open a PowerShell window dedicated to the backend. Leave it open the whole time
you're working — closing it stops the backend.

```powershell
cd ~\ReignedSupreme\ReignedSupremeBackend
npm install
```

This downloads all required packages into `node_modules\` (takes 1–2 minutes
the first time).

Start the backend:

```powershell
npm start
```

You should see:

```
Connected to MongoDB!
Server running on port 3000
```

Leave this terminal window open and running.

---

## Step 6 — Install Frontend Dependencies and Run It

Open a **second, separate** PowerShell window for the frontend. Leave this one
open too — closing it stops the frontend.

```powershell
cd ~\ReignedSupreme\ReignedSupremeFrontend
npm install
```

This downloads all required packages (takes 1–2 minutes the first time).

Start the frontend dev server:

```powershell
npm run dev
```

You should see:

```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5157/
```

Leave this terminal window open and running too.

---

## Step 7 — Verify Everything Is Running

You should now have:

- **Terminal 1** running the backend (`npm start` in `ReignedSupremeBackend`)
- **Terminal 2** running the frontend (`npm run dev` in `ReignedSupremeFrontend`)
- **MongoDB** running silently in the background as a Windows Service

Open your browser to:

```
http://localhost:5157
```

Your React app should load. Try logging in or creating a goal to confirm the
frontend can reach the backend (`http://localhost:3000`) and the backend can
reach MongoDB.

---

## Daily Usage — Start and Stop

### Every time you want to work on the app

MongoDB is already running in the background (Windows Service). You just need
to start two terminals:

```powershell
# Terminal 1
cd ~\ReignedSupreme\ReignedSupremeBackend
npm start

# Terminal 2
cd ~\ReignedSupreme\ReignedSupremeFrontend
npm run dev
```

### When you're done

Click into each terminal window and press **Ctrl+C** to stop that process, or
simply close the terminal windows. MongoDB keeps running in the background
either way (it's a Windows Service, independent of your terminals) — that's
expected and uses minimal resources.

If you want to stop MongoDB too (e.g., to free up RAM completely):

```powershell
Stop-Service MongoDB
```

Start it again later with:

```powershell
Start-Service MongoDB
```

---

## After Changing Code

### Frontend changes (React / TypeScript)

Nothing to do — Vite's dev server hot-reloads automatically. Save the file and
your browser updates within a second or two.

### Backend changes (Node.js)

The backend does **not** hot-reload by default with `npm start`. After changing
any file in `ReignedSupremeBackend\`:

1. Click into the backend terminal
2. Press **Ctrl+C** to stop it
3. Run `npm start` again

> **Optional — auto-restart on save:** install `nodemon` once, then use it
> instead of `node` for a watch-and-restart workflow:
> ```powershell
> npm install -g nodemon
> nodemon server.js
> ```

### After adding a new npm package

Run `npm install` again in whichever folder (`ReignedSupremeBackend` or
`ReignedSupremeFrontend`) you added the package to, then restart that process.

---

## Managing the Database

### Your data is safe between restarts

MongoDB stores its data on disk (typically under `C:\Program Files\MongoDB\Server\<version>\data`
or wherever you set the data path during install). Stopping the `MongoDB`
service or your terminals does not delete anything — data persists until you
explicitly drop the database.

### Connect with MongoDB Compass (GUI)

If you installed Compass during Step 2, open it and connect with:

```
mongodb://localhost:27017
```

Database name: `GoalTracker`

### Open the MongoDB shell

```powershell
mongosh
```

Type `exit` to leave the shell.

### Wipe the database and start fresh

Inside `mongosh`:

```javascript
use GoalTracker
db.dropDatabase()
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

### Backend shows "MongoDB connection failed"

MongoDB isn't running. Check the service status:

```powershell
Get-Service MongoDB
```

If `Stopped`, start it:

```powershell
Start-Service MongoDB
```

If the service doesn't exist at all, MongoDB wasn't installed as a service —
revisit Step 2/3 and either reinstall with the service option checked, or start
`mongod.exe` manually each time.

### "Port is already in use" error for port 3000 or 5157

Something else on your PC is using that port — possibly a leftover `node`
process from a previous run. Find and kill it:

```powershell
# For port 3000
netstat -ano | findstr :3000

# For port 5157
netstat -ano | findstr :5157
```

Note the PID (last column) and run:

```powershell
taskkill /PID <PID> /F
```

Then restart `npm start` / `npm run dev`.

### `npm install` fails or hangs

Make sure you're online and not behind a restrictive proxy/VPN that blocks the
npm registry. As a first retry:

```powershell
npm cache clean --force
npm install
```

### Frontend loads but API calls fail (login/data does not work)

Check the backend terminal for errors. Common causes:
- Backend terminal was closed or crashed — restart it with `npm start`
- MongoDB service stopped — check with `Get-Service MongoDB`

### Changes to .env not picked up

Environment variables are only read when the backend starts. Stop it
(**Ctrl+C**) and run `npm start` again.

### "'npm' is not recognized as an internal or external command"

Node.js isn't installed or isn't on your PATH. Reinstall Node.js from
Step 1 and make sure you restart PowerShell (or your PC) afterward so the
PATH update takes effect.

### Completely stuck — nothing works

1. Stop both terminals (Ctrl+C in each)
2. Confirm MongoDB service is running: `Get-Service MongoDB`
3. Delete `node_modules` in whichever folder is misbehaving and reinstall:
   ```powershell
   cd ~\ReignedSupreme\ReignedSupremeBackend
   Remove-Item -Recurse -Force node_modules
   npm install
   ```
4. Restart that process

---

## Quick Reference Card

```powershell
# ── ONE TIME ONLY ──────────────────────────────────────────
# Install Node.js LTS from nodejs.org
# Install MongoDB Community Server from mongodb.com (keep "Install as a Service" checked)
cd ~\ReignedSupreme\ReignedSupremeBackend
npm install                           # Install backend dependencies
cd ~\ReignedSupreme\ReignedSupremeFrontend
npm install                           # Install frontend dependencies

# ── EVERY DAY (two terminal windows) ───────────────────────
# Terminal 1:
cd ~\ReignedSupreme\ReignedSupremeBackend
npm start                             # Starts backend on :3000

# Terminal 2:
cd ~\ReignedSupreme\ReignedSupremeFrontend
npm run dev                           # Starts frontend on :5157

# MongoDB runs automatically in the background as a Windows Service

# ── MONITORING ─────────────────────────────────────────────
Get-Service MongoDB                   # Check MongoDB status
netstat -ano | findstr :3000          # Check what's using a port
```

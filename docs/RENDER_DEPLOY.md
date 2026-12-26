# Deploying GarunYaan on Render (₹0 Free Tier)

This guide deploys **both** the Next.js Web Portal (`garunyaan`) and Fastify Backend (`garunyaan-api`) onto Render's Free tier using `render.yaml`, paired with permanent free PostgreSQL (Neon or Supabase) so you never lose data on Render restarts and never need a credit card.

---

## 1. Free Permanent Database Setup (No Credit Card — 2 Minutes)
Render Free web services wipe their local container filesystem on restarts/redeploys. Connecting a free PostgreSQL database via `DATABASE_URL` makes all accounts, trackers, routes, icons, landmarks, geofences, and audit logs permanent.

1. Go to [neon.tech](https://neon.tech) (or [supabase.com](https://supabase.com)) and sign in with GitHub (`abhipal-dev`).
2. Create a free project in **AWS Asia Pacific (Singapore)** (`ap-southeast-1`) so it sits next to Render's Singapore region.
3. Copy the **Connection String (`DATABASE_URL`)**, e.g.:
   `postgresql://user:password@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`

---

## 2. Push Latest Code to GitHub
Review your local changes in `D:\Abhishek_Projects\GarunYaan`, commit, and push to `origin/main` so Render builds the latest code:

```powershell
Set-Location D:\Abhishek_Projects\GarunYaan
git status -s
git add render.yaml backend shared web docs
git commit -m "chore: configure Render free deployment and Postgres persistence"
git push origin main
```

---

## 3. Deploy One-Click via Render Blueprint (`render.yaml`)
1. Log in to your existing **Render Dashboard** (where `lazyeye` is hosted).
2. Click **New +** → **Blueprint**.
3. Connect repository **`abhipal-dev/GarunYaan`** (branch `main`).
4. Render reads `render.yaml` and creates two Free Singapore services:
   - **`garunyaan-api`** (Fastify REST + `/ws/live` WebSocket)
   - **`garunyaan`** (Next.js frontend with `/v1/*` runtime proxy route so login cookies are first-party)
5. When prompted for **`DATABASE_URL`**, paste your **Neon / Supabase PostgreSQL** connection string.
6. Click **Apply** and wait ~3–5 minutes for the first build.

---

## 4. First Login (Production Root Password)
- In production, default demo passwords (`root123`) are disabled.
- Render auto-generated a secure password for `GY_ROOT_PASSWORD` on `garunyaan-api`.
- Go to Render → **`garunyaan-api`** → **Environment** → reveal **`GY_ROOT_PASSWORD`**.
- Open `https://garunyaan.onrender.com/login` (your Render URL shown on the `garunyaan` service) and sign in with username `root` and that password, then create Fleet/Admin tester accounts from User Management.

---

## 5. Handling Render Free Sleep (Cold Start)
- Render Free services sleep after 15 minutes of zero inbound traffic (`~30–50s` wake delay).
- GarunYaan now includes:
  - **`BackendWarmup`:** Visiting `/`, `/login`, or `/signup` immediately pings `/v1/health` in the background so the backend wakes up while the user reads or logs in.
  - **`LoadingWorkspace`:** If startup takes `> 3s`, the workspace shows step-by-step status (`Connecting to tracking server...` / `Waking tracking server...`) instead of an empty screen.
  - **45s initial live-poll timeout:** Avoids falsely showing `Offline` while the container wakes up.

---

## 6. Connecting Android Beacon App to Render
Once live, update `SERVER_ORIGIN` in `mobile/android/src/main/java/com/garunyaan/beacon/Beacon.kt` (or Beacon server setting) to your **`garunyaan-api`** Render HTTPS URL (`https://garunyaan-api.onrender.com`), then rebuild your debug APK.

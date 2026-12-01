# Job Finder (Stride)

Career copilot: match a CV to jobs in `jobs.json`, analyze fit with Groq, build Word apply packs, and practice interviews.

| Piece | Folder | Host |
|---|---|---|
| Frontend (Next.js UI) | `frontend/` | [Vercel](https://vercel.com) |
| Backend (Express API + Groq) | `backend/` | [Render](https://render.com) |
| Database | Prisma schema in `backend/` | [Neon](https://neon.tech) Postgres |
| Weekly jobs sync | `worker/` | Render Cron (in `render.yaml`) |

Repo: https://github.com/Chrismash321/job-finder

Demo login (after seed): `demo@stride.app` / `demo1234`

---

## 1. Neon (database)

1. Create a free project at https://neon.tech  
2. Copy the connection string (`postgresql://…?sslmode=require`)  
3. Use it as `DATABASE_URL` on Render (and locally in `backend/.env`)

```bash
cd backend
cp .env.example .env
# paste DATABASE_URL, AUTH_SECRET, GROQ_API_KEY
npm install
npx prisma db push
node prisma/seed-demo.js
npm run dev
```

API: http://localhost:4000/api/health

---

## 2. Render (backend + weekly worker)

Easiest: **New → Blueprint** and point at this repo (`render.yaml`).

Or manually:

1. **Web Service**  
   - Root: `backend`  
   - Build: `npm install && npx prisma generate && npm run build`  
   - Start: `npx prisma db push && node dist/index.js`  
   - Env: `DATABASE_URL`, `AUTH_SECRET`, `GROQ_API_KEY`, `FRONTEND_ORIGIN=https://YOUR-APP.vercel.app`

2. **Cron Job** (optional, Monday 06:00)  
   - Root: `worker`  
   - Command: `node scripts/fetch-jobs.mjs`  
   - Env: Adzuna keys + `GITHUB_TOKEN` + owner `Chrismash321` / repo `job-finder` / path `backend/jobs.json`

---

## 3. Vercel (frontend)

1. Import this GitHub repo in Vercel  
2. Set **Root Directory** to `frontend`  
3. Env vars:

```
BACKEND_URL=https://YOUR-RENDER-SERVICE.onrender.com
NEXT_PUBLIC_BACKEND_URL=https://YOUR-RENDER-SERVICE.onrender.com
```

4. Deploy  

Local UI:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

---

## Local full stack

```bash
# terminal 1
cd backend && npm run dev

# terminal 2
cd frontend && npm run dev
```

Open http://localhost:3000 — browser `/api/*` is rewritten to the Render/local backend.

---

## Worker (jobs.json → GitHub)

```bash
cd worker
cp .env.example .env
# fill Adzuna + GITHUB_TOKEN
npm run sync
```

Pushes normalized listings to `backend/jobs.json` on this repo.

---

## Extras

- `extras/chat-with-pdf` — earlier RAG demo  
- `extras/groq-critique-loop` — Groq critique loop demo  

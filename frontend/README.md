# Stride — AI Career Copilot

**Real problem:** students and graduates apply to jobs with the same generic CV and get no feedback.

**What Stride does:**
1. Discover jobs from `jobs.json` (PNet, LinkedIn, company ATS, etc.) matched to your CV
2. Weekly digest on the dashboard with top 3 fresh matches
3. Full analysis + **Apply pack ZIP** (4 styled Word `.docx` files: cover letter, CV, interview prep, fit report — Modern/Classic/Minimal templates inspired by The Intake)
4. Track roles in a pipeline (researching → offer)
5. **Voice mock interview** (mic in, spoken hiring-manager replies)

## Stack
- Next.js (full-stack)
- SQLite + Prisma (users + applications)
- JWT auth (cookies)
- Groq (`openai/gpt-oss-120b`)

## Run
```bash
cd lumen
npm install
# set GROQ_API_KEY in .env
npx prisma migrate dev
npm run dev
```

Open http://localhost:3000

## Class demo script
1. Register a user
2. Click **Load sample job + CV** → Generate
3. Show match score, gaps, cover letter
4. Move status in pipeline
5. Run **Practice interview**

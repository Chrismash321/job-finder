# n8n Jobs Sync (Stride)

Sibling folder to `lumen`. Runs **n8n** locally, fetches jobs weekly, writes a clean `jobs.json` (same shape Stride already uses), and **pushes it to GitHub**.

```
ledwaba/
  lumen/          ← Stride app (reads jobs.json)
  n8n-jobs/       ← this folder
```

## What it does

1. **Monday 06:00 SAST** (or manual run)
2. Pulls jobs from:
   - **Adzuna ZA** (needs free API keys) — SA listings
   - **Remotive** (no key) — remote roles
3. Normalizes every row to:

```json
{
  "title": "...",
  "company": "...",
  "location": "...",
  "description": "...",
  "requirements": null,
  "salary": null,
  "posting_date": "2026-12-01",
  "link": "https://...",
  "company_url": null,
  "category": "...",
  "industry": null,
  "source": "Adzuna",
  "logo_url": null
}
```

4. Merges with the existing file on GitHub (deduped)
5. Writes `data/jobs.json` locally
6. Commits via GitHub API to `GITHUB_JOBS_PATH` (default `lumen/jobs.json`)

> PNet / LinkedIn scraping is not included (fragile + ToS). Adzuna covers SA boards legally with a free developer key.

---

## 1. Prerequisites

- Docker Desktop
- Free Adzuna keys: https://developer.adzuna.com/
- GitHub repo that contains (or will contain) `lumen/jobs.json`
- GitHub **Personal Access Token** with permission to write file contents to that repo

## 2. Configure

```bash
cd /Users/sicelo/Desktop/ledwaba/n8n-jobs
cp .env.example .env
```

Edit `.env`:

| Variable | Example |
|---|---|
| `ADZUNA_APP_ID` | from Adzuna dashboard |
| `ADZUNA_APP_KEY` | from Adzuna dashboard |
| `GITHUB_TOKEN` | `ghp_...` |
| `GITHUB_OWNER` | your GitHub username or org |
| `GITHUB_REPO` | repo name (e.g. `ledwaba`) |
| `GITHUB_BRANCH` | `main` |
| `GITHUB_JOBS_PATH` | `lumen/jobs.json` |

## 3. Start (no import step)

```bash
docker compose up -d
```

That starts two containers:

| Service | What it does |
|---|---|
| `jobs-cron` | Runs a sync **immediately**, then every **Monday 06:00** — no UI, no import |
| `n8n` | Optional UI at http://localhost:5678 — workflow is **auto-imported + activated** on boot |

Check the first sync:

```bash
docker logs stride-jobs-cron
cat data/last-run.json
```

## 4. Test without waiting for Monday

From this folder (no Docker needed for a one-off):

```bash
# fetch + write data/jobs.json only
npm run sync:local

# full run including GitHub push
npm run sync
```

Copy into Stride without GitHub:

```bash
cp data/jobs.json ../lumen/jobs.json
```

## 5. Demo checklist

- [ ] `.env` filled
- [ ] `docker compose up -d` → n8n UI loads
- [ ] Workflow imported + activated
- [ ] Manual execute succeeds (`data/last-run.json` shows counts)
- [ ] GitHub shows a commit updating `lumen/jobs.json`
- [ ] Stride Discover scans the new file after pull/restart

## Troubleshooting

| Issue | Fix |
|---|---|
| Adzuna skipped | Set `ADZUNA_APP_ID` + `ADZUNA_APP_KEY`, recreate container (`docker compose up -d --force-recreate`) |
| GitHub 404 | Repo/path wrong, or file never existed — script can create it on first push if the folder exists in the repo |
| GitHub 401/403 | Token missing `contents:write` |
| Execute Command disabled | In n8n Settings, allow external / community nodes if prompted; or just use `npm run sync` on a cron |

## Optional: system cron instead of n8n

```cron
0 6 * * 1 cd /Users/sicelo/Desktop/ledwaba/n8n-jobs && /usr/local/bin/node --env-file=.env scripts/fetch-jobs.mjs >> data/cron.log 2>&1
```

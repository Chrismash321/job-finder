#!/usr/bin/env node
/**
 * Weekly jobs sync for Stride
 * 1) Fetch SA jobs (Adzuna) + remote (Remotive)
 * 2) Normalize into lumen/jobs.json shape
 * 3) Write local data/jobs.json
 * 4) Optionally push to GitHub (Contents API)
 *
 * Usage:
 *   node scripts/fetch-jobs.mjs
 *   node scripts/fetch-jobs.mjs --dry-run
 *   node scripts/fetch-jobs.mjs --no-push
 */

import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "data");
const OUT_FILE = path.join(OUT_DIR, "jobs.json");

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const NO_PUSH = args.has("--no-push") || DRY_RUN;

function env(name, fallback = "") {
  return (process.env[name] || fallback).trim();
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function cleanText(value, max = 1200) {
  if (value == null) return null;
  const text = String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function salaryText(job) {
  const min = job.salary_min;
  const max = job.salary_max;
  if (min && max) return `R${Math.round(min)} - R${Math.round(max)}`;
  if (min) return `From R${Math.round(min)}`;
  if (max) return `Up to R${Math.round(max)}`;
  return null;
}

function jobKey(job) {
  return `${(job.title || "").toLowerCase()}|${(job.company || "").toLowerCase()}|${job.link || ""}`;
}

function normalizeJob(partial) {
  return {
    title: String(partial.title || "Untitled role").trim(),
    company: String(partial.company || "Unknown company").trim(),
    location: String(partial.location || "South Africa").trim(),
    description: cleanText(partial.description, 1500),
    requirements: cleanText(partial.requirements, 800),
    salary: partial.salary ?? null,
    posting_date: partial.posting_date || today(),
    link: String(partial.link || "").trim(),
    company_url: partial.company_url || null,
    category: partial.category || null,
    industry: partial.industry || null,
    source: String(partial.source || "jobs-sync").trim(),
    logo_url: partial.logo_url || null,
  };
}

async function fetchJson(url, init) {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${url}\n${body.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchRemotive() {
  const data = await fetchJson(
    "https://remotive.com/api/remote-jobs?limit=80"
  );
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];
  return jobs.map((j) =>
    normalizeJob({
      title: j.title,
      company: j.company_name,
      location: j.candidate_required_location || "Remote",
      description: j.description,
      requirements: null,
      salary: j.salary || null,
      posting_date: (j.publication_date || today()).slice(0, 10),
      link: j.url,
      company_url: null,
      category: j.category || "Remote",
      industry: null,
      source: "Remotive",
      logo_url: j.company_logo || null,
    })
  );
}

async function fetchAdzunaPage(query, page) {
  const appId = env("ADZUNA_APP_ID");
  const appKey = env("ADZUNA_APP_KEY");
  if (!appId || !appKey) return [];

  const params = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    results_per_page: "50",
    what: query,
    content_type: "application/json",
    max_days_old: "30",
  });

  const url = `https://api.adzuna.com/v1/api/jobs/za/search/${page}?${params}`;
  const data = await fetchJson(url);
  const results = Array.isArray(data.results) ? data.results : [];

  return results.map((j) =>
    normalizeJob({
      title: j.title,
      company: j.company?.display_name || "Unknown company",
      location: j.location?.display_name || "South Africa",
      description: j.description,
      requirements: null,
      salary: salaryText(j),
      posting_date: (j.created || today()).slice(0, 10),
      link: j.redirect_url || j.adref || "",
      company_url: null,
      category: j.category?.label || null,
      industry: null,
      source: "Adzuna",
      logo_url: null,
    })
  );
}

async function fetchAdzunaAll() {
  const appId = env("ADZUNA_APP_ID");
  const appKey = env("ADZUNA_APP_KEY");
  if (!appId || !appKey) {
    console.log("Adzuna skipped (set ADZUNA_APP_ID + ADZUNA_APP_KEY)");
    return [];
  }

  const queries = env(
    "JOBS_QUERIES",
    "accountant,finance,graduate,software developer,intern"
  )
    .split(",")
    .map((q) => q.trim())
    .filter(Boolean);

  const collected = [];
  for (const query of queries) {
    for (const page of [1, 2]) {
      try {
        const batch = await fetchAdzunaPage(query, page);
        console.log(`  Adzuna "${query}" p${page}: ${batch.length}`);
        collected.push(...batch);
      } catch (err) {
        console.warn(`  Adzuna "${query}" p${page} failed:`, err.message);
      }
    }
  }
  return collected;
}

function dedupe(jobs) {
  const seen = new Set();
  const out = [];
  for (const job of jobs) {
    const key = jobKey(job);
    if (!job.link || seen.has(key)) continue;
    seen.add(key);
    out.push(job);
  }
  return out;
}

function sortJobs(jobs) {
  return [...jobs].sort((a, b) => {
    const da = a.posting_date || "";
    const db = b.posting_date || "";
    if (da !== db) return db.localeCompare(da);
    return a.title.localeCompare(b.title);
  });
}

async function loadExistingFromGithub() {
  const token = env("GITHUB_TOKEN");
  const owner = env("GITHUB_OWNER");
  const repo = env("GITHUB_REPO");
  const filePath = env("GITHUB_JOBS_PATH", "lumen/jobs.json");
  const branch = env("GITHUB_BRANCH", "main");
  if (!token || !owner || !repo) return { jobs: [], sha: null };

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "stride-n8n-jobs",
    },
  });

  if (res.status === 404) return { jobs: [], sha: null };
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub read failed ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const decoded = Buffer.from(data.content || "", "base64").toString("utf8");
  let jobs = [];
  try {
    const parsed = JSON.parse(decoded);
    jobs = Array.isArray(parsed) ? parsed.map(normalizeJob) : [];
  } catch {
    jobs = [];
  }
  return { jobs, sha: data.sha };
}

async function pushToGithub(jobs, sha) {
  const token = env("GITHUB_TOKEN");
  const owner = env("GITHUB_OWNER");
  const repo = env("GITHUB_REPO");
  const filePath = env("GITHUB_JOBS_PATH", "lumen/jobs.json");
  const branch = env("GITHUB_BRANCH", "main");

  if (!token || !owner || !repo) {
    console.log("GitHub push skipped (set GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO)");
    return { pushed: false };
  }

  const content = Buffer.from(JSON.stringify(jobs, null, 2) + "\n", "utf8").toString(
    "base64"
  );

  const committerName = env("GITHUB_COMMITTER_NAME", "Chrismash321");
  const committerEmail = env(
    "GITHUB_COMMITTER_EMAIL",
    "lmashelachristopher@gmail.com"
  );

  const body = {
    message: `chore(jobs): weekly sync ${today()} (${jobs.length} listings)`,
    content,
    branch,
    committer: { name: committerName, email: committerEmail },
    author: { name: committerName, email: committerEmail },
  };
  if (sha) body.sha = sha;

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "stride-n8n-jobs",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub push failed ${res.status}: ${text.slice(0, 400)}`);
  }

  const data = await res.json();
  return {
    pushed: true,
    commit: data.commit?.sha,
    html_url: data.content?.html_url,
  };
}

async function main() {
  console.log("Stride weekly jobs sync");
  console.log(`  dry-run=${DRY_RUN} no-push=${NO_PUSH}`);

  const remotive = await fetchRemotive().catch((err) => {
    console.warn("Remotive failed:", err.message);
    return [];
  });
  console.log(`  Remotive: ${remotive.length}`);

  const adzuna = await fetchAdzunaAll();
  console.log(`  Adzuna total: ${adzuna.length}`);

  let existing = [];
  let sha = null;
  try {
    const gh = await loadExistingFromGithub();
    existing = gh.jobs;
    sha = gh.sha;
    console.log(`  Existing on GitHub: ${existing.length}`);
  } catch (err) {
    console.warn("Could not read existing GitHub file:", err.message);
  }

  // Prefer freshly fetched rows; keep older unique listings so the feed does not shrink to zero
  const merged = sortJobs(dedupe([...adzuna, ...remotive, ...existing]));
  console.log(`  Merged unique: ${merged.length}`);

  await mkdir(OUT_DIR, { recursive: true });
  const pretty = JSON.stringify(merged, null, 2) + "\n";
  await writeFile(OUT_FILE, pretty, "utf8");
  console.log(`  Wrote ${OUT_FILE}`);

  // Also write a tiny summary for n8n to surface
  const summary = {
    ran_at: new Date().toISOString(),
    count: merged.length,
    sources: merged.reduce((acc, j) => {
      acc[j.source] = (acc[j.source] || 0) + 1;
      return acc;
    }, {}),
    dry_run: DRY_RUN,
  };
  await writeFile(
    path.join(OUT_DIR, "last-run.json"),
    JSON.stringify(summary, null, 2) + "\n",
    "utf8"
  );

  if (NO_PUSH) {
    console.log("Push skipped.");
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  const result = await pushToGithub(merged, sha);
  console.log("GitHub:", result);
  console.log(JSON.stringify({ ...summary, github: result }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

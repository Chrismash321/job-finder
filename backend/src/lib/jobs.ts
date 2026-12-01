import { readFile } from "fs/promises";
import path from "path";
import { chatCompletion } from "./groq.js";

export type LiveJob = {
  id: string;
  source: string;
  title: string;
  company: string;
  location: string;
  url: string;
  tags: string[];
  description: string;
  category?: string;
  industry?: string;
  salary?: string | null;
  postingDate?: string | null;
};

export type RankedJob = LiveJob & {
  matchScore: number;
  reason: string;
};

type LocalJob = {
  title?: string;
  company?: string;
  location?: string;
  description?: string | null;
  requirements?: string | null;
  salary?: string | null;
  posting_date?: string | null;
  link?: string;
  company_url?: string | null;
  category?: string | null;
  industry?: string | null;
  source?: string | null;
  logo_url?: string | null;
};

function tokenize(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]/g)
    .filter((t) => t.length > 2);
}

function roughScore(cvTokens: Set<string>, job: LiveJob) {
  const hay = tokenize(
    `${job.title} ${job.company} ${job.tags.join(" ")} ${job.category || ""} ${job.industry || ""} ${job.description.slice(0, 1400)}`
  );
  let hits = 0;
  for (const token of hay) {
    if (cvTokens.has(token)) hits += 1;
  }
  return hits;
}

function toLiveJob(job: LocalJob, index: number): LiveJob {
  const title = String(job.title || "Untitled role");
  const company = String(job.company || "Unknown company");
  const link = String(job.link || "");
  const descriptionParts = [
    job.description || "",
    job.requirements ? `Requirements: ${job.requirements}` : "",
    job.salary ? `Salary: ${job.salary}` : "",
    job.category ? `Category: ${job.category}` : "",
    job.industry ? `Industry: ${job.industry}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    id: `local-${index}-${Buffer.from(`${company}|${title}|${link}`)
      .toString("base64url")
      .slice(0, 24)}`,
    source: String(job.source || "jobs.json"),
    title,
    company,
    location: String(job.location || "South Africa"),
    url: link,
    tags: [job.category, job.industry].filter(Boolean).map(String),
    description: descriptionParts.slice(0, 4000),
    category: job.category || undefined,
    industry: job.industry || undefined,
    salary: job.salary ?? null,
    postingDate: job.posting_date ?? null,
  };
}

/** Sole job catalog: project-root jobs.json (no external job APIs). */
export async function fetchLocalJobs(): Promise<LiveJob[]> {
  const filePath = path.join(process.cwd(), "jobs.json");
  const raw = await readFile(filePath, "utf8");
  const parsed = JSON.parse(raw) as LocalJob[];
  if (!Array.isArray(parsed)) return [];
  return parsed.map((job, index) => toLiveJob(job, index));
}

function keywordRank(
  all: LiveJob[],
  cvTokens: Set<string>,
  limit = 8
): RankedJob[] {
  return [...all]
    .map((job) => {
      const hits = roughScore(cvTokens, job);
      const matchScore = Math.min(95, Math.round(hits * 4));
      return {
        ...job,
        matchScore,
        reason:
          hits > 0
            ? `Keyword overlap with your CV (${hits} matching terms in jobs.json).`
            : "From your local jobs.json feed — review fit manually.",
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

export async function discoverJobsForCv(cvText: string): Promise<{
  ranked: RankedJob[];
  scanned: number;
  sources: string[];
  catalog: string;
}> {
  const all = await fetchLocalJobs();
  const sources = [...new Set(all.map((j) => j.source))].slice(0, 12);
  const cvTokens = new Set(tokenize(cvText));

  const shortlist = [...all]
    .map((job) => ({ job, score: roughScore(cvTokens, job) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .map((x) => x.job);

  if (shortlist.length === 0) {
    return {
      ranked: [],
      scanned: all.length,
      sources: sources.length ? sources : ["jobs.json"],
      catalog: "jobs.json",
    };
  }

  const catalog = shortlist.map((job, i) => ({
    i,
    title: job.title,
    company: job.company,
    location: job.location,
    source: job.source,
    category: job.category,
    excerpt: job.description.slice(0, 180),
  }));

  try {
    const raw = await chatCompletion(
      [
        {
          role: "system",
          content: `Rank jobs from a local jobs.json feed for a CV. Return ONLY JSON:
{"matches":[{"i":0,"matchScore":0-100,"reason":"short why"}]}
Pick up to 8. Prefer junior/intern/graduate when CV is student-level.`,
        },
        {
          role: "user",
          content: `CV:
${cvText.slice(0, 1800)}

JOBS FROM jobs.json:
${JSON.stringify(catalog)}`,
        },
      ],
      0.2,
      700
    );

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Could not parse ranking JSON");
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      matches?: { i: number; matchScore: number; reason: string }[];
    };

    const ranked: RankedJob[] = (parsed.matches || [])
      .map((m) => {
        const job = shortlist[m.i];
        if (!job) return null;
        return {
          ...job,
          matchScore: Math.max(0, Math.min(100, Number(m.matchScore) || 0)),
          reason: String(m.reason || "Potential fit based on your CV."),
        };
      })
      .filter(Boolean) as RankedJob[];

    ranked.sort((a, b) => b.matchScore - a.matchScore);

    if (ranked.length > 0) {
      return {
        ranked: ranked.slice(0, 8),
        scanned: all.length,
        sources: sources.length ? sources : ["jobs.json"],
        catalog: "jobs.json",
      };
    }
  } catch {
    // Groq rate limits / parse errors — still return jobs.json matches
  }

  return {
    ranked: keywordRank(all, cvTokens, 8),
    scanned: all.length,
    sources: sources.length ? sources : ["jobs.json"],
    catalog: "jobs.json",
  };
}

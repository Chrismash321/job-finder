"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type RankedJob = {
  id: string;
  source: string;
  title: string;
  company: string;
  location: string;
  url: string;
  tags: string[];
  description: string;
  matchScore: number;
  reason: string;
};

export function DiscoverClient() {
  const router = useRouter();
  const [profileCv, setProfileCv] = useState("");
  const [savingCv, setSavingCv] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [jobs, setJobs] = useState<RankedJob[]>([]);
  const [meta, setMeta] = useState<{ scanned: number; sources: string[] } | null>(
    null
  );

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.user?.profileCv) setProfileCv(data.user.profileCv);
      })
      .catch(() => undefined);
  }, []);

  async function saveCv(e: FormEvent) {
    e.preventDefault();
    setSavingCv(true);
    setError("");
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileCv }),
    });
    const data = await res.json();
    setSavingCv(false);
    if (!res.ok) {
      setError(data.error || "Could not save CV");
      return;
    }
  }

  async function discover() {
    setLoading(true);
    setError("");
    setJobs([]);
    setMeta(null);

    if (profileCv.trim().length >= 40) {
      await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileCv }),
      });
    }

    const res = await fetch("/api/jobs/discover", { method: "POST" });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Discovery failed");
      return;
    }

    setJobs(data.ranked || []);
    setMeta({ scanned: data.scanned || 0, sources: data.sources || [] });
  }

  async function importJob(job: RankedJob) {
    setImportingId(job.id);
    setError("");
    const res = await fetch("/api/jobs/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: job.company,
        role: job.title,
        jobText: `${job.title} at ${job.company}\nLocation: ${job.location}\nSource: ${job.source}\nURL: ${job.url}\nTags: ${job.tags.join(", ")}\n\n${job.description}`,
        source: job.source,
        sourceUrl: job.url,
        matchScoreHint: job.matchScore,
        reason: job.reason,
        runFullAnalysis: true,
      }),
    });
    const data = await res.json();
    setImportingId(null);

    if (!res.ok) {
      setError(data.error || "Import failed");
      return;
    }

    router.push(`/applications/${data.applicationId}`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <section className="panel rounded-[28px] p-6 sm:p-7">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
          Local job discovery
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          Jobs that match your CV
        </h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Stride ranks roles from your project&apos;s <code>jobs.json</code>{" "}
          file (PNet, LinkedIn, company ATS, and more already in that feed) —
          no external job APIs. Groq picks the best fits for your pipeline.
        </p>

        <form onSubmit={saveCv} className="mt-6 space-y-3">
          <label className="block text-sm font-semibold">
            Your profile CV
            <textarea
              className="input mt-2 min-h-36 resize-y"
              value={profileCv}
              onChange={(e) => setProfileCv(e.target.value)}
              placeholder="Paste skills, projects, education, and what roles you want…"
              required
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn-ghost" disabled={savingCv}>
              {savingCv ? "Saving…" : "Save profile"}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={discover}
              disabled={loading}
            >
              {loading ? "Scanning jobs.json…" : "Find matching jobs"}
            </button>
          </div>
        </form>

        {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
        {meta && (
          <p className="mt-4 text-sm text-ink/55">
            Scanned {meta.scanned} roles in jobs.json
            {meta.sources.length
              ? ` (${meta.sources.slice(0, 4).join(", ")}${meta.sources.length > 4 ? "…" : ""})`
              : ""}{" "}
            · showing top matches
          </p>
        )}
      </section>

      <section className="space-y-3">
        {jobs.map((job) => (
          <article key={job.id} className="panel rounded-3xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-teal/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-teal-deep">
                    {job.source}
                  </span>
                  <span className="text-xs text-ink/45">{job.location}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold leading-tight">
                  {job.title}
                </h2>
                <p className="mt-1 text-sm font-semibold text-ink/70">
                  {job.company}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink/75">
                  {job.reason}
                </p>
                {job.tags.length > 0 && (
                  <p className="mt-3 text-xs text-ink/45">
                    {job.tags.slice(0, 8).join(" · ")}
                  </p>
                )}
              </div>
              <div className="rounded-3xl bg-ink px-4 py-3 text-center text-paper">
                <p className="text-[10px] uppercase tracking-wide text-paper/55">
                  Match
                </p>
                <p className="font-display text-3xl font-bold">{job.matchScore}%</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                className="btn-primary text-sm"
                disabled={importingId === job.id}
                onClick={() => importJob(job)}
              >
                {importingId === job.id
                  ? "Adding + analyzing…"
                  : "Add to pipeline"}
              </button>
              {job.url && (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost text-sm"
                >
                  View original
                </a>
              )}
            </div>
          </article>
        ))}

        {!loading && jobs.length === 0 && (
          <div className="panel rounded-3xl px-5 py-10 text-center text-ink/55">
            Save your CV, then scan <code>jobs.json</code>. Matches appear here
            ranked for you.
          </div>
        )}
      </section>

      <p className="text-center text-sm text-ink/45">
        Prefer paste-a-job mode?{" "}
        <Link href="/analyze" className="font-semibold text-teal-deep">
          Manual analysis
        </Link>
      </p>
    </div>
  );
}

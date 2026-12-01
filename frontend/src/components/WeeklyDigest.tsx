"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type DigestJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  source: string;
  description: string;
  tags: string[];
  matchScore: number;
  reason: string;
};

type DigestPayload = {
  ready: boolean;
  message?: string;
  title?: string;
  greeting?: string;
  weekKey?: string;
  scanned?: number;
  jobs?: DigestJob[];
  error?: string;
};

export function WeeklyDigest() {
  const router = useRouter();
  const [data, setData] = useState<DigestPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/digest")
      .then((r) => r.json())
      .then((payload: DigestPayload) => {
        if (cancelled) return;
        if (payload.weekKey) {
          const dismissed = localStorage.getItem(`stride-digest-dismissed:${payload.weekKey}`);
          if (dismissed === "1") setHidden(true);
        }
        setData(payload);
      })
      .catch(() => {
        if (!cancelled) setData({ ready: false, message: "Could not load digest." });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function dismiss() {
    if (data?.weekKey) {
      localStorage.setItem(`stride-digest-dismissed:${data.weekKey}`, "1");
    }
    setHidden(true);
  }

  async function importJob(job: DigestJob) {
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
    const payload = await res.json();
    setImportingId(null);
    if (!res.ok) {
      setError(payload.error || "Import failed");
      return;
    }
    router.push(`/applications/${payload.applicationId}`);
    router.refresh();
  }

  if (loading) {
    return (
      <section className="panel rounded-[28px] p-5 text-sm text-ink/55">
        Preparing your weekly job digest…
      </section>
    );
  }

  if (hidden || !data) return null;

  if (!data.ready) {
    return (
      <section className="panel rounded-[28px] border border-amber/30 bg-amber/10 p-5">
        <p className="font-display text-xl font-bold">Weekly digest</p>
        <p className="mt-2 text-sm text-ink/70">
          {data.message || "Save a profile CV to get matched jobs each week."}
        </p>
        <Link href="/discover" className="btn-primary mt-4 inline-flex text-sm">
          Set up discovery
        </Link>
      </section>
    );
  }

  const jobs = data.jobs || [];

  return (
    <section className="panel relative overflow-hidden rounded-[28px] p-6">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-teal via-amber to-teal-deep" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
            {data.title || "Weekly digest"}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
            Your top matches this week
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink/65">{data.greeting}</p>
          {typeof data.scanned === "number" && (
            <p className="mt-1 text-xs text-ink/45">
              Ranked from {data.scanned} listings in jobs.json
            </p>
          )}
        </div>
        <button type="button" onClick={dismiss} className="btn-ghost px-3 py-2 text-xs">
          Dismiss for this week
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {jobs.map((job) => (
          <article
            key={job.id}
            className="rounded-3xl border border-[var(--line)] bg-white/80 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-teal-deep">
                  {job.source}
                </p>
                <h3 className="mt-1 text-sm font-semibold leading-snug">{job.title}</h3>
                <p className="mt-1 text-xs text-ink/55">
                  {job.company} · {job.location}
                </p>
              </div>
              <p className="font-display text-xl font-bold text-ink">{job.matchScore}%</p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink/70">{job.reason}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary px-3 py-2 text-xs"
                disabled={importingId === job.id}
                onClick={() => importJob(job)}
              >
                {importingId === job.id ? "Adding…" : "Add to pipeline"}
              </button>
              {job.url ? (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost px-3 py-2 text-xs"
                >
                  Open
                </a>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

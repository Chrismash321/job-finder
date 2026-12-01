"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ApplyPackTemplate,
  downloadApplyPackBundle,
  downloadApplyPackDocument,
  type ApplyPackDocKind,
} from "@/lib/applyPack";

type AppData = {
  id: string;
  company: string;
  role: string;
  status: string;
  source?: string;
  sourceUrl?: string;
  matchScore: number;
  summary: string;
  cvText?: string;
  strengths: string[];
  gaps: string[];
  coverLetter: string;
  cvBullets: string[];
  interviewQs: string[];
  roadmap: string[];
};

const TEMPLATES: { id: ApplyPackTemplate; label: string; blurb: string }[] = [
  {
    id: "modern",
    label: "Modern",
    blurb: "Teal banner — like The Intake modern sheet",
  },
  {
    id: "classic",
    label: "Classic",
    blurb: "Serif header with accent rule",
  },
  {
    id: "minimal",
    label: "Minimal",
    blurb: "Clean spacing, quiet typography",
  },
];

export function ApplicationDetail({
  application,
  candidateName,
  candidateEmail,
}: {
  application: AppData;
  candidateName: string;
  candidateEmail?: string;
}) {
  const [packing, setPacking] = useState(false);
  const [template, setTemplate] = useState<ApplyPackTemplate>("modern");

  const packData = useMemo(
    () => ({
      candidateName,
      candidateEmail,
      company: application.company,
      role: application.role,
      matchScore: application.matchScore,
      summary: application.summary,
      coverLetter: application.coverLetter,
      cvText: application.cvText,
      cvBullets: application.cvBullets,
      strengths: application.strengths,
      gaps: application.gaps,
      interviewQs: application.interviewQs,
      roadmap: application.roadmap,
    }),
    [application, candidateEmail, candidateName]
  );

  async function downloadAll() {
    setPacking(true);
    try {
      await downloadApplyPackBundle(packData, template);
    } finally {
      setPacking(false);
    }
  }

  async function downloadOne(kind: ApplyPackDocKind) {
    setPacking(true);
    try {
      await downloadApplyPackDocument(kind, packData, template);
    } finally {
      setPacking(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel rounded-[28px] p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
              {application.company}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {application.role}
            </h1>
            <p className="mt-3 max-w-2xl text-ink/70">{application.summary}</p>
            {application.source && application.source !== "manual" && (
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-ink/45">
                Source: {application.source}
                {application.sourceUrl ? (
                  <>
                    {" · "}
                    <a
                      href={application.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-teal-deep"
                    >
                      Open listing
                    </a>
                  </>
                ) : null}
              </p>
            )}
          </div>
          <div className="rounded-3xl bg-ink px-5 py-4 text-center text-paper">
            <p className="text-xs uppercase tracking-wide text-paper/60">
              Match score
            </p>
            <p className="font-display text-4xl font-bold">
              {application.matchScore}%
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/interview/${application.id}`}
            className="btn-ghost"
          >
            Voice interview
          </Link>
        </div>
      </section>

      <section className="panel rounded-[28px] p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
          Apply pack
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
          Download Word apply pack
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink/65">
          Templates inspired by{" "}
          <a
            href="https://github.com/kksambo/theintake"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-teal-deep"
          >
            The Intake
          </a>{" "}
          — gets a ZIP folder with 4 styled <strong>.docx</strong> files (cover
          letter, CV, interview prep, fit report).
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {TEMPLATES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTemplate(item.id)}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                template === item.id
                  ? "border-teal bg-teal/10"
                  : "border-[var(--line)] bg-white/70 hover:border-teal/40"
              }`}
            >
              <p className="font-semibold">{item.label}</p>
              <p className="mt-1 text-xs text-ink/55">{item.blurb}</p>
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary text-sm"
            disabled={packing}
            onClick={downloadAll}
          >
            {packing ? "Building ZIP…" : "Download ZIP (all Word docs)"}
          </button>
          <button
            type="button"
            className="btn-ghost text-sm"
            disabled={packing}
            onClick={() => void downloadOne("cover-letter")}
          >
            Cover letter.docx
          </button>
          <button
            type="button"
            className="btn-ghost text-sm"
            disabled={packing}
            onClick={() => void downloadOne("cv")}
          >
            CV.docx
          </button>
          <button
            type="button"
            className="btn-ghost text-sm"
            disabled={packing}
            onClick={() => void downloadOne("interview-prep")}
          >
            Interview prep.docx
          </button>
          <button
            type="button"
            className="btn-ghost text-sm"
            disabled={packing}
            onClick={() => void downloadOne("fit-report")}
          >
            Fit report.docx
          </button>
        </div>
        <p className="mt-3 text-xs text-ink/45">
          ZIP opens as a folder with numbered .docx files — edit in Word or Google
          Docs.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel rounded-3xl p-5">
          <h2 className="font-display text-xl font-bold">Strengths</h2>
          <ul className="mt-3 space-y-2">
            {application.strengths.map((item) => (
              <li key={item} className="rounded-2xl bg-teal/10 px-3 py-2 text-sm">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="panel rounded-3xl p-5">
          <h2 className="font-display text-xl font-bold">Gaps to close</h2>
          <ul className="mt-3 space-y-2">
            {application.gaps.map((item) => (
              <li key={item} className="rounded-2xl bg-amber/15 px-3 py-2 text-sm">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="panel rounded-3xl p-5">
        <h2 className="font-display text-xl font-bold">Tailored CV bullets</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          {application.cvBullets.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="panel rounded-3xl p-5">
        <h2 className="font-display text-xl font-bold">Cover letter</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink/85">
          {application.coverLetter}
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel rounded-3xl p-5">
          <h2 className="font-display text-xl font-bold">Likely interview Qs</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            {application.interviewQs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>
        <div className="panel rounded-3xl p-5">
          <h2 className="font-display text-xl font-bold">30-day roadmap</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            {application.roadmap.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}

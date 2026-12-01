"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const SAMPLE_JOB = `Junior Software Developer — Cape Town / Hybrid
Requirements:
- Studying or completed Computer Science / IT diploma or degree
- Comfortable with Python or JavaScript
- Understanding of databases (SQL)
- Can explain projects clearly
- Eager to learn Git, APIs, and testing
Nice to have: React, Streamlit, or any AI/ML coursework`;

const SAMPLE_CV = `Sicelo — IT / Computer Science student
Projects:
- Built a hotel booking demo app with forms and basic CRUD
- Explored machine learning basics (SVM presentation)
- Comfortable with Python and learning web development
Skills: Python, HTML/CSS, Git basics, problem solving
Looking for: junior developer / internship roles where I can learn fast`;

export function AnalyzeForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function fillSample() {
    const form = document.getElementById("analyze-form") as HTMLFormElement;
    (form.elements.namedItem("company") as HTMLInputElement).value =
      "Nova Labs";
    (form.elements.namedItem("role") as HTMLInputElement).value =
      "Junior Software Developer";
    (form.elements.namedItem("jobText") as HTMLTextAreaElement).value =
      SAMPLE_JOB;
    (form.elements.namedItem("cvText") as HTMLTextAreaElement).value =
      SAMPLE_CV;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: form.get("company"),
        role: form.get("role"),
        jobText: form.get("jobText"),
        cvText: form.get("cvText"),
      }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Analysis failed");
      return;
    }

    router.push(`/applications/${data.applicationId}`);
    router.refresh();
  }

  return (
    <div className="panel rounded-[28px] p-6 sm:p-7">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
        New analysis
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
        Match a job to your CV
      </h1>
      <p className="mt-2 max-w-2xl text-ink/65">
        Paste the job post and your CV/profile. Groq returns a score, gaps,
        cover letter, and interview prep — then saves it to your pipeline.
      </p>

      <div className="mt-5">
        <button type="button" onClick={fillSample} className="btn-ghost text-sm">
          Load sample job + CV
        </button>
      </div>

      <form id="analyze-form" onSubmit={onSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Company
            <input className="input mt-2" name="company" required />
          </label>
          <label className="block text-sm font-semibold">
            Role
            <input className="input mt-2" name="role" required />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Job description
          <textarea
            className="input mt-2 min-h-40 resize-y"
            name="jobText"
            required
            placeholder="Paste the full job post here…"
          />
        </label>
        <label className="block text-sm font-semibold">
          Your CV / profile
          <textarea
            className="input mt-2 min-h-40 resize-y"
            name="cvText"
            required
            placeholder="Paste your CV, projects, and skills…"
          />
        </label>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button className="btn-primary" disabled={loading}>
          {loading ? "Analyzing with Groq…" : "Generate career plan"}
        </button>
      </form>
    </div>
  );
}

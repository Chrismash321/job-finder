import Link from "next/link";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/server-api";

export const dynamic = "force-dynamic";

async function HomeContent() {
  const user = await getSessionUser();

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="drift absolute -left-10 top-24 h-64 w-64 rounded-full bg-teal/20 blur-3xl" />
        <div
          className="drift absolute right-0 top-40 h-72 w-72 rounded-full bg-amber/20 blur-3xl"
          style={{ animationDelay: "1.2s" }}
        />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="brand-mark text-2xl font-extrabold text-ink">Stride</div>
        <nav className="flex items-center gap-3">
          {user ? (
            <Link href="/dashboard" className="btn-primary">
              Open pipeline
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Log in
              </Link>
              <Link href="/register" className="btn-primary">
                Start free
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[78vh] w-full max-w-6xl items-end gap-10 px-6 pb-16 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="rise">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.22em] text-teal-deep">
            Real problem · Youth job search
          </p>
          <h1 className="brand-mark max-w-xl text-5xl font-extrabold leading-[0.92] text-ink sm:text-6xl lg:text-7xl">
            Stride
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/75">
            Stop sending the same CV into the void. Paste a job + your profile —
            get a match score, tailored cover letter, gap plan, and mock
            interview.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={user ? "/analyze" : "/register"}
              className="btn-primary"
            >
              {user ? "Analyze a job" : "Build my first match"}
            </Link>
            <Link href={user ? "/dashboard" : "/login"} className="btn-ghost">
              View pipeline
            </Link>
          </div>
        </div>

        <div
          className="rise relative overflow-hidden rounded-[28px] bg-ink p-7 text-paper sm:p-8"
          style={{ animationDelay: "120ms" }}
        >
          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-teal/30 blur-2xl" />
          <p className="relative text-sm font-semibold uppercase tracking-[0.18em] text-amber">
            What Stride does
          </p>
          <ol className="relative mt-6 space-y-5">
            <li>
              <p className="font-display text-xl font-bold">1. Discover real SA jobs</p>
              <p className="mt-1 text-sm text-paper/65">
                Match your CV against the listings already in jobs.json
              </p>
            </li>
            <li>
              <p className="font-display text-xl font-bold">2. Rewrite the pitch</p>
              <p className="mt-1 text-sm text-paper/65">
                Cover letter + CV bullets tailored to that role
              </p>
            </li>
            <li>
              <p className="font-display text-xl font-bold">3. Practice the interview</p>
              <p className="mt-1 text-sm text-paper/65">
                Groq plays hiring manager — feedback after every answer
              </p>
            </li>
          </ol>
        </div>
      </section>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-6 py-16 text-ink/60">
          Loading Stride…
        </main>
      }
    >
      <HomeContent />
    </Suspense>
  );
}

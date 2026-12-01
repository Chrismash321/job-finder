import Link from "next/link";
import { apiFetch, getSessionUser } from "@/lib/server-api";
import { WeeklyDigest } from "@/components/WeeklyDigest";

export const dynamic = "force-dynamic";

type ApplicationRow = {
  id: string;
  company: string;
  role: string;
  matchScore: number;
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const res = await apiFetch("/api/applications");
  const data = res.ok ? await res.json() : { applications: [] };
  const applications = (data.applications || []) as ApplicationRow[];

  const avgMatch =
    applications.length === 0
      ? 0
      : Math.round(
          applications.reduce((sum, a) => sum + a.matchScore, 0) /
            applications.length
        );

  const highFit = applications.filter((a) => a.matchScore >= 70).length;

  return (
    <div className="space-y-6">
      <section className="panel rise rounded-[28px] p-7">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
          Application pipeline
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
          Your job hunt, with a brain
        </h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Every saved analysis lives here — open a role to download your apply
          pack or practice the interview.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/discover" className="btn-primary">
            Discover matching jobs
          </Link>
          <Link href="/analyze" className="btn-ghost">
            Paste a job manually
          </Link>
        </div>
      </section>

      <WeeklyDigest />

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Tracked roles", value: applications.length },
          { label: "Avg match score", value: `${avgMatch}%` },
          { label: "Strong fits (70%+)", value: highFit },
        ].map((stat, i) => (
          <div
            key={stat.label}
            className="panel rise rounded-3xl p-5"
            style={{ animationDelay: `${80 + i * 60}ms` }}
          >
            <p className="text-sm text-ink/55">{stat.label}</p>
            <p className="mt-2 font-display text-4xl font-bold">{stat.value}</p>
          </div>
        ))}
      </section>

      <section className="panel rounded-[28px] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Your roles
          </h2>
          <span className="text-sm text-ink/45">{applications.length} total</span>
        </div>

        {applications.length === 0 ? (
          <p className="rounded-2xl bg-mist/40 px-4 py-10 text-center text-sm text-ink/50">
            No roles yet. Discover matches from jobs.json or paste a job ad.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {applications.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/applications/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 transition hover:bg-mist/30 sm:px-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold leading-tight">{item.role}</p>
                    <p className="mt-1 text-sm text-ink/55">{item.company}</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-teal-deep">
                    {item.matchScore}% match
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

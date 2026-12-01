"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Pipeline" },
  { href: "/discover", label: "Discover jobs" },
  { href: "/analyze", label: "Paste a job" },
  {
    href: "https://theintake.co.za",
    label: "Job listings",
    external: true,
  },
];

export function AppShell({
  userName,
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl gap-6 px-4 py-6 lg:px-6">
      <aside className="glass sticky top-6 hidden h-[calc(100vh-3rem)] w-60 shrink-0 flex-col rounded-3xl p-5 md:flex">
        <Link href="/" className="brand-mark text-2xl font-extrabold">
          Stride
        </Link>
        <p className="mt-2 text-sm text-ink/55">Career copilot · {userName}</p>
        <nav className="mt-8 flex flex-1 flex-col gap-2">
          {links.map((link) => {
            const className =
              "rounded-2xl px-4 py-3 text-sm font-semibold transition text-ink/70 hover:bg-white/70 hover:text-ink";
            if (link.external) {
              return (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={className}
                >
                  {link.label}
                </a>
              );
            }
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-ink text-paper"
                    : "text-ink/70 hover:bg-white/70 hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <button onClick={logout} className="btn-ghost w-full text-sm">
          Log out
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between gap-3 md:hidden">
          <Link href="/" className="brand-mark text-xl font-extrabold">
            Stride
          </Link>
          <div className="flex gap-2">
            {links.map((link) =>
              link.external ? (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost px-3 py-2 text-xs"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className="btn-ghost px-3 py-2 text-xs"
                >
                  {link.label}
                </Link>
              ),
            )}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

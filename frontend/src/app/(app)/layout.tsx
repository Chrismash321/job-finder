import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server-api";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

async function AppFrame({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <AppShell userName={user.name}>{children}</AppShell>;
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-16 text-ink/60">
          Loading workspace…
        </div>
      }
    >
      <AppFrame>{children}</AppFrame>
    </Suspense>
  );
}

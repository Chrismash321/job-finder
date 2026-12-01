import { notFound } from "next/navigation";
import { apiFetch, getSessionUser } from "@/lib/server-api";
import { ApplicationDetail } from "@/components/ApplicationDetail";

export const dynamic = "force-dynamic";

export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const res = await apiFetch(`/api/applications/${id}`);
  if (res.status === 404) notFound();
  if (!res.ok) notFound();

  const data = await res.json();
  const application = data.application;
  if (!application) notFound();

  return (
    <ApplicationDetail
      candidateName={user.name}
      candidateEmail={user.email}
      application={application}
    />
  );
}

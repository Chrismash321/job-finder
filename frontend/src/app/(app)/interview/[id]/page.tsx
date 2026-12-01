import { notFound } from "next/navigation";
import { apiFetch, getSessionUser } from "@/lib/server-api";
import { InterviewClient } from "@/components/InterviewClient";

export const dynamic = "force-dynamic";

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const res = await apiFetch(`/api/applications/${id}`);
  if (!res.ok) notFound();
  const data = await res.json();
  const application = data.application;
  if (!application) notFound();

  return (
    <InterviewClient
      applicationId={application.id}
      role={application.role}
      company={application.company}
    />
  );
}

import { cookies } from "next/headers";

export function backendUrl() {
  return (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "http://localhost:4000"
  );
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const jar = await cookies();
  const cookieHeader = jar
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const headers = new Headers(init.headers || {});
  if (cookieHeader) headers.set("cookie", cookieHeader);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  return fetch(`${backendUrl()}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

export async function getSessionUser() {
  const res = await apiFetch("/api/auth/me");
  if (!res.ok) return null;
  const data = (await res.json()) as {
    user?: { id: string; name: string; email: string; createdAt?: string };
  };
  return data.user || null;
}

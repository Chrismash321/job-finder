"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not create account");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-10">
      <Link href="/" className="brand-mark mb-8 text-3xl font-extrabold">
        Stride
      </Link>
      <div className="panel rise rounded-3xl p-7">
        <h1 className="font-display text-3xl font-bold tracking-tight">Create account</h1>
        <p className="mt-2 text-sm text-ink/60">
          Save job matches, cover letters, and interview practice in your account.
        </p>
        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <label className="block text-sm font-semibold">
            Name
            <input className="input mt-2" name="name" required minLength={2} />
          </label>
          <label className="block text-sm font-semibold">
            Email
            <input className="input mt-2" name="email" type="email" required />
          </label>
          <label className="block text-sm font-semibold">
            Password
            <input
              className="input mt-2"
              name="password"
              type="password"
              required
              minLength={6}
            />
          </label>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="mt-5 text-sm text-ink/60">
          Already have one?{" "}
          <Link href="/login" className="font-semibold text-teal-deep">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Login failed");
      return;
    }
    router.push(params.get("next") || "/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-10">
      <Link href="/" className="brand-mark mb-8 text-3xl font-extrabold">
        Stride
      </Link>
      <div className="panel rise rounded-3xl p-7">
        <h1 className="font-display text-3xl font-bold tracking-tight">Welcome back</h1>
        <p className="mt-2 text-sm text-ink/60">Log in to open your job pipeline.</p>
        <div className="mt-4 rounded-2xl bg-mist/70 px-4 py-3 text-sm text-ink/75">
          <p className="font-semibold text-ink">Demo account</p>
          <p className="mt-1">
            Email: <code>demo@stride.app</code>
            <br />
            Password: <code>demo1234</code>
          </p>
        </div>
        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <label className="block text-sm font-semibold">
            Email
            <input className="input mt-2" name="email" type="email" required />
          </label>
          <label className="block text-sm font-semibold">
            Password
            <input className="input mt-2" name="password" type="password" required />
          </label>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "Signing in…" : "Log in"}
          </button>
        </form>
        <p className="mt-5 text-sm text-ink/60">
          New here?{" "}
          <Link href="/register" className="font-semibold text-teal-deep">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

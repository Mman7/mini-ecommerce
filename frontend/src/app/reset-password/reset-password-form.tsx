"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { request } from "@/src/api/client.api";

export default function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await request("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setCompleted(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bg-background text-foreground flex min-h-dvh items-center justify-center px-4 py-16">
      <section className="glass-panel w-full max-w-md rounded-lg p-6 sm:p-8">
        <Link
          href="/login"
          className="meta-font text-text-muted hover:text-primary-soft mb-8 inline-flex items-center gap-2 text-xs"
        >
          <ArrowLeft size={14} /> Back to login
        </Link>
        <p className="meta-font text-primary mb-2 text-xs tracking-[0.16em] uppercase">
          Account recovery
        </p>
        <h1 className="heading-font text-foreground text-3xl font-semibold">
          {completed ? "Password updated" : "Choose a new password"}
        </h1>
        {completed ? (
          <p role="status" className="text-text-muted mt-3 text-sm">
            Your password has been reset. You can now sign in with your new password.
          </p>
        ) : !token ? (
          <p role="alert" className="text-text-muted mt-3 text-sm">
            This reset link is missing or invalid. Request a new link to continue.
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <p className="text-text-muted text-sm">
              Use at least 12 characters with uppercase, lowercase, and a number.
            </p>
            <label className="block text-sm" htmlFor="password">New password</label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="border-border bg-background/70 focus:border-primary w-full rounded-md border px-3 py-2.5 outline-none"
            />
            <label className="block text-sm" htmlFor="confirm-password">Confirm password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="border-border bg-background/70 focus:border-primary w-full rounded-md border px-3 py-2.5 outline-none"
            />
            {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-medium disabled:opacity-60"
            >
              {loading && <LoaderCircle className="animate-spin" size={16} />}
              Update password
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

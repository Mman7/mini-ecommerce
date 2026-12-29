"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, MailCheck } from "lucide-react";
import Link from "next/link";
import { request } from "@/src/api/client.api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await request("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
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
        {submitted ? (
          <div role="status" aria-live="polite">
            <MailCheck className="text-primary mb-4" size={30} />
            <h1 className="heading-font text-foreground text-3xl font-semibold">
              Check your inbox
            </h1>
            <p className="text-text-muted mt-3 text-sm leading-6">
              If an account exists for {email}, we sent a password reset link.
              The link expires in 30 minutes.
            </p>
          </div>
        ) : (
          <>
            <p className="meta-font text-primary mb-2 text-xs tracking-[0.16em] uppercase">
              Account recovery
            </p>
            <h1 className="heading-font text-foreground text-3xl font-semibold">
              Forgot password?
            </h1>
            <p className="text-text-muted mt-2 text-sm">
              Enter the email address for your account and we’ll send a reset link.
            </p>
            <form className="mt-6 space-y-4" onSubmit={submit}>
              <label className="block text-sm" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="border-border bg-background/70 focus:border-primary w-full rounded-md border px-3 py-2.5 outline-none"
              />
              {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-medium disabled:opacity-60"
              >
                {loading && <LoaderCircle className="animate-spin" size={16} />}
                Send reset link
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

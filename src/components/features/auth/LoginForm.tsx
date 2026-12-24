"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { resendConfirmationEmail, signInWithEmail } from "@/lib/api/auth";
import { AppError, toUserMessage } from "@/lib/errors";
import { getSafeNextPath } from "@/lib/utils/safeNext";

export interface LoginFormProps {
  nextPath: string | null;
  allowedDomain: string;
}

/**
 * Email + password login form with friendly errors and confirmation resend state.
 */
export function LoginForm({ nextPath, allowedDomain }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const safeNext = getSafeNextPath(nextPath);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setInfoMessage(null);
    setEmailError(null);
    setPasswordError(null);
    setNeedsConfirmation(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Please enter your email address.");
      return;
    }
    if (!password.trim()) {
      setPasswordError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      router.push(safeNext);
      router.refresh();
    } catch (error) {
      if (error instanceof AppError && error.code === "AUTH_UNCONFIRMED") {
        setNeedsConfirmation(true);
      }
      setFormError(toUserMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (resending) return;
    setResending(true);
    setFormError(null);
    setInfoMessage(null);
    try {
      await resendConfirmationEmail(email);
      setInfoMessage(
        "Confirmation email sent. Please check your college inbox (and spam folder)."
      );
    } catch (error) {
      setFormError(toUserMessage(error));
    } finally {
      setResending(false);
    }
  }

  const signupHref =
    safeNext !== "/" ? `/signup?next=${encodeURIComponent(safeNext)}` : "/signup";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field
        id="login-email"
        name="email"
        type="email"
        label="College email"
        autoComplete="email"
        required
        placeholder={`you@${allowedDomain}`}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={emailError ?? undefined}
      />

      <Field
        id="login-password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={passwordError ?? undefined}
      />

      {formError && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {formError}
        </div>
      )}

      {infoMessage && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] bg-[var(--status-resolved-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-resolved-fg)]"
        >
          {infoMessage}
        </div>
      )}

      {needsConfirmation && (
        <Button
          variant="secondary"
          disabled={resending}
          onClick={handleResend}
          className="w-full"
        >
          {resending ? "Sending..." : "Resend confirmation email"}
        </Button>
      )}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Logging in..." : "Log in"}
      </Button>

      <p className="text-center text-[var(--text-sm)] text-[var(--text-muted)]">
        New here?{" "}
        <Link
          href={signupHref}
          className="font-semibold text-[var(--brand)] underline underline-offset-2"
        >
          Create a student account
        </Link>
      </p>
    </form>
  );
}

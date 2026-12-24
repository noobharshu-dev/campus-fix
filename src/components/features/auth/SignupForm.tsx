"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import {
  isAllowedCollegeEmail,
  resendConfirmationEmail,
  signUpWithEmail,
} from "@/lib/api/auth";
import { toUserMessage } from "@/lib/errors";
import { getSafeNextPath } from "@/lib/utils/safeNext";

export interface SignupFormProps {
  nextPath: string | null;
  allowedDomain: string;
}

/**
 * Student sign-up form restricted to the college email domain (@rcciit.edu.in).
 * Database trigger enforce_email_domain performs the real server-side check.
 */
export function SignupForm({ nextPath, allowedDomain }: SignupFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);

  const safeNext = getSafeNextPath(nextPath);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setInfoMessage(null);
    setEmailError(null);
    setPasswordError(null);
    setTermsError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Please enter your college email address.");
      return;
    }

    if (!isAllowedCollegeEmail(trimmedEmail)) {
      setEmailError(
        `Only @${allowedDomain} college email addresses can sign up.`
      );
      return;
    }

    if (password.trim().length < 8) {
      setPasswordError(
        "Password must be at least 8 characters long (not blank spaces)."
      );
      return;
    }

    if (!acceptedTerms) {
      setTermsError("Please agree to the reporting rules to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpWithEmail(trimmedEmail, password, safeNext);
      if (result.needsEmailConfirmation) {
        setConfirmationSent(true);
      } else {
        router.push(safeNext);
        router.refresh();
      }
    } catch (error) {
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
      setInfoMessage("Confirmation email sent again. Check your inbox.");
    } catch (error) {
      setFormError(toUserMessage(error));
    } finally {
      setResending(false);
    }
  }

  if (confirmationSent) {
    return (
      <div className="flex flex-col items-start gap-4">
        <div className="flex items-center gap-2 text-[var(--status-resolved-fg)]">
          <MailCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h2 className="text-[var(--text-h2)] font-bold">Check your email</h2>
        </div>
        <p className="text-[var(--text-sm)] text-[var(--text)]">
          We sent a confirmation link to{" "}
          <span className="font-mono-num font-semibold">{email.trim()}</span>.
          Open the link to activate your account, then log in.
        </p>

        {infoMessage && (
          <p
            role="status"
            className="w-full rounded-[var(--radius-md)] bg-[var(--status-resolved-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-resolved-fg)]"
          >
            {infoMessage}
          </p>
        )}

        {formError && (
          <p
            role="alert"
            className="w-full rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
          >
            {formError}
          </p>
        )}

        <Button
          variant="secondary"
          disabled={resending}
          onClick={handleResend}
          className="w-full"
        >
          {resending ? "Sending..." : "Resend confirmation email"}
        </Button>

        <Link
          href="/login"
          className="text-[var(--text-sm)] font-semibold text-[var(--brand)] underline underline-offset-2"
        >
          Back to log in
        </Link>
      </div>
    );
  }

  const loginHref =
    safeNext !== "/" ? `/login?next=${encodeURIComponent(safeNext)}` : "/login";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field
        id="signup-email"
        name="email"
        type="email"
        label="College email"
        autoComplete="email"
        required
        placeholder={`you@${allowedDomain}`}
        helperText={`Students must sign up with an @${allowedDomain} email address.`}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={emailError ?? undefined}
      />

      <Field
        id="signup-password"
        name="password"
        type="password"
        label="Password"
        autoComplete="new-password"
        required
        minLength={8}
        helperText="At least 8 characters."
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={passwordError ?? undefined}
      />

      <div className="flex flex-col gap-1">
        <label className="flex min-h-[var(--tap-min)] cursor-pointer items-start gap-2.5 py-1 text-[var(--text-sm)] text-[var(--text)]">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            aria-invalid={Boolean(termsError)}
            aria-describedby={termsError ? "signup-terms-error" : undefined}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand)]"
          />
          <span>
            I agree to the{" "}
            <Link
              href="/terms"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {termsError && (
          <p
            id="signup-terms-error"
            role="alert"
            className="text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
          >
            {termsError}
          </p>
        )}
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {formError}
        </div>
      )}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Creating account..." : "Create account"}
      </Button>

      <p className="text-center text-[var(--text-sm)] text-[var(--text-muted)]">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-[var(--brand)] underline underline-offset-2"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}

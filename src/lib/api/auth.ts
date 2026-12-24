import { getAllowedEmailDomain } from "@/lib/config/env";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { getSafeNextPath } from "@/lib/utils/safeNext";

export interface AuthResult {
  needsEmailConfirmation: boolean;
}

/**
 * Checks whether an email belongs to the allowed college email domain.
 * Real enforcement lives in the database trigger enforce_email_domain in schema.sql.
 */
export function isAllowedCollegeEmail(email: string): boolean {
  const domain = getAllowedEmailDomain();
  const normalized = email.trim().toLowerCase();
  const parts = normalized.split("@");
  return parts.length === 2 && parts[1] === domain && parts[0].length > 0;
}

/**
 * Signs in an existing user with email and password.
 * Calls Supabase Auth signInWithPassword().
 */
export async function signInWithEmail(
  email: string,
  password: string
): Promise<void> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail) {
    throw new AppError("VALIDATION", "Please enter your email address.");
  }
  if (!password.trim()) {
    throw new AppError("VALIDATION", "Please enter your password.");
  }

  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error) {
      const code = error.message.toLowerCase().includes("email not confirmed")
        ? "AUTH_UNCONFIRMED"
        : "AUTH_INVALID";
      throw toAppError(error, code);
    }
  } catch (error) {
    throw toAppError(error, "AUTH_INVALID");
  }
}

/**
 * Registers a student account with a college email and password.
 * Enforces the college domain in the UI and relies on the enforce_email_domain DB trigger.
 * Calls Supabase Auth signUp().
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  nextPath?: string | null
): Promise<AuthResult> {
  const trimmedEmail = email.trim().toLowerCase();
  const domain = getAllowedEmailDomain();

  if (!trimmedEmail) {
    throw new AppError("VALIDATION", "Please enter your college email address.");
  }

  if (!isAllowedCollegeEmail(trimmedEmail)) {
    throw new AppError(
      "AUTH_DOMAIN",
      `Sign-up is limited to @${domain} college email addresses.`
    );
  }

  if (password.trim().length < 8) {
    throw new AppError(
      "VALIDATION",
      "Password must be at least 8 characters long (not blank spaces)."
    );
  }

  try {
    const supabase = createBrowserClient();
    const safeNext = getSafeNextPath(nextPath);
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo,
      },
    });

    if (error) {
      throw toAppError(error, "AUTH_INVALID");
    }

    return {
      needsEmailConfirmation: !data.session,
    };
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Resends the Supabase sign-up confirmation email.
 * Calls Supabase Auth resend().
 */
export async function resendConfirmationEmail(email: string): Promise<void> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail) {
    throw new AppError("VALIDATION", "Enter your email address first.");
  }

  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: trimmedEmail,
    });
    if (error) {
      throw toAppError(error);
    }
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Signs out the currently logged-in user.
 * Calls Supabase Auth signOut().
 */
export async function signOut(): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw toAppError(error);
    }
  } catch (error) {
    throw toAppError(error);
  }
}

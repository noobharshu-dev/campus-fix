import { getAllowedEmailDomain } from "@/lib/config/env";

export type AppErrorCode =
  | "CONFIG_MISSING"
  | "AUTH_INVALID"
  | "AUTH_DOMAIN"
  | "AUTH_UNCONFIRMED"
  | "AUTH_DUPLICATE"
  | "AUTH_BANNED"
  | "AUTH_REQUIRED"
  | "RATE_LIMIT"
  | "DUPLICATE_ISSUE"
  | "CONFLICT"
  | "VALIDATION"
  | "NETWORK"
  | "UNKNOWN";

/**
 * Application error wrapper so components never inspect raw Supabase/Postgres errors.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly userMessage: string;

  constructor(code: AppErrorCode, userMessage: string, cause?: unknown) {
    super(userMessage);
    this.name = "AppError";
    this.code = code;
    this.userMessage = userMessage;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

/**
 * Maps raw database, storage, auth, or network errors to friendly user-facing text.
 * Matches the messages raised by supabase/schema.sql.
 */
export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.userMessage;
  }

  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as { message: unknown }).message)
        : String(error ?? "");

  const msg = raw.toLowerCase();
  const domain = getAllowedEmailDomain();

  if (msg.includes("missing supabase environment variables")) {
    return "The app is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.";
  }

  if (msg.includes("only college email addresses are allowed")) {
    return `Sign-up is limited to @${domain} college email addresses.`;
  }

  if (msg.includes("this email address cannot be used")) {
    return "This email address cannot register. Contact the team if you think this is a mistake.";
  }

  if (msg.includes("daily report limit reached")) {
    return "Daily report limit reached (10 per day). Please try again tomorrow.";
  }

  if (msg.includes("daily me too limit reached")) {
    return "Daily 'Me too' limit reached (30 per day). Please try again tomorrow.";
  }

  if (msg.includes("you already reported this")) {
    return "You already reported this issue here in the last 24 hours. Check your reports before filing again.";
  }

  if (msg.includes("your account is suspended")) {
    return "Your account is suspended and cannot submit or update reports.";
  }

  if (
    msg.includes("issue is not waiting for work") ||
    msg.includes("issue cannot be marked done now") ||
    msg.includes("only the reporter can confirm") ||
    msg.includes("only the reporter can reopen") ||
    msg.includes("no longer open")
  ) {
    return "This issue was already updated. Refreshing the latest status.";
  }

  if (
    msg.includes("invalid photo path") ||
    msg.includes("photo required") ||
    msg.includes("confirmation photo required") ||
    msg.includes("new photo required to reopen")
  ) {
    return "A live camera photo is required. Please take a photo and try again.";
  }

  if (msg.includes("unknown location")) {
    return "The selected location is no longer available. Please pick another location.";
  }

  if (msg.includes("not allowed")) {
    return "You do not have permission to update this issue.";
  }

  if (msg.includes("note must be 1 to 500")) {
    return "Please write a short reply between 1 and 500 characters.";
  }

  if (
    msg.includes("row-level security policy") &&
    msg.includes("objects")
  ) {
    return "Daily photo upload limit reached (40 per day). Please try again tomorrow.";
  }

  if (msg.includes("payload too large") || msg.includes("exceeded the maximum allowed size")) {
    return "This photo is too large. Please try another photo.";
  }

  if (msg.includes("mime type") || msg.includes("not supported")) {
    return "Only JPEG and PNG photos are allowed.";
  }

  if (msg.includes("timeout") || msg.includes("timed out")) {
    return "Upload timed out. Check your connection and tap Retry — your draft is saved.";
  }

  if (msg.includes("email not confirmed")) {
    return "Please confirm your email address first. Check your inbox or resend the confirmation email.";
  }

  if (msg.includes("invalid login credentials")) {
    return "Email or password did not match. Please try again.";
  }

  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered")
  ) {
    return "An account with this email already exists. Try logging in or check your inbox for a confirmation link.";
  }

  if (
    msg.includes("password should be at least") ||
    msg.includes("password is too short")
  ) {
    return "Password must be at least 8 characters long.";
  }

  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Too many attempts right now. Please wait a minute and try again.";
  }

  if (msg.includes("fetch failed") || msg.includes("networkerror")) {
    return "Could not reach the server. Check your internet connection and try again.";
  }

  return "Something went wrong. Please try again in a moment.";
}

/** Wraps an unknown error into an AppError with a safe message. */
export function toAppError(error: unknown, fallbackCode: AppErrorCode = "UNKNOWN"): AppError {
  if (error instanceof AppError) {
    return error;
  }
  return new AppError(fallbackCode, toUserMessage(error), error);
}

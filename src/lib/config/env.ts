import { SITE_CONFIG } from "@/lib/config/site";

/**
 * Central environment configuration.
 * All env var reads must happen here (never scattered across components).
 * Uses direct process.env.NEXT_PUBLIC_* access so Next.js can inline values in client bundles.
 */

export interface PublicEnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  allowedEmailDomain: string;
}

const DEFAULT_ALLOWED_EMAIL_DOMAIN = "rcciit.edu.in";

/** Returns the public canonical site URL for Open Graph / metadata. */
export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.trim() || SITE_CONFIG.defaultUrl;
}

/** Reads the allowed college email domain for student sign-up hints and client checks. */
export function getAllowedEmailDomain(): string {
  return (
    process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN?.trim().toLowerCase() ||
    DEFAULT_ALLOWED_EMAIL_DOMAIN
  );
}

/**
 * Returns validated public Supabase environment variables.
 * Throws a clear configuration error if either required variable is missing.
 */
export function getPublicEnv(): PublicEnvConfig {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (or Vercel Environment Variables)."
    );
  }

  return {
    supabaseUrl,
    supabaseAnonKey,
    allowedEmailDomain: getAllowedEmailDomain(),
  };
}

/** Checks whether Supabase public environment variables are configured without throwing. */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

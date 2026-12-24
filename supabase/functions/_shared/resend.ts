// Shared helpers for Supabase Edge Functions (Deno runtime).
// Secrets are read strictly from Supabase Edge Function secrets (never hardcoded).

import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export const STATUS_LABELS: Record<string, string> = {
  reported: "Reported",
  in_progress: "In progress",
  done: "Waiting for confirmation",
  resolved: "Verified fixed",
  reopened: "Disputed",
  auto_closed: "Resolved (not verified)",
};

/** Escapes dynamic text before putting it inside HTML emails. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Strips trailing slashes from APP_URL / SUPABASE_URL env vars. */
export function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/** Creates a server-only Supabase admin client using Edge Function environment secrets. */
export function getSupabaseAdminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() ||
    Deno.env.get("SUPABASE_SECRET_KEY")?.trim();

  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY secret."
    );
  }

  return {
    supabaseUrl: trimTrailingSlash(supabaseUrl),
    client: createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

/** Constant-time string comparison to avoid timing leaks on webhook/cron secrets. */
function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

/**
 * Verifies a shared secret sent via `Authorization: Bearer <secret>` or `x-webhook-secret`.
 * Fails closed if the expected secret env var is not configured.
 */
export function verifySecretHeader(
  req: Request,
  secretEnvName: string
): { ok: true } | { ok: false; status: number; error: string } {
  const expected = Deno.env.get(secretEnvName)?.trim();
  if (!expected) {
    return {
      ok: false,
      status: 500,
      error: `Edge Function secret ${secretEnvName} is not configured.`,
    };
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const customHeader = req.headers.get("x-webhook-secret")?.trim() ?? "";
  const provided = bearer || customHeader;

  if (!provided || !timingSafeEqual(provided, expected)) {
    return { ok: false, status: 401, error: "Unauthorized." };
  }

  return { ok: true };
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Sends a single email through the Resend REST API using RESEND_API_KEY and RESEND_FROM_EMAIL.
 */
export async function sendResendEmail(input: SendEmailInput): Promise<{ id: string }> {
  const apiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  const from = Deno.env.get("RESEND_FROM_EMAIL")?.trim();

  if (!apiKey || !from) {
    throw new Error("Missing RESEND_API_KEY or RESEND_FROM_EMAIL secret.");
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend API error (${response.status}): ${body.slice(0, 300)}`);
  }

  return (await response.json()) as { id: string };
}

/** Builds a clean JSON HTTP response. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Renders the shared CampusFix email wrapper with safe mineral teal styling. */
export function wrapEmailLayout(title: string, innerHtml: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f8f9;color:#0e1f24;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #b8ccd1;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background:#0d5e6d;color:#ffffff;padding:16px 24px;font-size:18px;font-weight:700;">
          CampusFix
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0e1f24;">${escapeHtml(title)}</h1>
          ${innerHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:14px 24px;background:#e8f0f2;color:#3d5a62;font-size:12px;">
          Student project — automated status notification from CampusFix.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

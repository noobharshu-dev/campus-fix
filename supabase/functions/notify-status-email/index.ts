// Supabase Edge Function: notify-status-email
// Triggered by a Database Webhook on INSERT into public.notifications.
// Sends one email via Resend for each new status-change or reminder notification.
//
// Required Supabase secrets:
//   RESEND_API_KEY, RESEND_FROM_EMAIL, APP_URL, WEBHOOK_SECRET
//   (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically by Supabase.)

import {
  STATUS_LABELS,
  escapeHtml,
  getSupabaseAdminClient,
  jsonResponse,
  sendResendEmail,
  trimTrailingSlash,
  verifySecretHeader,
  wrapEmailLayout,
} from "../_shared/resend.ts";

interface NotificationRecord {
  id: string;
  user_id: string;
  issue_id: string | null;
  message: string;
}

interface WebhookPayload {
  type?: string;
  table?: string;
  record?: NotificationRecord;
}

interface PublicIssueSummary {
  id: string;
  category: string;
  block: string;
  floor: string;
  room: string;
  department: string;
  status: string;
  report_count: number;
  days_open: number;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const auth = verifySecretHeader(req, "WEBHOOK_SECRET");
  if (!auth.ok) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  let payload: WebhookPayload;
  try {
    payload = (await req.json()) as WebhookPayload;
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  const record = payload.record;
  if (
    payload.type !== "INSERT" ||
    !record?.user_id ||
    typeof record.message !== "string"
  ) {
    return jsonResponse({ skipped: true, reason: "Not a valid notification INSERT." });
  }

  try {
    const { client } = getSupabaseAdminClient();
    const appUrl = trimTrailingSlash(Deno.env.get("APP_URL")?.trim() ?? "");

    // Skip banned or deleted users cleanly.
    const [{ data: profile }, { data: authUser, error: userError }] =
      await Promise.all([
        client
          .from("profiles")
          .select("banned")
          .eq("id", record.user_id)
          .maybeSingle<{ banned: boolean }>(),
        client.auth.admin.getUserById(record.user_id),
      ]);

    if (userError || !authUser?.user?.email) {
      return jsonResponse({ skipped: true, reason: "Recipient has no email." });
    }
    if (profile?.banned) {
      return jsonResponse({ skipped: true, reason: "Recipient is suspended." });
    }

    let issue: PublicIssueSummary | null = null;
    if (record.issue_id) {
      const { data } = await client
        .from("public_issues")
        .select(
          "id, category, block, floor, room, department, status, report_count, days_open"
        )
        .eq("id", record.issue_id)
        .maybeSingle<PublicIssueSummary>();
      issue = data ?? null;
    }

    const issueUrl =
      appUrl && record.issue_id ? `${appUrl}/issue/${record.issue_id}` : "";
    const statusLabel = issue
      ? STATUS_LABELS[issue.status] ?? issue.status
      : "Update";
    const subject = issue
      ? `CampusFix: ${issue.category} (${issue.room}) — ${statusLabel}`
      : "CampusFix: Issue status update";

    const detailsHtml = issue
      ? `<div style="margin:16px 0;padding:14px 16px;background:#f4f8f9;border-radius:8px;font-size:14px;">
           <p style="margin:0 0 6px;"><strong>Issue:</strong> ${escapeHtml(issue.category)}</p>
           <p style="margin:0 0 6px;"><strong>Place:</strong> ${escapeHtml(`${issue.block} · ${issue.floor} · ${issue.room}`)}</p>
           <p style="margin:0 0 6px;"><strong>Status:</strong> ${escapeHtml(statusLabel)}</p>
           <p style="margin:0;"><strong>Reports:</strong> ${issue.report_count} · <strong>Open:</strong> ${issue.days_open} days</p>
         </div>`
      : "";

    const buttonHtml = issueUrl
      ? `<p style="margin:20px 0 0;">
           <a href="${escapeHtml(issueUrl)}" style="display:inline-block;background:#0d5e6d;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px;">
             View issue
           </a>
         </p>`
      : "";

    const html = wrapEmailLayout(
      statusLabel,
      `<p style="margin:0;font-size:15px;color:#0e1f24;">${escapeHtml(record.message)}</p>
       ${detailsHtml}
       ${buttonHtml}`
    );

    const textLines = [
      record.message,
      ...(issue
        ? [
            "",
            `Issue: ${issue.category}`,
            `Place: ${issue.block} · ${issue.floor} · ${issue.room}`,
            `Status: ${statusLabel}`,
            `Reports: ${issue.report_count} | Open: ${issue.days_open} days`,
          ]
        : []),
      ...(issueUrl ? ["", `Open in CampusFix: ${issueUrl}`] : []),
    ];

    const sent = await sendResendEmail({
      to: authUser.user.email,
      subject,
      html,
      text: textLines.join("\n"),
    });

    return jsonResponse({ ok: true, id: sent.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("notify-status-email failed:", message);
    return jsonResponse({ error: message }, 500);
  }
});

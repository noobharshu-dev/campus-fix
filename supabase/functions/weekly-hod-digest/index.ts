// Supabase Edge Function: weekly-hod-digest
// Triggered weekly by pg_cron + pg_net (see supabase/email_setup.sql).
// Emails each active HOD their department's top overdue open issues,
// including photo links, report counts, and a direct link to /hod.
//
// Required Supabase secrets:
//   RESEND_API_KEY, RESEND_FROM_EMAIL, APP_URL, DIGEST_SECRET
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

const ISSUE_PHOTOS_BUCKET = "issue-photos";
const MAX_ISSUES_PER_DIGEST = 10;

interface HodProfileRow {
  id: string;
  display_name: string | null;
  department_id: string;
}

interface DigestIssueRow {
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

interface PhotoRow {
  issue_id: string;
  storage_path: string;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const auth = verifySecretHeader(req, "DIGEST_SECRET");
  if (!auth.ok) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  try {
    const { supabaseUrl, client } = getSupabaseAdminClient();
    const appUrl = trimTrailingSlash(Deno.env.get("APP_URL")?.trim() ?? "");

    const { data: hodRows, error: hodError } = await client
      .from("profiles")
      .select("id, display_name, department_id")
      .eq("role", "hod")
      .eq("banned", false)
      .not("department_id", "is", null);

    if (hodError) throw new Error(hodError.message);

    const hods = (hodRows ?? []) as HodProfileRow[];
    let sent = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const hod of hods) {
      try {
        const { data: authUser, error: userError } =
          await client.auth.admin.getUserById(hod.id);
        const email = authUser?.user?.email;
        if (userError || !email) {
          skipped++;
          continue;
        }

        const { data: issueRows, error: issueError } = await client
          .from("public_issues")
          .select(
            "id, category, block, floor, room, department, status, report_count, days_open"
          )
          .eq("department_id", hod.department_id)
          .in("status", ["reported", "in_progress", "reopened"])
          .order("days_open", { ascending: false })
          .order("report_count", { ascending: false })
          .limit(MAX_ISSUES_PER_DIGEST);

        if (issueError) throw new Error(issueError.message);

        const issues = (issueRows ?? []) as DigestIssueRow[];
        if (issues.length === 0) {
          skipped++;
          continue;
        }

        const issueIds = issues.map((i) => i.id);
        const { data: photoRows } = await client
          .from("public_issue_photos")
          .select("issue_id, storage_path")
          .in("issue_id", issueIds)
          .eq("kind", "report");

        const photoUrlByIssue = new Map<string, string>();
        for (const p of (photoRows ?? []) as PhotoRow[]) {
          if (!photoUrlByIssue.has(p.issue_id)) {
            photoUrlByIssue.set(
              p.issue_id,
              `${supabaseUrl}/storage/v1/object/public/${ISSUE_PHOTOS_BUCKET}/${p.storage_path}`
            );
          }
        }

        const departmentName = issues[0].department;
        const hodQueueUrl = appUrl ? `${appUrl}/hod` : "";
        const subject = `Weekly CampusFix digest (${departmentName}): ${issues.length} open ${issues.length === 1 ? "issue" : "issues"}`;

        const rowsHtml = issues
          .map((issue) => {
            const photoUrl = photoUrlByIssue.get(issue.id);
            const issueUrl = appUrl ? `${appUrl}/issue/${issue.id}` : "";
            const statusLabel = STATUS_LABELS[issue.status] ?? issue.status;
            const overdueTag = issue.days_open >= 7 ? " (overdue)" : "";

            return `<div style="margin:0 0 12px;padding:12px 14px;background:#f4f8f9;border-radius:8px;font-size:14px;">
              <p style="margin:0 0 4px;font-weight:700;color:#0e1f24;">
                ${escapeHtml(issue.category)} — ${escapeHtml(`${issue.block}, ${issue.floor}, ${issue.room}`)}
              </p>
              <p style="margin:0 0 6px;color:#3d5a62;font-size:13px;">
                ${escapeHtml(statusLabel)} · <strong>${issue.report_count}</strong> ${issue.report_count === 1 ? "report" : "reports"} · Open <strong>${issue.days_open} days</strong>${overdueTag}
              </p>
              ${
                photoUrl
                  ? `<p style="margin:6px 0;"><a href="${escapeHtml(photoUrl)}" style="color:#0d5e6d;font-size:13px;font-weight:600;">View report photo</a></p>`
                  : ""
              }
              ${
                issueUrl
                  ? `<p style="margin:4px 0 0;"><a href="${escapeHtml(issueUrl)}" style="color:#0d5e6d;font-size:13px;">Open issue details</a></p>`
                  : ""
              }
            </div>`;
          })
          .join("");

        const ctaHtml = hodQueueUrl
          ? `<p style="margin:18px 0 0;">
               <a href="${escapeHtml(hodQueueUrl)}" style="display:inline-block;background:#0d5e6d;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px;">
                 Open ${escapeHtml(departmentName)} queue
               </a>
             </p>`
          : "";

        const html = wrapEmailLayout(
          `Top open issues — ${departmentName}`,
          `<p style="margin:0 0 16px;font-size:14px;color:#3d5a62;">
             Here are the top overdue open issues in your department, ordered by days open and student report count.
           </p>
           ${rowsHtml}
           ${ctaHtml}`
        );

        const textLines = [
          `Weekly CampusFix digest — ${departmentName}`,
          "",
          ...issues.map((issue) => {
            const photoUrl = photoUrlByIssue.get(issue.id);
            const statusLabel = STATUS_LABELS[issue.status] ?? issue.status;
            return `- ${issue.category} (${issue.block}, ${issue.floor}, ${issue.room}) | ${statusLabel} | ${issue.report_count} reports | Open ${issue.days_open} days${photoUrl ? ` | Photo: ${photoUrl}` : ""}`;
          }),
          ...(hodQueueUrl ? ["", `Open your queue: ${hodQueueUrl}`] : []),
        ];

        await sendResendEmail({
          to: email,
          subject,
          html,
          text: textLines.join("\n"),
        });
        sent++;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        console.error(`weekly-hod-digest failed for ${hod.id}:`, message);
        errors.push(message);
      }
    }

    return jsonResponse({ ok: true, sent, skipped, errors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("weekly-hod-digest fatal error:", message);
    return jsonResponse({ error: message }, 500);
  }
});

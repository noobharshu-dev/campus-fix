# TRD: Campus Issue Tracker with a Public Board

Companion to the PRD. Status: Draft v2. Everything here reflects the decisions made so far.

## 1. Summary

A Next.js PWA on top of Supabase (Postgres, Auth, Storage, Realtime). One developer can build the whole core flow in a few weekends because Supabase removes the need for a custom backend server. Business rules (proof of fix, reopen limits, auto-close) are enforced in the database and server functions, not only in the UI.

## 2. Tech Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (App Router) + TypeScript + Tailwind | Your strongest skill |
| PWA | Web manifest + service worker (e.g. Serwist) | Installable, fast on weak Wi-Fi |
| Database | Supabase Postgres with Row Level Security | Chosen by you (comfortable with Supabase) |
| Auth | Supabase Auth, email + password | One system for students, HODs, admin |
| Image storage | Supabase Storage bucket `issue-photos` | Same project, no extra service |
| Live updates | Supabase Realtime on `issues` and `notifications` | Board updates without refresh |
| Scheduled jobs | `pg_cron` or a scheduled Edge Function | Auto-close, reminders, and the weekly HOD digest |
| Email | Resend, called from an Edge Function | Simple API, free tier |
| Hosting | Vercel (frontend) + Supabase cloud, code in a public GitHub repo (the hackathon needs a hosted link and a proper repo) | HTTPS by default, required for the camera |

## 3. Roles and Auth

- **Public viewer:** no login. Can read the public board only.
- **Student:** logs in only at the final submit step. Sign-up is limited to the college email domain (@rcciit.edu.in), checked in a database trigger, not only in the form. The session stays signed in after the first login.
- **HOD:** one account per department head, created by the admin in Supabase with email and password. HODs cannot self-register. The HOD is the single resolver role: they mark issues In progress, note who is handling them, and tap Done when the work is finished. A live photo is optional.
- **Admin:** optional. A few seeded accounts that manage HOD accounts, review second reopens, and see statistics across departments.
- Roles live in a `profiles` table (`role`: student, hod, admin) and are read by Row Level Security policies. HODs also have a department.
- **Anonymity:** the public board reads from a view (`public_issues`) that never includes `reporter_id`. The reporter is only known internally.

## 4. Data Model

| Table | Key fields |
| --- | --- |
| `profiles` | id (= auth user id), role, display\_name, department\_id (for HODs), pointing to a small departments table (id, name), banned |
| `categories` | id, name (fan, light, tap, projector, other) |
| `locations` | id, block, floor, room, department\_id (the department responsible for this place, with a default owner for shared areas) |
| `issues` | id, reporter\_id, category\_id, location\_id, department\_id, handled\_by (free text), description, status, created\_at, in\_progress\_at, done\_at, auto\_close\_at, closed\_at, reopen\_count, admin\_review, hidden |
| `issue_photos` | id, issue\_id, kind (report, done, confirm, reopen), source (camera, upload), storage\_path, created\_at (server default `now()`), uploaded\_by |
| `issue_events` | id, issue\_id, actor\_id, event (status change, reopen, dispute), created\_at |
| `me_too` | issue\_id, user\_id (unique pair), created\_at. Report count = the original report plus the me\_too rows. |
| `notifications` | id, user\_id, issue\_id, message, read, created\_at |

**Status values:** `reported`, `in_progress`, `done` (the HOD finished the work and is waiting for the reporter), `resolved` (verified by the reporter’s live photo), `reopened` (disputed), `auto_closed` (no reply from the reporter within 3 days of `done`, shown as not verified).

## 5. Business Rules and Where They Are Enforced

| Rule | Enforcement |
| --- | --- |
| Resolved needs the reporter’s live photo | The database function `confirm_fixed()` refuses to run unless a `confirm` photo from the reporter exists for the issue. HODs can only call `mark_done()`, which takes an optional live photo, and cannot update status with a direct table write. |
| Only the reporter can reopen | RLS plus `reopen_issue()` checks `reporter_id = auth.uid()` |
| Reopen needs a new photo taken after Done | `reopen_issue()` requires a `reopen` photo whose server `created_at` is later than `done_at` |
| One reopen per person per issue | `reopen_count` check; the second reopen sets status to `reopened` and flags it for admin review (the HOD handles it if there is no admin) |
| Me-too is priority only | `me_too` rows are counted into each issue’s report count and ranking, and never used in any fix or reopen check |
| Auto-close 3 days after Done | Scheduled job closes issues where `status = done` and `auto_close_at < now()`, setting status to `auto_closed` |
| Reminders on day 1 and day 2 | Same scheduled job inserts a notification for the reporter |
| Server timestamps | All photo times come from the database default, never from the client |

## 6. Live Camera Capture

- Use `navigator.mediaDevices.getUserMedia` with the rear camera, draw the frame to a `<canvas>`, and export a JPEG blob. No gallery picker for done, confirmation, and reopen photos.
- **New reports** can also use a normal file upload. These photos are stored with `source = upload` and show an “Uploaded” tag on the card.
- Compress on the client to about 1280px on the long side (target under 300 KB) before upload, because campus Wi-Fi is weak.
- Upload through a signed URL or a Next.js route that checks file type and size, then writes the `issue_photos` row.
- **Honest limit:** live-only capture is enforced in the UI. A technical person could still send a file straight to the API. This is acceptable for the hackathon scope, and the HOD’s dispute note plus timestamps cover the rest. Say this openly if a judge asks.
- The camera needs HTTPS and a user permission prompt. Test on a real phone in week one.

## 7. Notifications

- **In-app:** a row in `notifications` on each status change, delivered live through Supabase Realtime, plus a bell icon in the header.
- **Email:** an Edge Function sends the same message through Resend for status changes and the day-1 and day-2 “Is it fixed?” reminders.
- WhatsApp is skipped for now. It needs business API approval and is not worth the time.
- HODs get a weekly email digest with the top overdue issues (photos and report counts). Each issue links to a one-screen view with the two actions: In progress, and Done.

## 8. Pages and Main Operations

| Page | Who | Purpose |
| --- | --- | --- |
| `/` | Everyone | Public board with status filters and “open for X days” badges |
| `/report` | Student | Photo, category chip, location chip, optional description. Similar open issues (same place and category) are shown first with a “Me too” button. Submit (login prompt here) |
| `/issue/[id]` | Everyone | Details, before and after photos, status history, me-too, the reporter confirms the fix with a live photo or reopens |
| `/my` | Student | Own reports and notifications |
| `/hod` | HOD | Their department’s issues sorted by report count, disputed issues first, one-screen update |
| `/admin` | Admin | HOD accounts, second-reopen reviews, statistics |

## 9. Security and Abuse Controls

- Row Level Security on every table. Public can only read through `public_issues`.
- HODs can update only status through the database functions, and only for their own department, and cannot delete issues or photos.
- Rate limit: a cap on reports per student per day (for example 10) to stop spam.
- Upload checks: allowed MIME types (JPEG, PNG), a size cap, and a randomized storage path.
- Face privacy: add a short hint on the camera screen to avoid faces in photos. Moderation: admins can ban a user (blocks all writes and blocks the same email from signing up again), unban by email, and hide a report from the public board. Deleting an account keeps its reports but removes the link to the person. A second report for the same place and category is refused while the first is still open and under 24 hours old. Limits: 10 reports, 30 “Me too” and 40 photo uploads per user per day.

## 10. Build Order (small steps, demo-ready early)

1. **Skeleton:** Next.js project, Supabase project, Auth with college-email check, and the schema with RLS. Create the GitHub repo with a clear README and an .env.example (never commit Supabase keys), and deploy to Vercel on day one.
2. **Report flow:** camera capture, upload, similar-issue check with “Me too”, public board with report counts reading from `public_issues`.
3. **HOD flow:** HOD login, department queue sorted by report count, in-progress, and Done with an optional photo through `mark_done()`.
4. **Close the loop:** reporter confirms with a live photo, reopen with live photo, dispute view, auto-close job.
5. **Notifications:** in-app first, then email, including the weekly HOD digest.
6. **PWA and polish:** manifest, install prompt, loading states, and seeding real college issues for the demo.
7. **Stretch only if time allows:** statistics by category and department, auto-routing to department staff.

## 11. Risks

- **Supabase free projects can pause after a period of inactivity.** Open the project before the demo, and check the current free-tier limits for storage and email.
- **Camera permissions** behave differently across phones and browsers. Test early on at least two devices.
- **Weak Wi-Fi at the venue.** Keep images small and have seeded demo data ready as a fallback.
- **Scope vs exams.** Steps 1 to 4 are the real product. Do not start step 7 until 1 to 6 are solid.

## 12. Open Questions

- Decided: we mock HOD accounts with seeded data.
- Decided: each location maps to one responsible department, with a default owner for shared areas.
- Decided: email notifications and the weekly HOD digest are in the first version, not just in-app.
- Decided: the GitHub repo is public.
- Who actually fixes issues after the HOD is informed? Decided: the HOD taps “Done” (live photo optional), and the reporter confirms the fix with a live photo.

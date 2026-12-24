# Build guide: setup checklist and phase prompts

Paste one phase prompt at a time into Antigravity. Check the result on your phone before moving to the next phase.

## Tips for Gemini Helium in Antigravity
- Helium is Google's fast, low-cost model for high-volume coding work. It replaced Gemini 4 Hydrogen on Dec 18, 2026, and everything in this guide works with it as written.
- Use a **higher thinking level** for Phase 1 and Phase 4 (auth and the photo rules). Medium is fine for UI work.
- If **Orchestrator** is available to you, use it for the big phases: a larger model plans and Helium workers handle the routine steps.
- Always start a phase with: "Read AGENTS.md, docs/PRD.md, docs/TRD.md and supabase/schema.sql first."

---

## Phase 0: setup (you do this, not the agent)
1. Create a **public GitHub repo**. Put `AGENTS.md` in the root. Put `schema.sql` in `supabase/`. Create `docs/PRD.md`, `docs/TRD.md` and `docs/UX_FLOW.md` and paste the text of each doc into them (the agent cannot open claude.ai links). Also copy in `docs/DESIGN.md` and `docs/HARDENING_CHECKLIST.md`.
2. Create a **Supabase project**. Open SQL Editor, paste all of `supabase/schema.sql`, and run it once.
3. Edit the seed data (departments, locations) to match the real college. Re-run only your edited insert statements, not the whole file.
4. Enable **pg_cron** (Database, Extensions), then run the two `cron.schedule` lines from section 6 of the schema.
5. Create the mock HOD accounts using section 13 of the schema (one per department you want to demo).
6. Create a **Vercel** account and connect the repo. Add the two `NEXT_PUBLIC_SUPABASE_*` env vars (Supabase, Project Settings, API).
7. In Supabase Authentication settings, set **minimum password length to 8**, and **keep email confirmation ON.** Without it, anyone can sign up with someone else's college address, and the college-email check and the rate limits stop meaning much. Also leave Supabase's built-in auth rate limits at their defaults.

---

## Phase 1: skeleton
> Read AGENTS.md, docs/PRD.md, docs/TRD.md, docs/UX_FLOW.md, docs/DESIGN.md and supabase/schema.sql first. Do Phase 1 only. Put the color tokens, fonts and spacing from docs/UX_FLOW.md section 6 into one tokens file (light and dark) and build the navigation shell from section 3.
> Create the Next.js (App Router, TypeScript, Tailwind) project in this repo. Add Supabase clients for browser and server using `@supabase/ssr`. Add email and password sign-up and login pages, with a friendly message when the email is not `@rcciit.edu.in`. Add a basic layout with a header (logo text, login or logout, and a placeholder bell). On `/`, list rows from the `public_issues` view as simple cards. Add `.env.example` and a README with setup steps. Make sure it builds and is ready to deploy to Vercel.
> Do not build the report form, HOD pages or notifications yet.

**Check:** open the Vercel URL on your phone, sign up with a college email, log in, and see the (empty or seeded) board.

## Phase 2: report flow and public board
> Do Phase 2 only. Build `/report` and finish the public board.
> `/report`: live camera capture using `getUserMedia` and a canvas, plus a file-upload option (new reports only). Compress to about 1280px JPEG under 300 KB. Then a location chip picker (block, floor, room, loaded from `locations`), a category chip picker, and an optional description. Before submit, query `public_issues` for open issues with the same `location_id` and `category_id` and show them with a "Me too" button (call `add_me_too`). If the user is not logged in, ask them to log in only at submit, and keep their draft through login. Upload the photo to `issue-photos` at `<user id>/<random>.jpg`, then call `submit_issue`.
> `/` board: cards showing photo, category, place, status badge, report count, and "open for X days". Filters by status and department. Show an "Uploaded" tag when the report photo source is `upload`. Refetch every 30 seconds.
> `/issue/[id]`: details, before photo, any done or confirm photos side by side, and status history if the user may see it.

**Check:** file a real report from your phone in under 15 seconds. Open the board while logged out and confirm you can see it but not who reported it.

## Phase 3: HOD flow
> Do Phase 3 only. Build `/hod`, only accessible to users whose profile role is `hod` or `admin` (redirect everyone else).
> Show the department's open issues sorted by report count (highest first), with disputed (`reopened`) issues pinned on top. Per issue: "Start work" (calls `mark_in_progress` with an optional "handled by" text), and "Done" (calls `mark_done` with an optional live-camera photo and optional "handled by"). On disputed issues show the reporter's new photo next to the earlier photos and a short "reply" box that calls `hod_reply`. Keep the screen one page and tap-friendly.
> Use the `public_issues` view for the list, filtered by the HOD's department.

**Check:** log in as the mock HOD, take an issue to in progress and then done.

## Phase 4: close the loop
> Do Phase 4 only.
> On `/issue/[id]` for the reporter, when the status is `done`, show: "Is it fixed?" with two buttons. "Yes, it is fixed" opens the live camera (no upload) and calls `confirm_fixed`. "Still broken" opens the live camera (no upload) and calls `reopen_issue`. Add `/my` listing the user's own reports (read from `issues`) with their statuses. Add the notification bell: read the user's `notifications`, subscribe to new rows with Supabase Realtime, show an unread count, and let the user mark them read (only the `read` column is updatable). Show `auto_closed` issues as "Resolved (not verified)" on the board.

**Check:** run the full loop with two accounts: report, HOD done, reporter confirms. Then a second issue: HOD done, reporter reopens, HOD replies.

## Phase 5: email and weekly digest
> Do Phase 5 only. Create a Supabase Edge Function that sends emails through Resend: one email per new `notifications` row for status changes, and a weekly HOD digest (top overdue open issues in their department, with photo links and report counts). Trigger them with a database webhook or a scheduled call. Keep the Resend API key in Supabase secrets, never in the repo. Add setup steps to the README.

**Check:** trigger a status change and receive the email. If email takes too long, the in-app notifications already cover the demo.

## Phase 6: PWA and demo polish
> Do Phase 6 only. Add the web manifest, icons, and a Serwist service worker so the app is installable and the shell loads fast on weak Wi-Fi. Add loading and empty states, and friendly error messages for camera permission denied. Make sure everything works at 375px wide. Update the README with a short "how it works" and screenshots placeholder.

**Check:** install it to your home screen, try it on weak data, and seed 10 to 15 real issues from your own campus before the demo.

---

## Phase 7: hardening, legal pages and cleanup
> Do Phase 7 only. Read `docs/HARDENING_CHECKLIST.md` and `docs/DESIGN.md` first.
> 1. Clean up the code to match the "Code standards" in AGENTS.md: folder structure, logic out of components, one `lib/api` layer, consistent names, central error handling, env config, no dead or duplicate code.
> 2. Build what the checklist marks "Agent builds": draft saved across back, refresh and login; double-tap protection; password and email validation; camera-denied and offline states; paginated board; text-size, rotation, dark-mode and tablet layouts; friendly messages for every database error.
> 3. Add "Delete my account" on `/my` with a confirmation, backed by a server-only Supabase Edge Function that deletes the user's photos from storage and then the auth user. Add admin buttons on `/admin` to ban, unban (by email) and hide or unhide an issue.
> 4. Add `/privacy` and `/terms` pages written in plain English from section 3 and 4 of the checklist, a required "I agree" checkbox at sign-up, and the one-line notice on the report form. Footer links and a contact email (use a placeholder I will replace).
> 5. Add meta tags, an Open Graph preview image, and a README section listing the open-licensed fonts and icons used.
> 6. Finish by running through the 20 scenarios and the attack probes from the checklist and give me a table with pass or fail for each. Do not mark anything as passed that you did not actually test.

**Check:** do the same pass yourself on your phone. Run a secret scan on the repo before submission.

---

## Stretch (only if everything above is solid)
Statistics by category and department, auto-routing to department staff, multi-campus configuration. See the PRD, section 7.

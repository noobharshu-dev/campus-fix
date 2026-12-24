# Campus Issue Tracker: rules for the coding agent

A mobile-first PWA where students report campus problems (fans, taps, lights) with a photo, HODs fix them, and everyone sees the status on a public board. Built for a hackathon by one developer. Keep it small, working, and demo-ready.

## Source of truth (read before coding)
1. `supabase/schema.sql`: the database. It already contains all tables, security rules, and business functions. **It wins over everything else for database behavior.**
2. `docs/TRD.md`: technical decisions.
3. `docs/PRD.md`: what to build and why.

If two files disagree, stop and ask. Do not invent features, roles, or tables that are not in these files.

## Stack
Next.js (App Router) + TypeScript + Tailwind, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PWA via Serwist, hosted on Vercel, email via Resend (later phase only). No other backend server.

## Hard rules (never break these)
1. **Never write to `issues`, `issue_photos`, `issue_events` or `me_too` directly.** Clients have no permission to. Always call these database functions with `supabase.rpc(...)`:
   - `submit_issue(p_category_id, p_location_id, p_description, p_photo_path, p_photo_source)` returns the new issue id
   - `add_me_too(p_issue_id)`
   - `mark_in_progress(p_issue_id, p_handled_by)`
   - `mark_done(p_issue_id, p_photo_path, p_handled_by)` (photo optional)
   - `confirm_fixed(p_issue_id, p_photo_path)` (reporter only, photo required)
   - `reopen_issue(p_issue_id, p_photo_path)` (reporter only, photo required)
   - `hod_reply(p_issue_id, p_note)`
2. **Public pages read only the views** `public_issues` and `public_issue_photos`. These never include who reported. Never show or fetch `reporter_id` on a public page.
3. **Secrets:** never commit keys. Use `.env.local` and keep `.env.example` updated. Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` may reach the browser. The service role key is server-only and only used in the email phase.
4. **Photos** go to the Supabase Storage bucket `issue-photos`, at the path `<user id>/<random>.jpg`. The path's first folder must be the logged-in user's id, or the database rejects it.
   - Done, confirmation and reopen photos must be captured live with `getUserMedia` and a canvas. **No file input, no gallery picker for these.**
   - A new report may use live capture or a file upload (store `p_photo_source` as `camera` or `upload`; the board shows an "Uploaded" tag).
   - Compress to about 1280px on the long side, JPEG, under 300 KB, before upload.
5. **Roles are only** `student`, `hod`, `admin`. There is no separate "staff" role. HODs use `/hod`, and only see their own department's issues.
6. **Status values:** `reported`, `in_progress`, `done` (HOD finished, waiting for the reporter), `resolved` (reporter confirmed with a live photo), `reopened` (disputed), `auto_closed` (shown as "not verified").
7. Do not add database logic in the frontend. If a rule is missing, tell me and propose a change to `schema.sql` instead.
8. **"Me too" is only a priority signal.** It never decides whether something is fixed.
9. **Respect the database limits:** 10 reports per user per day, 30 "Me too" per day, 40 photo uploads per day, and no repeat report for the same place and category within 24 hours. Show friendly messages for the errors the database raises ("Daily report limit reached", "Daily Me too limit reached", "You already reported this...", "Your account is suspended", "This issue was already updated"). Disable buttons while a request is running, never retry failed calls in a loop, and refetch the board only every 30 seconds while the tab is visible.

## Product rules to remember
- Reporting must feel fast: photo, location chip, category chip, submit. Target 3 taps. Login is asked only at the final submit, and the draft must survive the login.
- Student sign-up works only with `@rcciit.edu.in` emails (the database enforces it; show a friendly error).
- Before submitting, show similar open issues (same location and category) with a "Me too" button.
- The board shows report count and "open for X days" on every card.
- Mobile first. Test layouts at 375px wide. Big tap targets.

## Code standards
Folder structure (keep it this way):
```
src/
  app/                 routes only. Thin: fetch, then render components
  components/ui/       small reusable pieces (Button, Badge, Field). No data fetching
  components/features/ report/, board/, hod/, notifications/, admin/
  lib/api/             the ONLY place that talks to Supabase (one typed function per rpc or query)
  lib/supabase/        browser and server clients
  lib/config/env.ts    reads and validates env vars at startup, with clear errors
  lib/errors.ts        AppError and toUserMessage() (maps database errors to friendly text)
  lib/utils/           photo compression, date formatting
  hooks/               useCamera, useDraft, useNotifications
  types/               database types
```
- **Separate logic from UI.** Components never call Supabase directly. They call `lib/api` through hooks.
- **Naming:** components `PascalCase.tsx`, hooks `useThing`, functions and variables `camelCase`, constants `UPPER_SNAKE_CASE`, database columns stay `snake_case` and are mapped once in `lib/api`.
- **Errors:** every call returns a result or throws an `AppError`. Never show raw errors to users, never swallow errors silently, always render loading, empty and error states. Use `error.tsx` and `loading.tsx` per route.
- **State:** server data with TanStack Query (cache, refetch, retry). Local UI state with `useState` or `useReducer`. The report draft in `sessionStorage`. No Redux.
- **Config:** no URLs, keys or limits hard-coded. Env vars only through `lib/config/env.ts`.
- **No dead or duplicated code.** Delete unused files and commented-out code. If logic appears twice, extract it.
- **Docs:** JSDoc on every `lib/api` function (what it does, which database function it calls). README has a short architecture section.
- **Before any UI work, read `docs/DESIGN.md` (rules) and `docs/UX_FLOW.md` (screens, flows, color tokens, copy).** Before the hardening phase, read `docs/HARDENING_CHECKLIST.md`.

## How to work
- Work **one phase at a time**, only the phase I name. Stop at the end of the phase and summarize what changed and what I should test.
- Small steps. After each step run `npm run lint` and `npm run build`, and fix errors before moving on.
- Do not add dependencies without telling me why. Do not refactor unrelated code.
- If a requirement is unclear, ask one short question instead of guessing.
- Keep the code simple and readable. I am a student and must be able to explain it to judges.
- Keep `README.md` current: setup steps, env vars, and how to run. The repo is public.
- The camera needs HTTPS. Use the Vercel deployment (or `localhost`) when testing it.

## Definition of done for any phase
It builds, lints, is deployed to Vercel, works at 375px width, and I can test it on a real phone.

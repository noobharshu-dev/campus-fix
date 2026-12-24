# CampusFix — Campus Issue Tracker with a Public Board

A mobile-first PWA where students report campus problems (fans, lights, taps, projectors) with a photo, HODs resolve them, and everyone tracks status on an anonymous public board.

Built with Next.js (App Router, TypeScript, Tailwind CSS), Serwist (PWA), and Supabase (Postgres, Auth, Storage, Realtime).

## How it works

1. **Report fast (`/report`):** Snap a live photo (or upload from gallery, tagged `Uploaded`), tap location and category chips, and send. Photos are compressed to ~1280px JPEG under 300 KB (stripping location metadata). Similar open issues appear inline so students can tap **Me too** instead of filing a duplicate. Drafts stay in `sessionStorage` across login.
2. **Public accountability (`/` & `/issue/[id]`):** Everyone can browse the anonymous public board (`public_issues`, no reporter identity) showing report counts and days open, polling every 30 seconds while visible.
3. **Department resolution (`/hod`):** Each HOD sees their department's queue with disputed issues pinned on top and sorted by student report count. They mark issues **In progress**, note who is handling it, and tap **Done** (optional live-camera photo).
4. **Proof of fix (`/issue/[id]` & `/my`):** The original reporter gets a live notification and must confirm with a **live camera photo** (*Yes, it is fixed* → verified with a before/after slider) or reopen (*Still broken* → disputed with side-by-side photos). Issues with no reply after 3 days auto-close as **Resolved (not verified)**.

## Screenshots

_Add phone screenshots (375px wide) before the demo:_
- Public board (`/`) — _placeholder_
- Fast report flow (`/report`) — _placeholder_
- Before / after proof slider (`/issue/[id]`) — _placeholder_
- HOD department queue (`/hod`) — _placeholder_

## Architecture

```
src/
  app/                 App Router pages (thin: fetch via lib/api, render components)
    tokens.css         Light & dark design tokens (mineral teal hue ~192)
    globals.css        Tailwind v4 import + base accessibility & motion rules
    login/, signup/    Email/password auth (@rcciit.edu.in enforced)
    auth/callback/     Supabase email confirmation code exchange
  components/
    ui/                Reusable primitives (Button, Field, StatusBadge, ThemeToggle)
    layout/            Navigation shell (AppShell, TopHeader, BottomNav, Footer)
    features/          Feature modules (board/, auth/)
  lib/
    api/               Only layer that talks to Supabase
    supabase/          Browser, server, and proxy (@supabase/ssr) clients
    config/env.ts      Central env var validation
    errors.ts          AppError and friendly DB/auth error mapping
    utils/             Date formatting, status labels, safe redirect helper
  types/database.ts    TypeScript types matching supabase/schema.sql
  proxy.ts             Next.js 16 session refresh proxy
supabase/
  schema.sql           Source of truth for tables, RLS, RPCs, views, storage policies
docs/
  PRD.md, TRD.md, UX_FLOW.md, DESIGN.md, HARDENING_CHECKLIST.md, PHASE_PROMPTS.md
```

**Core database rules (enforced in `supabase/schema.sql`):**
- Public pages read only `public_issues` and `public_issue_photos` (no `reporter_id`).
- Clients never write directly to `issues`, `issue_photos`, `issue_events`, or `me_too` — writes go strictly through RPC functions in later phases.
- Student sign-up is restricted to `@rcciit.edu.in` by the `enforce_email_domain` database trigger.

## Setup

### 1. Supabase
1. Create a new Supabase project.
2. Open **SQL Editor**, paste the entire contents of `supabase/schema.sql`, and run it once.
3. Under **Database → Extensions**, enable `pg_cron`, then run the two `cron.schedule` lines from section 6 of `supabase/schema.sql`.
4. Under **Authentication → Providers / Settings**:
   - Keep **Confirm email** enabled.
   - Set **Minimum password length** to `8`.
5. (Optional) Create demo HOD accounts following section 13 of `supabase/schema.sql`.

### 2. Environment variables
Copy `.env.example` to `.env.local` and fill in your Supabase values:

```bash
cp .env.example .env.local
```

| Variable | Where to find it | Scope |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API | Browser + Server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys (**Publishable key**, `sb_publishable_...`) | Browser + Server |
| `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN` | Optional (defaults to `rcciit.edu.in`) | Browser + Server |

Never commit `.env.local` or expose your Supabase **Secret key** (`sb_secret_...`) as a `NEXT_PUBLIC_*` variable.

### 3. Run locally
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### 4. Verify
```bash
npm run lint
npm run build
```

### 5. Deploy to Vercel
1. Push this repo to GitHub.
2. Import the repo in Vercel.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (your Publishable key) in **Vercel → Settings → Environment Variables**.
4. Deploy. Add your Vercel URL under **Supabase → Authentication → URL Configuration → Redirect URLs** (`https://<your-app>.vercel.app/auth/callback`).

### 6. Phase 5: Email notifications & weekly HOD digest (Resend)
Email is handled by two Supabase Edge Functions under `supabase/functions/` so the Resend API key never touches the browser or the repo:
- `notify-status-email` — sends one email per new `notifications` row (status changes & day 1/2 reminders).
- `weekly-hod-digest` — sends each active HOD the top 10 overdue open issues in their department with photo links and report counts.

Setup steps:
1. Create a free [Resend](https://resend.com) account, verify a sender domain (or use Resend's sandbox sender for testing), and create an API key.
2. Set **Supabase Edge Function secrets** (never commit them):
   ```bash
   npx supabase secrets set \
     RESEND_API_KEY=re_xxxxxxxxx \
     RESEND_FROM_EMAIL="CampusFix <noreply@yourdomain.com>" \
     APP_URL=https://campus-issue-tracker-rcciit.vercel.app \
     WEBHOOK_SECRET=<generate-a-long-random-string> \
     DIGEST_SECRET=<generate-another-long-random-string>
   ```
3. Deploy both Edge Functions (`--no-verify-jwt` because they verify `WEBHOOK_SECRET` / `DIGEST_SECRET` directly):
   ```bash
   npx supabase functions deploy notify-status-email --no-verify-jwt
   npx supabase functions deploy weekly-hod-digest --no-verify-jwt
   ```
4. In **Supabase Dashboard → Database → Webhooks**, create a webhook on `public.notifications` (`INSERT`) pointing to `notify-status-email` with HTTP header `x-webhook-secret: <WEBHOOK_SECRET>`.
5. Run the commented Vault + `pg_cron` SQL in `supabase/email_setup.sql` to schedule `weekly-hod-digest` every Monday at 09:00 IST (`30 3 * * 1` UTC).

## Build Status

- **Phase 1 (Skeleton):** Complete — design tokens (light/dark), fonts, navigation shell, Supabase SSR clients, `@rcciit.edu.in` sign-up & login, read-only public board reading `public_issues`.
- **Phase 2 (Report flow & public board):** Complete — `/report` with live rear-camera capture (`getUserMedia` + canvas), gallery upload fallback, ~1280px JPEG compression under 300 KB, location/category chip pickers, similar-issue check with `add_me_too`, `sessionStorage` draft persistence across login, photo upload to `issue-photos/<user_id>/<random>.jpg`, `submit_issue` RPC; `/` filters (status + department), pagination, and 30s visible-tab polling; `/issue/[id]` details, before/after comparison slider, side-by-side photos with server timestamps, and RLS-scoped status history.
- **Phase 3 (HOD flow):** Complete — server-guarded `/hod` queue (`hod` and `admin` roles only, everyone else redirected) reading `public_issues` filtered by department with disputed (`reopened`) issues pinned on top and sorted by report count descending; `Start work` (`mark_in_progress`), `Mark as done` (`mark_done` with optional live-camera-only photo — no gallery upload), optional `handled_by` note, side-by-side reopen vs earlier photos, and `hod_reply` for disputed issues.
- **Phase 4 (Close the loop):** Complete — reporter-only `"Is it fixed?"` panel on `/issue/[id]` (`confirm_fixed` and `reopen_issue` with live-camera-only proof photos), `/my` page listing the user's own reports (`issues`) and notifications, live header `NotificationBell` subscribed via Supabase Realtime (`INSERT`/`UPDATE` on `notifications`, unread count badge, `read`-only updates), and `auto_closed` shown as `Resolved (not verified)`.
- **Phase 5 (Email & weekly digest):** Complete (code & setup SQL) — `notify-status-email` and `weekly-hod-digest` Supabase Edge Functions using Resend with secret-header verification and HTML escaping, plus `supabase/email_setup.sql`. Requires deploying functions & adding Resend secrets in Supabase.
- **Phase 6 (PWA & demo polish):** Complete — web manifest (`/manifest.webmanifest`), mineral teal PNG icons (`192`, `512`, `maskable`, `apple-touch-icon`), Serwist service worker (`/serwist/sw.js` via `@serwist/turbopack`), `/~offline` fallback page, dismissible install prompt, loading/empty/camera-denied states, and README "How it works" + screenshots section.
- **Phase 7 (Hardening, legal pages & cleanup):** Complete — server-guarded `/admin` (second-reopen review, hide/unhide, ban user, unban by email), `Delete my account` on `/my` with `delete-account` Supabase Edge Function, `/privacy` and `/terms` plain-English pages, linked sign-up consent checkbox, footer links with placeholder contact email (`src/lib/config/site.ts`), Open Graph / Twitter `1200×630` preview card, and shared mapper cleanup.

### Deploy account deletion Edge Function (Phase 7)
```bash
npx supabase functions deploy delete-account --no-verify-jwt
```
*(The function verifies the caller's Supabase Auth JWT directly inside the handler and never trusts a client-sent user ID.)*

## Open-licensed fonts, icons & key libraries
- **Bricolage Grotesque** (headings) — SIL Open Font License via Google Fonts (`next/font/google`).
- **Atkinson Hyperlegible Next** (body) — SIL Open Font License via Google Fonts (`next/font/google`).
- **JetBrains Mono** (counters/IDs, slashed zeros) — SIL Open Font License via Google Fonts (`next/font/google`).
- **Lucide React** (icons) — ISC License.
- **Serwist** (`@serwist/turbopack`, `serwist`) — MIT License.
- **TanStack Query** (`@tanstack/react-query`) — MIT License.

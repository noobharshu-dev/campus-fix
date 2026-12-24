# UX Flow & Design Tokens

Companion to `PRD.md`, `TRD.md`, `DESIGN.md`, and `HARDENING_CHECKLIST.md`. Status: Draft v1 (mineral teal palette, confirmed pending Phase 1).

If anything here disagrees with `supabase/schema.sql` on roles, statuses, permissions, or limits, **`schema.sql` wins**.

---

## 1. Principles & Copy Tone

- **Speed on working screens:** `/report` and `/hod` are plain, high-contrast, and thumb-friendly. Expressive typography and layered depth live on `/` (home hero) and `/issue/[id]` (before/after reveal), not on forms.
- **Anonymous to the public, accountable to the department:** never display reporter identity on public pages; show collective counts ("47 students reported this") and elapsed time ("Open 9 days").
- **Short, plain, active copy:** buttons state what they do (`Send report`, `Start work`, `Mark as done`, `Confirm fixed`, `Still broken`, `Add Me too`), never generic `Submit`.
- **Honest status language:** show status with **icon + label + hue**, never color alone. `auto_closed` is always labeled **Resolved (not verified)**.

---

## 2. Roles & Access Map

| Role | Entry | What they can do |
| --- | --- | --- |
| Public (logged out) | `/`, `/issue/[id]`, `/privacy`, `/terms` | Browse the public board and issue details (`public_issues`, `public_issue_photos`). Start a report draft on `/report`; login is requested only on final send. |
| Student (`student`) | Same + `/my`, `/report` | Submit reports, tap "Me too", confirm fixed / reopen their own `done` (or `auto_closed` reopen) issues with live camera, read/mark their notifications, delete their account. |
| HOD (`hod`) | Same + `/hod` | Manage issues belonging to their own department (`mark_in_progress`, `mark_done`, `hod_reply`). Redirected away from `/admin`. |
| Admin (`admin`) | Same + `/hod`, `/admin` | Review `admin_review` second reopens, hide/unhide abusive issues, ban users, unban by email. |

Unauthenticated or unauthorized visits to `/hod` or `/admin` are checked **on the server** and redirected (hiding nav links is not enough).

---

## 3. Navigation Shell

Single shared shell across the app. All bars respect safe-area insets (`env(safe-area-inset-*)`) and use `svh` / `dvh` instead of `vh`.

### Mobile (`< 768px`)
- **Top header** (sticky, `height: 3.5rem`, surface background, subtle shadow on scroll):
  - Start: app wordmark (`CampusFix` or college-specific short name) linking to `/`.
  - End: **Notification bell** (links to `/my#notifications`, shows unread count badge when logged in; placeholder icon in Phase 1) and compact **Log in** / **Log out** control.
- **Bottom navigation bar** (fixed, `min-height: 4rem`, single row, icon + short label, `white-space: nowrap`, ≥ 44px tap targets):
  - `Board` → `/`
  - `Report` → `/report` (primary tinted pill/button treatment)
  - `My` → `/my` (when logged out, opens `/login?next=/my`)
  - Conditional 4th slot: `HOD` → `/hod` (for `hod` role) or `Admin` → `/admin` (for `admin` role)
- Add bottom padding to `<main>` equal to the bottom bar height + safe-area inset so cards and CTAs are never covered.

### Desktop (`≥ 768px`)
- **Single top header** (no bottom bar, centered max content width `72rem` / `1152px`):
  - Start: wordmark linking to `/`
  - Center: `Board`, `My reports`, conditional `HOD queue` / `Admin`
  - End: `Report issue` primary button, notification bell, `Log in` / `Log out`

### Footer (all pages except active full-screen camera)
- Plain muted links: `Privacy`, `Terms`, and a real contact email placeholder (`contact@example.edu`).
- One-line honesty note: "Student project — not an official emergency channel."

---

## 4. Screens & Key Flows

### 4.1 `/` — Public Board
- **Hero (expressive section per `DESIGN.md`):**
  - Short, large headline in Bricolage Grotesque: *"Report it. Count it. See it fixed."*
  - Three subtle depth layers (soft campus silhouette CSS/SVG far back, one real featured campus issue photo sitting on a tinted surface in the middle, live counter chips in front: e.g., *"47 students reported · Open 9 days"*).
  - Primary CTA: `Report an issue` → `/report`.
- **Filters bar (one horizontal axis, wraps cleanly or scrolls inside its own container at 320px):**
  - Status pills: `All`, `Reported`, `In progress`, `Waiting`, `Verified`, `Disputed`, `Not verified`.
  - Department select/chips loaded from `departments`.
- **Board feed (reads `public_issues` + `public_issue_photos` only, 20 per page):**
  - Single-column feed on mobile, clean 2-column rhythm on desktop (`≥ 1024px`).
  - Each card: issue photo (`width`/`height` set, no layout shift), optional `Uploaded` tag when `source === 'upload'`, category + location (`Main Block · 1st floor · Room 101`), status badge (icon + label), report count (`1 + me_too`), `Open X days` (or `Closed in X days` once resolved), and overdue word cue when open ≥ 7 days.
  - Skeleton loader while fetching, calm empty state when filters return zero rows, friendly error state with retry.
  - Refetch every **30 seconds** while the tab is visible (`refetchIntervalInBackground: false`).

### 4.2 `/report` — Fast Report Flow (target: 3 taps + submit)
- Plain, fast screen. Draft stored in `sessionStorage` so back, refresh, rotation, and login never wipe it.
- **Step 1 — Photo:**
  - Opens camera-first option (`getUserMedia`, rear camera `environment`) with a short privacy hint: *"Avoid faces in photos."*
  - Fallback / alternate button (new reports only): `Upload from gallery` (stored with `source = 'upload'`).
  - Re-draws to `<canvas>` to compress to ~1280px long side, JPEG, under 300 KB (also strips EXIF/GPS metadata).
  - If camera permission is denied, fall back gracefully to `Upload from gallery` with a brief explanation.
- **Step 2 — Location chip picker:**
  - Grouped by `block` → `floor` → `room` from `locations`. Big tap targets (`min-height: 2.75rem`).
- **Step 3 — Category chip picker:**
  - Loaded from `categories` (`Fan`, `Light`, `Water / Tap`, `Projector`, `Furniture`, `Other`).
- **Optional description:** textarea, `maxLength={1000}`, live character counter, plain-text only.
- **Similar open issues check (before final send):**
  - Query `public_issues` for open statuses (`reported`, `in_progress`, `reopened`) with matching `location_id` and `category_id`.
  - Show matching cards inline with a one-tap `Add Me too` button (`add_me_too`), explaining it boosts priority without creating a duplicate.
- **One-line public notice above the button:** *"Your photo and report are public. Your name is not shown. Please avoid faces."*
- **Send report button:**
  - If logged out: save draft to `sessionStorage`, navigate to `/login?next=/report` (with a clear message: *"Log in with your college email to send this report — your draft is saved."*).
  - If logged in: upload photo to `issue-photos/<user_id>/<random>.jpg` with timeout/offline retry, **then** call `submit_issue(...)`. Never create an issue before upload succeeds. Disable button while running.
  - On success: clear draft, navigate to `/issue/[new_id]`.

### 4.3 `/issue/[id]` — Issue Detail & Proof of Fix
- **Header:** category, exact location, department, status badge (icon + label), report count, `Open X days` / `Closed in X days`, optional `Uploaded` tag on report photo, optional `Handled by` text.
- **Photos:**
  - Single photo for open issues (`report` photo with server timestamp).
  - **Signature detail on fixed issues:** draggable **before / after reveal slider** comparing the `report` photo against the `confirm` (or `done`) photo, showing the number of days it stayed broken. Provide a keyboard-accessible range input underneath so slider works without a pointer.
  - Show `reopen` photo alongside previous photos when disputed.
  - Every photo has descriptive `alt` text (e.g., `"Reported issue: broken fan, Main Block, Room 101"`).
- **Actions:**
  - Public/other students on open issues: `Add Me too` button (prompts login if logged out).
  - **Original reporter when `status === 'done'`:** prominent panel: *"Is it fixed?"*
    - `Yes, it is fixed` → live camera **only** (no file input) → uploads photo → `confirm_fixed(id, path)`.
    - `Still broken` → live camera **only** (no file input) → uploads photo → `reopen_issue(id, path)`.
    - Clear steps to re-enable camera if permission is denied; never a blank screen.
  - **Original reporter when `status === 'auto_closed'`:** option to reopen with a live photo (`Still broken` → `reopen_issue`).
- **Status history & HOD notes:** rendered when the viewer is permitted to read `issue_events` (reporter, owning HOD, or admin). *(Note: if we want public viewers to see non-identifying timeline events and HOD replies later, add a public view without `actor_id` in `supabase/schema.sql`.)*

### 4.4 `/my` — My Reports & Notifications
- Two clear sections (anchorable `#reports` and `#notifications`):
  - **Notifications:** newest first, unread highlighted with a dot + tinted background + label (not color alone), live updates via Supabase Realtime on `notifications`, tap to open issue + `Mark read` / `Mark all read` (updates `read` column only).
  - **My reports:** reads user's own rows from `issues` with current status, emphasizing any issue in `done` with a direct `Confirm or reopen` action.
  - **Account section (Phase 7):** `Delete my account` with an explicit confirmation explaining that submitted reports remain anonymized while personal link, votes, and notifications are removed.

### 4.5 `/hod` — Department Queue (one screen, tap-friendly)
- Server-guarded for `hod` and `admin`.
- Lists the department's open issues from `public_issues` filtered by `department_id`, with **`reopened` (disputed) pinned on top**, then sorted by `report_count` descending (tie-breaker: oldest first).
- Per issue card:
  - Report photo thumbnail, category, location, report count, `Open X days`, `Disputed` cue if reopened.
  - Optional `Handled by` input (`maxLength={100}`, e.g., `"College electrician"`).
  - `Start work` button (`mark_in_progress`) when status is `reported` or `reopened`.
  - `Mark as done` button (`mark_done`) with optional live-camera photo (**no gallery picker**).
  - On disputed (`reopened`) issues: show the reporter's new `reopen` photo alongside earlier photos and a reply box (`maxLength={500}`) calling `hod_reply`.

### 4.6 `/admin` — Oversight & Moderation (Phase 7)
- Server-guarded for `admin` only.
- Queue of issues with `admin_review = true` (second reopens).
- Controls: `Hide issue` / `Unhide issue` (`hide_issue`), `Ban user` (`ban_user`), `Unban by email` (`unban_user`).

### 4.7 `/login` & `/signup` — Auth
- Plain, centered single-column form.
- Fields with explicit `<label>` elements and inline errors linked via `aria-describedby`:
  - Email (`type="email"`, `required`) — helper text: *"Use your @rcciit.edu.in email."*
  - Password (minimum 8 characters, rejected if blank after trimming).
- `/signup` includes a **required checkbox**: *"I agree to the [Terms](/terms) and [Privacy Policy](/privacy)."*
- Unconfirmed email state shows a `Resend confirmation email` button.
- Preserve `?next=` redirect (allow same-origin relative paths only) so report drafts resume cleanly on `/report`.
- Disable submit button while request is running; no auto-retry loops.

### 4.8 `/privacy` & `/terms` (Phase 7)
- Plain-English legal pages built directly from `HARDENING_CHECKLIST.md` sections 3 and 4, including the "Cookies and local storage" summary (login session, report draft in `sessionStorage`, theme preference).

---

## 5. Status Vocabulary, Icons & Error Copy

### Status Badges (Lucide icons, consistent across all screens)

| DB value | Label | Icon | Meaning |
| --- | --- | --- | --- |
| `reported` | `Reported` | `CircleAlert` | Submitted, waiting for department |
| `in_progress` | `In progress` | `Wrench` | HOD started work |
| `done` | `Waiting for confirmation` | `Clock` | HOD marked done; 3-day reporter window |
| `resolved` | `Verified fixed` | `BadgeCheck` | Reporter confirmed with live photo |
| `reopened` | `Disputed` | `RotateCcw` | Reporter said still broken with live photo |
| `auto_closed` | `Resolved (not verified)` | `CircleSlash` | Auto-closed after 3 days with no reply |

Overdue label (appended when open status and `days_open >= 7`): `"Open X days, overdue"` with clock/alert icon.

### Friendly Error Mapping (`src/lib/errors.ts`)

| Database / Auth signal | User-facing message |
| --- | --- |
| `Only college email addresses are allowed` | "Sign-up is limited to `@rcciit.edu.in` college emails." |
| `This email address cannot be used` | "This email address cannot register. Contact the team if you think this is a mistake." |
| `Daily report limit reached` | "Daily report limit reached (10 per day). Please try again tomorrow." |
| `Daily Me too limit reached` | "Daily 'Me too' limit reached (30 per day). Try again tomorrow." |
| `You already reported this` | "You already reported this issue here in the last 24 hours. Check My reports before filing again." |
| `Your account is suspended` | "Your account is suspended and cannot submit or update reports." |
| `Issue is not waiting for work` / `Issue cannot be marked done now` / `Only the reporter can confirm` | "This issue was already updated. Refreshing the latest status." |
| Storage policy / 40-file cap | "Daily photo upload limit reached (40 per day). Try again tomorrow." |
| Offline / timeout | "You're offline or the connection timed out. Your draft is saved — tap Retry when connected." |
| Camera denied | "Camera access is blocked. Allow camera permission in your browser settings to take a live photo." (For new reports, also offer `Upload from gallery`.) |
| Duplicate sign-up email | "If this email is registered, check your inbox for a confirmation or login link." |

---

## 6. Design Tokens (Light & Dark)

Put these into a single tokens file (`src/app/tokens.css`, imported by `globals.css` and mapped into Tailwind v4 `@theme` or Tailwind config).

- **Brand hue:** Deep Mineral Teal (`~192°`). Every neutral is tinted lightly toward `192°`.
- **Light direction:** Top-left source everywhere — shadows fall bottom-right, soft top-left highlight borders where surfaces stack.
- **No cream/orange, no italic serifs, no Inter/Roboto/Arial.**

### 6.1 Color Tokens

```css
:root {
  /* Surfaces (tinted toward hue 192) */
  --bg: #f4f8f9;
  --surface: #ffffff;
  --surface-subtle: #e8f0f2;
  --surface-strong: #d8e5e8;
  --border: #b8ccd1;
  --border-strong: #6e8e96;

  /* Text */
  --text: #0e1f24;
  --text-muted: #3d5a62;
  --text-inverse: #f4f8f9;

  /* Brand (hue 192) */
  --brand: #0d5e6d;
  --brand-hover: #094a56;
  --brand-active: #073a44;
  --brand-soft: #d4ecf0;
  --brand-ink: #094a56;
  --focus-ring: #0d5e6d;

  /* Status pairs (always icon + label + color; contrast >= 4.5:1) */
  --status-reported-bg: #e4effa;
  --status-reported-fg: #1f4a75;
  --status-progress-bg: #fbf1d6;
  --status-progress-fg: #6e4a00;
  --status-done-bg: #d4ecf0;
  --status-done-fg: #094a56;
  --status-resolved-bg: #ddf3e7;
  --status-resolved-fg: #145334;
  --status-reopened-bg: #fadfda;
  --status-reopened-fg: #84231d;
  --status-autoclosed-bg: #e5ecee;
  --status-autoclosed-fg: #3a4e54;

  /* Tinted shadows (hue 192, never pure black; light from top-left) */
  --shadow-sm: 1px 2px 6px rgba(10, 42, 50, 0.08), 0 1px 2px rgba(10, 42, 50, 0.06);
  --shadow-md: 4px 8px 20px rgba(10, 42, 50, 0.11), 1px 2px 6px rgba(10, 42, 50, 0.07);
  --shadow-brand: 3px 6px 16px rgba(9, 74, 86, 0.24);

  /* Eased brand gradient (multi-stop, not linear 2-stop) */
  --hero-gradient: linear-gradient(
    155deg,
    #e2eff2 0%,
    #eaf3f5 28%,
    #f1f7f8 58%,
    #f4f8f9 100%
  );
}

[data-theme="dark"] {
  --bg: #0a1417;
  --surface: #112126;
  --surface-subtle: #182c33;
  --surface-strong: #213942;
  --border: #29444d;
  --border-strong: #5c828c;

  --text: #ecf3f5;
  --text-muted: #9fb8bf;
  --text-inverse: #06181c;

  --brand: #53c1d4;
  --brand-hover: #71cfe0;
  --brand-active: #3aa9bc;
  --brand-soft: #12363e;
  --brand-ink: #9de2ee;
  --focus-ring: #71cfe0;

  --status-reported-bg: #15283b;
  --status-reported-fg: #9bc6f2;
  --status-progress-bg: #2e230b;
  --status-progress-fg: #f2c96b;
  --status-done-bg: #12363e;
  --status-done-fg: #8edbe8;
  --status-resolved-bg: #102b1e;
  --status-resolved-fg: #7fd9a8;
  --status-reopened-bg: #361715;
  --status-reopened-fg: #f5a09a;
  --status-autoclosed-bg: #1f2d31;
  --status-autoclosed-fg: #b2c2c7;

  --shadow-sm: 1px 2px 6px rgba(2, 10, 12, 0.35), 0 1px 2px rgba(2, 10, 12, 0.25);
  --shadow-md: 4px 10px 24px rgba(2, 10, 12, 0.45), 1px 2px 6px rgba(2, 10, 12, 0.3);
  --shadow-brand: 3px 6px 18px rgba(83, 193, 212, 0.22);

  --hero-gradient: linear-gradient(
    155deg,
    #112a31 0%,
    #0e2228 32%,
    #0b191d 64%,
    #0a1417 100%
  );
}
```

Use `@media (prefers-color-scheme: dark)` fallback for initial paint before hydration when no explicit `data-theme` attribute is set.

### 6.2 Typography (self-hosted via `next/font/google`)

| Role | Font | Weights | Notes |
| --- | --- | --- | --- |
| Headings & hero | **Bricolage Grotesque** | 600, 700 | Tight tracking (`-0.02em` on display sizes) |
| Body & UI | **Atkinson Hyperlegible Next** | 400, 500, 600, 700 | Never below weight `400` under `18px` |
| IDs, counters, timestamps | **JetBrains Mono** | 400, 500 | `font-variant-numeric: slashed-zero tabular-nums` |

Scale (all `rem`, fluid display via `clamp`):
- `--text-display`: `clamp(2rem, 6vw, 3.5rem)`, line-height `1.05`
- `--text-h1`: `clamp(1.5rem, 3.5vw, 2.25rem)`, line-height `1.15`
- `--text-h2`: `1.25rem`, line-height `1.25`
- `--text-h3`: `1.0625rem`, line-height `1.3`
- `--text-body`: `1rem`, line-height `1.5`
- `--text-sm`: `0.875rem`, line-height `1.45`
- `--text-xs`: `0.75rem`, line-height `1.4` (minimum allowed; weight ≥ `500` for badges)

### 6.3 Spacing, Layout & Radius

- Base unit: `0.25rem` (`4px`). Scale: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64px` (`--space-1` through `--space-16`).
- Content container max width: `72rem` (`1152px`), inline padding `1rem` on mobile, `1.5rem` on tablet/desktop.
- Form / auth / reading max width: `34rem` (`544px`).
- Border radius: `--radius-sm: 0.5rem`, `--radius-md: 0.75rem`, `--radius-lg: 1rem`, `--radius-pill: 9999px`.
- Tap target floor: `2.75rem` (`44px`) minimum height for buttons, chips, and icon controls.
- Use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline-start`, `text-align: start`) so layouts stay resilient.

### 6.4 Motion

- Animate **only** `transform` and `opacity`.
- When fading overlapping elements, wrap them in one element with `isolation: isolate` and animate the wrapper.
- Standard durations: `--duration-fast: 140ms`, `--duration-base: 240ms`; easing: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Respect `@media (prefers-reduced-motion: reduce)` by disabling transforms and transitions cleanly.

---

## 7. Responsive & Accessibility Checklist

- **Tested widths:** `320px`, `375px`, `768px`, `1024px`, `1280px`. Zero horizontal page scroll.
- **Viewport height:** `svh` / `dvh` only.
- **Text zoom:** grows cleanly at `200%` font size with no clipped buttons (`white-space: nowrap` on buttons; stack vertically if space is tight).
- **Focus ring:** `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }` — never removed.
- **Photos:** never inverted in dark mode; always carry meaningful `alt` text and explicit aspect ratio/dimensions.
- **Quotes & highlights:** `hanging-punctuation: first` with subtle negative `text-indent` fallback; highlighted counters/phrases use `padding-inline: 0.2em; margin-inline: -0.2em; box-decoration-break: clone;`.
- **Sharing metadata:** page title, description, Open Graph + Twitter tags, `theme-color` matching `--brand` / `--bg`, and a `1200×630` preview image showing a real board card (added by Phase 7).

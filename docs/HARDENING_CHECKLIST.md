# Hardening checklist

Status words: **Covered (DB)** = enforced by `supabase/schema.sql` and tested on a local Postgres. **Agent builds** = the frontend must do it, then be verified on a phone. **N/A** = the app has no such feature.

The app code does not exist yet, so "Covered (DB)" is the only part that has been tested. Everything marked "Agent builds" gets verified in Phase 7.

## 1. The 20 scenarios

| # | Scenario | Status | What must happen |
|---|---|---|---|
| 1 | Back button during checkout | N/A (no checkout). Same risk applies to the report form | Agent builds: keep the draft in `sessionStorage`. Back, refresh or login never loses the typed text |
| 2 | Taps sign up twice | Agent builds (sign-up). **Covered (DB)** (reports) | Disable the button while the request runs. Supabase rejects a duplicate email, so show "check your email". Double-tapping "Send report" is blocked by the database: same place and category, still open, within 24 h is refused with a friendly message. This was broken before and is fixed |
| 3 | Blank email | Agent builds | `required`, `type="email"`, clear error text under the field |
| 4 | One space as password | Agent builds + Supabase setting | Reject passwords that are blank after trimming, minimum 8 characters. Also set Supabase Auth minimum password length to 8 |
| 5 | Emoji in username | Covered by design | There is no username field. Display name comes from the email. If a name field is ever added: max 50 characters, any Unicode allowed, always rendered as plain text |
| 6 | Apple + Hide My Email | N/A | Email and password only. Do not add social login: relay addresses would fail the college-email check |
| 7 | Quits halfway through onboarding | Agent builds | No onboarding exists. The report draft survives refresh and login. If the email is unconfirmed, show a "Resend confirmation email" button |
| 8 | Denies every permission | Agent builds | Camera denied: new reports fall back to upload. Done, confirm and reopen photos need the camera, so show clear steps to re-enable it, never a blank screen. No location or push permission is ever requested |
| 9 | Pastes a 5,000-word bio | Covered (DB) | No bio field. Description is capped at 1000 characters, "handled by" at 100, HOD notes at 500. The UI adds `maxLength` and a counter, and shows a friendly message if the database rejects |
| 10 | Airplane mode mid-upload | Agent builds | Upload timeout, an "You're offline. Retry" button, the photo and draft stay in memory. The issue row is only created after the upload succeeds, so there is never a half-made report. A failed upload can leave an unused file (capped at 40 per day) |
| 11 | Slow data | Agent builds | Compress photos to 300 KB or less, progress bar, skeleton loaders, images with set width and height (no jumping), board loads 20 issues per page |
| 12 | Rotates phone | Agent builds | Test portrait and landscape. Capture uses the real video size. Use `svh`, not `vh` |
| 13 | Huge text size | Agent builds | Use `rem`, no fixed heights. Test at 200% font size. Buttons grow instead of clipping |
| 14 | Switches to Arabic | Not a supported language | English only. Use CSS logical properties (`margin-inline-start`, etc.) so the layout would not break in right-to-left. No translation work |
| 15 | Dark mode | Agent builds | Both themes through CSS variables (see `docs/DESIGN.md`). Photos are never inverted |
| 16 | Changes time zone | Covered (DB) + Agent builds | All times are stored in UTC and "open for X days" is elapsed time calculated in the database, so a zone change cannot alter it. The UI shows dates in the viewer's own zone using `Intl.DateTimeFormat` |
| 17 | iPhone Fold or iPad | Agent builds | Fluid layout with a max content width. Test at 375, 768 and 1024 px. Nothing designed for one phone size only |
| 18 | Logged in on two phones | Covered (DB) + Agent builds | Sessions are independent. If the second phone acts on an issue that already changed, the database refuses. The UI turns that into "This issue was already updated" and refetches |
| 19 | Deletes account, signs up again | **Fixed (DB)** + Agent builds | Before, deleting a user who had reports would fail. Now reports stay on the board, anonymised (the link to the person is removed), and their notifications and "Me too" votes are deleted. Signing up again with the same email creates a fresh account. Agent builds: "Delete my account" on `/my` with a confirmation, backed by a server-only Edge Function that removes their photos from storage and then deletes the auth user |
| 20 | Gets banned, signs up again | **Fixed (DB)** + Agent builds | Admin `ban_user` blocks every write and blocks that email from signing up again, even after they delete their account. `unban_user(email)` reverses it. Agent builds the admin buttons. Known limit: a banned person with a different college email can come back |

## 2. Attack probes

| Probe | Status | Notes |
|---|---|---|
| Script in a text field | Agent builds | React escapes text. Never use `dangerouslySetInnerHTML`. Test `<script>alert(1)</script>` in the description and in "handled by" |
| Change the ID in the URL | Covered (DB) | Row Level Security: a student reads only their own issues, an HOD only their department, an admin everything. The public board shows only the public view |
| Type `/admin` or `/hod` | Agent builds | Check the role on the server and redirect. Hiding links is not enough. The database functions also refuse non-admins (tested) |
| Find the API key in the browser | Covered (DB) | The anon key is public by design and is safe because direct table writes are revoked. The service role key must never reach the browser or the repo |
| Tell the AI to ignore its instructions | N/A | The app has no AI feature. If one is added, treat all user text as data |
| Make yourself admin at sign-up | Covered (DB) | Role is only changed by SQL. Clients cannot update `profiles` (tested) |
| Edit the price, fake a payment, redeem 100 times, order -1 items | N/A | No payments, prices, coupons or orders. Closest case is repeating "Me too": one per person per issue, 30 per day (tested) |
| Guess the login code | Covered by Supabase | Password login with Supabase's built-in rate limits. Leave them at defaults |
| Type a query into the database | Covered | Only parameterised Supabase calls and functions with bound parameters. Never build SQL strings in the app |
| Find ENV in Git | Agent builds | `.gitignore` has `.env*`, only `.env.example` is committed. The repo is public, so run a secret scan (for example `gitleaks`) before the first push and before submission. If a key ever leaks, rotate it in Supabase |
| Upload something that is not a photo | Covered (DB) + Agent builds | The bucket accepts JPEG and PNG up to 1 MB (set in the schema; confirm in real Supabase). The app also re-draws every photo on a canvas before upload, which removes hidden metadata such as GPS location |

## 3. What data the app collects (use this for the privacy policy)

| Data | Why | Who can see it | Kept |
|---|---|---|---|
| College email | Login and notifications | The user, admins. Never public | Until the account is deleted (banned emails are kept so a ban holds) |
| Password | Login | Nobody. Supabase stores only a hash | Until the account is deleted |
| Display name (from the email) | Shown to the user | The user, admins | Until the account is deleted |
| Report: photo, category, place, description, times | The core service | Public, without the reporter's identity | Until an admin removes it. After account deletion it stays, anonymised |
| Photos may show people | Side effect of photos | Public | As above. The app asks people to avoid faces and removes location metadata |
| "Me too" votes, notifications, history of actions | Counts, alerts, accountability | The user, the HOD of the department, admins | Notifications and votes are deleted with the account |
| Technical logs (IP address, browser) | Security and running the site | Hosting providers (Vercel, Supabase) | Per their policies |

Not collected: location, contacts, payment data, advertising IDs. No analytics, no ads, no third-party embeds.

## 4. Legal pages and consent

Not legal advice. Show the final text to your HOD or college office before launch.

- **Needed:** `/privacy` (privacy policy, including a short "Cookies and local storage" section) and `/terms` (terms of use). Link both in the footer and at sign-up.
- **Cookie policy:** the app only uses what it must: the login session, a draft saved in `sessionStorage`, and the theme choice. A consent banner is not needed for essential storage. If analytics, ads or third-party embeds are ever added, add a banner and update the policy first.
- **Consent at the form:** sign-up has a required checkbox: "I agree to the Terms and Privacy Policy" (with links). The report form shows one line: "Your photo and report are public. Your name is not shown. Please avoid faces."
- **Refund policy:** N/A. The app is free and takes no payments.
- **Terms must say:** only report real issues; you took the photo yourself and have the right to share it; no faces, offensive or private content; admins may hide reports and suspend accounts; the app is a student project and the college has not necessarily endorsed it unless the HOD confirms; contact email for complaints and deletion requests.
- **Copyright:** no copied images in the product. Use only openly licensed fonts and icons (for example SIL Open Font License or MIT), and list them in the README.
- **Claims and business details:** there are no reviews. Do not claim "official college app" or "all issues get fixed". Put a real contact email in the footer.
- **India:** the Digital Personal Data Protection Act has phases. Check the current dates when you launch. Its notice and consent rules were scheduled to apply from 13 May 2027, and the existing IT Act rules apply until then. Many first-year students are 18 or older, but if under-18 users are possible, ask the college how to handle parental consent.

## 5. Accessibility basics
- Every photo has meaningful alt text, for example "Reported issue: broken fan, Main Block, Room 101".
- Text contrast at least 4.5:1 (3:1 for large text), in both light and dark mode.
- Every control works with the keyboard, in a sensible order. The focus ring is always visible.
- Every field has a real label. Errors appear next to the field and are linked with `aria-describedby`.
- Buttons say what they do ("Send report", "Mark as done"), not "Submit".
- Status is shown with words and an icon, never by color alone.

## 6. Final test pass before the demo
1. Go through the 20 scenarios on a real phone and mark each pass or fail.
2. Run the attack probes (script text, other user's ID, `/admin`, bad file type).
3. Run a secret scan on the repo and check the public repo has no `.env` file.
4. Check the browser console for errors on every page.
5. Run Lighthouse (mobile) and fix accessibility issues until the score is high.

# PRD: Campus Issue Tracker with a Public Board

Status: Draft v2. Team: SpiderWeb

## 1. Problem

Broken fans, leaking taps, faulty projectors and dark corridors are easy to notice but hard to report. Complaints get lost, nobody knows whether anyone is working on them, and the same issue is reported repeatedly. Students lose trust in the process, so they stop reporting. Today, students can only complain to the HOD of their own department. There is no student-run maintenance or electricity team, and in practice the HOD takes an issue seriously mainly when many students report it together.

## 2. Goal and Differentiator

Give students a way to report an issue in under 15 seconds, and give everyone a public board showing exactly what is open, in progress, or fixed.

**Standout features:**

- **Proof of fix:** An issue only counts as resolved when the reporter confirms the fix with a live photo, and the public card shows before and after side by side.
- **Ease of use:** Reporting takes 4 taps, with no signup wall until the final submit, and works on a phone one-handed.

**Answer to the “Think about” question (how issues actually get acted on):** public visibility (days-open counter, before/after proof) creates accountability, and HODs see each issue in their department with a count of how many students reported it, so the collective reports that work informally today become visible, and a weekly email digest brings the top overdue issues to them.

## 3. Users

| Role | Needs |
| --- | --- |
| Student | Report fast, see status, confirm or dispute a fix |
| HOD (head of department) | See their department’s issues sorted by number of student reports, mark In progress, note who is handling it, and mark issues Done |
| Admin / authority | Oversight of overdue issues and statistics across departments (optional role). |
| Public viewer | Browse the public board without logging in |

## 4. Core User Flow

1. Student opens the web app (installable PWA) and taps Report.
2. Student captures a photo with the in-app camera or uploads one from the gallery, picks a location chip (block, floor, room), and picks a category chip. Description is optional. If a similar open issue already exists, the student sees it and can tap “Me too” instead of filing a duplicate.
3. Student logs in with college email only at the final submit step.
4. Issue appears on the public board as Reported, shown publicly as “Reported by a student”.
5. The HOD of the department sees the issue with its report count, marks In progress, then taps Done. A live photo is optional.
6. Reporter is notified and asked: “Is it fixed?” If yes, they confirm with a live photo of the fixed spot and the issue becomes Resolved. If not, they choose Still broken.
7. If Still broken, the reporter captures a new live photo (no upload allowed) and the issue is reopened and goes to the HOD for review as disputed.
8. If the reporter does not respond within 3 days of Done, the issue auto-closes as “Resolved (auto-closed)” and is shown as not verified.

## 5. Functional Requirements (MVP)

- **Report form:** photo, category, location, optional description.
- **Live camera for proof photos.** The HOD’s optional Done photo, the reporter’s confirmation photo, and the reopen photo must be captured live from the in-app camera, with no upload. New reports can use live capture or an upload from the gallery, and uploaded photos are tagged “Uploaded” on the card. Every photo gets a server timestamp.
- **Separate logins** for students and HODs, plus an optional admin (college email login for students).
- **Status lifecycle:** Reported, In progress, Done (waiting for the reporter), Resolved (verified by the reporter), Reopened (disputed), Resolved (auto-closed).
- **Proof of fix:** an issue becomes Resolved only when the reporter confirms with a live photo. The HOD just taps Done, with an optional live photo.
- **Me too and duplicates:** while reporting, similar open issues (same place and category) are shown first, and the student can tap “Me too” instead of filing a duplicate. Every issue shows how many students reported it.
- **Department view for HODs:** each issue belongs to a department. The HOD sees their department’s issues sorted by report count, and can note who is handling it (free text, for example “college electrician”).
- **Weekly digest:** an email to each HOD with the top overdue issues, their photos and report counts.
- **Public board:** lists all issues with status, category, location, report count, and “open for X days” badge. Before/after photos shown for fixed issues.
- **Notifications** to the reporter on each status change.
- **Seed data:** the demo is populated with real photos and real issues from our own college.

## 6. Anti-Misuse Rules

- Reporting is anonymous to the public. Internally, each account is tied to a verified college email (to be confirmed).
- Only the original reporter can reopen an issue.
- Reopening requires a new live-captured photo, with a server timestamp that must be later than the fix time.
- One reopen per person per issue. A second reopen goes to admin review.
- Reopened issues appear in the HOD’s queue as “disputed”. The HOD can reply with a short note, and both sides are visible on the card.
- “Me too” is a priority signal only. People who tap “Me too” cannot vote on whether an issue is fixed.
- Location (GPS) is not used as a check, because it is unreliable inside campus buildings.

## 7. Stretch Goals (only if time allows)

- Statistics: average time to fix by category and by department.
- Auto-routing to department staff (electrician, plumber, IT) with a link by email or WhatsApp, if an HOD wants to delegate.
- Multi-campus support, where a campus is just configuration (blocks, categories, departments).

## 8. Out of Scope for Now

- QR codes on rooms for location proof (v2).
- GPS-based location verification.
- Native mobile apps.

## 9. Success Criteria

- A signed-in student can submit a new report in under 15 seconds and 3 taps. The first login is a one-time step, and the session then stays signed in.
- The full loop works live in the demo: report, students tap “Me too” on a shared issue, the HOD marks it Done, the reporter confirms with a live photo or reopens it, and the HOD disputes.
- The board shows real issues from our own campus.

## 10. Constraints and Risks

- **Time:** about one month, with exams in the same period. Main coding is done by one developer, and teammates help with ideas, data collection, testing, and the presentation.
- **Camera permissions and HTTPS** must be tested early on a real phone.
- **HOD adoption** is the biggest real-world risk. Mitigation: a one-screen HOD view, a weekly email digest, and public visibility.
- **Weak campus Wi-Fi or Network:** the app should load fast and work as an installable PWA.

## 11. Open Questions

- **How does the college handle issues today?** Answered: students complain to the HOD of their department, there is no dedicated maintenance or electricity team (worth a quick double-check), and the HOD acts mainly on collective reports. Decision: the HOD is the single resolver role. Decided: the HOD taps “Done” (live photo optional), and the reporter confirms the fix with a live photo.
- Decided: HOD accounts are mocked with seeded data for the demo.
- Decided: each location maps to one responsible department, with a default owner for shared areas like corridors, the canteen, and the library.
- Decided: in-app plus email in the first version, including the weekly HOD digest. WhatsApp is skipped.
- Permission to show real campus photos on the public board: the team lead will confirm with the HOD. Faces should still be avoided in photos.

## 12. Tech

Next.js PWA on Vercel, Supabase (Postgres, Auth, Storage, Realtime) for the backend, college-email login (@rcciit.edu.in), HTTPS hosting, and a public GitHub repo. Details are in the TRD.

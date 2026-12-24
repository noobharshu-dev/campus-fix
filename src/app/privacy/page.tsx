import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy — CampusFix",
  description: "What data CampusFix collects, who can see it, and how it is used.",
};

const DATA_ROWS = [
  {
    data: "College email",
    why: "Login and status notifications",
    who: "You and admins. Never public.",
    kept: "Until you delete your account (banned emails stay blocked).",
  },
  {
    data: "Password",
    why: "Account sign-in",
    who: "Nobody. Supabase stores only a secure hash.",
    kept: "Until you delete your account.",
  },
  {
    data: "Display name (from email)",
    why: "Shown inside your account and admin view",
    who: "You and admins.",
    kept: "Until you delete your account.",
  },
  {
    data: "Issue photo, category, place, description, and timestamps",
    why: "The public issue board and proof-of-fix record",
    who: "Public, without showing who reported it.",
    kept: "Until an admin removes it. After account deletion, the report stays anonymized.",
  },
  {
    data: "People accidentally visible in photos",
    why: "Side effect of taking photos on campus",
    who: "Public, as part of the photo.",
    kept: "As above. We ask reporters to avoid faces and strip location metadata before upload.",
  },
  {
    data: "Me too votes, notifications, and action history",
    why: "Priority counts, alerts, and accountability",
    who: "You, the department HOD, and admins.",
    kept: "Votes and notifications are deleted when you delete your account.",
  },
  {
    data: "Technical logs (IP address, browser)",
    why: "Security and operating the service",
    who: "Hosting providers (Vercel and Supabase).",
    kept: "According to their standard policies.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-[var(--container-max)] px-4 py-8 md:px-6 md:py-12">
      <article className="surface-card mx-auto flex max-w-3xl flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[var(--text-h1)] font-bold">Privacy Policy</h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Plain-English summary for CampusFix (student project). Please review
            with your department head or college office before wide launch.
          </p>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-[var(--text-h2)] font-bold">
            What data we collect
          </h2>
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]">
            <table className="w-full min-w-[34rem] border-collapse text-start text-[var(--text-sm)]">
              <thead className="bg-[var(--surface-subtle)] text-[var(--text)]">
                <tr>
                  <th className="px-3 py-2.5 text-start font-semibold">Data</th>
                  <th className="px-3 py-2.5 text-start font-semibold">Why</th>
                  <th className="px-3 py-2.5 text-start font-semibold">
                    Who can see it
                  </th>
                  <th className="px-3 py-2.5 text-start font-semibold">
                    How long kept
                  </th>
                </tr>
              </thead>
              <tbody>
                {DATA_ROWS.map((row) => (
                  <tr
                    key={row.data}
                    className="border-t border-[var(--border)] align-top"
                  >
                    <td className="px-3 py-2.5 font-semibold">{row.data}</td>
                    <td className="px-3 py-2.5 text-[var(--text-muted)]">
                      {row.why}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-muted)]">
                      {row.who}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-muted)]">
                      {row.kept}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[var(--text-sm)] text-[var(--text)]">
            <strong>Not collected:</strong> GPS location, contacts, payment
            data, advertising IDs, analytics, ads, or third-party tracking
            embeds. Every photo is re-encoded on your device before upload to
            strip hidden metadata such as GPS coordinates.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[var(--text-h2)] font-bold">
            Cookies and local storage
          </h2>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            CampusFix uses only essential browser storage needed for the app to
            work: your login session cookies, your unsent report draft in{" "}
            <code>sessionStorage</code>, and your light/dark theme preference.
            We do not use advertising or analytics cookies.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[var(--text-h2)] font-bold">
            Deleting your account
          </h2>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            You can delete your account anytime from{" "}
            <Link
              href="/my"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              My reports
            </Link>
            . Deleting removes your login, notifications, &ldquo;Me too&rdquo;
            votes, and uploaded photo files. Past reports stay on the public
            board anonymously without linking back to your account.
          </p>
        </section>

        <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-4">
          <h2 className="text-[var(--text-h3)] font-bold">Contact</h2>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            For questions, complaints, or removal requests, contact{" "}
            <a
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              {SITE_CONFIG.contactEmail}
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}

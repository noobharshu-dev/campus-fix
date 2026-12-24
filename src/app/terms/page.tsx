import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Terms of Use — CampusFix",
  description: "Rules for reporting campus issues on CampusFix.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-[var(--container-max)] px-4 py-8 md:px-6 md:py-12">
      <article className="surface-card mx-auto flex max-w-3xl flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[var(--text-h1)] font-bold">Terms of Use</h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Plain-English rules for using CampusFix. This is a student-built
            project and is not guaranteed to be an official college app unless
            confirmed by your college office.
          </p>
        </div>

        <section className="flex flex-col gap-2">
          <h2 className="text-[var(--text-h2)] font-bold">1. Honest reporting</h2>
          <ul className="list-disc space-y-1.5 ps-5 text-[var(--text-sm)] text-[var(--text-muted)]">
            <li>Only report real maintenance issues on campus.</li>
            <li>
              Do not file spam or duplicate reports for the same issue (use{" "}
              <strong>Me too</strong> instead).
            </li>
            <li>
              CampusFix is not an emergency channel. Report urgent safety risks
              directly to campus staff or security.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[var(--text-h2)] font-bold">
            2. Photos you submit
          </h2>
          <ul className="list-disc space-y-1.5 ps-5 text-[var(--text-sm)] text-[var(--text-muted)]">
            <li>
              Only upload or capture photos you took yourself and have the right
              to share.
            </li>
            <li>
              Avoid capturing faces, personal documents, or private areas.
            </li>
            <li>
              Do not upload offensive, harassing, or unrelated content.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[var(--text-h2)] font-bold">
            3. Moderation and limits
          </h2>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Admins may hide reports that break these rules and suspend accounts
            (and block re-registration with that email). Daily limits apply: 10
            reports, 30 &ldquo;Me too&rdquo; votes, and 40 photo uploads per
            user per day.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[var(--text-h2)] font-bold">
            4. No guarantees
          </h2>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            CampusFix makes issues visible to departments and tracks proof of
            fixes, but cannot guarantee every issue will be fixed within a set
            time. For details on how data is handled, see our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-4">
          <h2 className="text-[var(--text-h3)] font-bold">Contact</h2>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            For complaints, takedowns, or account requests, email{" "}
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

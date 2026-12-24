import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config/site";

/**
 * Shared footer with plain-English legal links and contact placeholder.
 */
export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface-subtle)] pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] md:pb-0">
      <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-2 px-4 py-6 text-[var(--text-sm)] text-[var(--text-muted)] md:flex-row md:items-center md:justify-between md:px-6">
        <p>Student project — not an official emergency channel.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link
            href="/privacy"
            className="font-medium text-[var(--text)] underline-offset-2 hover:underline"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="font-medium text-[var(--text)] underline-offset-2 hover:underline"
          >
            Terms
          </Link>
          <a
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            className="underline-offset-2 hover:underline"
          >
            {SITE_CONFIG.contactEmail}
          </a>
        </div>
      </div>
    </footer>
  );
}

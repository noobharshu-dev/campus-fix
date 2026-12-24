import { WifiOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Offline — CampusFix",
};

/**
 * Fallback page served by the Serwist service worker when a navigation fails offline.
 */
export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-[var(--form-max)] px-4 py-14 md:px-6">
      <section className="surface-card flex flex-col items-center gap-4 p-8 text-center">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-ink)]">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-[var(--text-h1)] font-bold">You are offline</h1>
        <p className="max-w-sm text-[var(--text-sm)] text-[var(--text-muted)]">
          CampusFix could not reach the network. Any report draft you started in
          this tab is still saved — reconnect and try again.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-[var(--tap-min)] items-center justify-center whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--brand)] px-5 py-2.5 text-[var(--text-sm)] font-semibold text-[var(--text-inverse)] shadow-[var(--shadow-brand)] hover:bg-[var(--brand-hover)]"
        >
          Retry board
        </Link>
      </section>
    </div>
  );
}

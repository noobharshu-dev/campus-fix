"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface ErrorPageProps {
  reset: () => void;
}

/**
 * Route-level error boundary. Never leaks raw stack traces or database errors.
 */
export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="mx-auto max-w-[var(--form-max)] px-4 py-12 md:px-6">
      <section
        role="alert"
        className="surface-card flex flex-col items-start gap-4 p-6"
      >
        <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
          <CircleAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h1 className="text-[var(--text-h2)] font-bold">
            Something went wrong
          </h1>
        </div>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          We hit an unexpected problem loading this page. Please try again.
        </p>
        <Button onClick={reset}>Try again</Button>
      </section>
    </div>
  );
}

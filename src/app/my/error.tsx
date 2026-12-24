"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function MyError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-[var(--form-max)] px-4 py-12 md:px-6">
      <section
        role="alert"
        className="surface-card flex flex-col items-start gap-4 p-6"
      >
        <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
          <CircleAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h1 className="text-[var(--text-h2)] font-bold">
            Could not load your reports
          </h1>
        </div>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          We hit an unexpected problem loading your reports and notifications.
          Please try again.
        </p>
        <Button onClick={reset}>Try again</Button>
      </section>
    </div>
  );
}

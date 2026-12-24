import { CircleAlert, Inbox } from "lucide-react";
import { IssueCard } from "@/components/features/board/IssueCard";
import type { PublicIssue } from "@/types/database";

export interface PublicBoardListProps {
  issues: PublicIssue[];
  errorMessage: string | null;
}

/**
 * Renders the public board issue list along with empty and error states.
 */
export function PublicBoardList({
  issues,
  errorMessage,
}: PublicBoardListProps) {
  if (errorMessage) {
    return (
      <section
        role="alert"
        className="surface-card flex flex-col items-start gap-2 p-6"
      >
        <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
          <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="text-[var(--text-h3)] font-bold">
            Could not load the public board
          </h2>
        </div>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          {errorMessage}
        </p>
      </section>
    );
  }

  if (issues.length === 0) {
    return (
      <section className="surface-card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
        <Inbox
          className="h-8 w-8 text-[var(--brand)]"
          aria-hidden="true"
        />
        <h2 className="text-[var(--text-h2)] font-bold">No issues yet</h2>
        <p className="max-w-md text-[var(--text-sm)] text-[var(--text-muted)]">
          Once students report campus problems, they will show up here with live
          report counts and resolution status.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Campus issues"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5"
    >
      {issues.map((issue) => (
        <IssueCard key={issue.id} issue={issue} />
      ))}
    </section>
  );
}

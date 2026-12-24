import { Plus } from "lucide-react";
import Link from "next/link";
import { BoardClient } from "@/components/features/board/BoardClient";
import { listPublicIssues } from "@/lib/api/issues";
import { listDepartmentsServer } from "@/lib/api/lookups";
import { toUserMessage } from "@/lib/errors";
import type { Department, PublicIssue } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let issues: PublicIssue[] = [];
  let departments: Department[] = [];
  let errorMessage: string | null = null;

  try {
    [issues, departments] = await Promise.all([
      listPublicIssues(),
      listDepartmentsServer(),
    ]);
  } catch (error) {
    errorMessage = toUserMessage(error);
  }

  const openCount = issues.filter(
    (issue) =>
      issue.status === "reported" ||
      issue.status === "in_progress" ||
      issue.status === "reopened" ||
      issue.status === "done"
  ).length;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <section className="hero-surface relative overflow-hidden border-b border-[var(--border)]">
        {/* Soft, low-contrast campus silhouette depth layer */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 180"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full text-[var(--brand)] opacity-[0.06]"
        >
          <path
            fill="currentColor"
            d="M0 180V120h70V85h90v35h40V50h140v70h50V95h100v25h45V65h120v55h60V100h85v80H0Z"
          />
        </svg>

        <div className="relative mx-auto flex max-w-[var(--container-max)] flex-col gap-4 px-4 py-10 md:px-6 md:py-14">
          <h1 className="max-w-3xl text-[var(--text-display)] font-bold leading-[1.05]">
            Report it. Count it. See it fixed.
          </h1>
          <p className="max-w-xl text-[var(--text-body)] text-[var(--text-muted)]">
            Public board for campus maintenance issues. Every report stays
            anonymous to the public, and fixes are counted in the open.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href="/report"
              className="inline-flex min-h-[var(--tap-min)] items-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--brand)] px-5 py-2.5 text-[var(--text-sm)] font-semibold text-[var(--text-inverse)] shadow-[var(--shadow-brand)] hover:bg-[var(--brand-hover)] active:bg-[var(--brand-active)]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Report an issue</span>
            </Link>

            {!errorMessage && (
              <div className="flex flex-wrap items-center gap-3 text-[var(--text-sm)] font-semibold">
                <span className="highlight-mark">
                  <span className="font-mono-num">{openCount}</span> open{" "}
                  {openCount === 1 ? "issue" : "issues"}
                </span>
                <span className="text-[var(--text-muted)]">
                  Auto-updates every 30s
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-[var(--container-max)] flex-col gap-4 px-4 md:px-6">
        <BoardClient
          initialIssues={issues}
          initialError={errorMessage}
          departments={departments}
        />
      </div>
    </div>
  );
}

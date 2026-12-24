import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IssueDetailView } from "@/components/features/board/IssueDetailView";
import { getPublicIssueById } from "@/lib/api/issues";
import { getCurrentUserSummary } from "@/lib/api/session";
import { toUserMessage } from "@/lib/errors";
import { CircleAlert } from "lucide-react";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Issue details — CampusFix",
};

export const dynamic = "force-dynamic";

export interface IssuePageProps {
  params: Promise<{ id: string }>;
}

export default async function IssuePage({ params }: IssuePageProps) {
  const { id } = await params;

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  let detail = null;
  let errorMessage: string | null = null;
  let user = null;

  try {
    [detail, user] = await Promise.all([
      getPublicIssueById(id),
      getCurrentUserSummary(),
    ]);
  } catch (error) {
    errorMessage = toUserMessage(error);
  }

  if (errorMessage) {
    return (
      <div className="mx-auto max-w-[var(--form-max)] px-4 py-12 md:px-6">
        <section
          role="alert"
          className="surface-card flex flex-col items-start gap-2 p-6"
        >
          <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
            <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="text-[var(--text-h2)] font-bold">
              Could not load issue
            </h1>
          </div>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            {errorMessage}
          </p>
        </section>
      </div>
    );
  }

  if (!detail) {
    notFound();
  }

  return <IssueDetailView detail={detail} initialLoggedIn={Boolean(user)} />;
}

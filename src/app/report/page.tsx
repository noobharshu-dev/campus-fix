import { CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import { ReportForm } from "@/components/features/report/ReportForm";
import { listCategoriesServer, listLocationsServer } from "@/lib/api/lookups";
import { getCurrentUserSummary } from "@/lib/api/session";
import { toUserMessage } from "@/lib/errors";
import type { Category, Location } from "@/types/database";

export const metadata: Metadata = {
  title: "Report an issue — CampusFix",
};

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  let categories: Category[] = [];
  let locations: Location[] = [];
  let user = null;
  let errorMessage: string | null = null;

  try {
    [categories, locations, user] = await Promise.all([
      listCategoriesServer(),
      listLocationsServer(),
      getCurrentUserSummary(),
    ]);
  } catch (error) {
    errorMessage = toUserMessage(error);
  }

  return (
    <div className="mx-auto max-w-[var(--form-max)] px-4 py-6 md:px-6 md:py-10">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-[var(--text-h1)] font-bold">Report an issue</h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Snap a photo, pick the place and category, and send.
          </p>
        </div>

        {errorMessage ? (
          <section
            role="alert"
            className="surface-card flex flex-col items-start gap-2 p-6"
          >
            <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
              <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-[var(--text-h3)] font-bold">
                Could not load report form
              </h2>
            </div>
            <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
              {errorMessage}
            </p>
          </section>
        ) : (
          <section className="surface-card p-5 sm:p-6">
            <ReportForm
              categories={categories}
              locations={locations}
              initialLoggedIn={Boolean(user)}
            />
          </section>
        )}
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/features/auth/SignupForm";
import { getCurrentUserSummary } from "@/lib/api/session";
import { getAllowedEmailDomain } from "@/lib/config/env";
import { getSafeNextPath } from "@/lib/utils/safeNext";

export const metadata: Metadata = {
  title: "Create student account — CampusFix",
};

export interface SignupPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const safeNext = getSafeNextPath(params.next);
  const user = await getCurrentUserSummary();

  if (user) {
    redirect(safeNext);
  }

  const allowedDomain = getAllowedEmailDomain();

  return (
    <div className="mx-auto max-w-[var(--form-max)] px-4 py-10 md:px-6 md:py-14">
      <section className="surface-card flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[var(--text-h1)] font-bold">
            Create student account
          </h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Student sign-up requires an{" "}
            <span className="font-mono-num font-semibold">@{allowedDomain}</span>{" "}
            email address. Your name is never shown on the public board.
          </p>
        </div>

        <SignupForm
          nextPath={params.next ?? null}
          allowedDomain={allowedDomain}
        />
      </section>
    </div>
  );
}

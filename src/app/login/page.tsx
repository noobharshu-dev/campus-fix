import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/features/auth/LoginForm";
import { getCurrentUserSummary } from "@/lib/api/session";
import { getAllowedEmailDomain } from "@/lib/config/env";
import { getSafeNextPath } from "@/lib/utils/safeNext";

export const metadata: Metadata = {
  title: "Log in — CampusFix",
};

export interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const safeNext = getSafeNextPath(params.next);
  const user = await getCurrentUserSummary();

  if (user) {
    redirect(safeNext);
  }

  return (
    <div className="mx-auto max-w-[var(--form-max)] px-4 py-10 md:px-6 md:py-14">
      <section className="surface-card flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[var(--text-h1)] font-bold">Log in</h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            {safeNext === "/report"
              ? "Log in with your college email to send this report — your draft is saved."
              : "Sign in with your college email (or HOD/admin account) to continue."}
          </p>
        </div>

        <LoginForm
          nextPath={params.next ?? null}
          allowedDomain={getAllowedEmailDomain()}
        />
      </section>
    </div>
  );
}

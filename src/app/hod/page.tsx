import { CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HodQueueClient } from "@/components/features/hod/HodQueueClient";
import { listHodQueueIssuesServer } from "@/lib/api/hod";
import { listDepartmentsServer } from "@/lib/api/lookups";
import { getCurrentUserSummary } from "@/lib/api/session";
import { toUserMessage } from "@/lib/errors";
import type { Department, HodQueueIssue } from "@/types/database";

export const metadata: Metadata = {
  title: "HOD queue — CampusFix",
};

export const dynamic = "force-dynamic";

export default async function HodPage() {
  const user = await getCurrentUserSummary();

  if (!user) {
    redirect("/login?next=/hod");
  }

  if (user.role !== "hod" && user.role !== "admin") {
    redirect("/");
  }

  const isAdmin = user.role === "admin";

  if (!isAdmin && !user.departmentId) {
    return (
      <div className="mx-auto max-w-[var(--form-max)] px-4 py-12 md:px-6">
        <section
          role="alert"
          className="surface-card flex flex-col items-start gap-2 p-6"
        >
          <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
            <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="text-[var(--text-h2)] font-bold">
              No department assigned
            </h1>
          </div>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Your HOD account is missing a department. Ask an admin to set{" "}
            <code>department_id</code> on your profile in Supabase.
          </p>
        </section>
      </div>
    );
  }

  const lockedDepartmentId = isAdmin ? null : user.departmentId;
  let issues: HodQueueIssue[] = [];
  let departments: Department[] = [];
  let errorMessage: string | null = null;

  try {
    [issues, departments] = await Promise.all([
      listHodQueueIssuesServer(lockedDepartmentId),
      listDepartmentsServer(),
    ]);
  } catch (error) {
    errorMessage = toUserMessage(error);
  }

  const departmentName = lockedDepartmentId
    ? departments.find((d) => d.id === lockedDepartmentId)?.name ?? null
    : null;

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-4 py-6 md:px-6 md:py-10">
      <HodQueueClient
        initialIssues={issues}
        initialError={errorMessage}
        lockedDepartmentId={lockedDepartmentId}
        departmentName={departmentName}
        departments={departments}
        isAdmin={isAdmin}
      />
    </div>
  );
}

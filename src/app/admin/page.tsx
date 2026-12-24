import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminClient } from "@/components/features/admin/AdminClient";
import { listAdminIssuesServer } from "@/lib/api/admin";
import { getCurrentUserSummary } from "@/lib/api/session";
import { toUserMessage } from "@/lib/errors";
import type { AdminIssueItem } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin moderation — CampusFix",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUserSummary();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (user.role !== "admin") {
    redirect("/");
  }

  let issues: AdminIssueItem[] = [];
  let errorMessage: string | null = null;

  try {
    issues = await listAdminIssuesServer();
  } catch (error) {
    errorMessage = toUserMessage(error);
  }

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-4 py-6 md:px-6 md:py-10">
      <AdminClient initialIssues={issues} initialError={errorMessage} />
    </div>
  );
}

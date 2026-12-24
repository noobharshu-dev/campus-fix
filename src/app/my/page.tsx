import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MyPageClient } from "@/components/features/my/MyPageClient";
import {
  listMyReportsServer,
  listNotificationsServer,
} from "@/lib/api/my";
import { getCurrentUserSummary } from "@/lib/api/session";
import { toUserMessage } from "@/lib/errors";
import type { MyReportItem, NotificationItem } from "@/types/database";

export const metadata: Metadata = {
  title: "My reports — CampusFix",
};

export const dynamic = "force-dynamic";

export default async function MyPage() {
  const user = await getCurrentUserSummary();

  if (!user) {
    redirect("/login?next=/my");
  }

  let reports: MyReportItem[] = [];
  let notifications: NotificationItem[] = [];
  let reportsError: string | null = null;

  try {
    [reports, notifications] = await Promise.all([
      listMyReportsServer(user.id),
      listNotificationsServer(user.id),
    ]);
  } catch (error) {
    reportsError = toUserMessage(error);
  }

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-4 py-6 md:px-6 md:py-10">
      <MyPageClient
        userId={user.id}
        initialReports={reports}
        initialNotifications={notifications}
        reportsError={reportsError}
      />
    </div>
  );
}

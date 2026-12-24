import type { IssueStatus } from "@/types/database";

export interface StatusMeta {
  label: string;
  badgeClass: string;
  isClosed: boolean;
}

export const STATUS_META: Record<IssueStatus, StatusMeta> = {
  reported: {
    label: "Reported",
    badgeClass: "status-badge-reported",
    isClosed: false,
  },
  in_progress: {
    label: "In progress",
    badgeClass: "status-badge-in_progress",
    isClosed: false,
  },
  done: {
    label: "Waiting for confirmation",
    badgeClass: "status-badge-done",
    isClosed: false,
  },
  resolved: {
    label: "Verified fixed",
    badgeClass: "status-badge-resolved",
    isClosed: true,
  },
  reopened: {
    label: "Disputed",
    badgeClass: "status-badge-reopened",
    isClosed: false,
  },
  auto_closed: {
    label: "Resolved (not verified)",
    badgeClass: "status-badge-auto_closed",
    isClosed: true,
  },
};

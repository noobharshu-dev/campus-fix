import {
  BadgeCheck,
  CircleAlert,
  CircleSlash,
  Clock,
  RotateCcw,
  Wrench,
} from "lucide-react";
import { STATUS_META } from "@/lib/utils/status";
import type { IssueStatus } from "@/types/database";

const STATUS_ICONS: Record<IssueStatus, typeof CircleAlert> = {
  reported: CircleAlert,
  in_progress: Wrench,
  done: Clock,
  resolved: BadgeCheck,
  reopened: RotateCcw,
  auto_closed: CircleSlash,
};

export interface StatusBadgeProps {
  status: IssueStatus;
}

/**
 * Accessible issue status badge: always renders icon + plain-language label + semantic hue.
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const Icon = STATUS_ICONS[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-pill)] px-2.5 py-1 text-[var(--text-xs)] font-semibold ${meta.badgeClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

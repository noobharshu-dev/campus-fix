import type {
  PublicIssue,
  PublicIssuePhotoRow,
  PublicIssueRow,
} from "@/types/database";

export const PUBLIC_ISSUE_SELECT =
  "id, category_id, category, location_id, block, floor, room, department_id, department, description, status, handled_by, created_at, in_progress_at, done_at, closed_at, reopen_count, report_count, days_open";

export const ISSUE_PHOTOS_BUCKET = "issue-photos";

/** Maps a public_issues row + optional report photo into our domain PublicIssue type. */
export function mapPublicIssueRow(
  row: PublicIssueRow,
  reportPhoto: PublicIssuePhotoRow | undefined,
  getPublicUrl: (path: string) => string
): PublicIssue {
  return {
    id: row.id,
    categoryId: row.category_id,
    category: row.category,
    locationId: row.location_id,
    block: row.block,
    floor: row.floor,
    room: row.room,
    departmentId: row.department_id,
    department: row.department,
    description: row.description,
    status: row.status,
    handledBy: row.handled_by,
    createdAt: row.created_at,
    inProgressAt: row.in_progress_at,
    doneAt: row.done_at,
    closedAt: row.closed_at,
    reopenCount: row.reopen_count,
    reportCount: row.report_count,
    daysOpen: row.days_open,
    reportPhotoUrl: reportPhoto ? getPublicUrl(reportPhoto.storage_path) : null,
    reportPhotoSource: reportPhoto ? reportPhoto.source : null,
  };
}

/** Maps a list of public_issues rows and their report photos cleanly. */
export function mapPublicIssueRows(
  rows: PublicIssueRow[],
  photoRows: PublicIssuePhotoRow[],
  getPublicUrl: (path: string) => string
): PublicIssue[] {
  const photoByIssueId = new Map<string, PublicIssuePhotoRow>();
  for (const photo of photoRows) {
    if (!photoByIssueId.has(photo.issue_id)) {
      photoByIssueId.set(photo.issue_id, photo);
    }
  }
  return rows.map((row) =>
    mapPublicIssueRow(row, photoByIssueId.get(row.id), getPublicUrl)
  );
}

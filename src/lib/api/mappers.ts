import type {
  HodQueueIssue,
  IssueEvent,
  IssueEventRow,
  PublicIssue,
  PublicIssuePhoto,
  PublicIssuePhotoRow,
  PublicIssueRow,
} from "@/types/database";

export const PUBLIC_ISSUE_SELECT =
  "id, category_id, category, location_id, block, floor, room, department_id, department, description, status, handled_by, created_at, in_progress_at, done_at, closed_at, reopen_count, report_count, days_open";

export const PUBLIC_ISSUE_PHOTO_SELECT =
  "id, issue_id, kind, source, storage_path, created_at";

export const ISSUE_EVENT_SELECT = "id, issue_id, event, note, created_at";

export const ISSUE_PHOTOS_BUCKET = "issue-photos";

/** Maps a public_issue_photos row into our domain PublicIssuePhoto type. */
export function mapPublicIssuePhotoRow(
  photo: PublicIssuePhotoRow,
  getPublicUrl: (path: string) => string
): PublicIssuePhoto {
  return {
    id: photo.id,
    issueId: photo.issue_id,
    kind: photo.kind,
    source: photo.source,
    url: getPublicUrl(photo.storage_path),
    createdAt: photo.created_at,
  };
}

/** Maps an issue_events row into our domain IssueEvent type. */
export function mapIssueEventRow(ev: IssueEventRow): IssueEvent {
  return {
    id: ev.id,
    issueId: ev.issue_id,
    event: ev.event,
    note: ev.note,
    createdAt: ev.created_at,
  };
}

/** Sorts HOD queue items: disputed (reopened) pinned on top, then highest report count, then oldest first. */
export function sortHodQueueIssues<
  T extends { status: string; reportCount: number; createdAt: string },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aDisputed = a.status === "reopened" ? 0 : 1;
    const bDisputed = b.status === "reopened" ? 0 : 1;
    if (aDisputed !== bDisputed) return aDisputed - bDisputed;
    if (b.reportCount !== a.reportCount) return b.reportCount - a.reportCount;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

/** Assembles raw issue, photo, and hod_note rows into a sorted HodQueueIssue array. */
export function assembleHodQueueIssues(
  issueRows: PublicIssueRow[],
  photoRows: PublicIssuePhotoRow[],
  eventRows: IssueEventRow[],
  getPublicUrl: (path: string) => string
): HodQueueIssue[] {
  const photosByIssue = new Map<string, PublicIssuePhoto[]>();
  const reportPhotoByIssue = new Map<string, PublicIssuePhotoRow>();
  for (const p of photoRows) {
    const list = photosByIssue.get(p.issue_id) ?? [];
    list.push(mapPublicIssuePhotoRow(p, getPublicUrl));
    photosByIssue.set(p.issue_id, list);
    if (p.kind === "report" && !reportPhotoByIssue.has(p.issue_id)) {
      reportPhotoByIssue.set(p.issue_id, p);
    }
  }

  const notesByIssue = new Map<string, IssueEvent[]>();
  for (const ev of eventRows) {
    const list = notesByIssue.get(ev.issue_id) ?? [];
    list.push(mapIssueEventRow(ev));
    notesByIssue.set(ev.issue_id, list);
  }

  const mapped: HodQueueIssue[] = issueRows.map((row) => ({
    ...mapPublicIssueRow(row, reportPhotoByIssue.get(row.id), getPublicUrl),
    photos: photosByIssue.get(row.id) ?? [],
    hodNotes: notesByIssue.get(row.id) ?? [],
  }));

  return sortHodQueueIssues(mapped);
}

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

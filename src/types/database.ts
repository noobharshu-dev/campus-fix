/**
 * Database types matching supabase/schema.sql.
 * Database column names stay snake_case here and are mapped once in src/lib/api.
 */

export type UserRole = "student" | "hod" | "admin";

export type IssueStatus =
  | "reported"
  | "in_progress"
  | "done"
  | "resolved"
  | "reopened"
  | "auto_closed";

export type PhotoKind = "report" | "done" | "confirm" | "reopen";

export type PhotoSource = "camera" | "upload";

export interface DepartmentRow {
  id: string;
  name: string;
}

export interface CategoryRow {
  id: string;
  name: string;
}

export interface LocationRow {
  id: string;
  block: string;
  floor: string;
  room: string;
  department_id: string;
}

export interface PublicIssueRow {
  id: string;
  category_id: string;
  category: string;
  location_id: string;
  block: string;
  floor: string;
  room: string;
  department_id: string;
  department: string;
  description: string | null;
  status: IssueStatus;
  handled_by: string | null;
  created_at: string;
  in_progress_at: string | null;
  done_at: string | null;
  closed_at: string | null;
  reopen_count: number;
  report_count: number;
  days_open: number;
}

export interface PublicIssuePhotoRow {
  id: string;
  issue_id: string;
  kind: PhotoKind;
  source: PhotoSource;
  storage_path: string;
  created_at: string;
}

export interface IssueEventRow {
  id: string;
  issue_id: string;
  event: string;
  note: string | null;
  created_at: string;
}

export interface ProfileRow {
  id: string;
  role: UserRole;
  display_name: string | null;
  department_id: string | null;
  banned: boolean;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Location {
  id: string;
  block: string;
  floor: string;
  room: string;
  departmentId: string;
}

export interface PublicIssue {
  id: string;
  categoryId: string;
  category: string;
  locationId: string;
  block: string;
  floor: string;
  room: string;
  departmentId: string;
  department: string;
  description: string | null;
  status: IssueStatus;
  handledBy: string | null;
  createdAt: string;
  inProgressAt: string | null;
  doneAt: string | null;
  closedAt: string | null;
  reopenCount: number;
  reportCount: number;
  daysOpen: number;
  reportPhotoUrl: string | null;
  reportPhotoSource: PhotoSource | null;
}

export interface PublicIssuePhoto {
  id: string;
  issueId: string;
  kind: PhotoKind;
  source: PhotoSource;
  url: string;
  createdAt: string;
}

export interface IssueEvent {
  id: string;
  issueId: string;
  event: string;
  note: string | null;
  createdAt: string;
}

export interface PublicIssueDetail {
  issue: PublicIssue;
  photos: PublicIssuePhoto[];
  events: IssueEvent[];
  canSeeEvents: boolean;
  isReporter: boolean;
}

export interface MyReportItem {
  id: string;
  category: string;
  block: string;
  floor: string;
  room: string;
  department: string;
  description: string | null;
  status: IssueStatus;
  handledBy: string | null;
  reopenCount: number;
  createdAt: string;
  doneAt: string | null;
  autoCloseAt: string | null;
  closedAt: string | null;
  daysOpen: number;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  issue_id: string | null;
  message: string;
  read: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  issueId: string | null;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AdminIssueItem {
  id: string;
  category: string;
  block: string;
  floor: string;
  room: string;
  department: string;
  description: string | null;
  status: IssueStatus;
  reopenCount: number;
  adminReview: boolean;
  hidden: boolean;
  reporterId: string | null;
  reporterName: string | null;
  reporterBanned: boolean;
  createdAt: string;
}

export interface CurrentUserSummary {
  id: string;
  email: string;
  role: UserRole;
  displayName: string;
  departmentId: string | null;
}

export interface HodQueueIssue extends PublicIssue {
  photos: PublicIssuePhoto[];
  hodNotes: IssueEvent[];
}

export interface BoardFilters {
  status: IssueStatus | "all";
  departmentId: string | "all";
}

export interface ReportDraft {
  photoDataUrl: string | null;
  photoSource: PhotoSource | null;
  locationId: string;
  categoryId: string;
  description: string;
}

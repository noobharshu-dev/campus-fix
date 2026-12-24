import {
  ISSUE_PHOTOS_BUCKET,
  PUBLIC_ISSUE_SELECT,
  mapPublicIssueRows,
} from "@/lib/api/mappers";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type {
  BoardFilters,
  PhotoSource,
  PublicIssue,
  PublicIssuePhotoRow,
  PublicIssueRow,
} from "@/types/database";

const UPLOAD_TIMEOUT_MS = 25_000;
export const CLIENT_BOARD_PAGE_SIZE = 20;

/**
 * Fetches filtered public issues from the browser (used by TanStack Query on /).
 * Queries: public_issues, public_issue_photos.
 */
export async function fetchPublicIssuesClient(
  filters: BoardFilters,
  limit = CLIENT_BOARD_PAGE_SIZE,
  offset = 0
): Promise<PublicIssue[]> {
  try {
    const supabase = createBrowserClient();
    let query = supabase
      .from("public_issues")
      .select(PUBLIC_ISSUE_SELECT)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters.departmentId !== "all") {
      query = query.eq("department_id", filters.departmentId);
    }

    const { data: issueRows, error: issuesError } = await query;
    if (issuesError) throw toAppError(issuesError);

    const rows = (issueRows ?? []) as PublicIssueRow[];
    if (rows.length === 0) return [];

    const issueIds = rows.map((row) => row.id);
    const { data: photoRows, error: photosError } = await supabase
      .from("public_issue_photos")
      .select("id, issue_id, kind, source, storage_path, created_at")
      .in("issue_id", issueIds)
      .eq("kind", "report");

    if (photosError) throw toAppError(photosError);

    return mapPublicIssueRows(
      rows,
      (photoRows ?? []) as PublicIssuePhotoRow[],
      (path) =>
        supabase.storage.from(ISSUE_PHOTOS_BUCKET).getPublicUrl(path).data
          .publicUrl
    );
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Finds open issues at the same location and category to prevent duplicates.
 * Queries: public_issues, public_issue_photos.
 */
export async function findSimilarOpenIssues(
  locationId: string,
  categoryId: string
): Promise<PublicIssue[]> {
  if (!locationId || !categoryId) return [];
  try {
    const supabase = createBrowserClient();
    const { data: issueRows, error: issuesError } = await supabase
      .from("public_issues")
      .select(PUBLIC_ISSUE_SELECT)
      .eq("location_id", locationId)
      .eq("category_id", categoryId)
      .in("status", ["reported", "in_progress", "reopened"])
      .order("report_count", { ascending: false })
      .limit(5);

    if (issuesError) throw toAppError(issuesError);

    const rows = (issueRows ?? []) as PublicIssueRow[];
    if (rows.length === 0) return [];

    const issueIds = rows.map((row) => row.id);
    const { data: photoRows } = await supabase
      .from("public_issue_photos")
      .select("id, issue_id, kind, source, storage_path, created_at")
      .in("issue_id", issueIds)
      .eq("kind", "report");

    return mapPublicIssueRows(
      rows,
      (photoRows ?? []) as PublicIssuePhotoRow[],
      (path) =>
        supabase.storage.from(ISSUE_PHOTOS_BUCKET).getPublicUrl(path).data
          .publicUrl
    );
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Uploads a compressed JPEG photo to issue-photos/<user_id>/<random>.jpg.
 * Includes a timeout so slow/offline phones fail cleanly instead of hanging.
 * Returns the storage path required by submit_issue().
 */
export async function uploadIssuePhoto(blob: Blob): Promise<string> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new AppError(
      "NETWORK",
      "You're offline. Your photo and draft are saved — tap Retry when connected."
    );
  }

  try {
    const supabase = createBrowserClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new AppError(
        "AUTH_REQUIRED",
        "Please log in to upload your photo and send this report."
      );
    }

    const filePath = `${user.id}/${crypto.randomUUID()}.jpg`;

    const uploadPromise = supabase.storage
      .from(ISSUE_PHOTOS_BUCKET)
      .upload(filePath, blob, {
        contentType: "image/jpeg",
        upsert: false,
      });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(
          new AppError(
            "NETWORK",
            "Upload timed out. Check your connection and tap Retry — your draft is saved."
          )
        );
      }, UPLOAD_TIMEOUT_MS);
    });

    const { error: uploadError } = await Promise.race([
      uploadPromise,
      timeoutPromise,
    ]);

    if (uploadError) throw toAppError(uploadError);
    return filePath;
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Submits a new issue using the database RPC submit_issue().
 * Calls: rpc("submit_issue", { p_category_id, p_location_id, p_description, p_photo_path, p_photo_source }).
 */
export async function submitIssue(params: {
  categoryId: string;
  locationId: string;
  description: string | null;
  photoPath: string;
  photoSource: PhotoSource;
}): Promise<string> {
  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.rpc("submit_issue", {
      p_category_id: params.categoryId,
      p_location_id: params.locationId,
      p_description: params.description?.trim() || null,
      p_photo_path: params.photoPath,
      p_photo_source: params.photoSource,
    });

    if (error) throw toAppError(error);
    if (!data || typeof data !== "string") {
      throw new AppError("UNKNOWN", "Could not confirm your report was saved.");
    }
    return data;
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Records a "Me too" vote on an open issue using the database RPC add_me_too().
 * Calls: rpc("add_me_too", { p_issue_id }).
 */
export async function addMeToo(issueId: string): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new AppError(
        "AUTH_REQUIRED",
        "Please log in with your college email to add Me too."
      );
    }

    const { error } = await supabase.rpc("add_me_too", {
      p_issue_id: issueId,
    });

    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Checks in the browser whether the user currently has an active Supabase session.
 */
export async function hasActiveSession(): Promise<boolean> {
  try {
    const supabase = createBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

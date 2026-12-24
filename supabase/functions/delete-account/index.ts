// Supabase Edge Function: delete-account
// Deletes the authenticated caller's uploaded photos from storage (issue-photos/<uid>/*),
// then deletes their auth user account. Existing reports remain anonymized in the DB
// (issues.reporter_id is ON DELETE SET NULL in supabase/schema.sql), while notifications
// and me_too rows cascade delete.
//
// Security: NEVER accepts a user_id in the request body. Always derives the user strictly
// from the verified JWT in the Authorization header.
//
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)
// Optional secret: APP_URL (used for CORS Allow-Origin)

import { createClient } from "npm:@supabase/supabase-js@2";

const ISSUE_PHOTOS_BUCKET = "issue-photos";
const LIST_PAGE_SIZE = 100;

function getCorsHeaders(req: Request): Record<string, string> {
  const configuredOrigin = Deno.env.get("APP_URL")?.trim().replace(/\/+$/, "");
  const requestOrigin = req.headers.get("origin") ?? "";
  const allowOrigin =
    configuredOrigin && requestOrigin === configuredOrigin
      ? configuredOrigin
      : configuredOrigin || "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function json(body: unknown, status: number, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed." }, 405, corsHeaders);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() ||
    Deno.env.get("SUPABASE_SECRET_KEY")?.trim();

  if (!supabaseUrl || !serviceKey) {
    return json(
      { error: "Server is missing Supabase admin configuration." },
      500,
      corsHeaders
    );
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return json({ error: "Authentication required." }, 401, corsHeaders);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verify JWT on the server — never trust client-supplied user IDs.
  const {
    data: { user },
    error: authError,
  } = await admin.auth.getUser(token);

  if (authError || !user) {
    return json({ error: "Invalid or expired session." }, 401, corsHeaders);
  }

  try {
    // 1. Delete all files inside <user.id>/ in issue-photos bucket (paginated).
    const pathsToDelete: string[] = [];
    let offset = 0;

    while (true) {
      const { data: files, error: listError } = await admin.storage
        .from(ISSUE_PHOTOS_BUCKET)
        .list(user.id, { limit: LIST_PAGE_SIZE, offset });

      if (listError) {
        throw new Error(`Could not list user photos: ${listError.message}`);
      }
      if (!files || files.length === 0) break;

      for (const file of files) {
        if (file.name) {
          pathsToDelete.push(`${user.id}/${file.name}`);
        }
      }

      if (files.length < LIST_PAGE_SIZE) break;
      offset += LIST_PAGE_SIZE;
    }

    for (let i = 0; i < pathsToDelete.length; i += LIST_PAGE_SIZE) {
      const batch = pathsToDelete.slice(i, i + LIST_PAGE_SIZE);
      const { error: removeError } = await admin.storage
        .from(ISSUE_PHOTOS_BUCKET)
        .remove(batch);
      if (removeError) {
        throw new Error(`Could not remove user photos: ${removeError.message}`);
      }
    }

    // 2. Delete the auth user. Profiles, notifications, and me_too cascade;
    //    issues.reporter_id is set to NULL so public history stays intact & anonymized.
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      throw new Error(`Could not delete account: ${deleteError.message}`);
    }

    return json(
      { ok: true, deletedPhotos: pathsToDelete.length },
      200,
      corsHeaders
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Deletion failed.";
    console.error("delete-account failed:", message);
    return json({ error: message }, 500, corsHeaders);
  }
});

import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run on all paths except static assets, images, favicon, PWA manifest, and service worker.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|serwist/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

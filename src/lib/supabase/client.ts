import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/config/env";

/**
 * Creates a Supabase client for use in Client Components (browser).
 * Only uses public env vars (Project URL + Publishable/Anon key).
 */
export function createClient() {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

import "server-only";
import { createClient } from "@supabase/supabase-js";

// Only call after plannerAccess succeeds. The RPC also checks the authenticated actor.
export function getServerClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

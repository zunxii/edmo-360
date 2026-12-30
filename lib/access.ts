import { supabase } from "../utils/supabase/server";

export async function plannerAccess() {
  const db = await supabase();
  if (!db) return { status: 503 } as const;
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return { status: 401 } as const;
  const profile = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile.error) return { status: 503 } as const;
  if (profile.data?.role !== "marketing") return { status: 403 } as const;
  return { status: 200, db, user } as const;
}

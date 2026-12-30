"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabase } from "@/utils/supabase/server";

export async function signIn(form: FormData) {
  const credentials = z
    .object({
      email: z.email().max(254),
      password: z.string().min(1).max(1024),
    })
    .safeParse(Object.fromEntries(form));
  if (!credentials.success) redirect("/login?error=invalid");
  const db = await supabase(true);
  if (!db) redirect("/login?error=config");
  const { error } = await db.auth.signInWithPassword(credentials.data);
  if (error) redirect("/login?error=invalid");
  redirect("/");
}

export async function signOut() {
  const db = await supabase(true);
  if (db) {
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) throw new Error("Sign out failed. Please try again.");
  }
  redirect("/login");
}

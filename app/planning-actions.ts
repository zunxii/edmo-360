"use server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { plannerAccess } from "@/lib/access";
import {
  briefSchema,
  choicesSchema,
  instant,
  recommend,
  summarize,
} from "@/lib/planning";

const existing = z.object({
  id: z.uuid(),
  version: z.number().int().positive(),
});
const request = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("create"), brief: briefSchema }),
  existing.extend({ operation: z.literal("edit"), brief: briefSchema }),
  existing.extend({
    operation: z.enum(["save", "approve"]),
    choices: choicesSchema,
  }),
]);
export async function savePlan(
  input: unknown,
): Promise<{ error: string } | { id: string }> {
  const access = await plannerAccess();
  if (access.status !== 200)
    return { error: "Sign in with a Marketing account to save." };
  const parsed = request.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const cmd = parsed.data;
  const target = "id" in cmd ? cmd.id : null;
  const version = "version" in cmd ? cmd.version : null;
  let brief;
  if ("brief" in cmd)
    brief = { ...cmd.brief, event_at: instant(cmd.brief.event_at) };
  else {
    const { data, error } = await access.db
      .from("campaigns")
      .select("title,program,event_type,event_at,audience,budget_cents,goal")
      .eq("id", cmd.id)
      .eq("version", cmd.version)
      .single();
    if (error || !data)
      return {
        error: "Campaign changed or unavailable. Reload before saving.",
      };
    if (Date.parse(data.event_at) <= Date.now())
      return { error: "Update the event date before continuing." };
    brief = data;
  }
  const options = recommend(brief, "choices" in cmd ? cmd.choices : undefined);
  const summary = summarize(brief, options);
  if (cmd.operation === "approve" && summary.error)
    return { error: summary.error };
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return { error: "Campaign saving needs the server Supabase key." };
  const server = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await server.rpc("save_campaign_plan", {
    actor: access.user.id,
    target,
    expected_version: version,
    operation: cmd.operation,
    brief,
    options,
  });
  if (error)
    return {
      error:
        error.code === "40001"
          ? "Campaign changed. Reload before saving."
          : error.code === "PGRST202"
            ? "The campaign planning migration is missing. See the README."
            : "Could not save the plan. Reload and try again.",
    };
  revalidatePath("/", "layout");
  return { id: data };
}

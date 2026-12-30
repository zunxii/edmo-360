import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const env = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    SUPABASE_SECRET_KEY: z.string().min(1),
    DEMO_MARKETING_PASSWORD: z.string().min(12),
    DEMO_ADVISOR_PASSWORD: z.string().min(12),
  })
  .parse(process.env);
if (env.DEMO_MARKETING_PASSWORD === env.DEMO_ADVISOR_PASSWORD)
  throw new Error("Choose distinct demo passwords.");
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
for (const [role, password] of [
  ["marketing", env.DEMO_MARKETING_PASSWORD],
  ["advisor", env.DEMO_ADVISOR_PASSWORD],
]) {
  const email = role + "@example.edu";
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { edmo_demo: role },
  });
  let user = data.user;
  if (error) {
    if (!["email_exists", "user_already_exists"].includes(error.code))
      throw error;
    // Never elevate a pre-existing signup or overwrite an unrelated account.
    for (let page = 1; ; page++) {
      const result = await db.auth.admin.listUsers({ page, perPage: 100 });
      if (result.error) throw result.error;
      user = result.data.users.find((candidate) => candidate.email === email);
      if (user || !result.data.nextPage) break;
    }
    if (user?.app_metadata.edmo_demo !== role)
      throw new Error("Unmanaged account already exists: " + email);
  }
  if (!user) throw new Error("Unable to create " + email);
  const profile = await db.from("profiles").upsert({ id: user.id, role });
  if (profile.error) throw profile.error;
  console.log("Ready", email);
}

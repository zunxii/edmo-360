import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, afterAll, expect, it } from "vitest";

const db = new PGlite();
const marketing = "00000000-0000-4000-8000-000000000001";
const advisor = "00000000-0000-4000-8000-000000000002";
beforeAll(async () => {
  await db.exec(`
 create role authenticated;
 create role anon;
 create role service_role bypassrls;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$
 select current_setting('request.jwt.claim.sub')::uuid $$;
 grant usage on schema auth to authenticated;
 insert into auth.users values ('${marketing}'),('${advisor}');
 `);
  await db.exec(
    readFileSync("supabase/migrations/20261230074336_planner.sql", "utf8"),
  );
  await db.exec(`
 insert into profiles values ('${marketing}','marketing'),('${advisor}','advisor');
 insert into campaigns(creator_id,title,event_type,program,event_at,audience,goal,budget_cents)
 values ('${marketing}','Explore MBA','Webinar','MBA',now(),'Graduates',200,400000);
 set role authenticated;
 `);
}, 30000);
afterAll(async () => {
  await db.close();
});
it.each([
  [marketing, 1],
  [advisor, 0],
] as const)("limits planner reads for %s", async (id, count) => {
  await db.exec(`set request.jwt.claim.sub='${id}'`);
  expect((await db.query("select * from campaigns")).rows).toHaveLength(count);
  expect((await db.query("select id from profiles")).rows).toEqual([{ id }]);
});
it("blocks advisor self-promotion", async () => {
  await db.exec(`set request.jwt.claim.sub='${advisor}'`);
  await expect(db.exec("update profiles set role='marketing'")).rejects.toThrow(
    /permission denied/,
  );
});
it("blocks marketing bypass of approval gates", async () => {
  await db.exec(`set request.jwt.claim.sub='${marketing}'`);
  await expect(
    db.exec("update campaigns set status='launched'"),
  ).rejects.toThrow(/permission denied/);
});
it("rejects anonymous reads", async () => {
  await db.exec("set role anon");
  await expect(db.exec("select * from campaigns")).rejects.toThrow(
    /permission denied/,
  );
});

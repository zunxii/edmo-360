import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, expect } from "vitest";

export const marketing = "00000000-0000-4000-8000-000000000001";
export const advisor = "00000000-0000-4000-8000-000000000002";

// Each suite owns an in-memory database. Only the auth identity boundary is simulated.
export function setupDatabase() {
  const db = new PGlite();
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
    for (const name of readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      await db.exec(readFileSync("supabase/migrations/" + name, "utf8"));
    }
    await db.exec(
      `insert into profiles values ('${marketing}','marketing'),('${advisor}','advisor')`,
    );
  }, 60000);
  beforeEach(async () => {
    await db.exec("begin; set local role service_role");
  });
  afterEach(async () => {
    await db.exec("rollback");
  });
  afterAll(async () => {
    await db.close();
  });
  return db;
}

// A rejected SQL statement aborts the transaction. Resume at the savepoint to inspect its effects.
export async function expectRejected(
  db: PGlite,
  operation: () => Promise<unknown>,
  message: RegExp,
) {
  await db.exec("savepoint rejection");
  await expect(operation()).rejects.toThrow(message);
  await db.exec("rollback to rejection; release savepoint rejection");
}

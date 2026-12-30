import { expect, it } from "vitest";
import { advisor, marketing, setupDatabase } from "./database";
import { workflow } from "./workflow";

const db = setupDatabase();
const { prepare, plan } = workflow(db);

it.each([
  [marketing, 1],
  [advisor, 0],
] as const)(
  "restricts campaign and profile reads for %s",
  async (id, count) => {
    await plan("create");
    await db.exec(
      `set local role authenticated; set local request.jwt.claim.sub='${id}'`,
    );
    expect((await db.query("select id from campaigns")).rows).toHaveLength(
      count,
    );
    expect((await db.query("select id from profiles")).rows).toEqual([{ id }]);
  },
);
it("hides every dependent record from advisors", async () => {
  const { id, version } = await prepare("ready");
  await workflow(db).launch(id, version);
  await db.exec(
    `set local role authenticated; set local request.jwt.claim.sub='${advisor}'`,
  );
  for (const table of ["assets", "recommendations", "audit_logs", "launches"]) {
    expect((await db.query("select * from " + table)).rows).toEqual([]);
  }
});
it("denies advisor self-promotion", async () => {
  await db.exec(
    `set local role authenticated; set local request.jwt.claim.sub='${advisor}'`,
  );
  await expect(db.exec("update profiles set role='marketing'")).rejects.toThrow(
    /permission denied/,
  );
});
it("denies direct campaign writes even for Marketing", async () => {
  await db.exec(
    `set local role authenticated; set local request.jwt.claim.sub='${marketing}'`,
  );
  await expect(
    db.exec("update campaigns set status='launched'"),
  ).rejects.toThrow(/permission denied/);
});
it("denies direct planner RPC calls from a browser", async () => {
  await db.exec("set local role authenticated");
  await expect(plan("create")).rejects.toThrow(/permission denied/);
});
it("rejects anonymous reads", async () => {
  await db.exec("set local role anon");
  await expect(db.exec("select * from campaigns")).rejects.toThrow(
    /permission denied/,
  );
});

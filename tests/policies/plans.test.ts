import { expect, it } from "vitest";
import { advisor, expectRejected, marketing, setupDatabase } from "./database";
import { workflow, recommendations } from "./workflow";

const db = setupDatabase();
const { plan, campaign, prepare } = workflow(db);
it("rejects an advisor even when the service submits the call", async () => {
  await expect(
    plan("create", null, 1, recommendations, advisor),
  ).rejects.toThrow(/Marketing required/);
});
it("stores all six recommendations and records each successful transition", async () => {
  const id = await plan("create");
  expect(
    (
      await db.query(
        "select channel from recommendations where campaign_id=$1",
        [id],
      )
    ).rows,
  ).toHaveLength(6);
  await plan("save", id);
  await plan("approve", id, 2);
  expect(await campaign(id)).toEqual({ status: "in_review", version: 3 });
  const audit = await db.query(
    "select action,user_id from audit_logs where campaign_id=$1 order by metadata->>'version'",
    [id],
  );
  expect(audit.rows).toEqual(
    ["plan.create", "plan.save", "plan.approve"].map((action) => ({
      action,
      user_id: marketing,
    })),
  );
});
it("rolls back the entire plan on overspend", async () => {
  const id = await plan("create");
  const rows = structuredClone(recommendations);
  rows[0].budget_cents++;
  await expectRejected(db, () => plan("approve", id, 1, rows), /Invalid plan/);
  expect((await campaign(id)).version).toBe(1);
  expect(
    (
      await db.query(
        "select budget_cents from recommendations where campaign_id=$1 and channel=$2",
        [id, rows[0].channel],
      )
    ).rows[0],
  ).toEqual({ budget_cents: recommendations[0].budget_cents });
  expect(
    (await db.query("select id from audit_logs where campaign_id=$1", [id]))
      .rows,
  ).toHaveLength(1);
});
it("requires the current version to approve a saved plan", async () => {
  const id = await plan("create");
  await plan("save", id);
  await expect(plan("approve", id, 1)).rejects.toThrow(/Refresh/);
});
it("requires reopening before editing an approved plan", async () => {
  const { id, version } = await prepare("planned");
  await expect(plan("edit", id, version)).rejects.toThrow(/Refresh/);
});

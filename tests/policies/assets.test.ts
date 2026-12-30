import { expect, it } from "vitest";
import { setupDatabase, expectRejected } from "./database";
import { drafts, selected, workflow } from "./workflow";

const db = setupDatabase();
const { plan, approve, generate, save, campaign, assets, prepare, reopen } =
  workflow(db);
it("requires strategy approval before generating drafts", async () => {
  const id = await plan("create");
  await expect(generate(id, 1)).rejects.toThrow(/Refresh/);
});
it("rejects a missing registration form and leaves no partial drafts", async () => {
  const { id, version } = await prepare("planned");
  await expectRejected(
    db,
    () => generate(id, version, drafts.slice(0, -1)),
    /Invalid asset set/,
  );
  expect(await assets(id)).toEqual([]);
});
it("rejects a replacement ad for an unselected channel even if the count matches", async () => {
  const { id, version } = await prepare("planned");
  await db.query(
    "update recommendations set selected=false where campaign_id=$1 and channel=$2",
    [id, selected[1]],
  );
  const wrong = drafts.slice(1);
  await expectRejected(
    db,
    () => generate(id, version, wrong),
    /Invalid asset set/,
  );
  expect(await assets(id)).toEqual([]);
});
it("creates one complete set and rejects repeat generation", async () => {
  const { id, items, version } = await prepare("drafted");
  expect(items).toHaveLength(selected.length + 2);
  await expect(generate(id, version)).rejects.toThrow(/already generated/);
});
it.each(["edit", "regenerate"] as const)(
  "%s clears approval, increments the revision and allows new approval",
  async (operation) => {
    const { id, items } = await prepare("ready");
    await save(items[0], operation);
    const [updated] = await assets(id);
    expect(updated).toMatchObject({
      revision: 2,
      approved_at: null,
      approved_by: null,
    });
    expect((await campaign(id)).status).toBe("in_review");
    await approve(updated);
    expect((await campaign(id)).status).toBe("ready_to_launch");
  },
);
it("rejects edits and approvals against stale asset revisions", async () => {
  const { items } = await prepare("drafted");
  await save(items[0], "edit");
  await expectRejected(db, () => save(items[0], "edit"), /Refresh/);
  await expect(approve(items[0])).rejects.toThrow(/Refresh/);
});
it("reopening removes generated drafts and requires a new strategy approval", async () => {
  const { id, version } = await prepare("ready");
  await reopen(id, version);
  expect(await assets(id)).toEqual([]);
  expect((await campaign(id)).status).toBe("recommendations_ready");
  await expect(generate(id, version + 1)).rejects.toThrow(/Refresh/);
});

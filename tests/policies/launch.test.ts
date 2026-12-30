import { expect, it } from "vitest";
import { advisor, marketing, setupDatabase, expectRejected } from "./database";
import { selected, workflow } from "./workflow";

const db = setupDatabase();
const { prepare, campaign, approve, launch, reopen, save } = workflow(db);

it("blocks launch when just one asset is still pending", async () => {
  const { id, items } = await prepare("drafted");
  for (const asset of items.slice(1)) await approve(asset);
  await expect(launch(id, (await campaign(id)).version)).rejects.toThrow(
    /not ready/,
  );
});
it("rechecks the required asset set even when the campaign was marked ready", async () => {
  const { id, version } = await prepare("ready");
  await db.query(
    "delete from assets where campaign_id=$1 and kind='landing_page'",
    [id],
  );
  await expect(launch(id, version)).rejects.toThrow(/required assets/);
});
it("does not accept advisor launches or stale confirmations", async () => {
  const { id, version } = await prepare("ready");
  await expectRejected(
    db,
    () => launch(id, version, advisor),
    /Marketing required/,
  );
  await expect(launch(id, version - 1)).rejects.toThrow(/not ready/);
});
it("writes a single snapshot and synchronized audit entry and blocks further changes", async () => {
  const { id, items, version } = await prepare("ready");
  await launch(id, version);
  expect((await campaign(id)).status).toBe("launched");
  await expectRejected(db, () => launch(id, version + 1), /already launched/);
  await expectRejected(db, () => reopen(id, version + 1), /Refresh/);
  await expectRejected(db, () => save(items[0], "edit"), /locked/);
  const history = await db.query(
    `select l.launched_by,a.user_id,a.created_at=l.launched_at as same_time,
 jsonb_array_length(l.snapshot->'assets') as assets,
 jsonb_array_length(l.snapshot->'recommendations') as channels
 from launches l join audit_logs a using(campaign_id)
 where campaign_id=$1 and a.action='campaign.launch'`,
    [id],
  );
  expect(history.rows).toEqual([
    {
      launched_by: marketing,
      user_id: marketing,
      same_time: true,
      assets: items.length,
      channels: selected.length,
    },
  ]);
});
it("rolls back the launch and campaign status if its audit write fails", async () => {
  const { id, version } = await prepare("ready");
  await db.exec(
    "reset role; alter table audit_logs add constraint fail_launch_log check(action <> 'campaign.launch');set local role service_role",
  );
  await expectRejected(db, () => launch(id, version), /fail_launch_log/);
  expect(await campaign(id)).toEqual({ status: "ready_to_launch", version });
  expect(
    (await db.query("select * from launches where campaign_id=$1", [id])).rows,
  ).toHaveLength(0);
});

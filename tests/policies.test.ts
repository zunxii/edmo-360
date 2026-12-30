import { recommend } from "../lib/planning";
import { generateCampaignAssets } from "../lib/assets";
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

it("writes six recommendations atomically and guards approvals, revisions and audit history", async () => {
  await db.exec("reset role");
  await db.exec(
    readFileSync(
      "supabase/migrations/20261230080218_campaign_planning.sql",
      "utf8",
    ),
  );
  const brief = {
    title: "Test event",
    event_type: "Webinar" as const,
    program: "MBA",
    audience: "Professionals",
    event_at: "2099-01-01T00:00:00Z",
    goal: 200,
    budget_cents: 400000,
  };
  const rows = recommend(brief);
  const invoke = (
    actor: string,
    operation: string,
    id: string | null = null,
    version = 1,
  ) =>
    db.query<{ id: string }>(
      "select save_campaign_plan($1,$2,$3,$4,$5,$6) as id",
      [
        actor,
        id,
        version,
        operation,
        JSON.stringify(brief),
        JSON.stringify(rows),
      ],
    );
  await db.exec("set role authenticated");
  await expect(invoke(marketing, "create")).rejects.toThrow(
    /permission denied/,
  );
  await db.exec("set role service_role");
  await expect(invoke(advisor, "create")).rejects.toThrow(/Marketing required/);
  const id = (await invoke(marketing, "create")).rows[0].id;
  expect((await db.query("select * from recommendations")).rows).toHaveLength(
    6,
  );
  rows[0].budget_cents++;
  await expect(invoke(marketing, "approve", id)).rejects.toThrow(
    /Invalid plan/,
  );
  rows[0].budget_cents -= 100;
  await invoke(marketing, "save", id);
  await expect(invoke(marketing, "approve", id)).rejects.toThrow(/Refresh/);
  await invoke(marketing, "approve", id, 2);
  await expect(invoke(marketing, "edit", id, 3)).rejects.toThrow(/Refresh/);
  expect(
    (await db.query("select status,version from campaigns where id=$1", [id]))
      .rows,
  ).toEqual([{ status: "in_review", version: 3 }]);
  expect(
    (await db.query("select * from audit_logs where campaign_id=$1", [id]))
      .rows,
  ).toHaveLength(3);
});

it("manages asset generation, revision invalidation, reopening, and atomic single launch", async () => {
  await db.exec("reset role");
  await db.exec(
    readFileSync(
      "supabase/migrations/20261230090000_assets_and_launch.sql",
      "utf8",
    ),
  );
  const brief = {
    title: "Spring Open House",
    event_type: "Open house" as const,
    program: "MS Data Science",
    audience: "Working professionals",
    event_at: "2099-05-01T18:00:00Z",
    goal: 150,
    budget_cents: 300000,
  };
  const rows = recommend(brief);
  const selectedChannels = rows.filter((r) => r.selected).map((r) => r.channel);
  const assetsPayload = generateCampaignAssets(brief, selectedChannels, 0);

  await db.exec("set role service_role");
  const campId = (
    await db.query<{ id: string }>(
      "select save_campaign_plan($1,$2,$3,$4,$5,$6) as id",
      [
        marketing,
        null,
        null,
        "create",
        JSON.stringify(brief),
        JSON.stringify(rows),
      ],
    )
  ).rows[0].id;

  // Cannot generate before plan approval
  await expect(
    db.query("select generate_campaign_assets($1,$2,$3,$4)", [
      marketing,
      campId,
      1,
      JSON.stringify(assetsPayload),
    ]),
  ).rejects.toThrow(/Refresh/);

  // Approve plan (version 1 -> 2)
  await db.query("select save_campaign_plan($1,$2,$3,$4,$5,$6)", [
    marketing,
    campId,
    1,
    "approve",
    JSON.stringify(brief),
    JSON.stringify(rows),
  ]);

  // Generate assets (version 2 -> 3)
  await db.query("select generate_campaign_assets($1,$2,$3,$4)", [
    marketing,
    campId,
    2,
    JSON.stringify(assetsPayload),
  ]);

  const assetRows = (
    await db.query<{ id: string; revision: number; content: unknown }>(
      "select id, revision, content from assets where campaign_id=$1 order by kind, channel",
      [campId],
    )
  ).rows;
  expect(assetRows).toHaveLength(selectedChannels.length + 2);

  // Cannot launch with unapproved assets
  await expect(
    db.query("select launch_campaign($1,$2,$3)", [marketing, campId, 3]),
  ).rejects.toThrow(/not ready/);

  // Approve all assets
  for (const asset of assetRows) {
    await db.query("select approve_campaign_asset($1,$2,$3)", [
      marketing,
      asset.id,
      asset.revision,
    ]);
  }
  expect(
    (
      await db.query<{ status: string }>(
        "select status from campaigns where id=$1",
        [campId],
      )
    ).rows[0].status,
  ).toBe("ready_to_launch");

  // Editing an approved asset clears its approval and downgrades campaign to in_review
  const firstAsset = assetRows[0];
  await db.query("select save_campaign_asset($1,$2,$3,$4,$5)", [
    marketing,
    firstAsset.id,
    1,
    JSON.stringify(firstAsset.content),
    "edit",
  ]);
  // Stale revision write is rejected
  await expect(
    db.query("select save_campaign_asset($1,$2,$3,$4,$5)", [
      marketing,
      firstAsset.id,
      1,
      JSON.stringify(firstAsset.content),
      "edit",
    ]),
  ).rejects.toThrow(/Refresh/);

  expect(
    (
      await db.query<{ status: string }>(
        "select status from campaigns where id=$1",
        [campId],
      )
    ).rows[0].status,
  ).toBe("in_review");

  // Re-approve edited asset at revision 2
  const finalStatus = (
    await db.query<{ status: string }>(
      "select approve_campaign_asset($1,$2,$3) as status",
      [marketing, firstAsset.id, 2],
    )
  ).rows[0].status;
  expect(finalStatus).toBe("ready_to_launch");

  const currentVersion = (
    await db.query<{ version: number }>(
      "select version from campaigns where id=$1",
      [campId],
    )
  ).rows[0].version;

  await expect(
    db.query("select launch_campaign($1,$2,$3)", [
      advisor,
      campId,
      currentVersion,
    ]),
  ).rejects.toThrow(/Marketing required/);
  await expect(
    db.query("select launch_campaign($1,$2,$3)", [
      marketing,
      campId,
      currentVersion - 1,
    ]),
  ).rejects.toThrow(/not ready/);

  // Launch atomically
  await db.query("select launch_campaign($1,$2,$3)", [
    marketing,
    campId,
    currentVersion,
  ]);
  expect(
    (
      await db.query<{ status: string }>(
        "select status from campaigns where id=$1",
        [campId],
      )
    ).rows[0].status,
  ).toBe("launched");
  expect(
    (await db.query("select * from launches where campaign_id=$1", [campId]))
      .rows,
  ).toHaveLength(1);

  // Duplicate launch is prevented
  await expect(
    db.query("select launch_campaign($1,$2,$3)", [
      marketing,
      campId,
      currentVersion + 1,
    ]),
  ).rejects.toThrow(/already launched/);

  // Reopening a launched campaign is blocked
  await expect(
    db.query("select reopen_campaign_plan($1,$2,$3)", [
      marketing,
      campId,
      currentVersion + 1,
    ]),
  ).rejects.toThrow(/Refresh/);
  const history = await db.query(
    `select l.launched_by, a.user_id, a.created_at = l.launched_at as same_time,
      jsonb_array_length(l.snapshot->'assets') as assets,
      jsonb_array_length(l.snapshot->'recommendations') as channels
     from launches l join audit_logs a using(campaign_id)
     where campaign_id=$1 and a.action='campaign.launch'`,
    [campId],
  );
  expect(history.rows).toEqual([
    {
      launched_by: marketing,
      user_id: marketing,
      same_time: true,
      assets: assetRows.length,
      channels: selectedChannels.length,
    },
  ]);
});

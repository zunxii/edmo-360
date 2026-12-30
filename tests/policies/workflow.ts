import type { PGlite } from "@electric-sql/pglite";
import { recommend } from "../../lib/planning";
import { generateCampaignAssets } from "../../lib/generation";
import type { CampaignAsset } from "../../lib/assets";
import { marketing } from "./database";

import { brief } from "../fixtures";
export const recommendations = recommend(brief);
export const selected = recommendations
  .filter((r) => r.selected)
  .map((r) => r.channel);
export const drafts = generateCampaignAssets(brief, selected);

export function workflow(db: PGlite) {
  async function plan(
    operation: "create" | "approve" | "save" | "edit",
    id: string | null = null,
    version = 1,
    options = recommendations,
    actor = marketing,
  ) {
    const result = await db.query<{ id: string }>(
      "select save_campaign_plan($1,$2,$3,$4,$5,$6) as id",
      [
        actor,
        id,
        version,
        operation,
        JSON.stringify(brief),
        JSON.stringify(options),
      ],
    );
    return result.rows[0].id;
  }
  const generate = (id: string, version = 2, items = drafts) =>
    db.query("select generate_campaign_assets($1,$2,$3,$4)", [
      marketing,
      id,
      version,
      JSON.stringify(items),
    ]);
  const approve = (a: CampaignAsset) =>
    db.query("select approve_campaign_asset($1,$2,$3)", [
      marketing,
      a.id,
      a.revision,
    ]);
  const save = (a: CampaignAsset, operation: "edit" | "regenerate") =>
    db.query("select save_campaign_asset($1,$2,$3,$4,$5)", [
      marketing,
      a.id,
      a.revision,
      JSON.stringify(a.content),
      operation,
    ]);
  const launch = (id: string, version: number, actor = marketing) =>
    db.query("select launch_campaign($1,$2,$3)", [actor, id, version]);
  const reopen = (id: string, version: number) =>
    db.query("select reopen_campaign_plan($1,$2,$3)", [marketing, id, version]);
  async function campaign(id: string) {
    return (
      await db.query<{ status: string; version: number }>(
        "select status,version from campaigns where id=$1",
        [id],
      )
    ).rows[0];
  }
  async function assets(id: string) {
    return (
      await db.query<CampaignAsset>(
        "select * from assets where campaign_id=$1 order by kind,channel",
        [id],
      )
    ).rows;
  }
  async function prepare(stage: "planned" | "drafted" | "ready") {
    const id = await plan("create");
    await plan("approve", id);
    if (stage !== "planned") await generate(id);
    const items = await assets(id);
    if (stage === "ready") for (const item of items) await approve(item);
    return { id, items, version: (await campaign(id)).version };
  }
  return {
    plan,
    generate,
    approve,
    save,
    launch,
    reopen,
    campaign,
    assets,
    prepare,
  };
}

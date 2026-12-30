import { validateAssetCompliance, type CampaignAsset } from "./assets";
import type { Choice } from "./planning";

type LaunchAsset = Pick<
  CampaignAsset,
  "kind" | "channel" | "content" | "approved_by" | "approved_at"
>;

// Check the same persisted set in the review screen and the launch action.
// The RPC locks the campaign and checks its version again before snapshotting.
export function launchIssue(
  choices: Pick<Choice, "channel" | "selected">[],
  assets: LaunchAsset[],
): string | null {
  const selected = choices.filter((choice) => choice.selected);
  if (!selected.length) return "Select at least one channel before launch.";
  const expected = new Set([
    "landing_page",
    "registration_form",
    ...selected.map((r) => "ad:" + r.channel),
  ]);
  for (const asset of assets) {
    const key = asset.kind === "ad" ? "ad:" + asset.channel : asset.kind;
    if (!expected.delete(key))
      return "Unexpected or duplicate asset. Reopen the strategy to rebuild the drafts.";
    if (!asset.approved_by || !asset.approved_at)
      return "All campaign assets must be approved before launch.";
    const [issue] = validateAssetCompliance(
      asset.kind,
      asset.channel,
      asset.content,
    );
    if (issue) return issue;
  }
  return expected.size
    ? "Required assets are missing. Reopen the strategy to rebuild the drafts."
    : null;
}

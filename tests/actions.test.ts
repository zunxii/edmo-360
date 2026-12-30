import { beforeEach, expect, it, vi } from "vitest";
import {
  approveAsset,
  launchCampaign,
  saveAssetDraft,
  regenerateAssetDraft,
  generateDrafts,
  reopenPlan,
} from "../app/asset-actions";
import { savePlan } from "../app/planning-actions";
import { generateCampaignAssets } from "../lib/generation";
import { recommend } from "../lib/planning";
import { brief } from "./fixtures";

const { access, rpc } = vi.hoisted(() => ({ access: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/access", () => ({ plannerAccess: access }));
vi.mock("@/lib/server-client", () => ({ getServerClient: () => ({ rpc }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const id = "00000000-0000-4000-8000-000000000001";
const revision = { assetId: id, revision: 1 };
const confirmation = { campaignId: id, version: 3, confirmed: true };
const google = {
  kind: "ad",
  channel: "Google Search",
  id,
  revision: 1,
  content: {
    headline: "MBA webinar",
    description: "Join us.",
    variant: 0,
    cta: "RSVP",
  },
};

function marketingReads(data: unknown) {
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: async () => ({ data, error: null }),
  };
  access.mockResolvedValue({
    status: 200,
    user: { id },
    db: { from: () => query },
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  rpc.mockResolvedValue({ data: 2, error: null });
});

it.each([
  savePlan,
  generateDrafts,
  reopenPlan,
  approveAsset,
  saveAssetDraft,
  regenerateAssetDraft,
  launchCampaign,
])("denies advisors before processing %s", async (action) => {
  access.mockResolvedValue({ status: 403 });
  expect(
    await action({ ...confirmation, ...revision, role: "marketing" }),
  ).toMatchObject({ error: expect.stringContaining("Marketing") });
  expect(rpc).not.toHaveBeenCalled();
});
it.each([
  ["headline", "A".repeat(31), "30 characters"],
  ["description", "B".repeat(91), "90 characters"],
  ["description", "You will be admitted.", "admission guarantee"],
  ["description", "You are guaranteed a job.", "outcome guarantee"],
])(
  "refuses persisted %s violations regardless of the submitted text",
  async (field, value, message) => {
    marketingReads({
      ...google,
      content: { ...google.content, [field]: value },
    });
    expect(
      await approveAsset({ ...revision, content: google.content }),
    ).toMatchObject({ error: expect.stringContaining(message) });
    expect(rpc).not.toHaveBeenCalled();
  },
);
it("permits invalid copy in a saved draft and attributes the write to the authenticated user", async () => {
  marketingReads(google);
  const content = { ...google.content, headline: "A".repeat(31) };
  await saveAssetDraft({ ...revision, actor: "fake", content });
  expect(rpc).toHaveBeenCalledWith(
    "save_campaign_asset",
    expect.objectContaining({
      actor: id,
      expected_revision: 1,
      new_content: content,
      operation: "edit",
    }),
  );
});
it("requires explicit confirmation even with a valid campaign ID", async () => {
  marketingReads(null);
  expect(
    await launchCampaign({ ...confirmation, confirmed: false }),
  ).toMatchObject({ error: expect.stringContaining("Confirm") });
  expect(rpc).not.toHaveBeenCalled();
});
function readyCampaign() {
  const assets = generateCampaignAssets(brief, ["Google Search"]).map(
    (asset) => ({
      ...asset,
      approved_at: "2026-01-01T00:00:00Z",
      approved_by: id,
    }),
  );
  return {
    id,
    version: 3,
    status: "ready_to_launch",
    event_at: brief.event_at,
    assets,
    recommendations: [{ channel: "Google Search", selected: true }],
  };
}
it("blocks launch when a required asset is missing even if marked ready", async () => {
  const campaign = readyCampaign();
  campaign.assets.pop();
  marketingReads(campaign);
  expect(await launchCampaign(confirmation)).toMatchObject({
    error: expect.stringContaining("missing"),
  });
  expect(rpc).not.toHaveBeenCalled();
});
it("rejects a duplicate asset in place of a required form", async () => {
  const campaign = readyCampaign();
  campaign.assets[2] = campaign.assets[1];
  marketingReads(campaign);
  expect(await launchCampaign(confirmation)).toMatchObject({
    error: expect.stringContaining("duplicate"),
  });
  expect(rpc).not.toHaveBeenCalled();
});
it("rechecks form consent on launch even for previously approved content", async () => {
  const campaign = readyCampaign();
  Object.assign(campaign.assets[2].content, {
    email_consent_default_checked: true,
  });
  marketingReads(campaign);
  expect(await launchCampaign(confirmation)).toMatchObject({
    error: expect.stringContaining("unchecked"),
  });
  expect(rpc).not.toHaveBeenCalled();
});
it("submits only server-verified actor, campaign and version on confirmed launch", async () => {
  marketingReads(readyCampaign());
  await launchCampaign({ ...confirmation, actor: "fake", spend: 0 });
  expect(rpc).toHaveBeenCalledWith("launch_campaign", {
    actor: id,
    target: id,
    expected_version: 3,
  });
});

it("recomputes paid spend from stored brief data before approving a plan", async () => {
  marketingReads(brief);
  const choices = recommend(brief);
  choices[0].budget_cents++;
  expect(
    await savePlan({
      operation: "approve",
      id,
      version: 1,
      choices,
      budget_cents: 9999999,
      spend: 0,
    }),
  ).toMatchObject({ error: expect.stringContaining("Reduce spend") });
  expect(rpc).not.toHaveBeenCalled();
});
it("uses the stored registration rate and discards a forged forecast", async () => {
  marketingReads(brief);
  const choices = recommend(brief).map((choice) => ({
    ...choice,
    estimated_registrations: 9999,
    cost_per_registration_cents: 1,
  }));
  await savePlan({ operation: "approve", id, version: 1, choices });
  expect(rpc).toHaveBeenCalledWith(
    "save_campaign_plan",
    expect.objectContaining({ options: recommend(brief) }),
  );
});
it("rejects confirmation after the event has passed", async () => {
  marketingReads({ ...readyCampaign(), event_at: "2001-01-01T12:00:00Z" });
  expect(await launchCampaign(confirmation)).toMatchObject({
    error: expect.stringContaining("in the past"),
  });
  expect(rpc).not.toHaveBeenCalled();
});

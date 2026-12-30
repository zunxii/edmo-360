import { expect, it, vi } from "vitest";
import { generateCampaignAssets, generateAsset } from "../lib/generation";
import { validateAssetCompliance } from "../lib/assets";
import { channels, events } from "../lib/planning";
import { brief } from "./fixtures";

it.each(events)(
  "produces compliant, distinct variants for every %s asset",
  (event_type) => {
    const variants = [0, 1, 2].map((v) =>
      generateCampaignAssets({ ...brief, event_type }, [...channels], v),
    );
    for (const [index, asset] of variants[0].entries()) {
      const copies = variants.map((set) => set[index].content);
      for (const content of copies)
        expect(
          validateAssetCompliance(asset.kind, asset.channel, content),
        ).toEqual([]);
      expect(
        new Set(
          copies.map((content) => JSON.stringify({ ...content, variant: 0 })),
        ).size,
      ).toBe(3);
    }
  },
);
it("uses the supplied generator for every ad and both shared assets", () => {
  const provider = vi.fn(generateAsset);
  generateCampaignAssets(brief, ["Email", "Meta Ads"], 1, provider);
  expect(provider.mock.calls.map((call) => call[1].kind)).toEqual([
    "ad",
    "ad",
    "landing_page",
    "registration_form",
  ]);
});
it("keeps long program and audience values within asset storage limits", () => {
  const items = generateCampaignAssets(
    { ...brief, program: "A".repeat(160), audience: "B".repeat(160) },
    [...channels],
  );
  for (const item of items)
    expect(
      validateAssetCompliance(item.kind, item.channel, item.content),
    ).toEqual([]);
});
it("gives a campus tour different highlights from a webinar", () => {
  const page = { kind: "landing_page", channel: null } as const;
  expect(
    generateAsset({ ...brief, event_type: "Campus tour" }, page),
  ).toMatchObject({
    highlights: expect.arrayContaining(["A guided campus walk"]),
  });
  expect(generateAsset(brief, page)).toMatchObject({
    highlights: expect.arrayContaining(["A live program walkthrough"]),
  });
});

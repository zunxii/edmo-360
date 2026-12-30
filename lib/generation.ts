import type { Brief } from "./planning";
import type { AssetKind, AssetContent } from "./assets";
import {
  generateAdAsset,
  generateLandingPageAsset,
  generateRegistrationFormAsset,
} from "./templates";

export type AssetSpec =
  | { kind: "ad"; channel: string }
  | { kind: "landing_page"; channel: null }
  | { kind: "registration_form"; channel: null };

// Both the initial draft set and single-asset regeneration use this contract.
export type AssetGenerator = (
  brief: Brief,
  spec: AssetSpec,
  variant?: number,
) => AssetContent;

export const generateAsset: AssetGenerator = (
  brief: Brief,
  spec: AssetSpec,
  variant = 0,
): AssetContent => {
  if (spec.kind === "ad") {
    return generateAdAsset(brief, spec.channel, variant);
  }
  if (spec.kind === "landing_page") {
    return generateLandingPageAsset(brief, variant);
  }
  return generateRegistrationFormAsset(brief, variant);
};

export function generateCampaignAssets(
  brief: Brief,
  selectedChannels: string[],
  variant = 0,
  generator: AssetGenerator = generateAsset,
): Array<{ kind: AssetKind; channel: string | null; content: AssetContent }> {
  const ads = selectedChannels.map((channel) => ({
    kind: "ad" as const,
    channel,
    content: generator(brief, { kind: "ad", channel }, variant),
  }));
  return [
    ...ads,
    {
      kind: "landing_page",
      channel: null,
      content: generator(
        brief,
        { kind: "landing_page", channel: null },
        variant,
      ),
    },
    {
      kind: "registration_form",
      channel: null,
      content: generator(
        brief,
        { kind: "registration_form", channel: null },
        variant,
      ),
    },
  ];
}

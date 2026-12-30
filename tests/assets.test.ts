import { describe, expect, it } from "vitest";
import { generateAsset, generateCampaignAssets } from "../lib/generation";
import {
  validateAssetCompliance,
  type AdContent,
  type RegistrationFormContent,
} from "../lib/assets";
import { brief } from "./fixtures";
describe("asset generation and compliance", () => {
  it("generates one ad per selected channel plus shared landing page and form", () => {
    const selected = ["Meta Ads", "Google Search", "Email"];
    const assets = generateCampaignAssets(brief, selected, 0);
    expect(assets).toHaveLength(5);
    expect(assets.filter((a) => a.kind === "ad").map((a) => a.channel)).toEqual(
      selected,
    );
    expect(assets.filter((a) => a.kind === "landing_page")).toHaveLength(1);
    expect(assets.filter((a) => a.kind === "registration_form")).toHaveLength(
      1,
    );
    for (const asset of assets) {
      expect(
        validateAssetCompliance(asset.kind, asset.channel, asset.content),
      ).toEqual([]);
    }
  });

  it("produces distinct alternative variants on regeneration", () => {
    const v0 = generateAsset(
      brief,
      { kind: "ad", channel: "Meta Ads" },
      0,
    ) as AdContent;
    const v1 = generateAsset(
      brief,
      { kind: "ad", channel: "Meta Ads" },
      1,
    ) as AdContent;
    expect(v0.variant).toBe(0);
    expect(v1.variant).toBe(1);
    expect(v0.headline).not.toBe(v1.headline);
  });

  it("enforces Google Search 30-char headline and 90-char description limits", () => {
    const overHeadline: AdContent = {
      variant: 0,
      headline: "A".repeat(31),
      description: "Valid description under ninety characters.",
      cta: "Register",
    };
    const overDesc: AdContent = {
      variant: 0,
      headline: "Valid headline",
      description: "B".repeat(91),
      cta: "Register",
    };
    expect(
      validateAssetCompliance("ad", "Google Search", overHeadline)[0],
    ).toContain("30 characters");
    expect(
      validateAssetCompliance("ad", "Google Search", overDesc)[0],
    ).toContain("90 characters");
  });

  it("blocks prohibited admission and career outcome promises", () => {
    const adWithAdmissionPromise: AdContent = {
      variant: 0,
      headline: "Guaranteed admission today",
      description: "Apply now for instant acceptance.",
      cta: "Apply",
    };
    const adWithOutcomePromise: AdContent = {
      variant: 0,
      headline: "Online MBA Webinar",
      description: "This program comes with a 100% job placement guarantee.",
      cta: "Register",
    };
    expect(
      validateAssetCompliance("ad", "Meta Ads", adWithAdmissionPromise).join(
        " ",
      ),
    ).toContain("admission guarantee");
    expect(
      validateAssetCompliance("ad", "Meta Ads", adWithOutcomePromise).join(" "),
    ).toContain("career or outcome guarantee");
  });

  it("requires registration form email consent to be visible and initially unchecked", () => {
    const baseForm = generateAsset(
      brief,
      { kind: "registration_form", channel: null },
      0,
    ) as RegistrationFormContent;

    expect(
      validateAssetCompliance("registration_form", null, {
        ...baseForm,
        email_consent_visible: false,
      })[0],
    ).toContain("visible");

    expect(
      validateAssetCompliance("registration_form", null, {
        ...baseForm,
        email_consent_default_checked: true,
      })[0],
    ).toContain("unchecked");
  });
});

it("accepts the exact Google copy limits", () => {
  expect(
    validateAssetCompliance("ad", "Google Search", {
      variant: 0,
      headline: "A".repeat(30),
      description: "B".repeat(90),
      cta: "Register",
    }),
  ).toEqual([]);
});
it("rejects blank or unrelated email consent labels", () => {
  const base = generateAsset(brief, {
    kind: "registration_form",
    channel: null,
  }) as RegistrationFormContent;
  for (const label of ["", "I have read the terms"])
    expect(
      validateAssetCompliance("registration_form", null, {
        ...base,
        email_consent_label: label,
      }).join(),
    ).toContain("consent label");
});

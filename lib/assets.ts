import { z } from "zod";
import { findProhibitedClaims } from "./claims";

export type AssetKind = "ad" | "landing_page" | "registration_form";

export const adContentSchema = z.object({
  variant: z.number().int().min(0).max(10),
  headline: z.string().trim().max(160),
  description: z.string().trim().max(400),
  cta: z.string().trim().max(60),
});

export const landingPageContentSchema = z.object({
  variant: z.number().int().min(0).max(10),
  hero_headline: z.string().trim().max(160),
  hero_subheadline: z.string().trim().max(320),
  highlights: z
    .array(
      z
        .string()
        .trim()
        .max(160, "Each event highlight can have up to 160 characters."),
    )
    .min(1)
    .max(5, "Use up to five event highlights."),
  cta_label: z.string().trim().max(60),
});

export const formFieldSchema = z.object({
  name: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  type: z.enum(["text", "email", "select"]),
  required: z.boolean(),
});

export const registrationFormContentSchema = z.object({
  variant: z.number().int().min(0).max(10),
  form_title: z.string().trim().max(160),
  submit_label: z.string().trim().max(60),
  fields: z.array(formFieldSchema).min(1).max(8),
  email_consent_visible: z.boolean(),
  email_consent_default_checked: z.boolean(),
  email_consent_label: z.string().trim().max(240),
});

export type AdContent = z.infer<typeof adContentSchema>;
export type LandingPageContent = z.infer<typeof landingPageContentSchema>;
export type RegistrationFormContent = z.infer<
  typeof registrationFormContentSchema
>;
export type AssetContent =
  AdContent | LandingPageContent | RegistrationFormContent;

export type CampaignAsset = {
  id: string;
  campaign_id: string;
  kind: AssetKind;
  channel: string | null;
  content: AssetContent;
  revision: number;
  approved_by: string | null;
  approved_at: string | null;
};

export type AuditEntry = {
  id: string;
  campaign_id: string;
  user_id: string;
  action: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type LaunchSnapshot = {
  campaign_id: string;
  launched_by: string;
  launched_at: string;
  snapshot: {
    campaign: {
      id: string;
      title: string;
      program: string;
      event_type: string;
      event_at: string;
      audience: string;
      goal: number;
      budget_cents: number;
    };
    total_spend_cents: number;
    total_estimated_registrations: number;
    recommendations: Array<{
      channel: string;
      budget_cents: number;
      estimated_registrations: number;
    }>;
    assets: Array<{
      id: string;
      kind: AssetKind;
      channel: string | null;
      revision: number;
      approved_at: string;
      content: AssetContent;
    }>;
  };
};

export const CHANNEL_LIMITS: Record<
  string,
  { headline: number; description: number; cta: number }
> = {
  "Google Search": { headline: 30, description: 90, cta: 30 },
  "Meta Ads": { headline: 60, description: 150, cta: 30 },
  LinkedIn: { headline: 70, description: 180, cta: 30 },
  Retargeting: { headline: 60, description: 140, cta: 30 },
  Email: { headline: 90, description: 240, cta: 35 },
  "Organic social": { headline: 90, description: 240, cta: 35 },
};

function collectAssetText(kind: AssetKind, content: AssetContent): string {
  if (kind === "ad") {
    const ad = content as AdContent;
    return [ad.headline, ad.description, ad.cta].join(" ");
  }
  if (kind === "landing_page") {
    const lp = content as LandingPageContent;
    return [
      lp.hero_headline,
      lp.hero_subheadline,
      lp.cta_label,
      ...lp.highlights,
    ].join(" ");
  }
  const form = content as RegistrationFormContent;
  return [
    form.form_title,
    form.submit_label,
    form.email_consent_label,
    ...form.fields.map((f) => f.label),
  ].join(" ");
}

export function validateAssetCompliance(
  kind: AssetKind,
  channel: string | null,
  content: AssetContent,
): string[] {
  const issues: string[] = [];

  if (kind === "ad") {
    const parsed = adContentSchema.safeParse(content);
    if (!parsed.success) {
      return [parsed.error.issues[0].message];
    }
    const ad = parsed.data;
    const limits =
      (channel && CHANNEL_LIMITS[channel]) || CHANNEL_LIMITS["Meta Ads"];
    if (!ad.headline.trim()) issues.push("Headline is required.");
    else if (ad.headline.trim().length > limits.headline) {
      issues.push(
        `${channel ?? "Ad"} headline must be ${limits.headline} characters or fewer (${ad.headline.trim().length}/${limits.headline}).`,
      );
    }
    if (!ad.description.trim()) issues.push("Description is required.");
    else if (ad.description.trim().length > limits.description) {
      issues.push(
        `${channel ?? "Ad"} description must be ${limits.description} characters or fewer (${ad.description.trim().length}/${limits.description}).`,
      );
    }
    if (!ad.cta.trim()) issues.push("Call to action is required.");
    else if (ad.cta.trim().length > limits.cta) {
      issues.push(
        `Call to action must be ${limits.cta} characters or fewer (${ad.cta.trim().length}/${limits.cta}).`,
      );
    }
  } else if (kind === "landing_page") {
    const parsed = landingPageContentSchema.safeParse(content);
    if (!parsed.success) {
      return [parsed.error.issues[0].message];
    }
    const lp = parsed.data;
    if (!lp.hero_headline.trim()) issues.push("Hero headline is required.");
    if (!lp.hero_subheadline.trim())
      issues.push("Hero subheadline is required.");
    if (!lp.cta_label.trim()) issues.push("Button label is required.");
    if (!lp.highlights.some((h) => h.trim().length > 0)) {
      issues.push("Include at least one event highlight.");
    }
  } else {
    const parsed = registrationFormContentSchema.safeParse(content);
    if (!parsed.success) {
      return [parsed.error.issues[0].message];
    }
    const form = parsed.data;
    if (!form.form_title.trim()) issues.push("Form title is required.");
    if (!form.submit_label.trim()) issues.push("Submit label is required.");
    if (!form.fields.some((f) => f.type === "email")) {
      issues.push("Registration form must include an email field.");
    }
    if (!form.email_consent_visible) {
      issues.push("Email consent checkbox must be visible.");
    }
    if (form.email_consent_default_checked) {
      issues.push("Email consent checkbox must be initially unchecked.");
    }
    if (!/\be[- ]?mail(s)?\b/i.test(form.email_consent_label)) {
      issues.push("Email consent label must mention email.");
    }
  }

  const claims = findProhibitedClaims(collectAssetText(kind, content));
  for (const claim of claims) {
    issues.push(
      `Remove the ${claim}. Connected University cannot promise admission or outcomes.`,
    );
  }

  return issues;
}

export function assetLabel(asset: { kind: string; channel: string | null }) {
  if (asset.kind === "ad") return `${asset.channel ?? "Channel"}`;
  if (asset.kind === "landing_page") return "Landing page";
  return "Registration form";
}

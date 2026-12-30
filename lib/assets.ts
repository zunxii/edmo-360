import { z } from "zod";
import { displayDate, type Brief } from "./planning";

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
  highlights: z.array(z.string().trim().max(160)).min(1).max(5),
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
export type RegistrationFormContent = z.infer<typeof registrationFormContentSchema>;
export type AssetContent =
  | AdContent
  | LandingPageContent
  | RegistrationFormContent;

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

const PROHIBITED_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  {
    pattern:
      /\b(guarantee[ds]?|assured|automatic|instant|100%)\s+(admission|acceptance|entry|enrollment)\b/i,
    label: "admission guarantee",
  },
  {
    pattern:
      /\b(admission|acceptance)\s+(is\s+)?(guaranteed|assured|automatic)\b/i,
    label: "admission guarantee",
  },
  {
    pattern:
      /\b(guarantee[ds]?|assured|100%)\s+(job|placement|career|salary|promotion|hired|employment|degree)\b/i,
    label: "career or outcome guarantee",
  },
  {
    pattern:
      /\b(job|placement|salary|career)\s+(guarantee|assured)\b/i,
    label: "career or outcome guarantee",
  },
  {
    pattern: /\bwill\s+get\s+you\s+hired\b/i,
    label: "career or outcome guarantee",
  },
];

export function findProhibitedClaims(text: string): string[] {
  const found = new Set<string>();
  for (const { pattern, label } of PROHIBITED_PATTERNS) {
    if (pattern.test(text)) found.add(label);
  }
  return Array.from(found);
}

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
    if (!form.email_consent_label.trim()) {
      issues.push("Email consent label is required.");
    }
  }

  const claims = findProhibitedClaims(collectAssetText(kind, content));
  for (const claim of claims) {
    issues.push(
      `Remove prohibited ${claim}; Connected University copy cannot promise admission or outcomes.`,
    );
  }

  return issues;
}

function fit(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return trimmed.slice(0, Math.max(1, max - 1)).trimEnd() + "…";
}

export function generateAdAsset(
  brief: Brief & { event_at: string },
  channel: string,
  variant = 0,
): AdContent {
  const v = ((variant % 3) + 3) % 3;
  const dateLabel = displayDate(brief.event_at);
  const program = brief.program.trim();
  const eventType = brief.event_type.toLowerCase();

  if (channel === "Google Search") {
    const headlines = [
      fit(`${program} ${brief.event_type}`, 30),
      fit(`Connected U: ${program}`, 30),
      fit(`Explore ${program}`, 30),
    ];
    const descriptions = [
      fit(
        `Join Connected University's ${eventType} on ${dateLabel}. Meet faculty and ask questions.`,
        90,
      ),
      fit(
        `Learn about ${program} admissions, curriculum, and format at our live ${eventType}.`,
        90,
      ),
      fit(
        `Designed for ${brief.audience.toLowerCase()}. Reserve your spot for ${program}.`,
        90,
      ),
    ];
    const ctas = ["Register now", "Save your seat", "Learn more"];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ctas[v],
    };
  }

  if (channel === "Meta Ads") {
    const headlines = [
      fit(`${brief.title} · ${dateLabel}`, 60),
      fit(`Inside Connected University’s ${program}`, 60),
      fit(`Live ${brief.event_type}: ${program}`, 60),
    ];
    const descriptions = [
      fit(
        `Thinking about ${program}? Join faculty and admissions staff for a live ${eventType} tailored to ${brief.audience.toLowerCase()}.`,
        150,
      ),
      fit(
        `Get clear answers on curriculum, pacing, and application steps for ${program} on ${dateLabel}.`,
        150,
      ),
      fit(
        `Hear directly from Connected University faculty and explore whether ${program} fits your goals.`,
        150,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Register now", "Save a seat", "RSVP today"][v],
    };
  }

  if (channel === "LinkedIn") {
    const headlines = [
      fit(`${program} ${brief.event_type} for ${brief.audience}`, 70),
      fit(`Connected University: ${brief.title}`, 70),
      fit(`Advance your study in ${program}`, 70),
    ];
    const descriptions = [
      fit(
        `Join Connected University on ${dateLabel} to review ${program} coursework, faculty expectations, and admissions timelines.`,
        180,
      ),
      fit(
        `Built for ${brief.audience.toLowerCase()}. Attend our ${eventType} to ask faculty and advisors your questions live.`,
        180,
      ),
      fit(
        `Explore how ${program} supports working learners with flexible scheduling and direct faculty mentorship.`,
        180,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Register", "Attend event", "Learn more"][v],
    };
  }

  if (channel === "Retargeting") {
    const headlines = [
      fit(`Still considering ${program}?`, 60),
      fit(`Don’t miss: ${brief.title}`, 60),
      fit(`Questions about ${program}?`, 60),
    ];
    const descriptions = [
      fit(
        `Reserve your seat for our ${eventType} on ${dateLabel} and get your questions answered live.`,
        140,
      ),
      fit(
        `You explored ${program} recently. Join Connected University faculty for a closer look on ${dateLabel}.`,
        140,
      ),
      fit(
        `Spend 45 minutes with Connected University advisors reviewing ${program} requirements and deadlines.`,
        140,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Complete RSVP", "Reserve seat", "Join session"][v],
    };
  }

  if (channel === "Email") {
    const headlines = [
      fit(`You’re invited: ${brief.title} (${dateLabel})`, 90),
      fit(`Join our upcoming ${program} ${eventType}`, 90),
      fit(`Save your spot for Connected University’s ${program} ${eventType}`, 90),
    ];
    const descriptions = [
      fit(
        `Join Connected University faculty and admissions advisors on ${dateLabel} to learn about ${program}, application timelines, and student support.`,
        240,
      ),
      fit(
        `We’re hosting a live ${eventType} for ${brief.audience.toLowerCase()} interested in ${program}. Bring your questions for our Q&A.`,
        240,
      ),
      fit(
        `Explore ${program} curriculum details, financial aid resources, and upcoming cohort dates during this interactive session.`,
        240,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Register for the event", "Confirm attendance", "Reserve your spot"][v],
    };
  }

  // Organic social
  const headlines = [
    fit(`Join us for ${brief.title} on ${dateLabel}`, 90),
    fit(`Exploring ${program}? Meet us at our next ${eventType}`, 90),
    fit(`Connected University ${program} ${brief.event_type}`, 90),
  ];
  const descriptions = [
    fit(
      `Know someone considering ${program}? Share this ${eventType} with prospective students and alumni networks.`,
      240,
    ),
    fit(
      `Faculty and admissions staff will walk through ${program} highlights and answer live questions on ${dateLabel}.`,
      240,
    ),
    fit(
      `Open to ${brief.audience.toLowerCase()}—register to receive the session link and event reminders.`,
      240,
    ),
  ];
  return {
    variant: v,
    headline: headlines[v],
    description: descriptions[v],
    cta: ["Register now", "Save the date", "Share & RSVP"][v],
  };
}

export function generateLandingPageAsset(
  brief: Brief & { event_at: string },
  variant = 0,
): LandingPageContent {
  const v = ((variant % 3) + 3) % 3;
  const dateLabel = displayDate(brief.event_at);
  const headlines = [
    `${brief.title}`,
    `Explore ${brief.program} at Connected University`,
    `${brief.program}: Live ${brief.event_type}`,
  ];
  const subheadlines = [
    `Join Connected University faculty and admissions advisors on ${dateLabel} for a ${brief.event_type.toLowerCase()} tailored to ${brief.audience.toLowerCase()}.`,
    `Review curriculum structure, cohort expectations, and application timelines in a live session on ${dateLabel}.`,
    `Get practical answers about ${brief.program} admissions, pacing, and student resources directly from our team.`,
  ];
  const highlightSets = [
    [
      `Curriculum walkthrough led by ${brief.program} faculty`,
      "Admissions timeline, prerequisites, and application tips",
      "Live Q&A with advisors and current student perspectives",
    ],
    [
      `Program overview designed for ${brief.audience.toLowerCase()}`,
      "Tuition, scholarship, and financial aid overview",
      "Interactive Q&A with Connected University admissions",
    ],
    [
      `Deep dive into ${brief.program} learning format`,
      "Step-by-step admissions checklist and key dates",
      "Direct conversation with program advisors",
    ],
  ];
  return {
    variant: v,
    hero_headline: fit(headlines[v], 160),
    hero_subheadline: fit(subheadlines[v], 320),
    highlights: highlightSets[v],
    cta_label: ["Reserve your seat", "Register for event", "RSVP now"][v],
  };
}

export function generateRegistrationFormAsset(
  brief: Brief & { event_at: string },
  variant = 0,
): RegistrationFormContent {
  const v = ((variant % 3) + 3) % 3;
  const titles = [
    `Register for ${brief.title}`,
    `RSVP: ${brief.program} ${brief.event_type}`,
    `Save your seat · ${brief.program}`,
  ];
  const consentLabels = [
    "Yes, send me event reminders and Connected University program updates by email.",
    "I would like to receive email reminders for this event and future Connected University sessions.",
    "Opt in to Connected University email updates about this event and admissions deadlines.",
  ];
  return {
    variant: v,
    form_title: fit(titles[v], 160),
    submit_label: ["Complete registration", "Reserve seat", "Submit RSVP"][v],
    fields: [
      {
        name: "full_name",
        label: "Full name",
        type: "text",
        required: true,
      },
      {
        name: "email",
        label: "Email address",
        type: "email",
        required: true,
      },
      {
        name: "background",
        label: "Current role or academic background",
        type: "text",
        required: false,
      },
    ],
    email_consent_visible: true,
    email_consent_default_checked: false,
    email_consent_label: consentLabels[v],
  };
}

export type AssetSpec =
  | { kind: "ad"; channel: string }
  | { kind: "landing_page"; channel: null }
  | { kind: "registration_form"; channel: null };

export function generateAsset(
  brief: Brief & { event_at: string },
  spec: AssetSpec,
  variant = 0,
): AssetContent {
  if (spec.kind === "ad") {
    return generateAdAsset(brief, spec.channel, variant);
  }
  if (spec.kind === "landing_page") {
    return generateLandingPageAsset(brief, variant);
  }
  return generateRegistrationFormAsset(brief, variant);
}

export function generateCampaignAssets(
  brief: Brief & { event_at: string },
  selectedChannels: string[],
  variant = 0,
): Array<{ kind: AssetKind; channel: string | null; content: AssetContent }> {
  const ads = selectedChannels.map((channel) => ({
    kind: "ad" as const,
    channel,
    content: generateAsset(brief, { kind: "ad", channel }, variant),
  }));
  return [
    ...ads,
    {
      kind: "landing_page",
      channel: null,
      content: generateAsset(
        brief,
        { kind: "landing_page", channel: null },
        variant,
      ),
    },
    {
      kind: "registration_form",
      channel: null,
      content: generateAsset(
        brief,
        { kind: "registration_form", channel: null },
        variant,
      ),
    },
  ];
}

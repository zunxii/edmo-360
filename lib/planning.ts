import { eventGuidance } from "./event-guidance";
import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";

export const zone = "America/New_York";
export function instant(local: string) {
  return Temporal.PlainDateTime.from(local)
    .toZonedDateTime(zone, { disambiguation: "reject" })
    .toInstant()
    .toString();
}
export function eastern(utc: string) {
  return Temporal.Instant.from(utc)
    .toZonedDateTimeISO(zone)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
}
export function displayDate(utc: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(utc));
}
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
export const events = [
  "Webinar",
  "Open house",
  "Information session",
  "Campus tour",
] as const;
const text = z.string().trim().min(1, "Required").max(160);
const cents = z.number().int().min(0).max(1000000000);
export const briefSchema = z.object({
  title: text,
  program: text,
  event_type: z.enum(events),
  audience: text,
  event_at: z.iso.datetime({ local: true }).refine((value) => {
    try {
      return Date.parse(instant(value)) > Date.now();
    } catch {
      return false;
    }
  }, "Choose a future, unambiguous Eastern time."),
  goal: z.number().int().min(1).max(10000000),
  budget_cents: cents,
});
export type Brief = z.infer<typeof briefSchema>;
export const channels = [
  "Meta Ads",
  "Google Search",
  "LinkedIn",
  "Retargeting",
  "Email",
  "Organic social",
] as const;
export const choiceSchema = z.object({
  channel: z.enum(channels),
  selected: z.boolean(),
  budget_cents: cents,
});
export type Choice = z.infer<typeof choiceSchema>;
export const choicesSchema = z
  .array(choiceSchema)
  .length(6)
  .refine(
    (items) => new Set(items.map((i) => i.channel)).size === 6,
    "Each channel must appear once.",
  );
export type Campaign = Brief & {
  id: string;
  status: string;
  version: number;
  recommendations: Choice[];
};

export function recommend(b: Brief, choices?: Choice[]) {
  const { weights, professional, outreach, followUp, share } = eventGuidance(b);
  const costs = [2000, 3000, 5000, 1000, null, null];
  const portions = weights.map((w) => Math.floor((b.budget_cents * w) / 100));
  portions[0] += b.budget_cents - portions.reduce((a, v) => a + v, 0);
  const reasons = [
    outreach,
    "Reach people searching for " +
      b.program +
      " " +
      b.event_type.toLowerCase() +
      " details.",
    professional
      ? "Reach working professionals by role and industry."
      : "Reach alumni and professional networks for referrals.",
    "Remind visitors who viewed " +
      b.program +
      " but haven’t registered for the " +
      b.event_type.toLowerCase() +
      ".",
    followUp,
    share,
  ];
  const audiences = [
    b.audience,
    b.program + " searchers",
    professional ? b.audience : "Alumni and professional contacts",
    "Recent " + b.program + " page visitors",
    "Opted-in " + b.program + " contacts",
    "Connected University students and alumni",
  ];
  return channels.map((channel, i) => {
    const cost = costs[i],
      choice = choices?.find((c) => c.channel === channel);
    const budget = cost ? (choice?.budget_cents ?? portions[i]) : 0;
    return {
      channel,
      selected: choice?.selected ?? (!cost || budget > 0),
      budget_cents: budget,
      cost_per_registration_cents: cost,
      estimated_registrations: cost
        ? Math.floor(budget / cost)
        : i === 4
          ? 25
          : 15,
      audience: audiences[i],
      reason: reasons[i],
    };
  });
}
export function summarize(b: Brief, rows: ReturnType<typeof recommend>) {
  const selected = rows.filter((r) => r.selected);
  const spend = selected.reduce((a, r) => a + r.budget_cents, 0);
  const estimate = selected.reduce((a, r) => a + r.estimated_registrations, 0);
  const error = selected.some(
    (r) => r.budget_cents < 0 || r.budget_cents > 1000000000,
  )
    ? "Enter a budget between $0 and $10,000,000."
    : !selected.length
      ? "Select at least one channel."
      : spend > b.budget_cents
        ? "Reduce spend by " + money(spend - b.budget_cents) + "."
        : selected.some((r) => r.cost_per_registration_cents && !r.budget_cents)
          ? "Give each selected paid channel a budget or deselect it."
          : "";
  return { spend, estimate, error, count: selected.length };
}

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  recommendations_ready: "Plan ready",
  in_review: "In review",
  ready_to_launch: "Ready to launch",
  launched: "Launched",
};

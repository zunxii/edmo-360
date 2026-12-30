import { expect, it } from "vitest";
import {
  briefSchema,
  instant,
  recommend,
  summarize,
  choicesSchema,
  type Brief,
} from "../lib/planning";

const brief: Brief = {
  title: "Discover MBA",
  audience: "Working professionals",
  event_type: "Webinar",
  event_at: "2099-01-20T17:00",
  program: "Online MBA",
  goal: 200,
  budget_cents: 400000,
};
it("converts Eastern dates and rejects nonexistent times", () => {
  expect(instant(brief.event_at)).toBe("2099-01-20T22:00:00Z");
  expect(() => instant("2026-03-08T02:30")).toThrow();
});
it("rejects past events", () =>
  expect(
    briefSchema.safeParse({ ...brief, event_at: "2000-01-01T10:00" }).success,
  ).toBe(false));
it("preserves odd cents across six recommendations", () => {
  const b = { ...brief, budget_cents: 400003 };
  expect(summarize(b, recommend(b))).toMatchObject({
    count: 6,
    spend: 400003,
    estimate: 204,
    error: "",
  });
});
it("keeps free channels for a zero budget", () => {
  const b = { ...brief, budget_cents: 0 };
  expect(summarize(b, recommend(b))).toEqual({
    count: 2,
    spend: 0,
    estimate: 40,
    error: "",
  });
});
it("ignores client estimates and free channel budgets", () => {
  const choices = recommend(brief).map((r) => ({
    ...r,
    budget_cents: 3999,
    estimated_registrations: 9999,
  }));
  const recalculated = recommend(brief, choices);
  expect(recalculated[0].estimated_registrations).toBe(1);
  expect(recalculated[4].budget_cents).toBe(0);
});
it("rejects duplicate channels", () =>
  expect(
    choicesSchema.safeParse(Array(6).fill(recommend(brief)[0])).success,
  ).toBe(false));
it("blocks overspend, zero paid allocations and empty plans", () => {
  const rows = recommend(brief);
  rows[0].budget_cents++;
  expect(summarize(brief, rows).error).toContain("Reduce");
  rows[0].budget_cents = 0;
  expect(summarize(brief, rows).error).toContain("budget");
  expect(
    summarize(
      brief,
      rows.map((r) => ({ ...r, selected: false })),
    ).error,
  ).toContain("Select");
});

it("allocates more to local discovery for tours and retains user overrides", () => {
  const tour = { ...brief, event_type: "Campus tour" as const };
  const defaults = recommend(tour);
  expect(defaults[0].budget_cents).toBeGreaterThan(
    recommend(brief)[0].budget_cents,
  );
  expect(defaults[0].reason).toContain("nearby");
  expect(
    recommend(tour, [
      { channel: "Meta Ads", budget_cents: 5000, selected: true },
    ])[0].budget_cents,
  ).toBe(5000);
});
it("floors each paid channel before adding the free forecasts", () => {
  const choices = recommend(brief).map((r) => ({
    ...r,
    budget_cents: (r.cost_per_registration_cents ?? 1) - 1,
  }));
  expect(summarize(brief, recommend(brief, choices)).estimate).toBe(40);
});

it("rejects the ambiguous hour at the end of daylight saving time", () => {
  expect(() => instant("2026-11-01T01:30")).toThrow();
});
it.each([
  { title: " " },
  { program: "" },
  { audience: "" },
  { event_type: "Other" },
  { goal: 0 },
  { goal: 1.5 },
  { budget_cents: -1 },
  { budget_cents: 1.5 },
])("rejects an invalid brief field %o", (invalid) => {
  expect(briefSchema.safeParse({ ...brief, ...invalid }).success).toBe(false);
});

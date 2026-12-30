import { test, expect, type Page } from "@playwright/test";
import { signIn, checkWidth } from "./session";

// Use one stable title so rerunning after a disconnect resumes the demo.
const title = "Online MBA | Webinar Demo";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function openCampaign(page: Page) {
  const response = await page.request.get("/api/campaigns");
  expect(response.status()).toBe(200);
  const campaigns: { id: string; title: string }[] = await response.json();
  const existing = campaigns.filter((item) => item.title === title);
  expect(existing.length).toBeLessThanOrEqual(1);
  if (existing.length) {
    await page.goto("/campaigns/" + existing[0].id);
  } else {
    await page.goto("/campaigns/new");
    await button(page, "Use sample brief").click();
    await page.locator('[name="title"]').fill(title);
    await button(page, "Generate strategy").click();
    await expect(page).toHaveURL(/\/campaigns\/[a-f0-9-]{36}$/);
  }
  await expect(page.locator(".strategy, .phase4-stack")).toBeVisible();
  console.log("Demo path", new URL(page.url()).pathname);
}

async function approvePlan(page: Page) {
  const approve = button(page, "Approve strategy");
  await expect(page.locator(".channel")).toHaveCount(6);
  const budget = page.getByLabel("Google Search budget");
  const initial = await budget.inputValue();
  await budget.fill("5000");
  await expect(approve).toBeDisabled();
  await expect(page.locator("#plan-summary [role=alert]")).toContainText(
    "Reduce spend",
  );
  await budget.fill(initial);
  await approve.click();
  await expect(button(page, "Generate drafts")).toBeVisible();
}

async function checkDraft(page: Page) {
  const google = page
    .locator(".asset-nav-item")
    .filter({ hasText: "Google Search" });
  if (await google.filter({ hasText: "Approved" }).count()) return;
  await google.click();
  await button(page, "Edit").click();
  await page.getByLabel(/Description/).fill("You will be admitted.");
  await expect(page.locator(".compliance-box")).toContainText(
    "admission guarantee",
  );
  await button(page, "Save draft").click();
  await expect(button(page, "Approve asset")).toBeDisabled();
  await expect(page.locator('.phase4-stack[aria-busy="false"]')).toBeVisible();
  await page.reload();
  await google.click();
  await expect(page.locator(".compliance-box")).toContainText(
    "admission guarantee",
  );
  await expect(button(page, "Approve asset")).toBeDisabled();
  await button(page, "Regenerate").click();
  await expect(button(page, "Approve asset")).toBeEnabled();
}

async function approveDrafts(page: Page) {
  const items = page.locator(".asset-nav-item");
  await expect(items).toHaveCount(8);
  await checkDraft(page);
  const approved = items.filter({ hasText: "Approved" });
  for (let i = await approved.count(); i < 8; i++) {
    await page
      .getByRole("button", { name: /^Approve (asset|landing page)$/ })
      .click();
    if (i < 7) await expect(approved).toHaveCount(i + 1);
  }
  await expect(page.locator(".launch-summary")).toBeVisible();
}

async function confirmLaunch(page: Page) {
  const launch = button(page, "Launch campaign");
  await expect(launch).toBeDisabled();
  await page.locator(".launch-summary").getByRole("checkbox").check();
  await launch.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button(page, "Go back").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await launch.click();
  await button(page, "Confirm launch").click();
  await expect(page.locator(".snapshot-list")).toBeVisible();
}

test("Marketing can save a flagged draft, repair it and explicitly confirm a single simulation", async ({
  page,
}) => {
  test.skip(
    process.env.EDMO_RUN_LAUNCH !== "1",
    "Opt in to write a permanent demo snapshot",
  );
  test.setTimeout(360_000);
  await signIn(page, "marketing");
  await openCampaign(page);
  if (await page.locator(".strategy").count()) await approvePlan(page);
  if (await button(page, "Generate drafts").isVisible()) {
    await button(page, "Generate drafts").click();
    await expect(page.locator(".review-content")).toBeVisible();
  }
  if (await page.locator(".review-content").count()) await approveDrafts(page);
  if (await page.locator(".launch-summary").count()) await confirmLaunch(page);
  await page.reload();
  await expect(page.getByText("Simulated launch complete")).toBeVisible();
  await expect(page.locator(".snapshot-row")).toHaveCount(8);
  await expect(
    page.getByText("Confirmed simulated campaign launch", { exact: true }),
  ).toHaveCount(1);
  await expect(button(page, "Launch campaign")).toHaveCount(0);
  await expect(button(page, "Edit")).toHaveCount(0);
  await checkWidth(page);
});

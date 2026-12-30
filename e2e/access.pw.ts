import { test, expect } from "@playwright/test";
import { signIn, checkWidth } from "./session";

test("signed-out requests cannot load a planner page or list campaigns", async ({
  page,
}) => {
  expect((await page.request.get("/api/campaigns")).status()).toBe(401);
  await page.goto("/campaigns/new");
  await expect(page).toHaveURL(/\/login$/);
});
test("an advisor cannot open a direct link or read the campaign API", async ({
  page,
}) => {
  await signIn(page, "advisor");
  await page.goto("/campaigns/new");
  await expect(page).toHaveURL(/\/unauthorized$/);
  await expect(
    page.getByRole("heading", { name: /restricted/i }),
  ).toBeVisible();
  expect((await page.request.get("/api/campaigns")).status()).toBe(403);
});
test("marketing can load a sample brief across desktop, tablet and mobile sizes", async ({
  page,
}) => {
  await signIn(page, "marketing");
  expect((await page.request.get("/api/campaigns")).status()).toBe(200);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: "Use sample brief" }).click();
  await expect(page.locator("[name=title]")).toHaveValue(
    "Discover the Online MBA",
  );
  for (const width of [1366, 820, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(
      page.getByRole("button", { name: "Generate strategy" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save draft" }),
    ).toBeVisible();
    await checkWidth(page);
  }
  await page.locator("[name=goal]").fill("0");
  await page.getByRole("button", { name: "Generate strategy" }).click();
  await expect(page.locator("[name=goal]:invalid")).toHaveCount(1);
});

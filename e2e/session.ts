import { expect, type Page } from "@playwright/test";

export async function signIn(page: Page, role: "marketing" | "advisor") {
  const key =
    role === "marketing" ? "DEMO_MARKETING_PASSWORD" : "DEMO_ADVISOR_PASSWORD";
  const password = process.env[key];
  if (!password) throw new Error("Set " + key + " for the browser tests");
  await page.goto("/login");
  await page.locator("[name=email]").fill(role + "@example.edu");
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  if (role === "marketing") await expect(page.locator(".shell")).toBeVisible();
  else await expect(page).toHaveURL(/\/unauthorized$/);
}
export async function checkWidth(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
}

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
test("dashboard and portion explorer", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Your food workspace" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Greek yogurt & berries/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Portion explorer" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("grocery checklist persists", async ({ page }) => {
  await page.goto("/groceries");
  await page.waitForFunction(
    () => localStorage.getItem("halfplate-demo-v1") !== null,
  );
  const check = page.getByRole("checkbox").nth(3);
  await check.check();
  await page.reload();
  await expect(check).toBeChecked();
});
test("dashboard accessibility", async ({ page }) => {
  await page.goto("/dashboard");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

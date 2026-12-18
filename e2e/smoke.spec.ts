import { expect, test } from "@playwright/test";

test("home page loads with the primary navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("US elections, in one place");
  await expect(page.getByRole("navigation", { name: "Primary" }).first()).toBeVisible();
  await page.screenshot({
    path: `test-results/home-${test.info().project.name}.png`,
    fullPage: true,
  });
});

test("sources page is reachable from the home page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Where the data comes from/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sources");
});

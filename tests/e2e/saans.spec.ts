import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("a family gets live air, the cleanest hours and a plan", async ({ page }) => {
  await page.getByRole("button", { name: "Delhi", exact: true }).click();

  const air = page.getByRole("region", { name: "Air in Delhi now" });
  await expect(air).toContainText("362");
  await expect(air).toContainText("Very poor");
  await expect(air.getByRole("img", { name: /Cleanest: 1 PM to 3 PM/ })).toBeVisible();

  await page.getByLabel("Older adults (60+)").check();
  await page.getByLabel("Main commute").selectOption("car_small");
  await page.getByRole("button", { name: "Make our plan for today" }).click();

  const plan = page.getByRole("region", { name: "Your plan for today" });
  await expect(plan.getByRole("heading", { name: "Your plan for today" })).toBeFocused();
  await expect(plan).toContainText("Gemini is not configured");
  await expect(plan).toContainText("Exercise indoors today");
  await expect(plan).toContainText("Keep outdoor time short for older family members");
  await expect(plan).toContainText("CADR of at least 87 cfm");
  await expect(plan.getByRole("table", { name: /Alternatives to your commute/ })).toContainText("Carpool with two others");
});

test("search finds a town and the household is remembered", async ({ page }) => {
  await page.getByLabel("City or town in India").fill("Luck");
  await page.getByRole("list", { name: "Search results" }).getByRole("button", { name: /Lucknow/ }).click();
  await expect(page.getByRole("heading", { name: "Air in Lucknow now" })).toBeVisible();

  await page.getByLabel("We have an air purifier").check();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Air in Lucknow now" })).toBeVisible();
  await expect(page.getByLabel("We have an air purifier")).toBeChecked();
});

test("coal heating triggers the carbon monoxide warning first", async ({ page }) => {
  await page.getByRole("button", { name: "Delhi", exact: true }).click();
  await page.getByLabel("Winter heating").selectOption("coal_wood");
  await page.getByRole("button", { name: "Make our plan for today" }).click();
  const top = page.getByRole("region", { name: /^Top 3/ });
  await expect(top.getByRole("listitem").first()).toContainText("Never keep an angithi");
});

test("the page has no detectable accessibility violations", async ({ page }) => {
  await page.getByRole("button", { name: "Delhi", exact: true }).click();
  await page.getByRole("button", { name: "Make our plan for today" }).click();
  await expect(page.getByRole("heading", { name: "Your plan for today" })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

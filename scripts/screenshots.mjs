// Captures the README screenshots from the live app: node scripts/screenshots.mjs [baseUrl]
import { chromium, devices } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const BASE = process.argv.slice(2).find((a) => a.startsWith("http")) ?? "https://saans-self.vercel.app";
const OUT = "docs/screenshots";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
const shot = (target, name) => target.screenshot({ path: `${OUT}/${name}.png` });
const card = (page, text) => page.getByText(text, { exact: true }).locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");

// --hindi-only re-captures just the Hindi brief and the phone view.
const ONLY = process.argv.includes("--hindi-only");
const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, colorScheme: "light", deviceScaleFactor: 1 });
if (!ONLY) {
await page.goto(BASE);
await shot(page, "home");

await page.getByRole("button", { name: "Delhi", exact: true }).click();
const air = page.getByRole("region", { name: "Air in Delhi now" });
await air.waitFor();
await page.waitForTimeout(500);
await shot(air, "air");

await shot(page.getByRole("region", { name: "Your household" }), "household");

await page.getByRole("button", { name: "Make our plan for today" }).click();
await page.getByText("Your brief from Gemini").waitFor({ timeout: 60_000 });
await page.getByRole("heading", { name: "Your plan for today" }).scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -16));
await shot(page, "plan");

await page.getByRole("heading", { name: "Indoor air" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
await shot(page, "actions");

await shot(page.getByRole("region", { name: "What your commute choices change" }), "commute");

await page.getByLabel("Ask Saans").fill("Can my kids play outside after school today?");
await page.getByRole("button", { name: "Ask", exact: true }).click();
await page.getByText("Answer to your question").waitFor({ timeout: 60_000 });
await shot(card(page, "Your brief from Gemini"), "ask");
}

if (ONLY) {
  await page.goto(BASE);
  await page.getByRole("button", { name: "Delhi", exact: true }).click();
  await page.getByRole("region", { name: "Air in Delhi now" }).waitFor();
}
await page.getByText("हिन्दी", { exact: true }).click();
await page.getByRole("button", { name: /Make our plan|Update our plan/ }).click();
const hindiBrief = card(page, "Your brief from Gemini").filter({ hasText: /[ऀ-ॿ]{4}/ });
await hindiBrief.waitFor({ timeout: 60_000 });
await shot(hindiBrief, "hindi");

const phone = await browser.newPage({ ...devices["Pixel 7"], colorScheme: "light" });
await phone.goto(BASE);
await phone.getByRole("button", { name: "Delhi", exact: true }).click();
await phone.getByRole("region", { name: "Air in Delhi now" }).waitFor();
await phone.getByRole("heading", { name: "Air in Delhi now" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
await phone.waitForTimeout(500);
await shot(phone, "phone");

await browser.close();
console.log("saved to", OUT);

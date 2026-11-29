// Records a captioned demo of the live app: node scripts/demo-video.mjs [outDir]
import { chromium } from "@playwright/test";
import { mkdir, readdir, rename } from "node:fs/promises";
import path from "node:path";

const BASE = "https://saans-self.vercel.app";
const OUT = process.argv[2] ?? "demo-video";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  colorScheme: "light",
  recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
});
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

async function caption(text, ms = 3500) {
  await page.evaluate((t) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)", zIndex: 9999,
        background: "rgba(15,23,32,0.92)", color: "#fff", padding: "14px 22px", borderRadius: "14px",
        font: "600 22px/1.35 system-ui, 'Segoe UI', 'Noto Sans Devanagari', sans-serif", maxWidth: "1100px",
        textAlign: "center", boxShadow: "0 8px 30px rgba(0,0,0,.35)", transition: "opacity .3s",
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
  await wait(ms);
}

async function scrollTo(locator, offset = 90) {
  await locator.evaluate((el, o) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: "smooth" }), offset);
  await wait(900);
}

async function endCard() {
  await page.evaluate(() => {
    document.getElementById("demo-caption")?.remove();
    const el = document.createElement("div");
    Object.assign(el.style, {
      position: "fixed", inset: "0", zIndex: 10000, display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: "18px", background: "#0d6b62", color: "#fff", font: "600 28px/1.4 system-ui, 'Segoe UI', sans-serif",
    });
    el.innerHTML = `<div style="font-size:64px;font-weight:800">Saans · साँस</div>
      <div>The smog is the same for everyone. When and how you breathe it is not.</div>
      <div style="font-size:24px;opacity:.95;margin-top:12px">Live: saans-self.vercel.app</div>
      <div style="font-size:24px;opacity:.95">Code: github.com/ShambhaviCode/saans</div>`;
    document.body.appendChild(el);
  });
  await wait(4500);
}

await page.goto(BASE);
await page.evaluate(() => localStorage.clear());
await page.reload();
await caption("Saans: a smog-season air coach. Live air, the cleanest hours, and a plan for your family.", 4000);

await page.getByRole("button", { name: "Delhi", exact: true }).click();
const air = page.getByRole("region", { name: "Air in Delhi now" });
await air.waitFor();
await scrollTo(air, 20);
await caption("Pick a city. Live CAMS air data becomes an estimate on India's CPCB AQI scale.", 4000);
await caption("The next 24 hours, hour by hour. The cleanest window is outlined, the worst is flagged.", 4000);

const household = page.getByRole("region", { name: "Your household" });
await scrollTo(household);
await caption("Tell Saans who lives at home, how you travel, and how you cook and heat.", 2500);
await page.getByLabel("Older adults (60+)").check();
await wait(700);
await page.getByLabel("Main commute").selectOption("two_wheeler");
await wait(1200);

await page.getByRole("button", { name: "Make our plan for today" }).click();
await caption("Make the plan...", 300);
await page.getByText("Your brief from Gemini").waitFor({ timeout: 60_000 });
await scrollTo(page.getByRole("heading", { name: "Your plan for today" }), 20);
await caption("Google Gemini writes a brief for this family and picks the top 3 actions, with reasons.", 5000);

await scrollTo(page.getByRole("heading", { name: "Indoor air" }));
await caption("Every action says what to do, why it works, and its impact. Even the purifier is sized to your bedroom.", 5000);

await scrollTo(page.getByRole("region", { name: "What your commute choices change" }));
await caption("Low-emission swaps with the kg of CO2 each one saves, from India-specific emission factors.", 5000);

const ask = page.getByLabel("Ask Saans");
await scrollTo(ask, 200);
await caption("Ask anything about today's air.", 1200);
await ask.click();
await ask.pressSequentially("Can my kids play outside after school today?", { delay: 35 });
await page.getByRole("button", { name: "Ask", exact: true }).click();
await page.getByText("Answer to your question").waitFor({ timeout: 60_000 });
await scrollTo(page.getByRole("heading", { name: "Your plan for today" }), 20);
await caption("Answers use only today's data. Any sentence with a number the engine didn't produce is removed.", 5500);

await scrollTo(page.getByText("Language for Gemini's brief"), 260);
await page.getByText("हिन्दी", { exact: true }).click();
await page.getByRole("button", { name: "Update our plan" }).click();
await caption("हिन्दी में भी: and the same number check works on Devanagari digits.", 300);
await page
  .getByText("Your brief from Gemini", { exact: true })
  .locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]")
  .filter({ hasText: /[ऀ-ॿ]{4}/ })
  .waitFor({ timeout: 60_000 });
await scrollTo(page.getByRole("heading", { name: "Your plan for today" }), 20);
await caption("हिन्दी में भी: and the same number check works on Devanagari digits.", 4500);

await scrollTo(page.getByLabel("Winter heating"), 260);
await page.getByLabel("Winter heating").selectOption("coal_wood");
await page.getByText("English", { exact: true }).click();
await page.getByRole("button", { name: "Update our plan" }).click();
await caption("Safety first: heating with a coal angithi?", 300);
await page.getByRole("region", { name: /^Top 3/ }).getByText("Never keep an angithi", { exact: false }).waitFor({ timeout: 60_000 });
await scrollTo(page.getByRole("region", { name: /^Top 3/ }), 20);
await caption("Safety first: a coal angithi in a closed room puts the carbon monoxide warning at the top.", 5000);

await endCard();

const video = page.video();
await context.close();
await browser.close();
const src = await video.path();
const dest = path.join(OUT, "saans-demo.webm");
await rename(src, dest);
console.log("saved", dest, (await readdir(OUT)).join(", "));

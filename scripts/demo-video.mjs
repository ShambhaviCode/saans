// Records a captioned, narrated demo of the live app.
//   node --env-file=.env.local scripts/narration.mjs <dir>/narration   (once, makes the voiceover)
//   FFMPEG=<path to a full ffmpeg> node scripts/demo-video.mjs <dir>
// Without narration it records captions only; without FFMPEG it leaves the .webm and the audio track.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = "https://saans-self.vercel.app";
const OUT = process.argv[2] ?? "demo-video";
const NARR = path.join(OUT, "narration");
const RATE = 24000;
await mkdir(OUT, { recursive: true });

const durations = existsSync(path.join(NARR, "durations.json"))
  ? JSON.parse(await readFile(path.join(NARR, "durations.json"), "utf8"))
  : {};

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  colorScheme: "light",
  recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
});
const page = await context.newPage();
const t0 = Date.now();
const timeline = [];
const wait = (ms) => page.waitForTimeout(ms);
const until = async (t) => { const left = t - Date.now(); if (left > 0) await wait(left); };

async function setCaption(text) {
  await page.evaluate((t) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "26px", transform: "translateX(-50%)", zIndex: 9999,
        background: "rgba(15,23,32,0.9)", color: "#fff", padding: "12px 20px", borderRadius: "14px",
        font: "600 20px/1.35 system-ui, 'Segoe UI', 'Noto Sans Devanagari', sans-serif", maxWidth: "1120px",
        textAlign: "center", boxShadow: "0 8px 30px rgba(0,0,0,.35)",
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}

/** Show a caption, mark the narration line in the timeline, and return when it will have finished. */
async function sayAsync(id, text, fallbackMs = 3500) {
  await setCaption(text);
  timeline.push({ id, at: Date.now() - t0 });
  return Date.now() + (durations[id] ? durations[id] + 450 : fallbackMs);
}
const say = async (id, text, fallbackMs) => until(await sayAsync(id, text, fallbackMs));

async function scrollTo(locator, offset = 90) {
  await locator.evaluate((el, o) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: "smooth" }), offset);
  await wait(900);
}

const briefCard = () =>
  page.getByText("Your brief from Gemini", { exact: true }).locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");

await page.goto(BASE);
await page.evaluate(() => localStorage.clear());
await page.reload();
await wait(600);
await say("intro", "Saans: a smog-season air coach. Live air quality, turned into a plan your family can follow.");

await page.getByRole("button", { name: "Delhi", exact: true }).click();
const air = page.getByRole("region", { name: "Air in Delhi now" });
await air.waitFor();
await scrollTo(air, 20);
await say("city", "Pick a city: live Copernicus (CAMS) data, estimated on India's CPCB AQI scale.");
await scrollTo(page.getByRole("heading", { name: "Next 24 hours" }), 120);
await say("forecast", "The next 24 hours, hour by hour: cleanest window outlined, worst hours flagged.");

const household = page.getByRole("region", { name: "Your household" });
await scrollTo(household);
let end = await sayAsync("household", "Tell Saans who lives at home, how you travel, and how you cook and heat.");
await wait(1500);
await page.getByLabel("Older adults (60+)").check();
await wait(900);
await page.getByLabel("Main commute").selectOption("two_wheeler");
await until(end);

/** Wait for a Gemini result; if the free tier was busy, ask again (up to three tries). */
async function untilGemini(locator, retry) {
  for (let i = 0; i < 3; i++) {
    try {
      await locator.waitFor({ timeout: 25_000 });
      return;
    } catch {
      await retry();
    }
  }
  await locator.waitFor({ timeout: 30_000 });
}
const updatePlan = () => page.getByRole("button", { name: /Update our plan|Make our plan/ }).click();

await page.getByRole("button", { name: "Make our plan for today" }).click();
await setCaption("Making the plan…");
await untilGemini(page.getByText("Your brief from Gemini"), updatePlan);
await scrollTo(page.getByRole("heading", { name: "Your plan for today" }), 20);
await say("plan", "Google Gemini writes a brief for this family and picks the top 3 actions, with reasons.");

await scrollTo(page.getByRole("heading", { name: "Indoor air" }));
await say("actions", "Every action: what to do, why it works, and its impact. The purifier is sized to your bedroom.");

await scrollTo(page.getByRole("region", { name: "What your commute choices change" }));
await say("commute", "Low-emission swaps with the kg of CO2 each one saves, from India-specific emission factors.");

const ask = page.getByLabel("Ask Saans");
await scrollTo(ask, 200);
end = await sayAsync("ask", "Ask anything. Answers use only today's data; any number the engine didn't produce is removed.");
await ask.click();
await ask.pressSequentially("Can my kids play outside after school today?", { delay: 30 });
await page.getByRole("button", { name: "Ask", exact: true }).click();
await untilGemini(page.getByText("Answer to your question"), () => page.getByRole("button", { name: "Ask", exact: true }).click());
await scrollTo(page.getByRole("heading", { name: "Your plan for today" }), 20);
await until(Math.max(end, Date.now() + 3500));

await scrollTo(page.getByText("Language for Gemini's brief"), 260);
await page.getByText("हिन्दी", { exact: true }).click();
await page.getByRole("button", { name: "Update our plan" }).click();
await setCaption("हिन्दी…");
await untilGemini(briefCard().filter({ hasText: /[ऀ-ॿ]{4}/ }), updatePlan);
await scrollTo(page.getByRole("heading", { name: "Your plan for today" }), 20);
await say("hindi", "हिन्दी में भी, with the same number check on Devanagari digits.");

await scrollTo(page.getByLabel("Winter heating"), 260);
await page.getByLabel("Winter heating").selectOption("coal_wood");
await page.getByText("English", { exact: true }).click();
await page.getByRole("button", { name: "Update our plan" }).click();
await setCaption("Heating with a coal angithi?");
await page.getByRole("region", { name: /^Top 3/ }).getByText("Never keep an angithi", { exact: false }).waitFor({ timeout: 60_000 });
await scrollTo(page.getByRole("region", { name: /^Top 3/ }), 20);
await say("safety", "Safety first: a coal angithi in a closed room puts the carbon monoxide warning at the top.");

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
timeline.push({ id: "outro", at: Date.now() - t0 });
await wait((durations.outro ?? 3500) + 1200);

const totalMs = Date.now() - t0;
const video = page.video();
await context.close();
await browser.close();
const webm = path.join(OUT, "saans-demo.webm");
await rename(await video.path(), webm);
await writeFile(path.join(OUT, "timeline.json"), JSON.stringify(timeline, null, 2));
console.log("video", webm, `${Math.round(totalMs / 1000)} s`);

// Lay each narration line at the moment its caption appeared, on one 24 kHz mono track.
if (Object.keys(durations).length) {
  const track = Buffer.alloc(Math.ceil(((totalMs + 2000) / 1000) * RATE) * 2);
  for (const { id, at } of timeline) {
    const file = path.join(NARR, `${id}.wav`);
    if (!existsSync(file)) continue;
    const pcm = (await readFile(file)).subarray(44);
    pcm.copy(track, Math.round((at / 1000) * RATE) * 2, 0, Math.max(0, Math.min(pcm.length, track.length - Math.round((at / 1000) * RATE) * 2)));
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + track.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(track.length, 40);
  const wavPath = path.join(OUT, "voiceover.wav");
  await writeFile(wavPath, Buffer.concat([h, track]));

  if (process.env.FFMPEG) {
    const mp4 = process.env.OUTPUT_MP4 || path.join(OUT, "saans-demo.mp4");
    // Start just before the first line (skips page loading); end two seconds after the last one.
    const start = Math.max(0, timeline[0].at - 700) / 1000;
    const last = timeline[timeline.length - 1];
    const length = (last.at + (durations[last.id] ?? 3500) + 2000) / 1000 - start;
    execFileSync(process.env.FFMPEG, [
      "-y", "-loglevel", "error", "-i", webm, "-i", wavPath, "-map", "0:v", "-map", "1:a",
      "-ss", start.toFixed(2), "-t", length.toFixed(2),
      // TTS clips peak at 0 dB and some carry a faint hum: repair clipping, filter, gate, normalise.
      "-af", "adeclip,highpass=f=75,lowpass=f=10000,afftdn=nf=-40:tn=1,agate=threshold=0.008:ratio=4:attack=5:release=250:range=0.06,loudnorm=I=-17:TP=-2.5:LRA=11",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", mp4,
    ]);
    console.log("mp4", mp4);
  }
}

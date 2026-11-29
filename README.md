<p align="center"><img src="docs/logo.svg" alt="Saans logo" width="96" height="96"></p>

<h1 align="center">Saans</h1>

<p align="center"><b>The smog is the same for everyone. When and how you breathe it is not.</b></p>

Saans (साँस, "breath") is a smog-season air coach. Pick your city and it reads live air quality, finds the cleanest and dirtiest hours of the coming day, and builds a plan for your household: when to go out, how to keep indoor air clean, which low-emission choices to make, and exactly what each one changes. Google Gemini explains it for your family, in English or Hindi, and never gets to invent a number.

<p align="center">
  <a href="https://saans-self.vercel.app"><b>Open the live app →</b></a> ·
  <a href="#how-gemini-is-used">How Gemini is used</a> ·
  <a href="#where-the-numbers-come-from">Where the numbers come from</a> ·
  <a href="#reading-the-plan-honestly">Reading the plan</a> ·
  <a href="#run-it-locally">Run it</a>
</p>

<p align="center">
  <img alt="Google Gemini" src="https://img.shields.io/badge/Google-Gemini-4285F4?logo=googlegemini&logoColor=white">
  <img alt="PromptWars Virtual, Challenge 06" src="https://img.shields.io/badge/PromptWars-Challenge_06-0d6b62">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="76 tests passing" src="https://img.shields.io/badge/tests-76_passing-2ea44f">
  <img alt="axe: 0 violations" src="https://img.shields.io/badge/axe_WCAG_2.1_AA-0_violations-2ea44f">
  <img alt="Deployed on Vercel" src="https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel">
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-blue">
</p>

![Saans home page: pick a city or use your location](docs/screenshots/home.png)

## The problem

Every winter, families in north Indian cities wake up to "Very poor" or "Severe" air and get the same generic advice: stay indoors, wear a mask. That advice fails them in three quiet ways:

- **It ignores time.** Smog swings hour by hour. On the same Delhi day, PM2.5 can average about 65 µg/m³ in the afternoon and over 200 µg/m³ in the evening. "Stay in" doesn't tell you *when* to walk, air the house or send the kids out.
- **It ignores the household.** A home with a toddler, a grandparent with asthma, a coal angithi or a daily scooter commute needs a different plan from one without.
- **It never shows the impact.** People are told to "switch to public transport" or "buy a purifier" with no idea what that changes, how big a purifier, or what it saves.

## What Saans does

| | |
| --- | --- |
| 🌫️ **Live air, on India's scale** | Hourly PM2.5 and PM10 for any place in India (search, quick-pick cities or device location) from the CAMS forecast, turned into an estimate on the **CPCB AQI scale** families already know. |
| 🕑 **The cleanest hours** | Finds the cleanest and dirtiest two-hour windows of the next day (6 AM to 9 PM) and builds the routine around them: exercise, errands, children's play, airing the house. |
| 🏠 **Indoor air fixes, sized for you** | HEPA purifier sized to your bedroom (AHAM two-thirds rule), a budget DIY filter box, skipping agarbatti, dhoop and coils, kitchen exhaust, wet mopping, sealing gaps, and the house-plant myth. |
| 🛵 **Low-emission choices with real numbers** | Commute swaps (bus, metro, carpool, walking for short trips, working from home) with **kg of CO2 saved every four weeks** from India-specific emission factors, plus whether each swap means breathing more or less smog. |
| ✨ **Gemini, for your family** | Gemini writes a short brief, picks the three actions that matter most for *your* household and why, and answers questions like "Can my kids play outside after school?", in **English or हिन्दी**. |
| 🛡️ **Honest by design** | Every number comes from a deterministic engine. Gemini's text is checked and anything with an unverified number is removed. No key, no network to Gemini, or a busy model? The full plan still appears and says why. Safety rules (carbon monoxide from an angithi) always come first. |

| | |
| --- | --- |
| ![Air card with estimated AQI, readings and 24-hour forecast](docs/screenshots/air.png) | ![Household form](docs/screenshots/household.png) |
| **Air now:** estimated CPCB AQI, PM2.5 and PM10 over 24 hours, NO2, and the next 24 hours coloured by band, with the cleanest window outlined. | **Your household:** who lives there, how they travel, how the home is heated and cooked in. Saved only in your browser. |
| ![Plan with Gemini brief and top three actions](docs/screenshots/plan.png) | ![Action cards with why and impact](docs/screenshots/actions.png) |
| **The plan:** the day's headline, Gemini's brief, and the top three actions Gemini chose for this family. | **Every action explains itself:** what to do, *why* it works and its *impact*, grouped into safety, routine, indoor air, travel and community. |
| ![Gemini answers a question](docs/screenshots/ask.png) | ![Gemini brief in Hindi](docs/screenshots/hindi.png) |
| **Ask Saans:** Gemini answers from today's data. Every number in the answer (214.9 µg/m³, 8 PM to 10 PM) was checked against the engine. | **हिन्दी:** the same brief in everyday Hindi, checked the same way, including Devanagari digits. |
| ![Commute alternatives table](docs/screenshots/commute.png) | <img src="docs/screenshots/phone.png" alt="Saans on a phone" width="300"> |
| **What your commute choices change:** CO2 saved every four weeks and the smog you breathe, per alternative. Metro has no sourced figure, so Saans says so. | **Phone:** built mobile-first, with 44 px touch targets. |

## Try it in 60 seconds

1. Open [saans-self.vercel.app](https://saans-self.vercel.app) and tap **Delhi** (or search your town, or use your location).
2. Read the air card: the estimated AQI, the band's health note, and the next 24 hours. The outlined bars are the cleanest window.
3. Tick who lives at home, pick your commute, and click **Make our plan for today**.
4. Read Gemini's brief and the **Top 3 for your family**, then open any card's *Why* and *Impact*.
5. Scroll to **What your commute choices change** to see the CO2 each swap saves.
6. Ask a question, for example "Can my kids play outside after school today?"
7. Switch to **हिन्दी** and click **Update our plan**.
8. Set *Winter heating* to *Angithi, coal or wood fire* and watch the carbon monoxide warning jump to the top.

## How Gemini is used

Gemini is the explanation layer, not the calculator. It is given the engine's facts and action list and must answer in a fixed JSON schema, so the page can trust its shape and check its content.

| Job | How | Where |
| --- | --- | --- |
| Write a brief for this household | `generateContent` with a system instruction, the facts, the household and the action list | `src/lib/gemini.ts` |
| Choose what matters most | Returns three action **ids** with a reason each; unknown or duplicate ids are dropped | `groundBrief()` in `src/domain/grounding.ts` |
| Answer the family's question | The question (300 characters max) is passed as data, not instructions, and Gemini is told to decline anything that isn't about air, health on smog days, home or travel | `src/lib/gemini.ts` |
| Speak Hindi | Same prompt with "Reply in Hindi (Devanagari)"; Devanagari digits are normalised before checking | `normaliseDigits()` |
| Never invent a number | Every number in Gemini's text must match one the engine produced; failing text is removed and the page says how much | `groundBrief()` |
| Stay up when the free tier is busy | `gemini-3.5-flash-lite`, then `gemini-3.1-flash-lite`, `gemini-flash-lite-latest`, `gemini-3.8-flash`; a model the key cannot use is skipped, and on 429, 503 or a timeout it waits briefly and tries once more, inside a 38-second budget | `writeBrief()` |
| Keep the key secret | Read only on the server (`import "server-only"`), never sent to the browser | `src/lib/gemini.ts` |

```ts
const res = await ai.models.generateContent({
  model: "gemini-3.5-flash-lite",
  contents: prompt,                       // facts + household + action ids + question
  config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseSchema },
});
const draft = aiSchema.parse(JSON.parse(res.text));   // { summary, priorities[], answer }
return groundBrief(draft, plan);                       // drop anything with an unverified number
```

## Where the numbers come from

| Number | Source |
| --- | --- |
| Hourly PM2.5, PM10, NO2 | [CAMS global forecast via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) (CC BY 4.0). Model estimates, not CPCB station readings; the app links to [CPCB's AQI India](https://airquality.cpcb.gov.in/AQI_India/) for official ones. |
| AQI bands and breakpoints | CPCB National Air Quality Index (2014), 24-hour PM2.5 and PM10 breakpoints. Needs 16 of the last 24 hours. The open-ended Severe band is mapped up to 380 / 510 µg/m³ and capped at 500. |
| Commute CO2 | [India GHG Program, India Specific Road Transport Emission Factors (2015)](https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf), page 11: scooter under 110 cc 0.0334, CNG auto 0.10768, petrol hatchback under 1000 cc 0.117, petrol compact SUV 0.153 kg CO2/km; city bus 0.015161 kg CO2 per passenger-km. Metro is not in that source, so it shows "no sourced figure". |
| Purifier size | AHAM two-thirds rule: CADR (cfm) ≥ ⅔ × floor area (sq ft). |
| N95 and HEPA | N95 certification (≥ 95% of airborne particles); HEPA (≥ 99.97% at the most penetrating particle size). |

## Reading the plan honestly

- **The AQI is an estimate.** It uses modelled PM2.5 and PM10 at roughly 40 km resolution, not CPCB stations, and only two of the eight pollutants the official index can use. It's good for "how bad is today and when is it least bad", not for a precise reading on your street.
- **Hourly colours are a guide.** Bars are coloured with 24-hour breakpoints so the shape of the day is easy to read; they are not an official hourly index.
- **The CO2 figures are tailpipe only**, from 2015 India-specific factors, for one traveller. CO2 stands in for exhaust generally: the same fuel also makes the smog-forming gases.
- **Gemini's text is checked, not trusted.** A note under the brief says which model wrote it and whether anything was removed. If Gemini is not configured, busy or rate-limited, the page says so and the rule-based plan stands on its own.
- **Not medical advice.** For symptoms, see a doctor.

## Architecture

```
Browser (Next.js 16 page, React 19)
 ├─ PlacePicker ──► /api/places ──► Open-Meteo geocoding (India)
 ├─ AirCard ──────► /api/air ─────► Open-Meteo air quality (CAMS) ─► summarise(): 24 h means, CPCB estimate, windows
 └─ ProfileForm ──► /api/assistant
                     ├─ getAir() (cached 15 min per ~1 km cell)
                     ├─ buildPlan(): actions with why + impact, commute swaps, purifier size, facts   [deterministic]
                     ├─ writeBrief(): Gemini JSON (summary, top 3 ids, answer)                        [optional]
                     └─ groundBrief(): drop unknown ids and any text with an unverified number
                              ▼
                     plan + brief + answer  (or plan alone, with the reason)
```

## Run it locally

```bash
git clone https://github.com/ShambhaviCode/saans.git
cd saans
npm install
npm run dev          # http://localhost:3000, works with no keys (rule-based plan)
```

Add to `.env.local` to turn on Gemini (see `.env.example`):

| Variable | Turns on |
| --- | --- |
| `GEMINI_API_KEY` | The Gemini brief, top three and answers. Server-side only. Get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey). |
| `GEMINI_MODEL` | Optional: the model to try first. |
| `SAANS_FIXTURE` | Tests only: `1` swaps live data for a clearly labelled synthetic winter day. |

## Deploy

```bash
vercel env add GEMINI_API_KEY production
vercel deploy --prod
```

Nothing else is required. Any Node 20+ host works.

## Quality

```bash
npm run lint         # ESLint, 0 problems
npm run typecheck    # strict TypeScript
npm test             # 68 unit tests: CPCB breakpoints, 24 h index rules, clean/dirty windows,
                     # emissions and swaps, purifier sizing, plan rules (incl. safety first and
                     # calm advice on clean days), the grounding guard (incl. Hindi), API routes,
                     # input validation, rate limiting
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
                     # 8 end-to-end tests on desktop and phone: city to plan, search and saved
                     # household, carbon monoxide first, and an axe WCAG 2.1 AA scan (0 violations)
```

- **Accessibility:** landmarks and headings, labelled controls, a skip link, focus moved to the plan when it appears, live regions for loading and errors, a text alternative and data table for the chart, band colours never carry text, 44 px touch targets, light and dark themes, reduced motion.
- **Security:** server-only key; zod validation on every input; per-client rate limits with a tighter one for Gemini; nosniff, frame-deny, referrer policy, HSTS and a permissions policy that allows geolocation only for this site; nothing about the household leaves the browser except to build the plan.
- **Efficiency:** one static page and three small route handlers; air data cached on the server; no images, web fonts or chart libraries in the app.

## Project layout

```
src/domain/aqi.ts         CPCB breakpoints, sub-indices, bands
src/domain/air.ts         24-hour means, index estimate, cleanest and dirtiest windows
src/domain/emissions.ts   India GHG Program factors, weekly CO2, ranked swaps, purifier sizing
src/domain/plan.ts        household + air → prioritised actions with why and impact, facts for Gemini
src/domain/grounding.ts   number extraction (incl. Devanagari) and the brief guard
src/domain/profile.ts     household schema (zod) and defaults
src/lib/openmeteo.ts      air quality and place search, with cache and timeouts
src/lib/gemini.ts         prompt, JSON schema, model fallback and retry
src/lib/rate-limit.ts     per-client sliding window
src/app/api/              /places, /air, /assistant
src/components/           PlacePicker, AirCard, ProfileForm, PlanView, Assistant
tests/unit/               Jest
tests/e2e/                Playwright + axe
scripts/screenshots.mjs   regenerates the screenshots in this README from the live app
```

## How it was built

Built with an AI coding assistant (Claude Code) through intent-driven prompting. Every data source and rule is listed above so it can be checked.

<p align="center">Built by Shambhavi · <a href="https://github.com/ShambhaviCode/saans">GitHub</a> · <a href="LICENSE">MIT License</a></p>

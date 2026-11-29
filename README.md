# Saans · smog-season air coach

**Saans** (साँस, "breath") helps Indian families get through winter smog. Pick your city and it shows live air quality on India's AQI scale, the cleanest and dirtiest hours of the next day, and a plan for *your* household: when to go out, how to keep indoor air clean, which low-emission choices to make, and what each one changes.

**Live app:** https://saans-self.vercel.app · Built for PromptWars: Virtual, Challenge 06 (Urban Air Quality Assistant).

---

## What it does

| The brief asks for | What Saans does |
| --- | --- |
| Tailored to location | Live hourly PM2.5 and PM10 for any place in India (search, quick-pick cities, or your device location), turned into an estimate on the **CPCB AQI scale** that Indian families already know. |
| Low-emission daily routines | Finds the **cleanest two hours** of the coming day for exercise, errands, children's play and airing the house, and the worst two hours to stay in. Suggests commute swaps (bus, metro, carpool, walking for short trips, working from home). |
| Indoor air quality hacks | Sizes a HEPA purifier for your bedroom (AHAM two-thirds rule), a budget DIY filter box, skipping agarbatti, dhoop and mosquito coils, kitchen exhaust, wet mopping, sealing gaps, and the house-plant myth. |
| Tailored to lifestyle | Household form: children, older adults, asthma or heart conditions, pregnancy, commute mode and distance, outdoor exercise, cooking fuel, heating, purifier, incense, indoor smoking. |
| Clearly explain the impact of choices | Every action card has a **Why** and an **Impact**: PM2.5 in the cleanest vs dirtiest hours, kg of CO2 saved every four weeks by each commute swap (India-specific factors), and whether a swap means breathing more or less smog. |
| GenAI-powered | **Google Gemini** writes a short brief for your household, picks the three actions that matter most for you and explains why, and answers free-form questions in **English or Hindi**, grounded in today's data. |

Safety rules come first whatever the AQI: a coal or wood *angithi* in a closed room triggers a carbon monoxide warning at the top of the plan.

## How it works

```mermaid
flowchart LR
  U[Family picks a place<br/>and describes the household] --> A[/api/air/]
  U --> P[/api/assistant/]
  A --> OM[(Open-Meteo<br/>CAMS air quality)]
  P --> OM
  P --> E[Deterministic engine<br/>src/domain]
  E -->|facts + action list| G[Gemini<br/>structured JSON]
  G --> V{Grounding check:<br/>every number must<br/>come from the engine}
  V -->|passes| R[Plan + brief + answer]
  V -->|fails| F[Drop that text,<br/>keep the engine's plan]
  E -->|no key or error| R
```

1. **Live data.** `src/lib/openmeteo.ts` fetches hourly PM2.5 and PM10 (past 24 hours plus the next 48) from the Copernicus Atmosphere Monitoring Service forecast via Open-Meteo. No key is needed. Responses are cached for 15 minutes per ~1 km cell and time out after 8 seconds.
2. **Deterministic engine** (`src/domain`, pure TypeScript, fully unit tested):
   - `aqi.ts` computes CPCB sub-indices from 24-hour means and takes the highest, as CPCB does. It needs 16 of the last 24 hours, otherwise it falls back to the current hour and says so.
   - `air.ts` finds the cleanest and dirtiest two-hour windows between 6 AM and 9 PM.
   - `emissions.ts` computes commute CO2 and ranks swaps; `recommendedCadr` sizes purifiers.
   - `plan.ts` turns air + household into prioritised actions, each with a *why* and an *impact*, plus a list of plain-text **facts**.
3. **Gemini, kept honest** (`src/lib/gemini.ts`). Gemini gets only the facts, the household and the action list, and must reply in a JSON schema: a summary, three action ids with reasons, and an answer. `src/domain/grounding.ts` then checks every number in Gemini's text, including Devanagari digits in Hindi, against the numbers the engine produced. Anything unverifiable is removed and the page says so. Unknown action ids are dropped. The family's question is passed as data, not instructions.
4. **Honest fallbacks.** Without `GEMINI_API_KEY`, if Gemini fails, or under rate limiting, the full rule-based plan still appears with a note explaining why there is no AI brief. The app runs with no environment variables at all.

Models: `gemini-3.5-flash-lite`, then `gemini-2.5-flash-lite`, then `gemini-3.8-flash` (override the first with `GEMINI_MODEL`). If every model is busy (429 or 503), Saans waits briefly and tries once more, all within the request time limit.

## Where the numbers come from

| Number | Source |
| --- | --- |
| Hourly PM2.5, PM10, NO2 | [CAMS global forecast via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) (CC BY 4.0). Model estimates, not CPCB station readings; the app links to [CPCB's AQI India](https://airquality.cpcb.gov.in/AQI_India/) for official readings. |
| AQI bands and breakpoints | CPCB National Air Quality Index (2014), 24-hour PM2.5 and PM10 breakpoints. The open-ended Severe band is mapped up to 380 / 510 µg/m³ and capped at 500. |
| Commute CO2 | [India GHG Program, India Specific Road Transport Emission Factors (2015)](https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf), page 11: scooter < 110 cc 0.0334, CNG auto 0.10768, petrol hatchback < 1000 cc 0.117, petrol compact SUV 0.153 kg CO2/km, city bus 0.015161 kg CO2/passenger-km. Metro has no figure in that source, so Saans shows "no sourced figure" rather than guessing. |
| Purifier size | AHAM two-thirds rule: CADR (cfm) ≥ ⅔ × floor area (sq ft). |
| N95 / HEPA claims | N95 certification (≥ 95% of airborne particles); HEPA (≥ 99.97% at the most penetrating particle size). |

## Quality

- **Tests:** 68 unit tests (AQI breakpoints, windows, emissions, plan rules, grounding guard, API routes, rate limiting) and 8 Playwright end-to-end tests on desktop and phone, including an **axe-core WCAG 2.1 AA** scan with zero violations.
- **Accessibility:** semantic landmarks and headings, labelled form controls, keyboard-reachable everything, a skip link, focus moved to the plan when it appears, live regions for loading and errors, the forecast chart has a text alternative plus a data table, band colours never carry text, 44 px touch targets, light and dark themes, reduced-motion support.
- **Security:** the Gemini key is read only on the server (`import "server-only"`); all input is validated with zod (coordinates, household, 300-character question); per-client rate limits with a tighter limit on Gemini calls; security headers (nosniff, frame-deny, referrer policy, HSTS, permissions policy limiting geolocation to this site); no personal data leaves the browser except coordinates and the household form, which is stored only in localStorage.
- **Efficiency:** one static page plus three small route handlers; air data cached server-side; no images, web fonts or chart libraries.

## Run it

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

```bash
npm run lint && npm run typecheck && npm test
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e   # builds, then runs against a synthetic winter day
```

`SAANS_FIXTURE=1` replaces live data with a synthetic, clearly labelled winter day so tests are repeatable.

## Deploy

Import the repository into Vercel (or any Node host), add `GEMINI_API_KEY` as a server-side environment variable, and deploy. Nothing else is required.

## Project layout

```
src/domain/      pure logic: aqi, air windows, emissions, profile schema, plan rules, grounding guard
src/lib/         server-side: Open-Meteo client, Gemini client, rate limit, fixtures, shared types
src/app/api/     /api/places, /api/air, /api/assistant
src/components/  PlacePicker, AirCard (with forecast), ProfileForm, PlanView, Assistant
tests/unit/      Jest
tests/e2e/       Playwright + axe
```

## Limitations

- Air data is a global model forecast at roughly 40 km resolution, so it can miss very local hotspots; it is an estimate, not a CPCB reading.
- The AQI estimate uses PM2.5 and PM10 only; the official index can include up to eight pollutants.
- Hourly bars are coloured with 24-hour breakpoints, as a guide rather than an official hourly index.
- Rate limits are per server instance.
- Saans gives general guidance, not medical advice.

## How it was built

Built with an AI coding assistant (Claude Code) through intent-driven prompting. Data, sources and every rule are documented above so they can be checked.

## Licence

MIT, see [LICENSE](LICENSE).

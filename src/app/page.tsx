import { Assistant } from "@/components/Assistant";

export default function Home() {
  return (
    <>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
          <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8 shrink-0">
            <circle cx="16" cy="16" r="15" fill="var(--accent)" />
            <path
              d="M8 13c3-2 6 2 9 0s5-2 7 0M8 18c3-2 6 2 9 0s5-2 7 0M10 23c2-1.4 4 1.4 6 0s4-1.4 6 0"
              stroke="var(--accent-ink)"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <div>
            <p className="text-lg font-semibold leading-tight">Saans</p>
            <p className="text-sm text-muted">Smog-season air coach for Indian families</p>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8">
        <section aria-labelledby="intro" className="mb-8 max-w-3xl">
          <h1 id="intro" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Breathe smarter through the smog
          </h1>
          <p className="mt-3 text-lg text-muted">
            Live air quality for your city, the cleanest hours of the day, and a plan for your household:
            when to go out, how to keep indoor air clean, and how much each low-emission choice saves.
          </p>
        </section>

        <Assistant />

        <section aria-labelledby="how" className="mt-16 grid gap-6 border-t border-line pt-10 md:grid-cols-3">
          <h2 id="how" className="text-xl font-semibold md:col-span-3">
            How Saans works
          </h2>
          <div>
            <h3 className="font-semibold">1. Live data</h3>
            <p className="mt-1 text-muted">
              Hourly PM2.5 and PM10 for your exact location from the Copernicus (CAMS) forecast, via Open-Meteo.
              Saans turns the last 24 hours into an estimate on India&apos;s CPCB AQI scale.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">2. Rules you can check</h3>
            <p className="mt-1 text-muted">
              A transparent engine finds the cleanest and dirtiest hours, picks actions for your household and
              works out commute CO2 from India-specific emission factors. Every number comes from here.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">3. Gemini, kept honest</h3>
            <p className="mt-1 text-muted">
              Google Gemini writes your brief, ranks what matters most for your family and answers questions in
              English or Hindi. Any sentence with a number the engine did not produce is removed.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-sm text-muted">
          <p>
            Saans gives general guidance, not medical advice. Readings are model estimates, not CPCB station data;
            check{" "}
            <a className="underline" href="https://airquality.cpcb.gov.in/AQI_India/" rel="noopener noreferrer" target="_blank">
              CPCB&apos;s AQI India
            </a>{" "}
            for official readings.
          </p>
          <p>
            Sources: air quality from the{" "}
            <a className="underline" href="https://open-meteo.com/en/docs/air-quality-api" rel="noopener noreferrer" target="_blank">
              CAMS forecast via Open-Meteo
            </a>{" "}
            (CC BY 4.0); AQI bands from CPCB&apos;s National Air Quality Index (2014); CO2 factors from the{" "}
            <a
              className="underline"
              href="https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf"
              rel="noopener noreferrer"
              target="_blank"
            >
              India GHG Program road transport factors (2015)
            </a>
            ; purifier sizing from AHAM&apos;s two-thirds rule.
          </p>
        </div>
      </footer>
    </>
  );
}

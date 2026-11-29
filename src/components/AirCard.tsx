import { bandForPm25 } from "@/domain/aqi";
import { formatHour, formatWindow, type AirSummary } from "@/domain/air";

const r1 = (n: number | null) => (n === null ? "–" : (Math.round(n * 10) / 10).toString());

export function BandSwatch({ level, className = "" }: { level: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block rounded-full ${className}`}
      style={{ background: `var(--band-${level})` }}
    />
  );
}

export function AirCard({ air, placeName, attribution }: { air: AirSummary; placeName: string; attribution: string }) {
  const band = air.index?.band ?? (air.current.pm25 !== null ? bandForPm25(air.current.pm25) : null);

  return (
    <section aria-labelledby="air-heading" className="rounded-2xl border border-line bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="air-heading" className="text-xl font-semibold">
            Air in {placeName} now
          </h2>
          <p className="mt-1 text-sm text-muted">Updated for {formatHour(air.current.time)} local time</p>
        </div>
        {band && (
          <p className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm font-medium">
            <BandSwatch level={band.level} className="h-3 w-3" />
            {band.label}
          </p>
        )}
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-4">
          <div
            className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-[10px] bg-bg"
            style={{ borderColor: band ? `var(--band-${band.level})` : "var(--line)" }}
          >
            <span className="text-3xl font-bold tabular-nums">{air.index ? air.index.value : "–"}</span>
            <span className="text-xs text-muted">AQI est.</span>
          </div>
          <div className="max-w-56 text-sm">
            <p className="font-medium">{band?.health ?? "Not enough data for a 24-hour estimate."}</p>
            <p className="mt-1 text-muted">
              {air.index
                ? `CPCB scale, estimated from modelled ${air.index.dominant} over the last ${air.hoursInMean} hours.`
                : `Only ${air.hoursInMean} of the last 24 hours have data, so the band uses this hour's PM2.5.`}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["PM2.5 now", r1(air.current.pm25), "µg/m³"],
            ["PM2.5, 24 h", r1(air.pm25Mean24h), "µg/m³"],
            ["PM10, 24 h", r1(air.pm10Mean24h), "µg/m³"],
            ["NO₂ now", r1(air.current.no2), "µg/m³"],
          ].map(([label, value, unit]) => (
            <div key={label} className="rounded-xl bg-bg p-3">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {value} <span className="text-xs font-normal text-muted">{unit}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <Forecast air={air} />

      <p className="mt-4 text-xs text-muted">{attribution}. Model estimates, not CPCB station readings.</p>
    </section>
  );
}

function Forecast({ air }: { air: AirSummary }) {
  const hours = air.next24h.filter((h) => h.pm25 !== null);
  if (hours.length === 0) return null;
  const max = Math.max(...hours.map((h) => h.pm25 as number), 60);
  const best = air.bestWindow;
  const worst = air.worstWindow;
  const inWindow = (t: string, w: typeof best) => Boolean(w && t >= w.start && t < w.end);
  const label =
    `PM2.5 over the next ${hours.length} hours.` +
    (best ? ` Cleanest: ${formatWindow(best)}, about ${r1(best.meanPm25)}.` : "") +
    (worst ? ` Dirtiest: ${formatWindow(worst)}, about ${r1(worst.meanPm25)}.` : "");

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">Next 24 hours</h3>
        <p className="text-sm text-muted">
          {best && (
            <span className="mr-3">
              <span className="font-medium text-accent">Cleanest:</span> {formatWindow(best)}
            </span>
          )}
          {worst && (
            <span>
              <span className="font-medium text-warn-ink">Worst:</span> {formatWindow(worst)}
            </span>
          )}
        </p>
      </div>
      <div role="img" aria-label={label} className="mt-3">
        <div className="flex h-32 items-end gap-[3px]">
          {hours.map((h) => {
            const isBest = inWindow(h.time, best);
            return (
              <div key={h.time} className="flex h-full flex-1 flex-col justify-end">
                <div
                  className={`w-full rounded-t-sm ${isBest ? "ring-2 ring-accent ring-offset-1 ring-offset-card" : ""}`}
                  style={{
                    height: `${Math.max(4, ((h.pm25 as number) / max) * 100)}%`,
                    background: `var(--band-${h.bandLevel ?? 2})`,
                    opacity: inWindow(h.time, worst) ? 1 : 0.85,
                  }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1 flex gap-[3px] text-[10px] text-muted" aria-hidden="true">
          {hours.map((h, i) => (
            <span key={h.time} className="flex-1 text-center">
              {i % 4 === 0 ? formatHour(h.time).replace(" ", "") : ""}
            </span>
          ))}
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted">Show the hourly numbers</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Hourly PM2.5 table, scrolls">

          <table className="w-full text-left">
            <caption className="sr-only">Hourly PM2.5 forecast</caption>
            <thead className="sticky top-0 bg-card">
              <tr>
                <th scope="col" className="px-3 py-2">Hour</th>
                <th scope="col" className="px-3 py-2">PM2.5 (µg/m³)</th>
                <th scope="col" className="px-3 py-2">Band</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.time} className="border-t border-line">
                  <td className="px-3 py-1.5">{formatHour(h.time)}</td>
                  <td className="px-3 py-1.5 tabular-nums">{r1(h.pm25)}</td>
                  <td className="px-3 py-1.5">{bandForPm25(h.pm25 as number).label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

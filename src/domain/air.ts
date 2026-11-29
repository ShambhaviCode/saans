import { bandForPm25, estimateIndex, type IndexEstimate } from "./aqi";

/** One hour of modelled air quality, in the location's local time ("2026-11-29T07:00"). */
export interface HourSample {
  time: string;
  pm25: number | null;
  pm10: number | null;
}

export interface CurrentReading {
  time: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  co: number | null;
}

export interface AirInput {
  /** Hourly series that includes at least the past 24 hours and the next 24. */
  hourly: HourSample[];
  current: CurrentReading;
}

export interface Window {
  start: string;
  end: string;
  meanPm25: number;
  bandLabel: string;
}

export interface AirSummary {
  index: IndexEstimate | null;
  /** How many of the past 24 hours had data. CPCB needs at least 16 for a valid index. */
  hoursInMean: number;
  pm25Mean24h: number | null;
  pm10Mean24h: number | null;
  current: CurrentReading;
  /** Next 24 hours, from the current hour. */
  next24h: (HourSample & { bandLevel: number | null })[];
  bestWindow: Window | null;
  worstWindow: Window | null;
}

export const MIN_HOURS_FOR_INDEX = 16;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const isNum = (x: number | null): x is number => typeof x === "number" && Number.isFinite(x);
const round1 = (x: number) => Math.round(x * 10) / 10;

/** "2026-11-29T07:00" → "2026-11-29T07:00" with hours added, without touching time zones. */
export function addHours(localIso: string, hours: number): string {
  const d = new Date(`${localIso}:00Z`);
  d.setUTCHours(d.getUTCHours() + hours);
  return d.toISOString().slice(0, 16);
}

export function hourOf(localIso: string): number {
  return Number(localIso.slice(11, 13));
}

/**
 * Cleanest and dirtiest stretches of `length` hours in the next 24 hours, limited to
 * waking hours (06:00 to 21:00 start times) so the advice is something a family can use.
 */
export function findWindows(next24h: HourSample[], length = 2, firstHour = 6, lastStartHour = 20) {
  let best: Window | null = null;
  let worst: Window | null = null;
  for (let i = 0; i + length <= next24h.length; i++) {
    const slice = next24h.slice(i, i + length);
    const startHour = hourOf(slice[0].time);
    if (startHour < firstHour || startHour > lastStartHour) continue;
    const values = slice.map((s) => s.pm25);
    if (!values.every(isNum)) continue;
    const m = round1(mean(values as number[]));
    const w: Window = {
      start: slice[0].time,
      end: addHours(slice[slice.length - 1].time, 1),
      meanPm25: m,
      bandLabel: bandForPm25(m).label,
    };
    if (!best || m < best.meanPm25) best = w;
    if (!worst || m > worst.meanPm25) worst = w;
  }
  return { best, worst };
}

export function summarise(input: AirInput): AirSummary {
  const { hourly, current } = input;
  const currentHour = current.time.slice(0, 13) + ":00";
  const idx = hourly.findIndex((h) => h.time >= currentHour);
  const nowIdx = idx === -1 ? hourly.length : idx;

  // The 24 hours ending with the current hour.
  const past = hourly.slice(Math.max(0, nowIdx - 23), nowIdx + 1);
  const pm25 = past.map((h) => h.pm25).filter(isNum);
  const pm10 = past.map((h) => h.pm10).filter(isNum);
  const hoursInMean = Math.min(pm25.length, pm10.length);

  const pm25Mean24h = pm25.length ? round1(mean(pm25)) : null;
  const pm10Mean24h = pm10.length ? round1(mean(pm10)) : null;
  const index =
    hoursInMean >= MIN_HOURS_FOR_INDEX && pm25Mean24h !== null && pm10Mean24h !== null
      ? estimateIndex(pm25Mean24h, pm10Mean24h)
      : null;

  const next24h = hourly.slice(nowIdx, nowIdx + 24).map((h) => ({
    ...h,
    bandLevel: isNum(h.pm25) ? bandForPm25(h.pm25).level : null,
  }));
  const { best, worst } = findWindows(next24h);

  return {
    index,
    hoursInMean,
    pm25Mean24h,
    pm10Mean24h,
    current,
    next24h,
    bestWindow: best,
    worstWindow: worst && best && worst.meanPm25 > best.meanPm25 ? worst : null,
  };
}

/** "2026-11-29T07:00" → "7 AM" */
export function formatHour(localIso: string): string {
  const h = hourOf(localIso);
  const suffix = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

export function formatWindow(w: Window): string {
  return `${formatHour(w.start)} to ${formatHour(w.end)}`;
}

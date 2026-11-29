/**
 * India's National Air Quality Index (NAQI), Central Pollution Control Board, 2014.
 * 24-hour breakpoints for PM2.5 and PM10 in µg/m³, reproduced in
 * https://ies.gov.in/arthapedia/concept/national-air-quality-index
 *
 * The official index uses station measurements of up to eight pollutants. Saans only
 * has modelled PM2.5 and PM10, so it reports an *estimate* from those two and says so.
 */

export type BandId = "good" | "satisfactory" | "moderate" | "poor" | "very_poor" | "severe";

export interface Band {
  id: BandId;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  aqiLow: number;
  aqiHigh: number;
  /** What CPCB says the band means for health, paraphrased. */
  health: string;
}

export const BANDS: readonly Band[] = [
  { id: "good", level: 0, label: "Good", aqiLow: 0, aqiHigh: 50, health: "Minimal impact." },
  {
    id: "satisfactory",
    level: 1,
    label: "Satisfactory",
    aqiLow: 51,
    aqiHigh: 100,
    health: "Minor breathing discomfort for sensitive people.",
  },
  {
    id: "moderate",
    level: 2,
    label: "Moderately polluted",
    aqiLow: 101,
    aqiHigh: 200,
    health: "Breathing discomfort for people with asthma, lung or heart disease, children and older adults.",
  },
  {
    id: "poor",
    level: 3,
    label: "Poor",
    aqiLow: 201,
    aqiHigh: 300,
    health: "Breathing discomfort for most people on prolonged exposure.",
  },
  {
    id: "very_poor",
    level: 4,
    label: "Very poor",
    aqiLow: 301,
    aqiHigh: 400,
    health: "Respiratory illness on prolonged exposure.",
  },
  {
    id: "severe",
    level: 5,
    label: "Severe",
    aqiLow: 401,
    aqiHigh: 500,
    health: "Affects healthy people and seriously affects people with existing illness.",
  },
] as const;

/** [concentration low, concentration high] for each band, in band order. */
type Breakpoints = readonly (readonly [number, number])[];

/**
 * The Severe band is open-ended in the CPCB table ("250+" and "430+"). To place a value
 * inside 401-500 we use a top of 380 (PM2.5) and 510 (PM10), the same width as common
 * open-source implementations, and cap the index at 500, which CPCB describes as the
 * design limit of the scale.
 */
export const PM25_BREAKPOINTS: Breakpoints = [
  [0, 30],
  [31, 60],
  [61, 90],
  [91, 120],
  [121, 250],
  [251, 380],
];

export const PM10_BREAKPOINTS: Breakpoints = [
  [0, 50],
  [51, 100],
  [101, 250],
  [251, 350],
  [351, 430],
  [431, 510],
];

function subIndex(concentration: number, breakpoints: Breakpoints): number {
  if (!Number.isFinite(concentration) || concentration < 0) {
    throw new RangeError("Concentration must be a non-negative number");
  }
  // CPCB reports whole µg/m³; rounding first keeps values like 30.4 out of the gaps.
  const c = Math.round(concentration);
  for (let i = 0; i < breakpoints.length; i++) {
    const [lo, hi] = breakpoints[i];
    if (c <= hi) {
      const band = BANDS[i];
      const value = ((band.aqiHigh - band.aqiLow) / (hi - lo)) * (Math.max(c, lo) - lo) + band.aqiLow;
      return Math.round(value);
    }
  }
  return 500;
}

export const pm25SubIndex = (c: number) => Math.min(500, subIndex(c, PM25_BREAKPOINTS));
export const pm10SubIndex = (c: number) => Math.min(500, subIndex(c, PM10_BREAKPOINTS));

export function bandForIndex(index: number): Band {
  const clamped = Math.max(0, Math.min(500, Math.round(index)));
  return BANDS.find((b) => clamped <= b.aqiHigh) ?? BANDS[BANDS.length - 1];
}

/** Band for a single PM2.5 concentration, used to colour hourly forecasts. */
export function bandForPm25(c: number): Band {
  return bandForIndex(pm25SubIndex(c));
}

export interface IndexEstimate {
  value: number;
  band: Band;
  /** Which pollutant set the index (the highest sub-index wins). */
  dominant: "PM2.5" | "PM10";
  pm25SubIndex: number;
  pm10SubIndex: number;
}

export function estimateIndex(pm25Mean24h: number, pm10Mean24h: number): IndexEstimate {
  const s25 = pm25SubIndex(pm25Mean24h);
  const s10 = pm10SubIndex(pm10Mean24h);
  const value = Math.max(s25, s10);
  return {
    value,
    band: bandForIndex(value),
    dominant: s25 >= s10 ? "PM2.5" : "PM10",
    pm25SubIndex: s25,
    pm10SubIndex: s10,
  };
}

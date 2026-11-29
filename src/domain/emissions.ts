/**
 * Tailpipe CO2 for urban trips in India.
 *
 * Source: India GHG Program (WRI India, CII, TERI), "India Specific Road Transport
 * Emission Factors", Version 1.0, 2015, page 11 (values without the uplift factor).
 * https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf
 *
 * Vehicle factors are per vehicle-km; the bus factor is per passenger-km. Metro is not
 * covered by that paper, so Saans does not put a number on it.
 */

export type CommuteMode =
  | "walk_cycle"
  | "bus"
  | "metro"
  | "two_wheeler"
  | "auto_cng"
  | "car_small"
  | "car_suv"
  | "work_from_home";

export interface ModeInfo {
  id: CommuteMode;
  label: string;
  /** Grams of CO2 per km for one traveller, or null when no sourced figure exists. */
  gramsPerKm: number | null;
  basis: string;
  /** Whether the traveller breathes road air directly (open vehicle or on foot). */
  openToRoadAir: boolean;
}

export const MODES: Record<CommuteMode, ModeInfo> = {
  walk_cycle: { id: "walk_cycle", label: "Walk or cycle", gramsPerKm: 0, basis: "No tailpipe", openToRoadAir: true },
  bus: { id: "bus", label: "City bus", gramsPerKm: 15.161, basis: "0.015161 kg CO2 per passenger-km", openToRoadAir: false },
  metro: { id: "metro", label: "Metro", gramsPerKm: null, basis: "Not covered by the source; electric, no tailpipe", openToRoadAir: false },
  two_wheeler: { id: "two_wheeler", label: "Scooter or motorbike", gramsPerKm: 33.4, basis: "Scooter under 110 cc, 0.0334 kg CO2/km", openToRoadAir: true },
  auto_cng: { id: "auto_cng", label: "Auto-rickshaw (CNG)", gramsPerKm: 107.68, basis: "CNG three-wheeler, 0.10768 kg CO2/km per vehicle", openToRoadAir: true },
  car_small: { id: "car_small", label: "Small petrol car", gramsPerKm: 117, basis: "Petrol hatchback under 1000 cc, 0.117 kg CO2/km", openToRoadAir: false },
  car_suv: { id: "car_suv", label: "Petrol SUV", gramsPerKm: 153, basis: "Petrol compact SUV under 1600 cc, 0.153 kg CO2/km", openToRoadAir: false },
  work_from_home: { id: "work_from_home", label: "Work or study from home", gramsPerKm: 0, basis: "No trip", openToRoadAir: false },
};

export interface Commute {
  mode: CommuteMode;
  /** One-way distance in km. */
  oneWayKm: number;
  daysPerWeek: number;
  /** People sharing the vehicle (cars and autos only). */
  sharedBy?: number;
}

const SHAREABLE: CommuteMode[] = ["car_small", "car_suv", "auto_cng"];

/** Grams of CO2 per week for one person. Null when the mode has no sourced factor. */
export function weeklyGrams(c: Commute): number | null {
  const info = MODES[c.mode];
  if (info.gramsPerKm === null) return null;
  const km = c.mode === "work_from_home" ? 0 : c.oneWayKm * 2 * c.daysPerWeek;
  const share = SHAREABLE.includes(c.mode) ? Math.max(1, Math.floor(c.sharedBy ?? 1)) : 1;
  return Math.round((km * info.gramsPerKm) / share);
}

export interface Swap {
  to: CommuteMode;
  label: string;
  /** Grams saved per week; null when the alternative has no sourced figure. */
  gramsSavedPerWeek: number | null;
  /** Kilograms saved over four weeks, one decimal. */
  kgSavedPer4Weeks: number | null;
  exposure: "lower" | "similar" | "higher";
  note: string;
}

/**
 * Practical lower-emission alternatives to the current commute, best first.
 * Walking or cycling is only offered for trips of 5 km or less.
 */
export function suggestSwaps(c: Commute): Swap[] {
  const current = weeklyGrams(c);
  const from = MODES[c.mode];
  const candidates: { to: CommuteMode; sharedBy?: number; label?: string; note: string }[] = [];

  if (c.mode !== "metro" && c.mode !== "walk_cycle" && c.mode !== "work_from_home") {
    candidates.push({ to: "metro", note: "Enclosed and away from road exhaust where the line is underground or elevated." });
  }
  if (!["bus", "metro", "walk_cycle", "work_from_home"].includes(c.mode)) {
    candidates.push({ to: "bus", note: "Shares one engine between many riders." });
  }
  if ((c.mode === "car_small" || c.mode === "car_suv") && (c.sharedBy ?? 1) < 3) {
    candidates.push({ to: c.mode, sharedBy: 3, label: "Carpool with two others", note: "Same car, a third of the CO2 each." });
  }
  if (c.oneWayKm <= 5 && c.mode !== "walk_cycle" && c.mode !== "work_from_home") {
    candidates.push({ to: "walk_cycle", note: "Zero tailpipe CO2, but you breathe road air: go in the cleanest hours and wear an N95 on poor days." });
  }
  if (c.mode !== "work_from_home") {
    candidates.push({ to: "work_from_home", note: "On the worst days, a trip not taken is the cleanest one." });
  }

  const toExposure = (to: CommuteMode): Swap["exposure"] => {
    const t = MODES[to];
    if (to === "work_from_home") return "lower";
    if (t.openToRoadAir === from.openToRoadAir) return "similar";
    return t.openToRoadAir ? "higher" : "lower";
  };

  return candidates
    .map((cand) => {
      const after = weeklyGrams({ ...c, mode: cand.to, sharedBy: cand.sharedBy ?? (cand.to === c.mode ? c.sharedBy : 1) });
      const saved = current === null || after === null ? null : Math.max(0, current - after);
      return {
        to: cand.to,
        label: cand.label ?? MODES[cand.to].label,
        gramsSavedPerWeek: saved,
        kgSavedPer4Weeks: saved === null ? null : Math.round((saved * 4) / 100) / 10,
        exposure: toExposure(cand.to),
        note: cand.note,
      } satisfies Swap;
    })
    .filter((s) => s.gramsSavedPerWeek === null || s.gramsSavedPerWeek > 0)
    .sort((a, b) => (b.gramsSavedPerWeek ?? -1) - (a.gramsSavedPerWeek ?? -1));
}

/** Purifier sizing: AHAM's two-thirds rule (CADR in cfm ≥ 2/3 of floor area in sq ft, 8 ft ceiling). */
export function recommendedCadr(roomAreaSqM: number) {
  const sqft = roomAreaSqM * 10.7639;
  const cfm = Math.ceil((sqft * 2) / 3);
  // 1 cfm = 1.699 m³/h
  return { cfm, m3PerHour: Math.ceil(cfm * 1.699) };
}

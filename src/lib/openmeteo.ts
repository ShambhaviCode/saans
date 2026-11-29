import "server-only";
import type { AirInput, HourSample } from "@/domain/air";
import { fixtureAir, fixturePlaces } from "./fixtures";

/**
 * Live air quality from the Copernicus Atmosphere Monitoring Service (CAMS) global
 * forecast, served by Open-Meteo (free, no key, CC BY 4.0 attribution required).
 * https://open-meteo.com/en/docs/air-quality-api
 */

const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const TTL_MS = 15 * 60 * 1000;
const TIMEOUT_MS = 8000;

/** SAANS_FIXTURE=1 swaps the network for fixed data so tests are repeatable. */
const fixtureMode = () => process.env.SAANS_FIXTURE === "1";

export class UpstreamError extends Error {}

type CacheEntry = { at: number; value: AirInput & { timezone: string } };
const cache = new Map<string, CacheEntry>();

interface OpenMeteoAir {
  timezone?: string;
  current?: Record<string, number | string | null>;
  hourly?: { time: string[]; pm2_5?: (number | null)[]; pm10?: (number | null)[] };
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function parseAir(json: OpenMeteoAir): AirInput & { timezone: string } {
  const h = json.hourly;
  const c = json.current;
  if (!h?.time?.length || !c || typeof c.time !== "string") {
    throw new UpstreamError("Air quality response was missing hourly or current data");
  }
  const hourly: HourSample[] = h.time.map((time, i) => ({
    time,
    pm25: num(h.pm2_5?.[i]),
    pm10: num(h.pm10?.[i]),
  }));
  return {
    timezone: json.timezone ?? "GMT",
    hourly,
    current: {
      time: c.time,
      pm25: num(c.pm2_5),
      pm10: num(c.pm10),
      no2: num(c.nitrogen_dioxide),
      o3: num(c.ozone),
      co: num(c.carbon_monoxide),
    },
  };
}

export async function getAir(lat: number, lon: number): Promise<AirInput & { timezone: string }> {
  if (fixtureMode()) return fixtureAir();

  // About 1 km of rounding: the model grid is coarser than that, and it keeps the cache useful.
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: "pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide",
    hourly: "pm2_5,pm10",
    past_days: "1",
    forecast_days: "2",
    timezone: "auto",
  });
  let res: Response;
  try {
    res = await fetch(`${AIR_URL}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch {
    throw new UpstreamError("Could not reach the air quality service");
  }
  if (!res.ok) throw new UpstreamError(`Air quality service returned ${res.status}`);
  const value = parseAir((await res.json()) as OpenMeteoAir);
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), value });
  return value;
}

export interface Place {
  id: number;
  name: string;
  region: string | null;
  country: string;
  lat: number;
  lon: number;
}

export async function searchPlaces(query: string): Promise<Place[]> {
  if (fixtureMode()) {
    const q = query.toLowerCase();
    return fixturePlaces.filter((p) => p.name.toLowerCase().startsWith(q));
  }
  const params = new URLSearchParams({ name: query, count: "6", language: "en", format: "json", countryCode: "IN" });
  let res: Response;
  try {
    res = await fetch(`${GEO_URL}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch {
    throw new UpstreamError("Could not reach the place search service");
  }
  if (!res.ok) throw new UpstreamError(`Place search returned ${res.status}`);
  const json = (await res.json()) as {
    results?: { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number }[];
  };
  return (json.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    region: r.admin1 ?? null,
    country: r.country ?? "India",
    lat: r.latitude,
    lon: r.longitude,
  }));
}

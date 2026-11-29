import { summarise } from "@/domain/air";
import { getAir, UpstreamError } from "@/lib/openmeteo";
import { allow, clientKey } from "@/lib/rate-limit";
import { ATTRIBUTION, coordsSchema, json, problem } from "@/lib/http";

export async function GET(request: Request) {
  if (!allow(`air:${clientKey(request.headers)}`, 40)) return problem(429, "Too many requests. Try again in a minute.");
  const sp = new URL(request.url).searchParams;
  const lat = sp.get("lat");
  const lon = sp.get("lon");
  const parsed = coordsSchema.safeParse({ lat, lon });
  if (!lat || !lon || !parsed.success) return problem(400, "Latitude and longitude are required.");
  try {
    const raw = await getAir(parsed.data.lat, parsed.data.lon);
    return json({ air: summarise(raw), timezone: raw.timezone, attribution: ATTRIBUTION });
  } catch (err) {
    if (err instanceof UpstreamError) return problem(502, "Air quality data is unavailable right now. Please try again shortly.");
    throw err;
  }
}

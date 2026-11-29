import "server-only";
import { z } from "zod";

export const coordsSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

export const ATTRIBUTION = "Air quality: Copernicus Atmosphere Monitoring Service forecast via Open-Meteo.com (CC BY 4.0)";

export function json(data: unknown, init: number | ResponseInit = 200) {
  const base = typeof init === "number" ? { status: init } : init;
  return Response.json(data, {
    ...base,
    headers: { "Cache-Control": "no-store", ...(base.headers ?? {}) },
  });
}

export function problem(status: number, message: string) {
  return json({ error: message }, status);
}

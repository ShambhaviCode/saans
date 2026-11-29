import { z } from "zod";
import { searchPlaces, UpstreamError } from "@/lib/openmeteo";
import { allow, clientKey } from "@/lib/rate-limit";
import { json, problem } from "@/lib/http";

const query = z.string().trim().min(2).max(60);

export async function GET(request: Request) {
  if (!allow(`places:${clientKey(request.headers)}`, 40)) return problem(429, "Too many searches. Try again in a minute.");
  const parsed = query.safeParse(new URL(request.url).searchParams.get("q") ?? "");
  if (!parsed.success) return problem(400, "Type at least two letters of a city or town.");
  try {
    return json({ places: await searchPlaces(parsed.data) });
  } catch (err) {
    if (err instanceof UpstreamError) return problem(502, "Place search is unavailable right now.");
    throw err;
  }
}

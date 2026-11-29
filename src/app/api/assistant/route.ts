import { z } from "zod";
import { summarise } from "@/domain/air";
import { buildPlan } from "@/domain/plan";
import { profileSchema } from "@/domain/profile";
import { geminiConfigured, writeBrief, type AiBrief } from "@/lib/gemini";
import { getAir, UpstreamError } from "@/lib/openmeteo";
import { allow, clientKey } from "@/lib/rate-limit";
import { ATTRIBUTION, coordsSchema, json, problem } from "@/lib/http";

export const maxDuration = 45;

const bodySchema = coordsSchema.extend({
  placeName: z.string().trim().min(1).max(80),
  profile: profileSchema,
  question: z.string().trim().max(300).optional(),
  language: z.enum(["en", "hi"]).default("en"),
});

export type AiStatus = "ok" | "not_configured" | "unavailable" | "rate_limited";

export async function POST(request: Request) {
  const key = clientKey(request.headers);
  if (!allow(`assistant:${key}`, 20)) return problem(429, "Too many requests. Try again in a minute.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return problem(400, "Request body must be JSON.");
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return problem(400, "Some answers in the form are missing or out of range.");
  const { lat, lon, placeName, profile, question, language } = parsed.data;

  let air;
  try {
    air = summarise(await getAir(lat, lon));
  } catch (err) {
    if (err instanceof UpstreamError) return problem(502, "Air quality data is unavailable right now. Please try again shortly.");
    throw err;
  }

  // Numbers and rules come from the engine; nothing below depends on the model.
  const plan = buildPlan(air, profile, placeName);

  let ai: AiBrief | null = null;
  let aiStatus: AiStatus = "not_configured";
  if (geminiConfigured()) {
    // Paid calls get a tighter limit than the free, deterministic plan.
    if (!allow(`gemini:${key}`, 6)) {
      aiStatus = "rate_limited";
    } else {
      try {
        ai = await writeBrief({ plan, profile, placeName, question, language });
        aiStatus = "ok";
      } catch (err) {
        console.error("Gemini brief failed:", err instanceof Error ? err.message : err);
        aiStatus = "unavailable";
      }
    }
  }

  return json({ air, plan, ai, aiStatus, attribution: ATTRIBUTION });
}

import type { AirSummary } from "@/domain/air";
import type { Plan } from "@/domain/plan";

/** Shapes returned by the API routes, shared with the client. Types only. */

export interface PlaceResult {
  id: number;
  name: string;
  region: string | null;
  country: string;
  lat: number;
  lon: number;
}

export interface AirResponse {
  air: AirSummary;
  timezone: string;
  attribution: string;
}

export interface AiBriefResponse {
  summary: string;
  priorities: { id: string; reason: string }[];
  answer: string;
  model: string;
  language: "en" | "hi";
  removed: ("summary" | "answer" | "priority")[];
}

export type AiStatus = "ok" | "not_configured" | "unavailable" | "rate_limited";

export interface AssistantResponse {
  air: AirSummary;
  plan: Plan;
  ai: AiBriefResponse | null;
  aiStatus: AiStatus;
  attribution: string;
}

/**
 * Guard for AI-written text: every number it states must already exist in the facts
 * the engine computed. Models are good at tone and bad at arithmetic, so Saans lets
 * Gemini explain and prioritise but never invent a figure.
 */

import type { Plan } from "./plan";

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

export function normaliseDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
}

export function extractNumbers(text: string): number[] {
  const cleaned = normaliseDigits(text).replace(/(\d),(\d{3})/g, "$1$2");
  return (cleaned.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** Small counts ("2 hours", "3 steps") are wording, not data. */
const HARMLESS_MAX = 3;

export function allowedNumbers(sources: string[]): number[] {
  return [...new Set(sources.flatMap(extractNumbers))];
}

export function isGrounded(n: number, allowed: number[]): boolean {
  if (Number.isInteger(n) && n <= HARMLESS_MAX) return true;
  // Accept the same value rounded to a whole number or to one decimal place.
  return allowed.some((a) => Math.abs(a - n) < 0.051 || Math.round(a) === n);
}

export function ungroundedNumbers(text: string, allowed: number[]): number[] {
  return extractNumbers(text).filter((n) => !isGrounded(n, allowed));
}

export interface DraftBrief {
  summary: string;
  priorities: { id: string; reason: string }[];
  answer: string;
}

export type RemovedPart = "summary" | "answer" | "priority";

/**
 * Keep only what the engine can vouch for: priorities must name real actions, and any
 * text stating a number the engine did not produce is dropped (the summary falls back
 * to the engine's own headline).
 */
export function groundBrief(draft: DraftBrief, plan: Plan): DraftBrief & { removed: RemovedPart[] } {
  const ids = new Set(plan.actions.map((a) => a.id));
  const allowed = allowedNumbers([
    ...plan.facts,
    plan.headline,
    ...plan.actions.flatMap((a) => [a.title, a.detail, a.why, a.impact]),
  ]);
  const removed: RemovedPart[] = [];

  let summary = draft.summary;
  if (ungroundedNumbers(summary, allowed).length) {
    summary = plan.headline;
    removed.push("summary");
  }
  let answer = draft.answer;
  if (answer && ungroundedNumbers(answer, allowed).length) {
    answer = "";
    removed.push("answer");
  }
  const seen = new Set<string>();
  const priorities = draft.priorities.filter((p) => {
    if (!ids.has(p.id) || seen.has(p.id)) return false;
    seen.add(p.id);
    if (ungroundedNumbers(p.reason, allowed).length) {
      removed.push("priority");
      return false;
    }
    return true;
  });

  return { summary, priorities, answer, removed };
}

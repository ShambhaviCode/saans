import "server-only";

/**
 * Sliding-window limit per client, held in memory. On serverless hosts each instance
 * keeps its own window, so this caps bursts rather than guaranteeing a global quota.
 */
const hits = new Map<string, number[]>();
const MAX_KEYS = 5000;

export function clientKey(headers: Headers): string {
  // Vercel sets x-real-ip itself; x-forwarded-for's first entry can be supplied by the client.
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
}

export function allow(key: string, limit: number, windowMs = 60_000, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) hits.delete(hits.keys().next().value as string);
  return true;
}

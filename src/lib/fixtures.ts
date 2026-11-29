import type { AirInput, HourSample } from "@/domain/air";
import type { Place } from "./openmeteo";

/**
 * Test double for the air quality service, used only when SAANS_FIXTURE=1.
 * The shape follows a typical north Indian winter day (worst at night, cleanest
 * mid-afternoon) but the numbers are synthetic and must never be shown as real data.
 */
export function fixtureAir(): AirInput & { timezone: string } {
  const hourly: HourSample[] = [];
  const start = Date.UTC(2026, 10, 28, 0, 0); // 28 Nov 2026, local time
  for (let i = 0; i < 72; i++) {
    const t = new Date(start + i * 3600_000);
    const hour = t.getUTCHours();
    const pm25 = Math.round((200 + 90 * Math.cos((2 * Math.PI * (hour - 2)) / 24)) * 10) / 10;
    hourly.push({ time: t.toISOString().slice(0, 16), pm25, pm10: Math.round(pm25 * 16) / 10 });
  }
  const now = hourly.find((h) => h.time === "2026-11-29T08:00")!;
  return {
    timezone: "Asia/Kolkata",
    hourly,
    current: { time: now.time, pm25: now.pm25, pm10: now.pm10, no2: 62.4, o3: 18.1, co: 1450 },
  };
}

export const fixturePlaces: Place[] = [
  { id: 1, name: "Delhi", region: "Delhi", country: "India", lat: 28.6519, lon: 77.2315 },
  { id: 2, name: "Lucknow", region: "Uttar Pradesh", country: "India", lat: 26.8393, lon: 80.9231 },
];

import { addHours, findWindows, formatHour, formatWindow, MIN_HOURS_FOR_INDEX, summarise, type HourSample } from "@/domain/air";
import { fixtureAir } from "@/lib/fixtures";

describe("time helpers", () => {
  it("adds hours across midnight without time-zone drift", () => {
    expect(addHours("2026-11-29T23:00", 2)).toBe("2026-11-30T01:00");
  });
  it("formats hours for people", () => {
    expect(formatHour("2026-11-29T00:00")).toBe("12 AM");
    expect(formatHour("2026-11-29T13:00")).toBe("1 PM");
    expect(formatHour("2026-11-29T12:00")).toBe("12 PM");
  });
});

describe("summarise (synthetic winter day)", () => {
  const s = summarise(fixtureAir());

  it("averages the 24 hours ending now", () => {
    expect(s.hoursInMean).toBe(24);
    expect(s.pm25Mean24h).toBeCloseTo(200, 0);
    expect(s.index?.value).toBe(362);
    expect(s.index?.band.id).toBe("very_poor");
  });

  it("looks 24 hours ahead from the current hour", () => {
    expect(s.next24h).toHaveLength(24);
    expect(s.next24h[0].time).toBe("2026-11-29T08:00");
    expect(s.next24h.every((h) => h.bandLevel !== null)).toBe(true);
  });

  it("finds the cleanest afternoon and the dirtiest morning", () => {
    expect(s.bestWindow && formatWindow(s.bestWindow)).toBe("1 PM to 3 PM");
    expect(s.bestWindow?.meanPm25).toBeLessThan(115);
    expect(s.worstWindow && formatWindow(s.worstWindow)).toBe("6 AM to 8 AM");
  });
});

describe("findWindows", () => {
  const day = (values: (number | null)[], startHour = 0): HourSample[] =>
    values.map((pm25, i) => ({ time: addHours(`2026-11-29T${String(startHour).padStart(2, "0")}:00`, i), pm25, pm10: null }));

  it("ignores night-time hours even when they are cleanest", () => {
    const values = Array.from({ length: 24 }, (_, h) => (h < 5 ? 10 : 100 + h));
    const { best } = findWindows(day(values));
    expect(best?.start).toBe("2026-11-29T06:00");
  });

  it("skips windows with missing hours", () => {
    const values = Array.from({ length: 24 }, () => 150 as number | null);
    values[14] = null;
    values[13] = 20;
    const { best } = findWindows(day(values));
    expect(best?.start).not.toBe("2026-11-29T13:00");
    expect(best?.start).not.toBe("2026-11-29T14:00");
  });

  it("returns nothing when there is no data", () => {
    expect(findWindows([])).toEqual({ best: null, worst: null });
  });
});

describe("summarise with gaps", () => {
  it("withholds the index when fewer than 16 hours have data", () => {
    const input = fixtureAir();
    input.hourly = input.hourly.map((h, i) => (i % 2 === 0 ? { ...h, pm25: null } : h));
    const s = summarise(input);
    expect(s.hoursInMean).toBeLessThan(MIN_HOURS_FOR_INDEX);
    expect(s.index).toBeNull();
  });
});

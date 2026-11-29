import { recommendedCadr, suggestSwaps, weeklyGrams } from "@/domain/emissions";

describe("weeklyGrams", () => {
  it("multiplies the India GHG Program factor by weekly distance", () => {
    // 8 km each way, 5 days: 80 km × 33.4 g/km
    expect(weeklyGrams({ mode: "two_wheeler", oneWayKm: 8, daysPerWeek: 5 })).toBe(2672);
    expect(weeklyGrams({ mode: "bus", oneWayKm: 8, daysPerWeek: 5 })).toBe(1213);
  });

  it("splits a shared car between its riders", () => {
    expect(weeklyGrams({ mode: "car_small", oneWayKm: 8, daysPerWeek: 5, sharedBy: 2 })).toBe(4680);
  });

  it("does not invent a figure for metro", () => {
    expect(weeklyGrams({ mode: "metro", oneWayKm: 8, daysPerWeek: 5 })).toBeNull();
  });

  it("is zero for walking and for staying home", () => {
    expect(weeklyGrams({ mode: "walk_cycle", oneWayKm: 3, daysPerWeek: 5 })).toBe(0);
    expect(weeklyGrams({ mode: "work_from_home", oneWayKm: 30, daysPerWeek: 5 })).toBe(0);
  });
});

describe("suggestSwaps", () => {
  it("ranks alternatives by CO2 saved and keeps unquantified ones last", () => {
    const swaps = suggestSwaps({ mode: "two_wheeler", oneWayKm: 8, daysPerWeek: 5 });
    expect(swaps.map((s) => s.to)).toEqual(["work_from_home", "bus", "metro"]);
    const bus = swaps.find((s) => s.to === "bus")!;
    expect(bus.gramsSavedPerWeek).toBe(1459);
    expect(bus.kgSavedPer4Weeks).toBe(5.8);
    expect(bus.exposure).toBe("lower");
    expect(swaps.find((s) => s.to === "metro")!.kgSavedPer4Weeks).toBeNull();
  });

  it("offers walking or cycling only for short trips, and flags the exposure", () => {
    const short = suggestSwaps({ mode: "car_small", oneWayKm: 3, daysPerWeek: 5 });
    const walk = short.find((s) => s.to === "walk_cycle");
    expect(walk?.exposure).toBe("higher");
    expect(suggestSwaps({ mode: "car_small", oneWayKm: 12, daysPerWeek: 5 }).some((s) => s.to === "walk_cycle")).toBe(false);
  });

  it("suggests carpooling to drivers", () => {
    const swaps = suggestSwaps({ mode: "car_suv", oneWayKm: 10, daysPerWeek: 5 });
    const pool = swaps.find((s) => s.label === "Carpool with two others")!;
    // 100 km × 153 g = 15300 g alone; 5100 g each with three riders
    expect(pool.gramsSavedPerWeek).toBe(10200);
  });

  it("has nothing to suggest to someone already at home", () => {
    expect(suggestSwaps({ mode: "work_from_home", oneWayKm: 0, daysPerWeek: 5 })).toEqual([]);
  });
});

describe("recommendedCadr", () => {
  it("follows AHAM's two-thirds rule", () => {
    // 12 m² = 129.2 sq ft → 87 cfm → 148 m³/h
    expect(recommendedCadr(12)).toEqual({ cfm: 87, m3PerHour: 148 });
  });
});

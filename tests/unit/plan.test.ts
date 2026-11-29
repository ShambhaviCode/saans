import { summarise, type AirInput } from "@/domain/air";
import { buildPlan } from "@/domain/plan";
import { DEFAULT_PROFILE, type Profile } from "@/domain/profile";
import { fixtureAir } from "@/lib/fixtures";

const smoggy = summarise(fixtureAir());

function cleanAir(): AirInput {
  const base = fixtureAir();
  return {
    hourly: base.hourly.map((h) => ({ ...h, pm25: 18, pm10: 35 })),
    current: { ...base.current, pm25: 18, pm10: 35 },
  };
}

const ids = (p: ReturnType<typeof buildPlan>) => p.actions.map((a) => a.id);

describe("buildPlan on a very poor day", () => {
  const plan = buildPlan(smoggy, DEFAULT_PROFILE, "Delhi");

  it("names the band and the cleanest hours in the headline", () => {
    expect(plan.band.id).toBe("very_poor");
    expect(plan.headline).toContain("Delhi");
    expect(plan.headline).toContain("1 PM to 3 PM");
  });

  it("protects a family with children", () => {
    expect(ids(plan)).toEqual(expect.arrayContaining(["exercise-indoors", "n95", "kids-indoor-play", "clean-room", "skip-incense"]));
    const n95 = plan.actions.find((a) => a.id === "n95")!;
    expect(n95.detail).toMatch(/face size/);
  });

  it("sizes a purifier for the bedroom", () => {
    expect(plan.actions.find((a) => a.id === "clean-room")!.detail).toContain("87 cfm");
  });

  it("quantifies the commute swap from sourced factors", () => {
    const swap = plan.actions.find((a) => a.id === "commute-swap")!;
    expect(swap.title).toBe("Try city bus instead of scooter or motorbike");
    expect(swap.impact).toContain("5.8 kg of CO2 every four weeks");
  });

  it("orders actions by priority", () => {
    const priorities = plan.actions.map((a) => a.priority);
    expect([...priorities].sort((a, b) => b - a)).toEqual(priorities);
  });

  it("lists facts for the AI layer", () => {
    expect(plan.facts.join(" ")).toContain("362");
    expect(plan.facts.join(" ")).toContain("Cleanest two hours in the next day: 1 PM to 3 PM");
  });
});

describe("buildPlan safety rules", () => {
  const risky: Profile = {
    ...DEFAULT_PROFILE,
    home: { ...DEFAULT_PROFILE.home, heating: "coal_wood", cookingFuel: "biomass", smokingIndoors: true },
  };

  it("puts carbon monoxide first, even on a clean day", () => {
    const plan = buildPlan(summarise(cleanAir()), risky, "Shimla");
    expect(plan.actions[0].id).toBe("no-angithi");
    expect(ids(plan)).toEqual(expect.arrayContaining(["smoke-free-home", "clean-cooking"]));
  });
});

describe("buildPlan on a good day", () => {
  const plan = buildPlan(summarise(cleanAir()), DEFAULT_PROFILE, "Bengaluru");

  it("does not alarm people", () => {
    expect(plan.band.level).toBeLessThanOrEqual(1);
    expect(ids(plan)).toContain("exercise-normal");
    expect(ids(plan)).not.toContain("n95");
    expect(ids(plan)).not.toContain("clean-room");
    expect(plan.headline).toMatch(/open up the house/);
  });
});

describe("buildPlan without a 24-hour index", () => {
  it("falls back to the current hour and says so", () => {
    const air = summarise({ ...fixtureAir(), hourly: fixtureAir().hourly.slice(30) });
    expect(air.index).toBeNull();
    const plan = buildPlan(air, DEFAULT_PROFILE, "Delhi");
    expect(plan.bandFrom24hMean).toBe(false);
    expect(plan.facts[0]).toMatch(/not available/);
  });
});

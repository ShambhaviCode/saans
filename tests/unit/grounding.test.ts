import { summarise } from "@/domain/air";
import { extractNumbers, groundBrief, isGrounded } from "@/domain/grounding";
import { buildPlan } from "@/domain/plan";
import { DEFAULT_PROFILE } from "@/domain/profile";
import { fixtureAir } from "@/lib/fixtures";

const plan = buildPlan(summarise(fixtureAir()), DEFAULT_PROFILE, "Delhi");

describe("extractNumbers", () => {
  it("reads decimals, thousands separators and Devanagari digits", () => {
    expect(extractNumbers("PM2.5 is 200.4 and 1,450 µg")).toEqual([2.5, 200.4, 1450]);
    expect(extractNumbers("एक्यूआई ३६२ है")).toEqual([362]);
  });
});

describe("isGrounded", () => {
  it("accepts small counts and rounded copies of known values", () => {
    expect(isGrounded(2, [])).toBe(true);
    expect(isGrounded(6, [5.8])).toBe(true);
    expect(isGrounded(5.8, [5.8])).toBe(true);
    expect(isGrounded(40, [5.8])).toBe(false);
  });
});

describe("groundBrief", () => {
  it("keeps a brief that only uses the engine's numbers", () => {
    const out = groundBrief(
      {
        summary: "Air is very poor at 362 today. Go out between 1 PM and 3 PM.",
        priorities: [
          { id: "kids-indoor-play", reason: "Your children breathe faster." },
          { id: "commute-swap", reason: "The bus saves 5.8 kg of CO2 a month." },
        ],
        answer: "",
      },
      plan,
    );
    expect(out.removed).toEqual([]);
    expect(out.priorities).toHaveLength(2);
  });

  it("removes text with invented numbers and unknown actions", () => {
    const out = groundBrief(
      {
        summary: "Pollution will cut 4.7 years off your life.",
        priorities: [
          { id: "made-up", reason: "Buy a mask." },
          { id: "n95", reason: "N95 masks block 99% of smog." },
          { id: "n95", reason: "Duplicate." },
          { id: "clean-room", reason: "A purifier of 87 cfm suits your room." },
        ],
        answer: "Studies show 42% fewer asthma attacks.",
      },
      plan,
    );
    expect(out.summary).toBe(plan.headline);
    expect(out.answer).toBe("");
    expect(out.priorities.map((p) => p.id)).toEqual(["clean-room"]);
    expect(out.removed).toEqual(["summary", "answer", "priority"]);
  });

  it("checks Hindi answers too", () => {
    const out = groundBrief({ summary: "आज हवा बहुत खराब है, एक्यूआई ३६२ है।", priorities: [], answer: "७० प्रतिशत" }, plan);
    expect(out.removed).toEqual(["answer"]);
    expect(out.summary).toContain("३६२");
  });
});

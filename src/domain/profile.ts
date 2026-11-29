import { z } from "zod";

export const COMMUTE_MODES = [
  "walk_cycle",
  "bus",
  "metro",
  "two_wheeler",
  "auto_cng",
  "car_small",
  "car_suv",
  "work_from_home",
] as const;

export const profileSchema = z.object({
  household: z.object({
    children: z.boolean(),
    olderAdults: z.boolean(),
    breathingOrHeartCondition: z.boolean(),
    pregnant: z.boolean(),
  }),
  commute: z.object({
    mode: z.enum(COMMUTE_MODES),
    oneWayKm: z.number().min(0).max(200),
    daysPerWeek: z.number().int().min(0).max(7),
    sharedBy: z.number().int().min(1).max(8).optional(),
  }),
  outdoorExercise: z.boolean(),
  home: z.object({
    hasPurifier: z.boolean(),
    bedroomAreaSqM: z.number().min(4).max(100),
    cookingFuel: z.enum(["lpg_png", "induction", "biomass"]),
    heating: z.enum(["none", "electric", "coal_wood"]),
    burnsIncenseOrCoils: z.boolean(),
    smokingIndoors: z.boolean(),
  }),
});

export type Profile = z.infer<typeof profileSchema>;

export const DEFAULT_PROFILE: Profile = {
  household: { children: true, olderAdults: false, breathingOrHeartCondition: false, pregnant: false },
  commute: { mode: "two_wheeler", oneWayKm: 8, daysPerWeek: 5, sharedBy: 1 },
  outdoorExercise: true,
  home: {
    hasPurifier: false,
    bedroomAreaSqM: 12,
    cookingFuel: "lpg_png",
    heating: "none",
    burnsIncenseOrCoils: true,
    smokingIndoors: false,
  },
};

export function isSensitiveHousehold(p: Profile): boolean {
  const h = p.household;
  return h.children || h.olderAdults || h.breathingOrHeartCondition || h.pregnant;
}

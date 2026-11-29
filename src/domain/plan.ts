import { BANDS, bandForPm25, type Band } from "./aqi";
import { formatWindow, type AirSummary } from "./air";
import { MODES, recommendedCadr, suggestSwaps, weeklyGrams, type Swap } from "./emissions";
import { isSensitiveHousehold, type Profile } from "./profile";

export type ActionCategory = "safety" | "routine" | "indoor" | "commute" | "community";

export interface Action {
  id: string;
  category: ActionCategory;
  title: string;
  detail: string;
  /** Why it works, in one sentence. */
  why: string;
  /** What changes if the family does it. Every number here comes from the engine. */
  impact: string;
  priority: number;
}

export interface Plan {
  band: Band;
  /** True when the band comes from a valid 24-hour estimate, false when from the current hour. */
  bandFrom24hMean: boolean;
  headline: string;
  actions: Action[];
  swaps: Swap[];
  commute: { mode: string; weeklyGrams: number | null };
  cadr: { cfm: number; m3PerHour: number };
  /** Plain statements the AI layer may rely on. Anything it says must trace back to these. */
  facts: string[];
}

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

export function buildPlan(air: AirSummary, profile: Profile, placeName: string): Plan {
  const band: Band =
    air.index?.band ?? (air.current.pm25 !== null ? bandForPm25(air.current.pm25) : BANDS[2]);
  const L = band.level;
  const sensitive = isSensitiveHousehold(profile);
  const best = air.bestWindow;
  const worst = air.worstWindow;
  const bestText = best ? formatWindow(best) : null;
  const worstText = worst ? formatWindow(worst) : null;
  const windowImpact =
    best && worst
      ? `PM2.5 averages ${fmt(best.meanPm25)} µg/m³ from ${bestText}, against ${fmt(worst.meanPm25)} µg/m³ from ${worstText}.`
      : best
        ? `PM2.5 averages ${fmt(best.meanPm25)} µg/m³ from ${bestText}, the cleanest stretch of the next day.`
        : "Hourly forecast is unavailable, so follow the day's band.";

  const actions: Action[] = [];
  const add = (a: Action) => actions.push(a);

  // Safety first: these apply on any day.
  if (profile.home.heating === "coal_wood") {
    add({
      id: "no-angithi",
      category: "safety",
      title: "Never keep an angithi or coal heater burning in a closed room",
      detail: "Use an electric heater, or let the fire die and ventilate before anyone sleeps.",
      why: "Burning coal or wood indoors makes carbon monoxide, which has no smell and can kill people in their sleep.",
      impact: "Removes the most dangerous indoor source of pollution in a winter home.",
      priority: 100,
    });
  }
  if (profile.home.smokingIndoors) {
    add({
      id: "smoke-free-home",
      category: "safety",
      title: "Make the home smoke-free",
      detail: "Smoke outside, away from doors and windows, or use the day to cut down.",
      why: "Tobacco smoke indoors adds fine particles that stay in closed winter rooms for hours.",
      impact: "Takes away an indoor source that no purifier fully keeps up with.",
      priority: 95,
    });
  }
  if (profile.home.cookingFuel === "biomass") {
    add({
      id: "clean-cooking",
      category: "safety",
      title: "Cook on LPG or induction when you can",
      detail: "If you must use wood or dung, cook near an open door with the smoke venting outside, and keep children away.",
      why: "Solid-fuel smoke is one of the largest sources of indoor PM2.5 in Indian homes.",
      impact: "Cuts the household's own smoke at the source, every meal.",
      priority: 90,
    });
  }

  // Daily routine around the cleanest hours.
  if (profile.outdoorExercise) {
    if (L <= 1) {
      add({
        id: "exercise-normal",
        category: "routine",
        title: "Exercise outdoors as usual",
        detail: bestText ? `The cleanest stretch is ${bestText} if you can choose.` : "Air is in the lower CPCB bands today.",
        why: `The estimate is in the "${band.label}" band.`,
        impact: windowImpact,
        priority: 40,
      });
    } else if (L <= 3) {
      add({
        id: "exercise-window",
        category: "routine",
        title: bestText ? `Move outdoor exercise to ${bestText}` : "Keep outdoor exercise short and light",
        detail:
          L === 3 || sensitive
            ? "Keep it light (a walk, not a run), and do it indoors if anyone in the family has asthma, a heart condition or is pregnant."
            : "Avoid busy roads; parks and lanes away from traffic are better.",
        why: "Hard breathing pulls more particles deeper into the lungs, so when and how hard you exercise matters.",
        impact: windowImpact,
        priority: 70,
      });
    } else {
      add({
        id: "exercise-indoors",
        category: "routine",
        title: "Exercise indoors today",
        detail: "Yoga, skipping or stair climbing at home. Skip the morning walk.",
        why: `At "${band.label}" levels, CPCB warns of ${band.health.toLowerCase()}`,
        impact: windowImpact,
        priority: 80,
      });
    }
  }

  if (L >= 2) {
    add({
      id: "ventilate-window",
      category: "routine",
      title: bestText ? `Air out the house between ${bestText.replace(" to ", " and ")}` : "Keep windows mostly shut today",
      detail: worstText
        ? `Open windows for 10 to 15 minutes then, and keep them shut from ${worstText}.`
        : "Open them briefly after cooking, then close them again.",
      why: "Homes still need fresh air for cooking fumes and moisture; timing it to the cleanest hours lets less smog in.",
      impact: windowImpact,
      priority: 60,
    });
  }

  if (L >= 3 || (L === 2 && sensitive)) {
    add({
      id: "n95",
      category: "routine",
      title: "Wear a well-fitted N95 outdoors",
      detail: profile.household.children
        ? "Children need a mask made for their face size; an adult N95 will not seal on a small face. Cloth and surgical masks leak at the edges."
        : "Pinch the nose clip and check for leaks. Cloth and surgical masks leak at the edges.",
      why: "An N95 is certified to filter at least 95% of airborne particles, but only when it seals to the face.",
      impact: "Makes trips you cannot avoid far less harmful.",
      priority: 75,
    });
  }

  if (profile.household.children && L >= 3) {
    add({
      id: "kids-indoor-play",
      category: "routine",
      title: "Move children's play indoors",
      detail: bestText ? `If they must go out, use the ${bestText} window and keep it short.` : "Board games, dancing, indoor games.",
      why: "Children breathe faster than adults for their size, so they take in more polluted air.",
      impact: windowImpact,
      priority: 78,
    });
  }

  if (profile.household.breathingOrHeartCondition && L >= 2) {
    add({
      id: "medical-plan",
      category: "safety",
      title: "Keep inhalers and medicines within reach",
      detail: "Follow the action plan from your doctor. Get medical help for chest pain, breathlessness or wheezing that does not settle.",
      why: "Smog days are when asthma and heart symptoms flare.",
      impact: "Faster response if symptoms start. Saans is not medical advice.",
      priority: 88,
    });
  }

  if ((profile.household.olderAdults || profile.household.pregnant) && L >= 3) {
    add({
      id: "limit-outdoor-sensitive",
      category: "routine",
      title: "Keep outdoor time short for older family members and anyone pregnant",
      detail: bestText ? `Plan errands for the ${bestText} window, or ask someone else to go.` : "Postpone errands that can wait.",
      why: "Older adults and pregnant women are among the groups most affected by PM2.5.",
      impact: windowImpact,
      priority: 76,
    });
  }

  // Indoor air.
  const cadr = recommendedCadr(profile.home.bedroomAreaSqM);
  if (!profile.home.hasPurifier && L >= 2) {
    add({
      id: "clean-room",
      category: "indoor",
      title: "Make one clean room for sleeping",
      detail: `A HEPA purifier with a CADR of at least ${cadr.cfm} cfm (${cadr.m3PerHour} m³/h) suits a ${profile.home.bedroomAreaSqM} m² bedroom. Run it with the door shut. On a budget, a box fan with filters taped to it (the Corsi-Rosenthal box studied by the US EPA) also helps.`,
      why: "HEPA filters remove at least 99.97% of particles at their hardest-to-catch size, and a closed room keeps the filtered air in.",
      impact: "Gives the family seven or eight hours a night of much cleaner air, the biggest exposure cut most homes can make.",
      priority: 72,
    });
  }
  if (profile.home.hasPurifier && L >= 2) {
    add({
      id: "run-purifier",
      category: "indoor",
      title: worstText ? `Run the purifier on high from ${worstText}` : "Run the purifier on high in the bedroom",
      detail: `Keep the door shut. For a ${profile.home.bedroomAreaSqM} m² room look for a CADR of ${cadr.cfm} cfm or more, and replace filters when the indicator says so.`,
      why: "A purifier cleans one closed room well and an open house poorly.",
      impact: "Cleaner air in the room where the family spends the most hours.",
      priority: 65,
    });
  }
  if (profile.home.burnsIncenseOrCoils && L >= 1) {
    add({
      id: "skip-incense",
      category: "indoor",
      title: "Skip agarbatti, dhoop and mosquito coils this week",
      detail: "Use an electric repellent, nets or a diya instead, and light incense only by an open window on cleaner days.",
      why: "Burning them releases fine particles indoors, on top of the smog that gets in from outside.",
      impact: "Removes a daily indoor source the family controls completely.",
      priority: 55,
    });
  }
  if (profile.home.cookingFuel !== "biomass" && L >= 2) {
    add({
      id: "kitchen-exhaust",
      category: "indoor",
      title: "Use the chimney or exhaust fan every time you cook",
      detail: "Keep lids on pots and run the fan for a few minutes after cooking. Frying and tadka make the most smoke.",
      why: "Cooking is a large indoor source of particles, even on gas.",
      impact: "Clears kitchen smoke before it spreads to the rest of a closed house.",
      priority: 45,
    });
  }
  if (L >= 3) {
    add({
      id: "wet-mop",
      category: "indoor",
      title: "Wet-mop instead of sweeping",
      detail: "A damp cloth or mop picks up settled dust; a broom throws it back into the air.",
      why: "Smog particles settle on floors and get stirred up again.",
      impact: "Less dust in the air you just paid to filter.",
      priority: 35,
    });
    add({
      id: "plants-myth",
      category: "indoor",
      title: "Don't count on house plants to clean the air",
      detail: "Keep them for joy, and use a filter for the air.",
      why: "The US EPA says plants at the numbers found in homes do not noticeably reduce indoor pollution.",
      impact: "Spends your effort and money where it works.",
      priority: 20,
    });
  }
  if (L >= 4) {
    add({
      id: "seal-gaps",
      category: "indoor",
      title: "Seal gaps around the bedroom window and door",
      detail: "Weather strips or tape on gaps that whistle in the wind.",
      why: "Smog leaks in through small gaps in closed rooms.",
      impact: "Lets the purifier, if you have one, stay ahead of the air coming in.",
      priority: 30,
    });
  }

  // Commute.
  const commuteGrams = weeklyGrams(profile.commute);
  const swaps = suggestSwaps(profile.commute);
  const topSwap = swaps.find((s) => s.gramsSavedPerWeek !== null && s.to !== "work_from_home") ?? swaps[0];
  const modeLabel = MODES[profile.commute.mode].label;
  if (topSwap) {
    add({
      id: "commute-swap",
      category: "commute",
      title: `Try ${topSwap.label.toLowerCase()} instead of ${modeLabel.toLowerCase()}`,
      detail: topSwap.note,
      why: "Vehicle exhaust is one of the main sources of city smog in winter, and every trip adds to it.",
      impact:
        topSwap.kgSavedPer4Weeks !== null
          ? `Saves about ${fmt(topSwap.kgSavedPer4Weeks)} kg of CO2 every four weeks for your ${profile.commute.oneWayKm} km commute, along with the exhaust that comes with it.`
          : "Cuts tailpipe exhaust on your route; the source we use has no figure for this option.",
      priority: L >= 3 ? 58 : 50,
    });
  }
  if (MODES[profile.commute.mode].openToRoadAir && profile.commute.mode !== "work_from_home" && L >= 3) {
    add({
      id: "open-vehicle-exposure",
      category: "commute",
      title: "Riding in traffic? Cover up and pick your time",
      detail: bestText ? `Travel in the ${bestText} window if your day allows, and wear an N95 under the helmet.` : "Wear an N95 under the helmet and avoid the busiest roads.",
      why: "On a two-wheeler, auto or on foot you breathe the exhaust of the vehicles around you.",
      impact: windowImpact,
      priority: 62,
    });
  }
  if (["two_wheeler", "car_small", "car_suv", "auto_cng"].includes(profile.commute.mode) && L >= 2) {
    add({
      id: "engine-off",
      category: "commute",
      title: "Switch off at long red lights and keep your PUC current",
      detail: "A tuned engine with correct tyre pressure also burns less fuel.",
      why: "Idling engines add exhaust right where people are waiting to cross.",
      impact: "Less exhaust at junctions, where pollution is highest.",
      priority: 25,
    });
  }

  // Community.
  if (L >= 2) {
    add({
      id: "report-burning",
      category: "community",
      title: "Report garbage or leaf burning on the Sameer app",
      detail: "The Central Pollution Control Board's Sameer app takes complaints with a photo and location.",
      why: "Open burning is a local smog source that neighbours can stop.",
      impact: "One fire put out protects a whole street.",
      priority: 28,
    });
    add({
      id: "no-crackers",
      category: "community",
      title: "Skip firecrackers at weddings and celebrations",
      detail: "Light diyas, use music or flowers. Ask the band or the venue not to set off crackers.",
      why: "Firecrackers release smoke and metals straight into air that is already near its worst.",
      impact: "Keeps an avoidable spike out of everyone's air.",
      priority: 26,
    });
  }

  actions.sort((a, b) => b.priority - a.priority);

  const headline =
    L <= 1
      ? `${band.label} air in ${placeName}. A good day to open up the house.`
      : L <= 3
        ? `${band.label} air in ${placeName}.${bestText ? ` Do outdoor things from ${bestText}.` : ""}`
        : `${band.label} air in ${placeName}. Keep the family indoors as much as you can${bestText ? `; the least-bad time is ${bestText}` : ""}.`;

  const facts = [
    air.index
      ? `Estimated India AQI (CPCB scale, from modelled PM2.5 and PM10 over the past ${air.hoursInMean} hours): ${air.index.value}, band "${band.label}". CPCB health note: ${band.health}`
      : `A valid 24-hour index is not available; the current hour's PM2.5 falls in the "${band.label}" band.`,
    air.pm25Mean24h !== null ? `24-hour mean PM2.5: ${fmt(air.pm25Mean24h)} µg/m³.` : "",
    air.pm10Mean24h !== null ? `24-hour mean PM10: ${fmt(air.pm10Mean24h)} µg/m³.` : "",
    air.current.pm25 !== null ? `PM2.5 this hour: ${fmt(air.current.pm25)} µg/m³.` : "",
    best ? `Cleanest two hours in the next day: ${bestText}, PM2.5 mean ${fmt(best.meanPm25)} µg/m³.` : "",
    worst ? `Dirtiest two hours in the next day: ${worstText}, PM2.5 mean ${fmt(worst.meanPm25)} µg/m³.` : "",
    `Commute: ${modeLabel}, ${profile.commute.oneWayKm} km one way, ${profile.commute.daysPerWeek} days a week${
      commuteGrams !== null ? `, about ${fmt(commuteGrams / 1000)} kg CO2 a week` : ""
    }.`,
    ...swaps.map((s) =>
      s.kgSavedPer4Weeks !== null
        ? `Switching to ${s.label.toLowerCase()} saves about ${fmt(s.kgSavedPer4Weeks)} kg CO2 every four weeks.`
        : `Switching to ${s.label.toLowerCase()}: no sourced CO2 figure.`,
    ),
    `Purifier size for a ${profile.home.bedroomAreaSqM} m² bedroom: CADR ${cadr.cfm} cfm (${cadr.m3PerHour} m³/h) or more.`,
  ].filter(Boolean);

  return {
    band,
    bandFrom24hMean: air.index !== null,
    headline,
    actions,
    swaps,
    commute: { mode: modeLabel, weeklyGrams: commuteGrams },
    cadr,
    facts,
  };
}

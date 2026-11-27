import {
  BREAK_STRICT_THRESHOLD,
  MASK_THRESHOLD,
  RESPIRATOR_THRESHOLD,
  SCHOOL_CLOSE_THRESHOLD,
  SCHOOL_RESTRICT_THRESHOLD,
  WORKING_DAYS_PER_WEEK,
  type HouseholdInput,
  type HourExtreme,
} from "./advice";
import { safeOutdoorMinutes } from "./aqi";
import { formatHourLabel } from "./format";
import { COMMUTE_MODES, type CommuteModeId } from "./options";

/** One budget tier in the Low-Cost Clean-Air Plan tool. */
export interface LowCostTier {
  readonly budget: string;
  readonly title: string;
  readonly actions: readonly string[];
  readonly pmImpact: string;
}

/** Age-band outdoor limit for the Child Health & School-Day Checker. */
export interface ChildAgeLimit {
  readonly group: string;
  readonly minutes: number;
  readonly note: string;
}

/** Single actionable card in the Low-Cost Clean-Air Plan list. */
export interface LowCostActionItem {
  readonly title: string;
  readonly description: string;
  readonly cost: string;
}

/** Six practical clean-air steps ordered by budget from ₹0 to ₹1,800–2,500. */
export function lowCostSteps(
  cleanest: HourExtreme | null,
  household: Pick<HouseholdInput, "hasPurifier">,
): readonly LowCostActionItem[] {
  const hourText = cleanest != null ? cleanest.label : "the cleanest afternoon hour";
  return [
    {
      title: "Ventilate only at the cleanest hour",
      description: `Today that's around ${hourText}. Twenty minutes of wide-open windows then, instead of all day, swaps stale indoor air for the day's best outdoor air.`,
      cost: "₹0",
    },
    {
      title: "Wet-mop instead of dry-sweeping",
      description:
        "Settled dust is trapped pollution. A damp mop removes it; a dry broom throws it back into the air.",
      cost: "₹0",
    },
    {
      title: "Seal the gaps",
      description:
        "Adhesive weather strips or even rolled cloth under doors and around window frames keep a visible share of outdoor PM out, all day, for the price of a snack.",
      cost: "₹150–400",
    },
    {
      title: "N95 / KN95 masks for outdoor trips",
      description:
        "A well-fitted N95 filters most PM2.5. Cloth and surgical masks help far less — spend on fit, not looks.",
      cost: "₹300–600 for a pack",
    },
    {
      title: "Areca palm or snake plant",
      description:
        "Honest note: plants barely dent PM2.5. They earn their place for humidity and freshness — buy them last, not first.",
      cost: "₹200–500 each",
    },
    {
      title: "DIY fan + HEPA filter box",
      description: household.hasPurifier
        ? "Keep your HEPA purifier running in the bedroom with doors closed, or pair a second table fan + HEPA filter for another room."
        : "A table fan blowing through a HEPA filter cleans a bedroom's air surprisingly well — the budget stand-in until a purifier is affordable.",
      cost: "₹1,800–2,500",
    },
  ];
}

/** Three-tier Low-Cost Clean-Air Plan from ₹0 to ~₹2,500. */
export function lowCostPlan(
  aqi: number,
  household: Pick<HouseholdInput, "hasPurifier">,
): readonly LowCostTier[] {
  return [
    {
      budget: "₹0",
      title: "Timing, wet cleaning & smoke cuts",
      actions: [
        "Switch from dry broom sweeping to damp mopping so settled dust doesn't re-suspend.",
        "Keep kitchen exhaust or window open only while cooking, and pause incense/mosquito coils.",
        aqi > MASK_THRESHOLD
          ? "Seal window gaps overnight using rolled towels along balcony/main door thresholds."
          : "Cross-ventilate during the cleanest afternoon hour and shut windows before evening traffic.",
      ],
      pmImpact: "Prevents 20–40% of avoidable indoor PM spikes at zero cost.",
    },
    {
      budget: "~₹500",
      title: "Door seals & mask basics",
      actions: [
        "Stick foam weather-stripping tape along leaky exterior door and sliding-window frames.",
        "Keep reusable well-fitted N95/KN95 masks by the door for high-AQI commute days.",
      ],
      pmImpact: "Cuts outdoor smog infiltration into bedrooms by roughly 25–35%.",
    },
    {
      budget: "~₹2,500",
      title: "DIY box-fan + HEPA filter purifier",
      actions: [
        household.hasPurifier
          ? "Add a spare MERV-13 / HEPA replacement filter before winter peaks, or build a second-room DIY unit."
          : "Tape a pleated HEPA/MERV-13 filter behind a standard 300–400 mm table or box fan for the bedroom.",
        "Run it in one closed bedroom for 1–2 hours before bedtime.",
      ],
      pmImpact: "Delivers clean-air delivery rate (CADR) comparable to entry commercial purifiers.",
    },
  ];
}

/** Child Health & School-Day Checker metrics, school guidance, and symptom watchlist. */
export function childHealthGuide(aqi: number): {
  readonly ageLimits: readonly ChildAgeLimit[];
  readonly schoolGuidance: string;
  readonly watchlist: readonly string[];
} {
  const ageLimits: ChildAgeLimit[] = [
    {
      group: "Toddlers & under 5",
      minutes: safeOutdoorMinutes(aqi, 0.6),
      note: "Fastest breathing rate per kg; avoid roadside strollers.",
    },
    {
      group: "Primary school (6–12 yrs)",
      minutes: safeOutdoorMinutes(aqi, 0.8),
      note: "Prefer shaded parks away from main roads.",
    },
    {
      group: "Teens (13–17 yrs)",
      minutes: safeOutdoorMinutes(aqi, 1),
      note: "Skip high-intensity sprints when AQI exceeds 150.",
    },
  ];

  let schoolGuidance = "Normal school day; outdoor recess is fine.";
  if (aqi >= SCHOOL_CLOSE_THRESHOLD) {
    schoolGuidance = `Severe smog range (AQI ≥ ${SCHOOL_CLOSE_THRESHOLD}): follow local GRAP / district advisories for online classes; cancel all outdoor assembly and sports.`;
  } else if (aqi >= SCHOOL_RESTRICT_THRESHOLD) {
    schoolGuidance = `Unhealthy range (AQI ≥ ${SCHOOL_RESTRICT_THRESHOLD}): request indoor recess and skip outdoor PE; send a fitted child-size N95 for the school bus/van.`;
  } else if (aqi > MASK_THRESHOLD) {
    schoolGuidance = `Elevated range (AQI > ${MASK_THRESHOLD}): shorten outdoor sports and hydrate frequently.`;
  }

  return {
    ageLimits,
    schoolGuidance,
    watchlist: [
      "Persistent dry cough, wheezing, or noisy breathing after outdoor play.",
      "Unusual fatigue, chest tightness, or shortness of breath during mild stairs/walking.",
      "Burning eyes or sore throat that doesn't settle indoors — consult a paediatrician promptly.",
    ],
  };
}

/** Commuter & Outdoor-Worker Shield guidance. */
export function commuterShield(
  aqi: number,
  cleanest: HourExtreme | null,
  worst: HourExtreme | null,
): {
  readonly departureWindow: string;
  readonly maskGuidance: string;
  readonly breakPlan: string;
} {
  const departureWindow =
    cleanest != null
      ? `Aim for travel around ${cleanest.label} (AQI ${cleanest.aqi}); avoid peak smog near ${worst?.label ?? "early morning/late evening"} (${worst != null ? `AQI ${worst.aqi}` : "worst hour"}).`
      : "Avoid rush-hour main-road corridors where vehicle exhaust concentrates near ground level.";

  let maskGuidance = "No mask required for short trips in Good/Moderate air.";
  if (aqi >= RESPIRATOR_THRESHOLD) {
    maskGuidance = `AQI ${aqi} (≥ ${RESPIRATOR_THRESHOLD}): wear a tight-sealing N95 / FFP2 respirator without an exhalation valve on all outdoor trips; surgical or cloth masks do not block PM2.5.`;
  } else if (aqi >= MASK_THRESHOLD) {
    maskGuidance = `AQI ${aqi} (≥ ${MASK_THRESHOLD}): wear a fitted N95 / KN95 mask during two-wheeler rides, walks, and roadside waits.`;
  }

  const breakPlan =
    aqi >= BREAK_STRICT_THRESHOLD
      ? `Outdoor workers: take 10-minute shaded/indoor recovery breaks every 45–60 minutes, sip water often, and wear a snug N95.`
      : "Outdoor workers: take regular water breaks away from idling traffic junctions.";

  return { departureWindow, maskGuidance, breakPlan };
}

/** Quantifies daily/weekly CO₂ savings and practical lower-emission travel tweaks. */
export function sustainableAlternatives(
  commuteMode: CommuteModeId,
  commuteKm: number,
): {
  readonly modeLabel: string;
  readonly dailyKgCo2Saved: number;
  readonly weeklyKgCo2Saved: number;
  readonly summary: string;
  readonly tips: readonly string[];
} {
  const mode = COMMUTE_MODES.find((entry) => entry.id === commuteMode) ?? COMMUTE_MODES[0]!;
  const metro = COMMUTE_MODES.find((entry) => entry.id === "metro")!;
  const safeKm = Math.max(0, Number.isFinite(commuteKm) ? commuteKm : 0);
  const roundTripKm = safeKm * 2;
  const targetFactor = mode.kgCo2PerKm > metro.kgCo2PerKm ? metro.kgCo2PerKm : 0;
  const dailyKgCo2Saved = Math.max(
    0,
    Number(((mode.kgCo2PerKm - targetFactor) * roundTripKm).toFixed(2)),
  );
  const weeklyKgCo2Saved = Number((dailyKgCo2Saved * WORKING_DAYS_PER_WEEK).toFixed(2));

  const summary =
    mode.kgCo2PerKm === 0
      ? `Your ${mode.label.toLowerCase()} commute already produces 0 kg tailpipe CO₂.`
      : safeKm === 0
        ? "Enter a daily one-way commute distance above 0 km to estimate CO₂ savings."
        : `Switching your ${safeKm} km one-way ${mode.label.toLowerCase()} commute to Metro/rail saves about ${dailyKgCo2Saved} kg CO₂/day (${weeklyKgCo2Saved} kg over a 5-day week).`;

  return {
    modeLabel: mode.label,
    dailyKgCo2Saved,
    weeklyKgCo2Saved,
    summary,
    tips: [
      "Batch grocery, pharmacy, and school errands into one off-peak loop instead of 2–3 cold-engine trips.",
      "Avoid idling your engine at red lights or school pickup gates — switching off cuts roadside exhaust immediately.",
      `Prefer ${formatHourLabel("2026-01-01T14:00")}–4 PM windows for short non-urgent travel when boundary-layer mixing is highest.`,
    ],
  };
}

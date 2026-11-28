import { bandForAqi, safeOutdoorMinutes, type ActivityVerdict } from "./aqi";
import type { CommuteModeId, HouseholdProfile } from "./options";

/** Threshold where an N95/KF94 mask is advised for outdoor commutes. */
export const MASK_THRESHOLD = 100;
/** Threshold where a well-fitted N95/FFP2 respirator becomes essential outdoors. */
export const RESPIRATOR_THRESHOLD = 200;
/** Threshold where outdoor workers should shift to frequent indoor/shaded hydration breaks. */
export const BREAK_STRICT_THRESHOLD = 150;
/** Threshold where schools typically restrict outdoor assembly and PE. */
export const SCHOOL_RESTRICT_THRESHOLD = 200;
/** Threshold where authorities commonly move younger classes online (GRAP-style alert). */
export const SCHOOL_CLOSE_THRESHOLD = 300;
/** Threshold where HEPA purifiers should run on high/turbo mode. */
export const PURIFIER_HIGH_THRESHOLD = 150;
/** Typical working days per week for weekly commute CO₂ estimates. */
export const WORKING_DAYS_PER_WEEK = 5;

/** Household configuration entered in Step 2. */
export interface HouseholdInput {
  readonly profile: HouseholdProfile;
  readonly hasKids: boolean;
  readonly hasSeniors: boolean;
  readonly commuteMode: CommuteModeId;
  readonly commuteKm: number;
  readonly hasPurifier: boolean;
  readonly hasPlants: boolean;
}

/** Named hour extreme (`cleanest` or `worst`) from today's hourly chart. */
export interface HourExtreme {
  readonly time: string;
  readonly label: string;
  readonly aqi: number;
}

/** Input slice needed by `dayPartText` (Interface Segregation). */
export interface PlanCleanestRef {
  readonly cleanest: HourExtreme | null;
}

/** Whether the household needs sensitive-group judging (a senior profile, or kids/seniors at home). */
export function isSensitiveHousehold(
  household: Pick<HouseholdInput, "profile" | "hasKids" | "hasSeniors">,
): boolean {
  return household.profile === "senior" || household.hasKids || household.hasSeniors;
}

/** Returns day-part guidance tailored to the household profile and cleanest hour. */
export function dayPartText(
  part: "morning" | "afternoon" | "evening",
  avgAqi: number | null,
  household: Pick<HouseholdInput, "profile" | "hasKids" | "hasSeniors">,
  ref: PlanCleanestRef,
): string {
  if (avgAqi == null) {
    return `Live hourly data for this ${part} window is unavailable right now — check back before scheduling outdoor trips.`;
  }
  const band = bandForAqi(avgAqi);
  const cleanestText =
    ref.cleanest != null
      ? ` Cleanest hour today is ${ref.cleanest.label} (AQI ${ref.cleanest.aqi}).`
      : "";
  const sensitive = isSensitiveHousehold(household);

  if (part === "morning") {
    if (avgAqi > BREAK_STRICT_THRESHOLD) {
      return `Morning inversion keeps pollution near ground level (avg AQI ${avgAqi}, ${band.label}). Skip early walks${sensitive ? " for kids and seniors" : ""}.${cleanestText}`;
    }
    if (avgAqi > MASK_THRESHOLD) {
      return `Moderate-to-elevated morning air (avg AQI ${avgAqi}). Keep morning errands brief and delay vigorous exercise.${cleanestText}`;
    }
    return `Morning air is ${band.label.toLowerCase()} (avg AQI ${avgAqi}) — a comfortable window for routine travel.${cleanestText}`;
  }

  if (part === "afternoon") {
    if (avgAqi > MASK_THRESHOLD) {
      return `Afternoon dispersion helps slightly but air remains ${band.label.toLowerCase()} (avg AQI ${avgAqi}). Time brief ventilation around ${ref.cleanest?.label ?? "the cleanest hour"}.`;
    }
    return `Afternoon air averages AQI ${avgAqi} (${band.label}) — usually the best window to cross-ventilate rooms briefly.`;
  }

  const playNote =
    household.hasKids || household.profile === "parent"
      ? ` Check the evening child-play verdict before heading to parks.`
      : "";
  if (avgAqi > BREAK_STRICT_THRESHOLD) {
    return `Evening traffic and cooling air raise exposure (avg AQI ${avgAqi}, ${band.label}). Keep doors shut and run indoor filtration.${playNote}`;
  }
  return `Evening air averages AQI ${avgAqi} (${band.label}).${playNote}${cleanestText}`;
}

/** Plain-language verdict for parents deciding on children's evening outdoor play. */
export function playVerdictCopy(verdict: ActivityVerdict, aqi: number): string {
  if (verdict === "Go") {
    return `Go — Outdoor play is safe today (AQI ${aqi}); keep water handy.`;
  }
  if (verdict === "Limit") {
    return `Limit — Keep children's outdoor play to ${safeOutdoorMinutes(aqi, 0.8)} minutes in low-dust parks (AQI ${aqi}).`;
  }
  return `Avoid — Move evening play indoors today (AQI ${aqi}) to protect developing lungs.`;
}

/** Indoor air-quality actions tailored to purifier ownership, plants, and cleanest hour. */
export function indoorActions(
  aqi: number,
  household: Pick<HouseholdInput, "hasPurifier" | "hasPlants">,
  cleanest: HourExtreme | null,
): readonly string[] {
  const ventLine =
    aqi > RESPIRATOR_THRESHOLD
      ? "Keep exterior windows sealed through peak smog; crack a window for 10 minutes only if indoor stuffiness builds during the cleanest hour."
      : `Open windows for 20–30 minutes around ${cleanest?.label ?? "the afternoon minimum"} (${cleanest != null ? `AQI ${cleanest.aqi}` : "cleanest hour"}), then close them before dusk.`;

  const purifierLine = household.hasPurifier
    ? aqi > PURIFIER_HIGH_THRESHOLD
      ? "Run your HEPA purifier continuously on Medium–High in the bedroom/main living room with doors closed."
      : "Run your HEPA purifier on Auto or Low overnight and in the kids'/seniors' bedroom."
    : "No HEPA purifier at home: wet-mop floors instead of dry sweeping, and keep bedroom doors shut after ventilating.";

  const sourcesLine =
    "Avoid incense (agarbatti), mosquito coils, candles, and frying without an exhaust fan — indoor smoke spikes PM2.5 faster than outdoor smog.";

  const plantLine = household.hasPlants
    ? "Houseplants help comfort and humidity, though they do not filter fine PM2.5 meaningfully — pair them with wet-mopping and sealing."
    : "Skip buying air-purifying plants purely for PM2.5 removal; invest first in door draft-seals or a basic fan-filter setup.";

  return [ventLine, purifierLine, sourcesLine, plantLine];
}

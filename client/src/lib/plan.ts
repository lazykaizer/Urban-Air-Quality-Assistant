import type { AirQualityResponse, HourPoint } from "../../../server/src/schema";
import {
  dayPartText,
  indoorActions,
  playVerdictCopy,
  type HouseholdInput,
  type HourExtreme,
} from "./advice";
import { commuterShield, sustainableAlternatives } from "./toolsAdvice";
import { bandForAqi, verdictForAqi, type ActivityVerdict, type AqiBand } from "./aqi";
import { formatHourLabel, formatIstTimestamp } from "./format";

/** Morning, afternoon, or evening block in the personal day plan. */
export interface DayPartSummary {
  readonly id: "morning" | "afternoon" | "evening";
  readonly title: string;
  readonly windowLabel: string;
  readonly avgAqi: number | null;
  readonly text: string;
}

/** Single row in the 6-activity Go / Limit / Avoid matrix. */
export interface ActivityRow {
  readonly activity: string;
  readonly verdict: ActivityVerdict;
  readonly detail: string;
}

/** Complete deterministic plan derived on the client from one live reading. */
export interface DerivedPlan {
  readonly city: string;
  readonly currentAqi: number;
  readonly band: AqiBand;
  readonly sensitiveHousehold: boolean;
  readonly cleanest: HourExtreme | null;
  readonly worst: HourExtreme | null;
  readonly dayParts: readonly DayPartSummary[];
  readonly playVerdict: ActivityVerdict;
  readonly playLine: string;
  readonly activities: readonly ActivityRow[];
  readonly indoor: readonly string[];
  readonly departureWindow: string;
  readonly maskGuidance: string;
  readonly breakPlan: string;
  readonly co2Summary: string;
  readonly co2DailyKg: number;
  readonly co2WeeklyKg: number;
  readonly co2Tips: readonly string[];
  readonly planText: string;
}

function hourOfPoint(point: HourPoint): number {
  const match = /T(\d{2}):/u.exec(point.time);
  return match?.[1] != null ? Number(match[1]) : -1;
}

function averageRange(points: readonly HourPoint[], startHour: number, endHour: number): number | null {
  const valid = points.filter((point) => {
    const hour = hourOfPoint(point);
    return point.aqi != null && hour >= startHour && hour <= endHour;
  });
  if (valid.length === 0) return null;
  const total = valid.reduce((sum, point) => sum + (point.aqi ?? 0), 0);
  return Math.round(total / valid.length);
}

function findExtremes(points: readonly HourPoint[]): {
  readonly cleanest: HourExtreme | null;
  readonly worst: HourExtreme | null;
} {
  const valid = points.filter((point): point is HourPoint & { readonly aqi: number } => point.aqi != null);
  const first = valid[0];
  if (first == null) {
    return { cleanest: null, worst: null };
  }
  let minPoint = first;
  let maxPoint = first;
  for (const point of valid) {
    if (point.aqi < minPoint.aqi) minPoint = point;
    if (point.aqi > maxPoint.aqi) maxPoint = point;
  }
  return {
    cleanest: { time: minPoint.time, label: formatHourLabel(minPoint.time), aqi: minPoint.aqi },
    worst: { time: maxPoint.time, label: formatHourLabel(maxPoint.time), aqi: maxPoint.aqi },
  };
}

/**
 * Deterministically converts a live server reading and household profile into the
 * full personal day plan, activity matrix, indoor actions, CO₂ savings, and export text.
 */
export function derivePlan(reading: AirQualityResponse, household: HouseholdInput): DerivedPlan {
  if (reading.current == null) {
    throw new Error("Cannot derive a plan without a live current reading.");
  }

  const currentAqi = reading.current.aqi;
  const band = bandForAqi(currentAqi);
  const sensitiveHousehold =
    household.profile === "senior" || household.hasKids || household.hasSeniors;

  const { cleanest, worst } = findExtremes(reading.hourly);
  const morningAvg = averageRange(reading.hourly, 6, 11);
  const afternoonAvg = averageRange(reading.hourly, 12, 16);
  const eveningAvg = averageRange(reading.hourly, 17, 21);

  const dayParts: DayPartSummary[] = [
    {
      id: "morning",
      title: "Morning",
      windowLabel: "6 AM – 11 AM",
      avgAqi: morningAvg,
      text: dayPartText("morning", morningAvg, household, { cleanest }),
    },
    {
      id: "afternoon",
      title: "Afternoon",
      windowLabel: "12 PM – 4 PM",
      avgAqi: afternoonAvg,
      text: dayPartText("afternoon", afternoonAvg, household, { cleanest }),
    },
    {
      id: "evening",
      title: "Evening",
      windowLabel: "5 PM – 9 PM",
      avgAqi: eveningAvg,
      text: dayPartText("evening", eveningAvg, household, { cleanest }),
    },
  ];

  const eveningOrCurrent = eveningAvg ?? currentAqi;
  const playVerdict = verdictForAqi(eveningOrCurrent, { sensitive: true, strenuous: true });
  const playLine = playVerdictCopy(playVerdict, eveningOrCurrent);

  const activities: ActivityRow[] = [
    {
      activity: "Morning walk",
      verdict: verdictForAqi(morningAvg ?? currentAqi, { sensitive: sensitiveHousehold, strenuous: false }),
      detail: morningAvg != null ? `Morning avg AQI ${morningAvg}` : `Current AQI ${currentAqi}`,
    },
    {
      activity: "Evening child play",
      verdict: playVerdict,
      detail: `Sensitive + active check (AQI ${eveningOrCurrent})`,
    },
    {
      activity: "Outdoor jog / sport",
      verdict: verdictForAqi(currentAqi, { sensitive: sensitiveHousehold, strenuous: true }),
      detail: `High breathing rate penalty applied`,
    },
    {
      activity: "Market errands",
      verdict: verdictForAqi(afternoonAvg ?? currentAqi, { sensitive: sensitiveHousehold, strenuous: false }),
      detail: cleanest != null ? `Best near ${cleanest.label} (AQI ${cleanest.aqi})` : "Keep trips brief",
    },
    {
      activity: "Cycle / walk commute",
      verdict: verdictForAqi(currentAqi, { sensitive: sensitiveHousehold, strenuous: true }),
      detail: currentAqi >= 100 ? "Use fitted N95 if outdoors" : "Low-emission travel safe",
    },
    {
      activity: "Open windows for airing",
      verdict: verdictForAqi(cleanest?.aqi ?? currentAqi, { sensitive: false, strenuous: false }),
      detail: cleanest != null ? `Cleanest hour ${cleanest.label} (AQI ${cleanest.aqi})` : "No hourly window data",
    },
  ];

  const indoor = indoorActions(currentAqi, household, cleanest);
  const shield = commuterShield(currentAqi, cleanest, worst);
  const co2 = sustainableAlternatives(household.commuteMode, household.commuteKm);
  const timestampLabel = reading.readingTime != null ? formatIstTimestamp(reading.readingTime) : "Unavailable";

  const playTag = playVerdict === "Go" ? "OK" : playVerdict;
  const planText = [
    `Urban Air Quality Assistant — ${reading.city}`,
    `Live AQI: ${currentAqi} (${band.label})${reading.current.derived ? " [EPA-derived from PM]" : ""}`,
    `Source: ${reading.source} · Reading: ${timestampLabel}`,
    `Cleanest hour: ${cleanest != null ? `${cleanest.label} (AQI ${cleanest.aqi})` : "Unavailable"} · Worst hour: ${worst != null ? `${worst.label} (AQI ${worst.aqi})` : "Unavailable"}`,
    `Evening outdoor play (${playTag}): ${playLine}`,
    ...dayParts.map((part) => `- ${part.title} (${part.windowLabel}): ${part.text}`),
    `Indoor air: ${indoor[0]} ${indoor[1]}`,
    `Commute & mask: ${shield.maskGuidance}`,
    `Sustainable switch: ${co2.summary}`,
  ].join("\n");

  return {
    city: reading.city,
    currentAqi,
    band,
    sensitiveHousehold,
    cleanest,
    worst,
    dayParts,
    playVerdict,
    playLine,
    activities,
    indoor,
    departureWindow: shield.departureWindow,
    maskGuidance: shield.maskGuidance,
    breakPlan: shield.breakPlan,
    co2Summary: co2.summary,
    co2DailyKg: co2.dailyKgCo2Saved,
    co2WeeklyKg: co2.weeklyKgCo2Saved,
    co2Tips: co2.tips,
    planText,
  };
}

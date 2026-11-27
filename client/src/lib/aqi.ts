/** US EPA AQI band descriptor with per-theme AA contrast text token. */
export interface AqiBand {
  readonly key:
    | "good"
    | "moderate"
    | "sensitive"
    | "unhealthy"
    | "very-unhealthy"
    | "hazardous";
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly barColor: string;
  readonly textToken: string;
  readonly summary: string;
}

/** Go / Limit / Avoid verdict across activities and household groups. */
export type ActivityVerdict = "Go" | "Limit" | "Avoid";

/** Context flags adjusting how severely an AQI reading affects an activity. */
export interface VerdictOptions {
  readonly sensitive: boolean;
  readonly strenuous: boolean;
}

/** Penalty added to AQI when children, seniors, or sensitive household members are exposed. */
export const SENSITIVE_GROUP_PENALTY = 25;
/** Penalty added to AQI during vigorous physical effort such as running or sports. */
export const STRENUOUS_ACTIVITY_PENALTY = 15;
/** Maximum experienced AQI rated "Go". */
export const VERDICT_GO_MAX = 75;
/** Maximum experienced AQI rated "Limit"; above this is rated "Avoid". */
export const VERDICT_LIMIT_MAX = 150;
/** Minimum and maximum AQI values accepted by band and minute lookups. */
export const AQI_MIN = 0;
export const AQI_MAX = 500;

/** Canonical US EPA 6-band scale. */
export const AQI_BANDS: readonly AqiBand[] = Object.freeze([
  {
    key: "good",
    label: "Good",
    min: 0,
    max: 50,
    barColor: "#22c55e",
    textToken: "var(--band-good-text)",
    summary: "Clean air for outdoor play, exercise, and opening windows.",
  },
  {
    key: "moderate",
    label: "Moderate",
    min: 51,
    max: 100,
    barColor: "#eab308",
    textToken: "var(--band-moderate-text)",
    summary: "Acceptable for most people; sensitive groups should watch for mild symptoms.",
  },
  {
    key: "sensitive",
    label: "Unhealthy for Sensitive Groups",
    min: 101,
    max: 150,
    barColor: "#f97316",
    textToken: "var(--band-sensitive-text)",
    summary: "Children, seniors, and asthmatics should shorten outdoor exertion.",
  },
  {
    key: "unhealthy",
    label: "Unhealthy",
    min: 151,
    max: 200,
    barColor: "#ef4444",
    textToken: "var(--band-unhealthy-text)",
    summary: "Everyone experiences elevated exposure; move intense activity indoors.",
  },
  {
    key: "very-unhealthy",
    label: "Very Unhealthy",
    min: 201,
    max: 300,
    barColor: "#a855f7",
    textToken: "var(--band-very-text)",
    summary: "Health alert: keep windows sealed during peaks and avoid outdoor exertion.",
  },
  {
    key: "hazardous",
    label: "Hazardous",
    min: 301,
    max: 500,
    barColor: "#e11d48",
    textToken: "var(--band-hazard-text)",
    summary: "Emergency smog conditions: stay indoors with filtration and mask up if forced out.",
  },
]);

/** Conservative continuous outdoor-minute steps keyed by AQI ceiling. */
export const SAFE_MINUTE_STEPS: readonly { readonly maxAqi: number; readonly minutes: number }[] =
  Object.freeze([
    { maxAqi: 50, minutes: 120 },
    { maxAqi: 100, minutes: 75 },
    { maxAqi: 150, minutes: 45 },
    { maxAqi: 200, minutes: 25 },
    { maxAqi: 300, minutes: 10 },
    { maxAqi: 500, minutes: 0 },
  ]);

/** Clamps an AQI value to `[0, 500]` and maps it to its canonical US EPA band. */
export function bandForAqi(aqi: number): AqiBand {
  const clamped = Math.min(AQI_MAX, Math.max(AQI_MIN, Math.round(aqi)));
  for (const band of AQI_BANDS) {
    if (clamped <= band.max) {
      return band;
    }
  }
  const lastBand = AQI_BANDS.at(-1);
  if (lastBand == null) {
    throw new Error("AQI_BANDS cannot be empty.");
  }
  return lastBand;
}

/**
 * Computes an activity verdict from the *experienced* AQI.
 * Note: sensitivity and strenuous-effort penalties are ADDED (raising experienced AQI),
 * never subtracted, so vulnerable people and hard exercise are judged more strictly.
 */
export function verdictForAqi(aqi: number, options: VerdictOptions): ActivityVerdict {
  const clamped = Math.min(AQI_MAX, Math.max(AQI_MIN, aqi));
  const experienced =
    clamped +
    (options.sensitive ? SENSITIVE_GROUP_PENALTY : 0) +
    (options.strenuous ? STRENUOUS_ACTIVITY_PENALTY : 0);
  if (experienced <= VERDICT_GO_MAX) return "Go";
  if (experienced <= VERDICT_LIMIT_MAX) return "Limit";
  return "Avoid";
}

/** Returns conservative safe outdoor minutes for a given AQI and optional age multiplier. */
export function safeOutdoorMinutes(aqi: number, ageFactor = 1): number {
  const clamped = Math.min(AQI_MAX, Math.max(AQI_MIN, Math.round(aqi)));
  const factor = Math.max(0, Math.min(1, ageFactor));
  const step = SAFE_MINUTE_STEPS.find((entry) => clamped <= entry.maxAqi) ?? SAFE_MINUTE_STEPS.at(-1);
  if (step == null) return 0;
  return Math.round(step.minutes * factor);
}

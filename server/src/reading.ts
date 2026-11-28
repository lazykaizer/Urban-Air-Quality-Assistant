import { deriveAqiFromPm } from "./aqiMath";
import { SERVER_CONFIG } from "./config";
import type { RawHourlyBlock } from "./openMeteo";
import type { HourPoint, OutlookDay } from "./schema";

const MAX_OUTLOOK_DAYS = 3;

/** Validates untrusted upstream numbers, dropping strings, NaN, and Infinity. */
export function finiteOrNull(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}

function arrayValue(arr: unknown, index: number): unknown {
  if (!Array.isArray(arr) || index < 0 || index >= arr.length) {
    return undefined;
  }
  return arr[index];
}

function isoDatePart(timestamp: string): string {
  return timestamp.slice(0, 10);
}

/** Formats a Date in Asia/Kolkata wall-clock ISO prefix (`YYYY-MM-DDTHH:00`). */
export function formatIstHourPrefix(now: Date): { date: string; hourPrefix: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SERVER_CONFIG.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const map = new Map(parts.map((part) => [part.type, part.value]));
  const year = map.get("year") ?? "1970";
  const month = map.get("month") ?? "01";
  const day = map.get("day") ?? "01";
  const rawHour = map.get("hour") ?? "00";
  const hour = rawHour === "24" ? "00" : rawHour;
  const date = `${year}-${month}-${day}`;
  return { date, hourPrefix: `${date}T${hour}:00` };
}

/**
 * Resolves one hour's AQI from the feed value, else EPA-derives it from PM.
 * Returns the AQI (or `null` when neither source yields one) and whether it was derived.
 */
export function aqiForHour(
  feedAqi: number | null,
  pm25: number | null,
  pm10: number | null,
): { readonly aqi: number | null; readonly derived: boolean } {
  if (feedAqi != null) {
    return { aqi: Math.round(feedAqi), derived: false };
  }
  const derivedAqi = deriveAqiFromPm(pm25, pm10);
  return { aqi: derivedAqi, derived: derivedAqi != null };
}

/**
 * Shapes raw upstream hourly arrays into validated `HourPoint` items.
 * When `us_aqi` is blank or invalid, computes US EPA AQI from PM and sets `derived: true`.
 */
export function toHourlyPoints(hourly: RawHourlyBlock, todayIstDate?: string): HourPoint[] {
  if (!Array.isArray(hourly.time)) return [];

  const points: HourPoint[] = [];
  for (let i = 0; i < hourly.time.length; i += 1) {
    const rawTime = hourly.time[i];
    if (typeof rawTime !== "string" || rawTime.length < 13) continue;
    if (todayIstDate != null && isoDatePart(rawTime) !== todayIstDate) continue;

    const pm25 = finiteOrNull(arrayValue(hourly.pm2_5, i));
    const pm10 = finiteOrNull(arrayValue(hourly.pm10, i));
    const feedAqi = finiteOrNull(arrayValue(hourly.us_aqi, i));
    const { aqi, derived } = aqiForHour(feedAqi, pm25, pm10);
    points.push({ time: rawTime, aqi, pm25, pm10, derived });
  }
  return points;
}

/**
 * Picks the active IST hour index from today's hourly points.
 * Prefers the exact current hour if it has a valid AQI, then the latest prior hour
 * with a valid AQI, then the first valid point, or `-1` if no hour has an AQI.
 */
export function findCurrentIndex(points: readonly HourPoint[], nowIstHour: string): number {
  const exactIdx = points.findIndex((point) => point.time === nowIstHour && point.aqi != null);
  if (exactIdx >= 0) return exactIdx;

  let latestPriorIdx = -1;
  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    if (point != null && point.aqi != null && point.time <= nowIstHour) {
      latestPriorIdx = i;
    }
  }
  if (latestPriorIdx >= 0) return latestPriorIdx;

  return points.findIndex((point) => point.aqi != null);
}

/** Merges NO2 and ozone values from the extras block keyed by exact timestamp. */
export function extractExtrasByTime(
  extrasHourly: RawHourlyBlock | undefined,
): Map<string, { readonly no2: number | null; readonly ozone: number | null }> {
  const result = new Map<string, { readonly no2: number | null; readonly ozone: number | null }>();
  if (extrasHourly == null || !Array.isArray(extrasHourly.time)) {
    return result;
  }

  for (let i = 0; i < extrasHourly.time.length; i += 1) {
    const time = extrasHourly.time[i];
    if (typeof time !== "string") continue;
    const no2 = finiteOrNull(arrayValue(extrasHourly.nitrogen_dioxide, i));
    const ozone = finiteOrNull(arrayValue(extrasHourly.ozone, i));
    result.set(time, { no2, ozone });
  }
  return result;
}

/**
 * Aggregates up to 3 days of worst-AQI outlook from the extras feed,
 * dropping dates earlier than `todayIstDate`.
 */
export function buildOutlook(
  extrasHourly: RawHourlyBlock | undefined,
  todayIstDate: string,
): OutlookDay[] {
  if (extrasHourly == null || !Array.isArray(extrasHourly.time)) {
    return [];
  }

  const maxByDate = new Map<string, number>();
  for (let i = 0; i < extrasHourly.time.length; i += 1) {
    const rawTime = extrasHourly.time[i];
    if (typeof rawTime !== "string" || rawTime.length < 10) continue;
    const date = isoDatePart(rawTime);
    if (date < todayIstDate) continue;

    const feedAqi = finiteOrNull(arrayValue(extrasHourly.us_aqi, i));
    const pm25 = finiteOrNull(arrayValue(extrasHourly.pm2_5, i));
    const pm10 = finiteOrNull(arrayValue(extrasHourly.pm10, i));
    const { aqi } = aqiForHour(feedAqi, pm25, pm10);
    if (aqi == null) continue;

    const previous = maxByDate.get(date);
    if (previous == null || aqi > previous) {
      maxByDate.set(date, aqi);
    }
  }

  return [...maxByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, MAX_OUTLOOK_DAYS)
    .map(([date, maxAqi]) => ({ date, maxAqi }));
}

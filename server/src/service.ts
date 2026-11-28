import { findCity } from "./cities";
import { SERVER_CONFIG } from "./config";
import { EmptyReadingError, UnknownCityError } from "./errors";
import { fetchHourly, type RawHourlyBlock } from "./openMeteo";
import {
  buildOutlook,
  extractExtrasByTime,
  findCurrentIndex,
  formatIstHourPrefix,
  toHourlyPoints,
} from "./reading";
import type { AirQualityResponse } from "./schema";

/**
 * How long one upstream response stays fresh in the per-city cache.
 * Open-Meteo hourly data only changes once an hour, so a 10-minute TTL
 * is safe and means a repeat visit (or a refresh) costs no upstream call.
 */
export const AIR_QUALITY_CACHE_TTL_MS = SERVER_CONFIG.cacheTtlMs;

interface CachedBlock {
  readonly hourly: RawHourlyBlock;
  /** `loadAirQuality` clock time (ms) when this block was fetched. */
  readonly cachedAtMs: number;
}

/** Per-city cache of raw upstream blocks, keyed by city name only. Errors are never cached. */
const blockCache = new Map<string, CachedBlock>();

/** Clears the per-city cache. Used by tests; the server never needs to call it. */
export function clearAirQualityCache(): void {
  blockCache.clear();
}

function hasExtrasArrays(hourly: RawHourlyBlock): boolean {
  return Array.isArray(hourly.nitrogen_dioxide) || Array.isArray(hourly.ozone);
}

/**
 * Orchestrates live air-quality loading for one supported Indian city.
 *
 * One upstream fetch per cache miss: the single 3-day fetch already
 * contains every variable the plan needs (pm10, pm2_5, us_aqi,
 * nitrogen_dioxide, ozone), so today's core points, the pollutant
 * details and the 3-day outlook are all derived from the same response
 * instead of a second call. A single fetch failure is
 * fatal (fail closed) — no invented reading, no partial core.
 */
export async function loadAirQuality(
  cityName: string,
  now: Date = new Date(),
): Promise<AirQualityResponse> {
  const city = findCity(cityName);
  if (city == null) {
    throw new UnknownCityError(cityName);
  }

  const nowMs = now.getTime();
  const cached = blockCache.get(city.name);
  let hourlyBlock: RawHourlyBlock;
  if (cached != null && nowMs - cached.cachedAtMs < AIR_QUALITY_CACHE_TTL_MS) {
    hourlyBlock = cached.hourly;
  } else {
    const fetched = await fetchHourly(
      city.lat,
      city.lon,
      SERVER_CONFIG.forecastDays,
      SERVER_CONFIG.variables,
    );
    hourlyBlock = fetched.hourly;
    blockCache.set(city.name, { hourly: hourlyBlock, cachedAtMs: nowMs });
  }

  const { date: todayIstDate, hourPrefix: nowIstHour } = formatIstHourPrefix(now);
  const extrasOk = hasExtrasArrays(hourlyBlock);

  let hourly = toHourlyPoints(hourlyBlock, todayIstDate);
  if (hourly.length === 0) {
    // Midnight IST rollover: today's slice can be empty when the feed's
    // first day is still the previous UTC date — fall back to the whole block.
    hourly = toHourlyPoints(hourlyBlock);
  }

  const extrasByTime = extractExtrasByTime(hourlyBlock);
  const outlook = buildOutlook(hourlyBlock, todayIstDate);

  const currentIdx = findCurrentIndex(hourly, nowIstHour);
  const currentPoint = hourly[currentIdx];
  if (currentPoint == null || currentPoint.aqi == null) {
    throw new EmptyReadingError(hourly, outlook, extrasOk);
  }

  const extra = extrasByTime.get(currentPoint.time);
  return {
    ok: true,
    city: city.name,
    source: SERVER_CONFIG.source,
    error: null,
    detail: null,
    readingTime: currentPoint.time,
    fetchedAt: now.toISOString(),
    current: {
      aqi: currentPoint.aqi,
      pm25: currentPoint.pm25,
      pm10: currentPoint.pm10,
      no2: extra?.no2 ?? null,
      ozone: extra?.ozone ?? null,
      derived: currentPoint.derived,
    },
    hourly,
    outlook,
    extrasOk,
  };
}

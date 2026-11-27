import { findCity } from "./cities";
import { SERVER_CONFIG } from "./config";
import { EmptyReadingError, UnknownCityError } from "./errors";
import { fetchHourly } from "./openMeteo";
import {
  buildOutlook,
  extractExtrasByTime,
  findCurrentIndex,
  formatIstHourPrefix,
  toHourlyPoints,
} from "./reading";
import type { AirQualityResponse } from "./schema";

/**
 * Orchestrates live air-quality loading for one supported Indian city.
 * Fires the core 1-day fetch and 3-day extras fetch in parallel; only core failure is fatal.
 */
export async function loadAirQuality(
  cityName: string,
  now: Date = new Date(),
): Promise<AirQualityResponse> {
  const city = findCity(cityName);
  if (city == null) {
    throw new UnknownCityError(cityName);
  }

  const [coreResult, extrasResult] = await Promise.allSettled([
    fetchHourly(
      city.lat,
      city.lon,
      SERVER_CONFIG.coreForecastDays,
      SERVER_CONFIG.coreVariables,
    ),
    fetchHourly(
      city.lat,
      city.lon,
      SERVER_CONFIG.extrasForecastDays,
      SERVER_CONFIG.extrasVariables,
    ),
  ]);

  if (coreResult.status === "rejected") {
    throw coreResult.reason;
  }

  const { date: todayIstDate, hourPrefix: nowIstHour } = formatIstHourPrefix(now);
  const extrasOk = extrasResult.status === "fulfilled";
  const extrasHourly = extrasResult.status === "fulfilled" ? extrasResult.value.hourly : undefined;

  let hourly = toHourlyPoints(coreResult.value.hourly, todayIstDate);
  if (hourly.length === 0 && extrasHourly != null) {
    hourly = toHourlyPoints(extrasHourly, todayIstDate);
  }
  if (hourly.length === 0) {
    hourly = toHourlyPoints(coreResult.value.hourly);
  }

  const extrasByTime = extractExtrasByTime(extrasHourly);
  const outlook = buildOutlook(extrasHourly, todayIstDate);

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

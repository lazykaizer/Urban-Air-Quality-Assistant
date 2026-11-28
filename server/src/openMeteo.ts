import { SERVER_CONFIG } from "./config";
import { UpstreamUnreachableError } from "./errors";

/** Canonical Open-Meteo endpoint URL (re-exported from `SERVER_CONFIG`). */
export const OPEN_METEO_BASE_URL = SERVER_CONFIG.openMeteoBaseUrl;
/** Canonical upstream timeout in milliseconds (re-exported from `SERVER_CONFIG`). */
export const UPSTREAM_TIMEOUT_MS = SERVER_CONFIG.timeoutMs;
/** Canonical IST timezone string (re-exported from `SERVER_CONFIG`). */
export const TIMEZONE = SERVER_CONFIG.timezone;
/** Forecast days for the single upstream fetch (re-exported from `SERVER_CONFIG`). */
export const FORECAST_DAYS = SERVER_CONFIG.forecastDays;
/** Hourly variables for the single upstream fetch (re-exported from `SERVER_CONFIG`). */
export const FETCH_VARIABLES = SERVER_CONFIG.variables;

/** Raw `hourly` block shape returned by Open-Meteo. */
export interface RawHourlyBlock {
  readonly time?: unknown;
  readonly us_aqi?: unknown;
  readonly pm2_5?: unknown;
  readonly pm10?: unknown;
  readonly nitrogen_dioxide?: unknown;
  readonly ozone?: unknown;
}

/** Raw JSON payload returned by Open-Meteo Air Quality API. */
export interface RawOpenMeteoResponse {
  readonly hourly: RawHourlyBlock;
}

/** Builds a deterministic Open-Meteo URL solely from server-side coordinates and config. */
export function buildOpenMeteoUrl(
  lat: number,
  lon: number,
  forecastDays: number,
  variables: readonly string[],
): string {
  const url = new URL(OPEN_METEO_BASE_URL);
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("hourly", variables.join(","));
  url.searchParams.set("timezone", TIMEZONE);
  url.searchParams.set("forecast_days", String(forecastDays));
  return url.toString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Fetches hourly air-quality arrays from Open-Meteo with a hard 20-second timeout.
 * Rejects non-OK HTTP responses and malformed JSON structures as `UpstreamUnreachableError`.
 */
export async function fetchHourly(
  lat: number,
  lon: number,
  forecastDays: number,
  variables: readonly string[],
): Promise<RawOpenMeteoResponse> {
  const url = buildOpenMeteoUrl(lat, lon, forecastDays, variables);
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, UPSTREAM_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new UpstreamUnreachableError(`Open-Meteo returned HTTP ${response.status}.`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !isRecord(payload.hourly) || !Array.isArray(payload.hourly.time)) {
      throw new UpstreamUnreachableError("Open-Meteo response was missing hourly time series.");
    }

    // Build the block field-by-field instead of casting the untrusted
    // payload: every value stays `unknown` until `reading.ts` validates it.
    const hourly = payload.hourly;
    return {
      hourly: {
        time: hourly.time,
        us_aqi: hourly.us_aqi,
        pm2_5: hourly.pm2_5,
        pm10: hourly.pm10,
        nitrogen_dioxide: hourly.nitrogen_dioxide,
        ozone: hourly.ozone,
      },
    };
  } catch (err: unknown) {
    if (err instanceof UpstreamUnreachableError) {
      throw err;
    }
    const reason = err instanceof Error ? err.message : "Network request failed";
    throw new UpstreamUnreachableError(reason);
  } finally {
    clearTimeout(timer);
  }
}

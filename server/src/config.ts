/**
 * Immutable server configuration for upstream Open-Meteo CAMS requests.
 * Frozen at module load so runtime code cannot mutate fetch policy.
 */
export interface ServerConfig {
  /** Human-readable attribution label shown on every live reading. */
  readonly source: string;
  /** Base HTTPS endpoint for Open-Meteo Air Quality forecasts. */
  readonly openMeteoBaseUrl: string;
  /** Hard timeout in milliseconds for each upstream fetch. */
  readonly timeoutMs: number;
  /** Target wall-clock timezone requested from Open-Meteo and used for today's day slice. */
  readonly timezone: string;
  /** Number of forecast days for the single upstream fetch (core reading, pollutant details and outlook all come from it). */
  readonly forecastDays: number;
  /** Hourly variables fetched by the single upstream call. */
  readonly variables: readonly string[];
  /**
   * Per-city cache lifetime in milliseconds. Hourly upstream data only
   * changes once an hour, so 10 minutes is safe; errors are never cached.
   * Single source of truth for the 10-minute window: the client's
   * `staleTime` and the HTTP `Cache-Control: max-age` are both derived
   * from this value, never hard-coded separately.
   */
  readonly cacheTtlMs: number;
}

/** Canonical, deeply frozen server configuration. */
export const SERVER_CONFIG: ServerConfig = Object.freeze({
  source: "Open-Meteo Air Quality API (CAMS)",
  openMeteoBaseUrl: "https://air-quality-api.open-meteo.com/v1/air-quality",
  timeoutMs: 20_000,
  timezone: "Asia/Kolkata",
  forecastDays: 3,
  variables: Object.freeze(["pm10", "pm2_5", "us_aqi", "nitrogen_dioxide", "ozone"]),
  cacheTtlMs: 600_000,
});

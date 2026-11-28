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
  /** Number of forecast days for the core reading fetch. */
  readonly coreForecastDays: number;
  /** Number of forecast days for the non-fatal extras and outlook fetch. */
  readonly extrasForecastDays: number;
  /** Hourly variables needed for the core AQI reading and hourly bar chart. */
  readonly coreVariables: readonly string[];
  /** Hourly variables fetched for pollutant details and the 3-day outlook. */
  readonly extrasVariables: readonly string[];
  /**
   * Per-city cache lifetime in milliseconds. Hourly upstream data only
   * changes once an hour, so 10 minutes is safe; errors are never cached.
   */
  readonly cacheTtlMs: number;
}

/** Canonical, deeply frozen server configuration. */
export const SERVER_CONFIG: ServerConfig = Object.freeze({
  source: "Open-Meteo Air Quality API (CAMS)",
  openMeteoBaseUrl: "https://air-quality-api.open-meteo.com/v1/air-quality",
  timeoutMs: 20_000,
  timezone: "Asia/Kolkata",
  coreForecastDays: 1,
  extrasForecastDays: 3,
  coreVariables: Object.freeze(["pm10", "pm2_5", "us_aqi"]),
  extrasVariables: Object.freeze(["pm10", "pm2_5", "us_aqi", "nitrogen_dioxide", "ozone"]),
  cacheTtlMs: 600_000,
});

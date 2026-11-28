import { describe, expect, it } from "bun:test";
import { SERVER_CONFIG } from "../server/src/config";
import {
  FETCH_VARIABLES,
  FORECAST_DAYS,
  OPEN_METEO_BASE_URL,
  TIMEZONE,
  UPSTREAM_TIMEOUT_MS,
} from "../server/src/openMeteo";

describe("frozen server config", () => {
  it("freezes SERVER_CONFIG and variable arrays", () => {
    expect(Object.isFrozen(SERVER_CONFIG)).toBe(true);
    expect(Object.isFrozen(SERVER_CONFIG.variables)).toBe(true);
  });

  it("pins fetch policy values and single-source re-exports", () => {
    expect(OPEN_METEO_BASE_URL).toBe(SERVER_CONFIG.openMeteoBaseUrl);
    expect(UPSTREAM_TIMEOUT_MS).toBe(20_000);
    expect(TIMEZONE).toBe("Asia/Kolkata");
    expect(FORECAST_DAYS).toBe(3);
    expect(FETCH_VARIABLES).toEqual(["pm10", "pm2_5", "us_aqi", "nitrogen_dioxide", "ozone"]);
  });

  it("pins the 10-minute per-city cache TTL", () => {
    expect(SERVER_CONFIG.cacheTtlMs).toBe(600_000);
  });
});

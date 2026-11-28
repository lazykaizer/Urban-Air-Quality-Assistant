import { describe, expect, it } from "bun:test";
import { SERVER_CONFIG } from "../server/src/config";
import {
  CORE_FORECAST_DAYS,
  CORE_VARIABLES,
  EXTRAS_FORECAST_DAYS,
  EXTRAS_VARIABLES,
  OPEN_METEO_BASE_URL,
  TIMEZONE,
  UPSTREAM_TIMEOUT_MS,
} from "../server/src/openMeteo";

describe("frozen server config", () => {
  it("freezes SERVER_CONFIG and variable arrays", () => {
    expect(Object.isFrozen(SERVER_CONFIG)).toBe(true);
    expect(Object.isFrozen(SERVER_CONFIG.coreVariables)).toBe(true);
    expect(Object.isFrozen(SERVER_CONFIG.extrasVariables)).toBe(true);
  });

  it("pins fetch policy values and single-source re-exports", () => {
    expect(OPEN_METEO_BASE_URL).toBe(SERVER_CONFIG.openMeteoBaseUrl);
    expect(UPSTREAM_TIMEOUT_MS).toBe(20_000);
    expect(TIMEZONE).toBe("Asia/Kolkata");
    expect(CORE_FORECAST_DAYS).toBe(1);
    expect(EXTRAS_FORECAST_DAYS).toBe(3);
    for (const v of CORE_VARIABLES) {
      expect(EXTRAS_VARIABLES).toContain(v);
    }
  });

  it("pins the 10-minute per-city cache TTL", () => {
    expect(SERVER_CONFIG.cacheTtlMs).toBe(600_000);
  });
});

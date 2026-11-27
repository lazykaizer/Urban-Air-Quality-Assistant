import { describe, expect, it } from "bun:test";
import { MAX_US_AQI, deriveAqiFromPm } from "../server/src/aqiMath";

describe("deriveAqiFromPm", () => {
  it("returns null when both inputs are null or invalid", () => {
    expect(deriveAqiFromPm(null, null)).toBeNull();
    expect(deriveAqiFromPm(Number.NaN, -5)).toBeNull();
    expect(deriveAqiFromPm(Number.POSITIVE_INFINITY, null)).toBeNull();
  });

  it("matches exact US EPA PM2.5 breakpoint endpoints", () => {
    expect(deriveAqiFromPm(0, null)).toBe(0);
    expect(deriveAqiFromPm(12, null)).toBe(50);
    expect(deriveAqiFromPm(12.1, null)).toBe(51);
    expect(deriveAqiFromPm(35.4, null)).toBe(100);
    expect(deriveAqiFromPm(55.4, null)).toBe(150);
    expect(deriveAqiFromPm(150.4, null)).toBe(200);
    expect(deriveAqiFromPm(250.4, null)).toBe(300);
    expect(deriveAqiFromPm(350.4, null)).toBe(400);
    expect(deriveAqiFromPm(500.4, null)).toBe(MAX_US_AQI);
  });

  it("matches exact US EPA PM10 breakpoint endpoints", () => {
    expect(deriveAqiFromPm(null, 54)).toBe(50);
    expect(deriveAqiFromPm(null, 154)).toBe(100);
    expect(deriveAqiFromPm(null, 254)).toBe(150);
    expect(deriveAqiFromPm(null, 604)).toBe(MAX_US_AQI);
  });

  it("interpolates mid-segment and caps above 500", () => {
    const mid = deriveAqiFromPm(23.75, null);
    expect(mid).toBeGreaterThan(51);
    expect(mid).toBeLessThan(100);
    expect(deriveAqiFromPm(999, 999)).toBe(MAX_US_AQI);
  });

  it("returns the highest valid sub-index", () => {
    expect(deriveAqiFromPm(10, 254)).toBe(150);
    expect(deriveAqiFromPm(150.4, 54)).toBe(200);
  });
});

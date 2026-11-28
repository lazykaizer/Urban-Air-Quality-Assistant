import { describe, expect, it } from "bun:test";
import { derivePlan } from "../client/src/lib/plan";
import type { AirQualityResponse } from "../server/src/schema";

const BASE_READING: AirQualityResponse = {
  ok: true,
  city: "Delhi",
  source: "Open-Meteo Air Quality API (CAMS)",
  error: null,
  detail: null,
  readingTime: "2026-11-27T14:00",
  fetchedAt: "2026-11-27T08:30:00.000Z",
  current: {
    aqi: 180,
    pm25: 90,
    pm10: 140,
    no2: 35,
    ozone: 85,
    derived: false,
  },
  hourly: [
    { time: "2026-11-27T07:00", aqi: 210, pm25: 110, pm10: 160, derived: false },
    { time: "2026-11-27T14:00", aqi: 120, pm25: 45, pm10: 70, derived: false },
    { time: "2026-11-27T19:00", aqi: 240, pm25: 130, pm10: 180, derived: false },
  ],
  outlook: [{ date: "2026-11-27", maxAqi: 240 }],
  extrasOk: true,
};

describe("plan derivation", () => {
  it("computes extremes, day-part averages, sensitive household flag, and 6 activities", () => {
    const plan = derivePlan(BASE_READING, {
      profile: "parent",
      hasKids: true,
      hasSeniors: false,
      commuteMode: "car",
      commuteKm: 12,
      hasPurifier: true,
      hasPlants: false,
    });

    expect(plan.cleanest?.aqi).toBe(120);
    expect(plan.worst?.aqi).toBe(240);
    expect(plan.sensitiveHousehold).toBe(true);
    expect(plan.dayParts[0]?.avgAqi).toBe(210);
    expect(plan.dayParts[1]?.avgAqi).toBe(120);
    expect(plan.dayParts[2]?.avgAqi).toBe(240);
    expect(plan.activities.length).toBe(6);
    expect(plan.playVerdict).toBe("Avoid");
    expect(plan.planText).toContain("Evening outdoor play (Avoid):");
    expect(plan.co2DailyKg).toBe(3.36);
  });

  it("handles empty hourly arrays gracefully with unavailable placeholders", () => {
    const sparse: AirQualityResponse = {
      ...BASE_READING,
      current: { ...BASE_READING.current!, aqi: 30 },
      hourly: [],
    };
    const plan = derivePlan(sparse, {
      profile: "professional",
      hasKids: false,
      hasSeniors: false,
      commuteMode: "walk",
      commuteKm: 2,
      hasPurifier: false,
      hasPlants: false,
    });
    expect(plan.cleanest).toBeNull();
    expect(plan.worst).toBeNull();
    expect(plan.playVerdict).toBe("Go");
    expect(plan.planText).toContain("Cleanest hour: Unavailable");
    expect(plan.planText).toContain("Evening outdoor play (OK):");
  });

  it("refuses to derive a plan without a live current reading", () => {
    expect(() =>
      derivePlan({ ...BASE_READING, current: null }, { profile: "parent", hasKids: true, hasSeniors: false, commuteMode: "car", commuteKm: 10, hasPurifier: false, hasPlants: false }),
    ).toThrow("Cannot derive a plan without a live current reading.");
  });
});

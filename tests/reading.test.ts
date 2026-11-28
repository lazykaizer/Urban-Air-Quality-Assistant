import { describe, expect, it } from "bun:test";
import {
  buildOutlook,
  extractExtrasByTime,
  findCurrentIndex,
  finiteOrNull,
  toHourlyPoints,
} from "../server/src/reading";

describe("reading shaping", () => {
  it("drops non-finite or wrongly typed values", () => {
    expect(finiteOrNull(42)).toBe(42);
    expect(finiteOrNull(Number.NaN)).toBeNull();
    expect(finiteOrNull(Number.POSITIVE_INFINITY)).toBeNull();
    expect(finiteOrNull("42")).toBeNull();
    expect(finiteOrNull(-1)).toBeNull();
  });

  it("passes through feed AQI and derives AQI from PM when blank", () => {
    const points = toHourlyPoints(
      {
        time: ["2026-11-27T08:00", "2026-11-27T09:00", "2026-11-28T00:00"],
        us_aqi: [145, null, 90],
        pm2_5: [50, 35.4, 20],
        pm10: [70, 54, 40],
      },
      "2026-11-27",
    );
    expect(points.length).toBe(2);
    expect(points[0]).toEqual({
      time: "2026-11-27T08:00",
      aqi: 145,
      pm25: 50,
      pm10: 70,
      derived: false,
    });
    expect(points[1]).toEqual({
      time: "2026-11-27T09:00",
      aqi: 100,
      pm25: 35.4,
      pm10: 54,
      derived: true,
    });
  });

  it("selects current hour index or falls back to latest prior valid hour", () => {
    const points = toHourlyPoints({
      time: ["2026-11-27T06:00", "2026-11-27T10:00", "2026-11-27T14:00"],
      us_aqi: [120, null, 180],
      pm2_5: [40, null, 70],
      pm10: [60, null, 90],
    });
    expect(findCurrentIndex(points, "2026-11-27T14:00")).toBe(2);
    expect(findCurrentIndex(points, "2026-11-27T10:00")).toBe(0);
    expect(findCurrentIndex(points, "2026-11-27T04:00")).toBe(0);
  });

  it("merges extras by timestamp and builds up to 3-day outlook dropping past dates", () => {
    const extras = {
      time: [
        "2026-11-26T23:00",
        "2026-11-27T14:00",
        "2026-11-27T18:00",
        "2026-11-28T10:00",
        "2026-11-29T10:00",
        "2026-11-30T10:00",
      ],
      us_aqi: [250, 120, 190, 140, 110, 80],
      nitrogen_dioxide: [15, 22, 30, 12, 10, 8],
      ozone: [40, 95, 60, 70, 65, 55],
    };
    const byTime = extractExtrasByTime(extras);
    expect(byTime.get("2026-11-27T14:00")).toEqual({ no2: 22, ozone: 95 });
    expect(byTime.get("2026-11-27T15:00")).toBeUndefined();

    const outlook = buildOutlook(extras, "2026-11-27");
    expect(outlook).toEqual([
      { date: "2026-11-27", maxAqi: 190 },
      { date: "2026-11-28", maxAqi: 140 },
      { date: "2026-11-29", maxAqi: 110 },
    ]);
  });

  it("returns empty extras and outlook when the feed block is missing", () => {
    const noBlock = {} as Parameters<typeof extractExtrasByTime>[0];
    expect(extractExtrasByTime(noBlock).size).toBe(0);
    expect(buildOutlook(noBlock, "2026-11-27")).toEqual([]);
  });
});

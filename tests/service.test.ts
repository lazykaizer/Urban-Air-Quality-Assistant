import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { getAirQuality } from "../server/src/actions";
import {
  EmptyReadingError,
  UnknownCityError,
  UpstreamUnreachableError,
} from "../server/src/errors";
import {
  AIR_QUALITY_CACHE_TTL_MS,
  clearAirQualityCache,
  loadAirQuality,
} from "../server/src/service";

const realFetch = globalThis.fetch;

beforeEach(() => {
  clearAirQualityCache();
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

// 14:02 IST
const FIXED_NOW = new Date("2026-11-27T08:32:00.000Z");

function threeDayPayload(): Record<string, unknown> {
  return {
    hourly: {
      time: ["2026-11-27T14:00", "2026-11-28T12:00", "2026-11-29T12:00"],
      us_aqi: [163, 130, 90],
      pm2_5: [75.9, 55, 30],
      pm10: [78, 60, 35],
      nitrogen_dioxide: [20, 18, 12],
      ozone: [180, 150, 120],
    },
  };
}

function okResponse(payload: Record<string, unknown>): Response {
  return new Response(JSON.stringify(payload), { status: 200 });
}

describe("service orchestration", () => {
  it("rejects unknown city before touching fetch", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}");
    }) as unknown as typeof fetch;

    await expect(loadAirQuality("Gotham", FIXED_NOW)).rejects.toBeInstanceOf(UnknownCityError);
    expect(called).toBe(false);
  });

  it("makes exactly one upstream fetch and derives core, extras and outlook from it", async () => {
    const urls: string[] = [];
    globalThis.fetch = (async (input: string | URL | Request) => {
      urls.push(String(input));
      return okResponse(threeDayPayload());
    }) as unknown as typeof fetch;

    const result = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("forecast_days=3");
    expect(urls[0]).toContain("nitrogen_dioxide");
    expect(result.ok).toBe(true);
    expect(result.extrasOk).toBe(true);
    expect(result.current?.aqi).toBe(163);
    expect(result.current?.no2).toBe(20);
    expect(result.current?.ozone).toBe(180);
    expect(result.hourly).toHaveLength(1);
    expect(result.outlook.map((day) => day.date)).toEqual([
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
    ]);
  });

  it("serves a repeat request for the same city from cache with no second fetch", async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return okResponse(threeDayPayload());
    }) as unknown as typeof fetch;

    const first = await loadAirQuality("Mumbai", FIXED_NOW);
    const second = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(calls).toBe(1);
    expect(second.readingTime).toBe(first.readingTime);
    expect(second.current?.aqi).toBe(first.current?.aqi);

    // A different city is a different cache key and fetches again.
    await loadAirQuality("Delhi", FIXED_NOW);
    expect(calls).toBe(2);
  });

  it("refetches after the 10-minute cache TTL expires", async () => {
    expect(AIR_QUALITY_CACHE_TTL_MS).toBe(600_000);
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return okResponse(threeDayPayload());
    }) as unknown as typeof fetch;

    await loadAirQuality("Mumbai", FIXED_NOW);
    const elevenMinutesLater = new Date(FIXED_NOW.getTime() + 11 * 60_000);
    await loadAirQuality("Mumbai", elevenMinutesLater);
    expect(calls).toBe(2);
  });

  it("does not cache errors: a failed fetch is retried on the next call", async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      if (calls === 1) return new Response("down", { status: 500 });
      return okResponse(threeDayPayload());
    }) as unknown as typeof fetch;

    await expect(loadAirQuality("Mumbai", FIXED_NOW)).rejects.toBeInstanceOf(
      UpstreamUnreachableError,
    );
    const recovered = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(recovered.ok).toBe(true);
    expect(calls).toBe(2);
  });

  it("fails closed on a single upstream failure and reports it on the wire", async () => {
    globalThis.fetch = (async () => new Response("down", { status: 500 })) as unknown as typeof fetch;

    await expect(loadAirQuality("Mumbai", FIXED_NOW)).rejects.toBeInstanceOf(
      UpstreamUnreachableError,
    );
    const wire = await getAirQuality({ city: "Mumbai" });
    expect(wire.ok).toBe(false);
    expect(wire.code).toBe("UPSTREAM_UNREACHABLE");
    expect(wire.current).toBeNull();
  });

  it("derives AQI from PM when the feed AQI is blank", async () => {
    globalThis.fetch = (async () =>
      okResponse({
        hourly: {
          time: ["2026-11-27T14:00"],
          us_aqi: [null],
          pm2_5: [35.4],
          pm10: [50],
          nitrogen_dioxide: [20],
          ozone: [180],
        },
      })) as unknown as typeof fetch;

    const derived = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(derived.current?.aqi).toBe(100);
    expect(derived.current?.derived).toBe(true);
    expect(derived.extrasOk).toBe(true);
    expect(derived.current?.no2).toBe(20);
    expect(derived.current?.ozone).toBe(180);
  });

  it("reports extras as unavailable when NO2/ozone arrays are missing", async () => {
    globalThis.fetch = (async () =>
      okResponse({
        hourly: {
          time: ["2026-11-27T14:00"],
          us_aqi: [163],
          pm2_5: [75.9],
          pm10: [78],
        },
      })) as unknown as typeof fetch;

    const result = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(result.ok).toBe(true);
    expect(result.extrasOk).toBe(false);
    expect(result.current?.no2).toBeNull();
    expect(result.current?.ozone).toBeNull();
    // The outlook is still built from the AQI/PM series that did arrive.
    expect(result.outlook).toHaveLength(1);
  });

  it("throws EmptyReadingError carrying partials when hours have no usable reading", async () => {
    globalThis.fetch = (async () =>
      okResponse({
        hourly: {
          time: ["2026-11-27T14:00", "2026-11-28T12:00"],
          us_aqi: [null, 130],
          pm2_5: [null, 55],
          pm10: [null, 60],
        },
      })) as unknown as typeof fetch;

    await expect(loadAirQuality("Delhi", FIXED_NOW)).rejects.toBeInstanceOf(EmptyReadingError);
    const wire = await getAirQuality({ city: "InvalidCity" });
    expect(wire.ok).toBe(false);
    expect(wire.code).toBe("UNKNOWN_CITY");
  });

  it("handles 00:00-05:29 IST when the feed's first day is the previous UTC date", async () => {
    // 00:20 IST on 2026-11-28 (18:50 UTC on 2026-11-27)
    const midnightIst = new Date("2026-11-27T18:50:00.000Z");
    globalThis.fetch = (async () =>
      okResponse({
        hourly: {
          time: ["2026-11-27T23:00", "2026-11-28T00:00"],
          us_aqi: [158, 162],
          pm2_5: [49.6, 52],
          pm10: [51, 54],
          nitrogen_dioxide: [21, 23],
          ozone: [105, 98],
        },
      })) as unknown as typeof fetch;

    const result = await loadAirQuality("Mumbai", midnightIst);
    expect(result.ok).toBe(true);
    expect(result.readingTime).toBe("2026-11-28T00:00");
    expect(result.current?.aqi).toBe(162);
  });

  it("preserves partial hourly/outlook data on the wire when the reading is empty", async () => {
    // Build the payload around the real clock's IST date, so the test
    // does not depend on which day it runs: today's hour has no usable
    // reading, but tomorrow's does, giving a partial outlook.
    const { formatIstHourPrefix } = await import("../server/src/reading");
    const { date: today } = formatIstHourPrefix(new Date());
    const tomorrow = new Date(`${today}T00:00:00Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const tomorrowDate = tomorrow.toISOString().slice(0, 10);
    globalThis.fetch = (async () =>
      okResponse({
        hourly: {
          time: [`${today}T00:00`, `${tomorrowDate}T12:00`],
          us_aqi: [null, 130],
          pm2_5: [null, 55],
          pm10: [null, 60],
        },
      })) as unknown as typeof fetch;

    const wire = await getAirQuality({ city: "Delhi" });
    expect(wire.ok).toBe(false);
    expect(wire.code).toBe("EMPTY_READING");
    expect(wire.hourly).toHaveLength(1);
    expect(wire.outlook).toHaveLength(1);
    expect(wire.extrasOk).toBe(false);
  });

  it("echoes a non-enum city name on the wire instead of dropping it", async () => {
    const wire = await getAirQuality({ city: "Gotham" });
    expect(wire.ok).toBe(false);
    expect(wire.code).toBe("UNKNOWN_CITY");
    expect(wire.city).toBe("Gotham");
  });

  it("falls back to the whole feed when today's slice is empty", async () => {
    globalThis.fetch = (async () =>
      okResponse({
        hourly: {
          time: ["2026-11-26T14:00"],
          us_aqi: [120],
          pm2_5: [55],
          pm10: [60],
          nitrogen_dioxide: [18],
          ozone: [140],
        },
      })) as unknown as typeof fetch;

    const result = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(result.ok).toBe(true);
    expect(result.readingTime).toBe("2026-11-26T14:00");
    expect(result.current?.aqi).toBe(120);
  });

  it("returns an empty city name on the wire for a non-object input", async () => {
    const wire = await getAirQuality("Mumbai");
    expect(wire.ok).toBe(false);
    expect(wire.code).toBe("UNKNOWN_CITY");
    expect(wire.city).toBe("");
  });
});

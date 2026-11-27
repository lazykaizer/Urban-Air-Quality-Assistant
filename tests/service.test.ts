import { afterEach, describe, expect, it } from "bun:test";
import { getAirQuality } from "../server/src/actions";
import {
  EmptyReadingError,
  UnknownCityError,
  UpstreamUnreachableError,
} from "../server/src/errors";
import { loadAirQuality } from "../server/src/service";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

// 14:02 IST
const FIXED_NOW = new Date("2026-11-27T08:32:00.000Z");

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

  it("loads core and extras in parallel and tolerates extras failure", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("forecast_days=1")) {
        return new Response(
          JSON.stringify({
            hourly: {
              time: ["2026-11-27T14:00"],
              us_aqi: [163],
              pm2_5: [75.9],
              pm10: [78],
            },
          }),
          { status: 200 },
        );
      }
      return new Response("extras down", { status: 503 });
    }) as unknown as typeof fetch;

    const result = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(result.ok).toBe(true);
    expect(result.extrasOk).toBe(false);
    expect(result.current?.aqi).toBe(163);
    expect(result.current?.no2).toBeNull();
    expect(result.outlook).toEqual([]);
  });

  it("derives AQI from PM at service level and fails fatally when core fails", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("forecast_days=1")) {
        return new Response(
          JSON.stringify({
            hourly: {
              time: ["2026-11-27T14:00"],
              us_aqi: [null],
              pm2_5: [35.4],
              pm10: [50],
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          hourly: {
            time: ["2026-11-27T14:00"],
            us_aqi: [100],
            nitrogen_dioxide: [20],
            ozone: [180],
          },
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const derived = await loadAirQuality("Mumbai", FIXED_NOW);
    expect(derived.current?.aqi).toBe(100);
    expect(derived.current?.derived).toBe(true);
    expect(derived.extrasOk).toBe(true);
    expect(derived.current?.no2).toBe(20);
    expect(derived.current?.ozone).toBe(180);

    globalThis.fetch = (async () => new Response("down", { status: 500 })) as unknown as typeof fetch;
    await expect(loadAirQuality("Mumbai", FIXED_NOW)).rejects.toBeInstanceOf(
      UpstreamUnreachableError,
    );
  });

  it("throws EmptyReadingError carrying partials when core hours have no usable reading", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("forecast_days=1")) {
        return new Response(
          JSON.stringify({
            hourly: { time: ["2026-11-27T14:00"], us_aqi: [null], pm2_5: [null], pm10: [null] },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          hourly: { time: ["2026-11-28T12:00"], us_aqi: [130] },
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    await expect(loadAirQuality("Delhi", FIXED_NOW)).rejects.toBeInstanceOf(EmptyReadingError);
    const wire = await getAirQuality({ city: "InvalidCity" });
    expect(wire.ok).toBe(false);
    expect(wire.code).toBe("UNKNOWN_CITY");
  });

  it("handles 00:00-05:29 IST when forecast_days=1 returns previous UTC date", async () => {
    // 00:20 IST on 2026-11-28 (18:50 UTC on 2026-11-27)
    const midnightIst = new Date("2026-11-27T18:50:00.000Z");
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("forecast_days=1")) {
        return new Response(
          JSON.stringify({
            hourly: {
              time: ["2026-11-27T23:00"],
              us_aqi: [158],
              pm2_5: [49.6],
              pm10: [51],
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          hourly: {
            time: ["2026-11-27T23:00", "2026-11-28T00:00"],
            us_aqi: [158, 162],
            pm2_5: [49.6, 52],
            pm10: [51, 54],
            nitrogen_dioxide: [21, 23],
            ozone: [105, 98],
          },
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const result = await loadAirQuality("Mumbai", midnightIst);
    expect(result.ok).toBe(true);
    expect(result.readingTime).toBe("2026-11-28T00:00");
    expect(result.current?.aqi).toBe(162);
  });
});

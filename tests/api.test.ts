import { afterEach, describe, expect, it } from "bun:test";
import { fetchAirQuality } from "../client/src/api";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function stubFetch(body: string): void {
  globalThis.fetch = (async () => new Response(body, { status: 200 })) as unknown as typeof fetch;
}

describe("air-quality API client", () => {
  it("returns a well-shaped server response", async () => {
    stubFetch(
      JSON.stringify({
        ok: true,
        city: "Mumbai",
        source: "Open-Meteo Air Quality API (CAMS)",
        error: null,
        detail: null,
        readingTime: "2026-11-28T12:00",
        fetchedAt: "2026-11-28T06:30:00.000Z",
        current: { aqi: 151, pm25: 60.8, pm10: 61.5, no2: 20.4, ozone: 224, derived: false },
        hourly: [],
        outlook: [],
        extrasOk: true,
      }),
    );

    const result = await fetchAirQuality({ city: "Mumbai" });
    expect(result.ok).toBe(true);
    expect(result.city).toBe("Mumbai");
    expect(result.current?.aqi).toBe(151);
  });

  it("rejects a response without the expected shape instead of trusting it", async () => {
    stubFetch(JSON.stringify({ unexpected: "payload" }));

    await expect(fetchAirQuality({ city: "Mumbai" })).rejects.toThrow(
      "Unexpected air-quality response shape",
    );
  });

  it("rejects a non-object JSON payload", async () => {
    stubFetch(JSON.stringify("just a string"));

    await expect(fetchAirQuality({ city: "Mumbai" })).rejects.toThrow(
      "Unexpected air-quality response shape",
    );
  });
});

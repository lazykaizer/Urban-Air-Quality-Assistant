import { afterEach, describe, expect, it } from "bun:test";
import { UpstreamUnreachableError } from "../server/src/errors";
import { buildOpenMeteoUrl, fetchHourly } from "../server/src/openMeteo";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("openMeteo fetch wrapper", () => {
  it("builds URLs using coordinates, variables, and IST timezone only", () => {
    const url = buildOpenMeteoUrl(19.076, 72.8777, 1, ["pm10", "pm2_5", "us_aqi"]);
    expect(url).toContain("latitude=19.076");
    expect(url).toContain("longitude=72.8777");
    expect(url).toContain("timezone=Asia%2FKolkata");
    expect(url).toContain("forecast_days=1");
  });

  it("surfaces HTTP status errors and rejects malformed payloads", async () => {
    globalThis.fetch = (async () =>
      new Response("bad gateway", { status: 502 })) as unknown as typeof fetch;

    await expect(fetchHourly(19.076, 72.8777, 1, ["us_aqi"])).rejects.toBeInstanceOf(
      UpstreamUnreachableError,
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ nope: true }), { status: 200 })) as unknown as typeof fetch;

    await expect(fetchHourly(19.076, 72.8777, 1, ["us_aqi"])).rejects.toBeInstanceOf(
      UpstreamUnreachableError,
    );
  });

  it("propagates network rejections as UpstreamUnreachableError", async () => {
    globalThis.fetch = (async () => {
      throw new Error("ECONNRESET");
    }) as unknown as typeof fetch;

    await expect(fetchHourly(19.076, 72.8777, 1, ["us_aqi"])).rejects.toBeInstanceOf(
      UpstreamUnreachableError,
    );
  });
});

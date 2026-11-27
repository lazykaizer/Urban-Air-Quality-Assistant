import { describe, expect, it } from "bun:test";
import { CITIES as CLIENT_CITIES, COMMUTE_MODES, matchCityExact } from "../client/src/lib/options";
import { CITIES as SERVER_CITIES } from "../server/src/cities";

describe("city and commute tables", () => {
  it("contains exactly 48 unique, alphabetically sorted Indian cities matching server table", () => {
    expect(SERVER_CITIES.length).toBe(48);
    expect(CLIENT_CITIES.length).toBe(48);

    const serverNames = SERVER_CITIES.map((c) => c.name);
    const clientNames = CLIENT_CITIES.map((c) => c.name);
    expect(clientNames).toEqual(serverNames);
    expect(new Set(serverNames).size).toBe(48);

    const sorted = [...serverNames].sort((a, b) => a.localeCompare(b));
    expect(serverNames).toEqual(sorted);

    for (const city of SERVER_CITIES) {
      expect(city.lat).toBeGreaterThan(6);
      expect(city.lat).toBeLessThan(37);
      expect(city.lon).toBeGreaterThan(68);
      expect(city.lon).toBeLessThan(98);
    }
  });

  it("matches city names case-insensitively and sets zero-emission modes to 0", () => {
    expect(matchCityExact("  mumbai ")).toBe("Mumbai");
    expect(matchCityExact("Mum")).toBeNull();
    expect(COMMUTE_MODES.find((m) => m.id === "cycle")?.kgCo2PerKm).toBe(0);
    expect(COMMUTE_MODES.find((m) => m.id === "walk")?.kgCo2PerKm).toBe(0);
    expect(COMMUTE_MODES.find((m) => m.id === "wfh")?.kgCo2PerKm).toBe(0);
  });
});

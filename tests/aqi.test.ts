import { describe, expect, it } from "bun:test";
import {
  AQI_BANDS,
  SENSITIVE_GROUP_PENALTY,
  STRENUOUS_ACTIVITY_PENALTY,
  VERDICT_GO_MAX,
  VERDICT_LIMIT_MAX,
  bandForAqi,
  safeOutdoorMinutes,
  verdictForAqi,
} from "../client/src/lib/aqi";

describe("AQI rules", () => {
  it("maps band ceilings and one-past-each-ceiling accurately", () => {
    expect(AQI_BANDS.length).toBe(6);
    expect(bandForAqi(50).key).toBe("good");
    expect(bandForAqi(51).key).toBe("moderate");
    expect(bandForAqi(100).key).toBe("moderate");
    expect(bandForAqi(101).key).toBe("sensitive");
    expect(bandForAqi(150).key).toBe("sensitive");
    expect(bandForAqi(151).key).toBe("unhealthy");
    expect(bandForAqi(200).key).toBe("unhealthy");
    expect(bandForAqi(201).key).toBe("very-unhealthy");
    expect(bandForAqi(300).key).toBe("very-unhealthy");
    expect(bandForAqi(301).key).toBe("hazardous");
  });

  it("clamps out-of-range AQI values", () => {
    expect(bandForAqi(-20).key).toBe("good");
    expect(bandForAqi(900).key).toBe("hazardous");
    expect(bandForAqi(100).textToken).toBe("var(--band-moderate-text)");
  });

  it("applies verdict thresholds and adds penalties (regression guard)", () => {
    expect(verdictForAqi(VERDICT_GO_MAX, { sensitive: false, strenuous: false })).toBe("Go");
    expect(verdictForAqi(VERDICT_GO_MAX + 1, { sensitive: false, strenuous: false })).toBe("Limit");
    expect(verdictForAqi(VERDICT_LIMIT_MAX, { sensitive: false, strenuous: false })).toBe("Limit");
    expect(verdictForAqi(VERDICT_LIMIT_MAX + 1, { sensitive: false, strenuous: false })).toBe("Avoid");

    const edgeAqi = VERDICT_GO_MAX - SENSITIVE_GROUP_PENALTY + 1;
    expect(verdictForAqi(edgeAqi, { sensitive: false, strenuous: false })).toBe("Go");
    expect(verdictForAqi(edgeAqi, { sensitive: true, strenuous: false })).toBe("Limit");

    const avoidEdge = VERDICT_LIMIT_MAX - SENSITIVE_GROUP_PENALTY - STRENUOUS_ACTIVITY_PENALTY + 1;
    expect(verdictForAqi(avoidEdge, { sensitive: true, strenuous: true })).toBe("Avoid");
  });

  it("computes conservative safe outdoor minutes scaled by age factor", () => {
    expect(safeOutdoorMinutes(45)).toBe(120);
    expect(safeOutdoorMinutes(90, 0.8)).toBe(60);
    expect(safeOutdoorMinutes(180, 0.6)).toBe(15);
    expect(safeOutdoorMinutes(350)).toBe(0);
  });
});

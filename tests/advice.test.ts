import { describe, expect, it } from "bun:test";
import {
  BREAK_STRICT_THRESHOLD,
  MASK_THRESHOLD,
  RESPIRATOR_THRESHOLD,
  SCHOOL_CLOSE_THRESHOLD,
  SCHOOL_RESTRICT_THRESHOLD,
  dayPartText,
  indoorActions,
  playVerdictCopy,
} from "../client/src/lib/advice";
import {
  childHealthGuide,
  commuterShield,
  lowCostPlan,
  lowCostSteps,
  sustainableAlternatives,
} from "../client/src/lib/toolsAdvice";

describe("advice wording", () => {
  it("reports missing hourly data honestly in dayPartText", () => {
    const text = dayPartText(
      "morning",
      null,
      { profile: "parent", hasKids: true, hasSeniors: false },
      { cleanest: null },
    );
    expect(text).toContain("unavailable");
  });

  it("adapts day-part and play-verdict wording to band and profile", () => {
    const morningHigh = dayPartText(
      "morning",
      180,
      { profile: "senior", hasKids: false, hasSeniors: true },
      { cleanest: { time: "2026-11-27T15:00", label: "3 PM", aqi: 120 } },
    );
    expect(morningHigh).toContain("kids and seniors");
    expect(morningHigh).toContain("3 PM");

    expect(playVerdictCopy("Go", 45)).toContain("Go");
    expect(playVerdictCopy("Limit", 95)).toContain("Limit");
    expect(playVerdictCopy("Avoid", 210)).toContain("Avoid");
  });

  it("pins mask, respirator, break, and school thresholds to named constants", () => {
    const belowMask = commuterShield(MASK_THRESHOLD - 1, null, null);
    expect(belowMask.maskGuidance).toContain("No mask required");

    const atMask = commuterShield(MASK_THRESHOLD, null, null);
    expect(atMask.maskGuidance).toContain("N95");

    const atResp = commuterShield(RESPIRATOR_THRESHOLD, null, null);
    expect(atResp.maskGuidance).toContain("FFP2");

    const atBreak = commuterShield(BREAK_STRICT_THRESHOLD, null, null);
    expect(atBreak.breakPlan).toContain("45–60 minutes");

    expect(childHealthGuide(SCHOOL_RESTRICT_THRESHOLD).schoolGuidance).toContain("indoor recess");
    expect(childHealthGuide(SCHOOL_CLOSE_THRESHOLD).schoolGuidance).toContain("GRAP");
  });

  it("builds indoor, low-cost, and sustainable CO2 guidance", () => {
    const noPurifier = indoorActions(170, { hasPurifier: false, hasPlants: false }, null);
    expect(noPurifier[1]).toContain("wet-mop");

    const tiers = lowCostPlan(170, { hasPurifier: true });
    expect(tiers.map((t) => t.budget)).toEqual(["₹0", "~₹500", "~₹2,500"]);

    const steps = lowCostSteps({ time: "2026-11-27T00:00", label: "12 AM", aqi: 140 }, { hasPurifier: false });
    expect(steps.length).toBe(6);
    expect(steps[0]?.cost).toBe("₹0");
    expect(steps[0]?.description).toContain("12 AM");

    const carCo2 = sustainableAlternatives("car", 10);
    expect(carCo2.dailyKgCo2Saved).toBe(2.8);
    expect(carCo2.weeklyKgCo2Saved).toBe(14);
    expect(sustainableAlternatives("cycle", 10).dailyKgCo2Saved).toBe(0);
  });
});

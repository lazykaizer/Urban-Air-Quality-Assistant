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

  it("covers every day-part branch, including calm mornings and evenings", () => {
    const plain = { profile: "professional", hasKids: false, hasSeniors: false } as const;
    const noCleanest = { cleanest: null };

    // Morning: moderate air (mask branch) and clean air, with and without a cleanest hour.
    expect(
      dayPartText("morning", 120, plain, { cleanest: { time: "2026-11-27T15:00", label: "3 PM", aqi: 90 } }),
    ).toContain("Moderate-to-elevated");
    expect(dayPartText("morning", 40, plain, noCleanest)).toContain("comfortable window");
    // Morning inversion without kids/seniors omits the sensitive suffix.
    expect(dayPartText("morning", 180, plain, noCleanest)).not.toContain("for kids and seniors");

    // Afternoon: elevated air names the cleanest hour; calm air names ventilation.
    expect(
      dayPartText("afternoon", 130, plain, { cleanest: { time: "2026-11-27T15:00", label: "3 PM", aqi: 90 } }),
    ).toContain("3 PM");
    expect(dayPartText("afternoon", 40, plain, noCleanest)).toContain("cross-ventilate");

    // Evening: high air with no play note for a household without kids;
    // calm air with a play note for a parent household.
    expect(dayPartText("evening", 180, plain, noCleanest)).toContain("Keep doors shut");
    expect(dayPartText("evening", 180, plain, noCleanest)).not.toContain("child-play verdict");
    expect(
      dayPartText("evening", 60, { profile: "parent", hasKids: true, hasSeniors: false }, {
        cleanest: { time: "2026-11-27T15:00", label: "3 PM", aqi: 40 },
      }),
    ).toContain("child-play verdict");
  });

  it("covers the remaining low-cost, child-health and CO2 branches", () => {
    const purifierSteps = lowCostSteps(
      { time: "2026-11-27T15:00", label: "3 PM", aqi: 140 },
      { hasPurifier: true },
    );
    expect(purifierSteps[5]?.description).toContain("Keep your HEPA purifier running");

    const calmTiers = lowCostPlan(50, { hasPurifier: false });
    expect(calmTiers[0]?.actions.join(" ")).toContain("Cross-ventilate");
    const spareFilter = lowCostPlan(170, { hasPurifier: false });
    expect(spareFilter[2]?.actions.join(" ")).toContain("Tape a pleated HEPA");

    expect(childHealthGuide(150).schoolGuidance).toContain("shorten outdoor sports");
    expect(sustainableAlternatives("car", 0).summary).toContain("above 0 km");
  });

  it("covers every indoor-action branch, including sealed windows and plants", () => {
    const sealed = indoorActions(250, { hasPurifier: true, hasPlants: true }, null);
    expect(sealed[0]).toContain("sealed");
    expect(sealed[1]).toContain("Medium–High");
    expect(sealed[3]).toContain("Houseplants help");

    const mild = indoorActions(80, { hasPurifier: true, hasPlants: false }, {
      time: "2026-11-27T15:00",
      label: "3 PM",
      aqi: 60,
    });
    expect(mild[0]).toContain("3 PM");
    expect(mild[1]).toContain("Auto or Low");
    expect(mild[3]).toContain("Skip buying");
  });
});

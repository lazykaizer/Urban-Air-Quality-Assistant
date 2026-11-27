import { describe, expect, it } from "bun:test";
import { formatDayLabel, formatHourLabel, formatIstTimestamp } from "../client/src/lib/format";

describe("formatting helpers", () => {
  it("formats 24-hour ISO timestamps into 12-hour labels with safe fallback", () => {
    expect(formatHourLabel("2026-11-27T00:00")).toBe("12 AM");
    expect(formatHourLabel("2026-11-27T09:00")).toBe("9 AM");
    expect(formatHourLabel("2026-11-27T12:00")).toBe("12 PM");
    expect(formatHourLabel("2026-11-27T16:00")).toBe("4 PM");
    expect(formatHourLabel("not-a-time")).toBe("not-a-time");
  });

  it("formats IST reading timestamps and short day labels", () => {
    expect(formatIstTimestamp("2026-11-27T14:00")).toContain("2 PM IST");
    expect(formatDayLabel("2026-11-27")).toContain("27");
    expect(formatDayLabel("invalid")).toBe("invalid");
  });
});

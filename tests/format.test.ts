import { describe, expect, it } from "bun:test";
import {
  formatDayLabel,
  formatHourLabel,
  formatIstTimestamp,
  formatLiveClockIst,
} from "../client/src/lib/format";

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

  it("falls back safely on out-of-range hours and empty input", () => {
    expect(formatHourLabel("2026-11-27T24:00")).toBe("2026-11-27T24:00");
    expect(formatHourLabel("")).toBe("—");
    expect(formatIstTimestamp("")).toBe("—");
    expect(formatIstTimestamp("not-a-timestamp")).toBe("not-a-timestamp");
    expect(formatDayLabel("")).toBe("—");
  });

  it("formats live clock and Date timestamps in IST", () => {
    // 08:32 UTC is 14:02 IST.
    const clock = formatLiveClockIst(new Date("2026-11-27T08:32:05.000Z"));
    expect(clock).toContain("IST");
    expect(clock).toContain("2:02:05");

    const stamped = formatIstTimestamp(new Date("2026-11-27T08:32:00.000Z"));
    expect(stamped).toContain("IST");
    expect(stamped).toContain("27 Nov");
  });

  it("falls back to day-month when the timestamp date cannot be parsed", () => {
    // Month 13 never parses, so the day-month fallback is used.
    expect(formatIstTimestamp("2026-13-40T14:00")).toBe("40-13, 2 PM IST");
    expect(formatDayLabel("2026-13-01")).toBe("2026-13-01");
  });
});

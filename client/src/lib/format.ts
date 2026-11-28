const IST_TIMEZONE = "Asia/Kolkata";

/** Extracts the 0–23 hour from an ISO local timestamp (`YYYY-MM-DDTHH:MM…`); `null` when absent or invalid. */
export function hourOfIsoTime(isoTime: string): number | null {
  const match = /T(\d{2}):\d{2}/u.exec(isoTime);
  if (match?.[1] == null) {
    return null;
  }
  const hour = Number(match[1]);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    return null;
  }
  return hour;
}

/** Formats an ISO local hour string (`YYYY-MM-DDTHH:00`) as a compact 12-hour label (e.g. `2 PM`). */
export function formatHourLabel(isoTime: string): string {
  const hour = hourOfIsoTime(isoTime);
  if (hour == null) {
    return isoTime || "—";
  }
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

/** Formats a live `Date` as `hh:mm:ss am/pm IST` for the header clock. */
export function formatLiveClockIst(now: Date): string {
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now)} IST`;
}

/** Formats an IST wall-clock timestamp or current `Date` for display in reading cards. */
export function formatIstTimestamp(value: string | Date): string {
  if (value instanceof Date) {
    return `${new Intl.DateTimeFormat("en-IN", {
      timeZone: IST_TIMEZONE,
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(value)} IST`;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/u.exec(value);
  if (match == null) {
    return value || "—";
  }
  const [, year, month, day] = match;
  const parsed = new Date(`${year}-${month}-${day}T00:00:00Z`);
  const dateLabel = Number.isNaN(parsed.getTime())
    ? `${day}-${month}`
    : new Intl.DateTimeFormat("en-IN", {
        timeZone: "UTC",
        day: "2-digit",
        month: "short",
      }).format(parsed);
  return `${dateLabel}, ${formatHourLabel(value)} IST`;
}

/** Formats an ISO calendar date (`YYYY-MM-DD`) as a short weekday + date label (e.g. `Fri, 27 Nov`). */
export function formatDayLabel(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(isoDate)) {
    return isoDate || "—";
  }
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
}

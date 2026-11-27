interface Breakpoint {
  readonly cLow: number;
  readonly cHigh: number;
  readonly iLow: number;
  readonly iHigh: number;
}

/** Maximum US EPA AQI value returned by derived sub-index math. */
export const MAX_US_AQI = 500;

/** Standard US EPA 24-hour PM2.5 (µg/m³) breakpoint segments. */
const PM25_BREAKPOINTS: readonly Breakpoint[] = [
  { cLow: 0, cHigh: 12, iLow: 0, iHigh: 50 },
  { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
  { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
  { cLow: 250.5, cHigh: 350.4, iLow: 301, iHigh: 400 },
  { cLow: 350.5, cHigh: 500.4, iLow: 401, iHigh: MAX_US_AQI },
];

/** Standard US EPA 24-hour PM10 (µg/m³) breakpoint segments. */
const PM10_BREAKPOINTS: readonly Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 504, iLow: 301, iHigh: 400 },
  { cLow: 505, cHigh: 604, iLow: 401, iHigh: MAX_US_AQI },
];

function subIndex(
  concentration: number | null,
  precision: number,
  table: readonly Breakpoint[],
): number | null {
  if (concentration == null || !Number.isFinite(concentration) || concentration < 0) {
    return null;
  }
  const factor = 10 ** precision;
  const truncated = Math.trunc(concentration * factor) / factor;
  const lastSegment = table.at(-1);
  if (lastSegment != null && truncated >= lastSegment.cHigh) {
    return MAX_US_AQI;
  }
  for (const seg of table) {
    if (truncated <= seg.cHigh) {
      const clamped = Math.max(truncated, seg.cLow);
      const ratio = (clamped - seg.cLow) / (seg.cHigh - seg.cLow);
      return Math.min(MAX_US_AQI, Math.round(ratio * (seg.iHigh - seg.iLow) + seg.iLow));
    }
  }
  return MAX_US_AQI;
}

/**
 * Computes US EPA AQI from PM2.5 and PM10 when the upstream leaves `us_aqi` blank.
 * Returns the maximum valid sub-index capped at 500, or `null` if neither pollutant is usable.
 */
export function deriveAqiFromPm(pm25: number | null, pm10: number | null): number | null {
  const pm25Index = subIndex(pm25, 1, PM25_BREAKPOINTS);
  const pm10Index = subIndex(pm10, 0, PM10_BREAKPOINTS);
  if (pm25Index == null && pm10Index == null) return null;
  if (pm25Index == null) return pm10Index;
  if (pm10Index == null) return pm25Index;
  return Math.max(pm25Index, pm10Index);
}

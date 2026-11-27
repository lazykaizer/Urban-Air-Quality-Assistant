import { z } from "zod";
import { CITY_NAMES } from "./cities";
import type { AirQualityErrorCode } from "./errors";

/** Request schema validating that the client supplies only a known city name. */
export const getAirQualityInputSchema = z.object({
  city: z.enum(CITY_NAMES),
});

/** Validated request payload for `getAirQuality`. */
export type GetAirQualityInput = z.infer<typeof getAirQualityInputSchema>;

/** Single hourly reading point for today's 24-hour chart. */
export interface HourPoint {
  readonly time: string;
  readonly aqi: number | null;
  readonly pm25: number | null;
  readonly pm10: number | null;
  readonly derived: boolean;
}

/** Current live air-quality reading at the selected IST hour. */
export interface CurrentReading {
  readonly aqi: number;
  readonly pm25: number | null;
  readonly pm10: number | null;
  readonly no2: number | null;
  readonly ozone: number | null;
  readonly derived: boolean;
}

/** Worst AQI forecast entry for one day in the 3-day outlook. */
export interface OutlookDay {
  readonly date: string;
  readonly maxAqi: number;
}

/** Full response contract returned by `GET /api/aqi` and `getAirQuality`. */
export interface AirQualityResponse {
  readonly ok: boolean;
  readonly code?: AirQualityErrorCode;
  readonly city: string;
  readonly source: string;
  readonly error: string | null;
  readonly detail: string | null;
  readonly readingTime: string | null;
  readonly fetchedAt: string;
  readonly current: CurrentReading | null;
  readonly hourly: readonly HourPoint[];
  readonly outlook: readonly OutlookDay[];
  readonly extrasOk: boolean;
}

/** Wire action map shared with the client so API types stay end-to-end checked. */
export interface Actions {
  getAirQuality: (input: GetAirQualityInput) => Promise<AirQualityResponse>;
}

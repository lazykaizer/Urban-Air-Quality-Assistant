import { SERVER_CONFIG } from "./config";
import { EmptyReadingError, UnknownCityError, toPublicError } from "./errors";
import { getAirQualityInputSchema, type AirQualityResponse } from "./schema";
import { loadAirQuality } from "./service";

/**
 * Zod-validated wire adapter for `GET /api/aqi`.
 * Sanitises all failures through `toPublicError` while preserving valid partial
 * hourly/outlook data when `EmptyReadingError` occurs.
 */
export async function getAirQuality(rawInput: unknown): Promise<AirQualityResponse> {
  const parsed = getAirQualityInputSchema.safeParse(rawInput);
  const rawCity =
    typeof rawInput === "object" &&
    rawInput !== null &&
    "city" in rawInput &&
    typeof (rawInput as { city: unknown }).city === "string"
      ? (rawInput as { city: string }).city
      : "";

  if (!parsed.success) {
    const publicErr = toPublicError(new UnknownCityError(rawCity));
    return {
      ok: false,
      code: publicErr.code,
      city: rawCity,
      source: SERVER_CONFIG.source,
      error: publicErr.error,
      detail: publicErr.detail,
      readingTime: null,
      fetchedAt: new Date().toISOString(),
      current: null,
      hourly: [],
      outlook: [],
      extrasOk: false,
    };
  }

  try {
    return await loadAirQuality(parsed.data.city);
  } catch (err: unknown) {
    const publicErr = toPublicError(err);
    const partial = err instanceof EmptyReadingError ? err : null;
    return {
      ok: false,
      code: publicErr.code,
      city: parsed.data.city,
      source: SERVER_CONFIG.source,
      error: publicErr.error,
      detail: publicErr.detail,
      readingTime: null,
      fetchedAt: new Date().toISOString(),
      current: null,
      hourly: partial?.hourly ?? [],
      outlook: partial?.outlook ?? [],
      extrasOk: partial?.extrasOk ?? false,
    };
  }
}

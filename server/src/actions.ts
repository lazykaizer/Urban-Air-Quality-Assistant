import { SERVER_CONFIG } from "./config";
import {
  EmptyReadingError,
  UnknownCityError,
  toPublicError,
  type PublicErrorPayload,
} from "./errors";
import { getAirQualityInputSchema, type AirQualityResponse } from "./schema";
import { loadAirQuality } from "./service";

/** Builds the single shared error-response shape; `partial` carries any valid data an `EmptyReadingError` already shaped. */
function errorResponse(
  city: string,
  publicErr: PublicErrorPayload,
  partial: EmptyReadingError | null,
): AirQualityResponse {
  return {
    ok: false,
    code: publicErr.code,
    city,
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
    return errorResponse(rawCity, toPublicError(new UnknownCityError(rawCity)), null);
  }

  try {
    return await loadAirQuality(parsed.data.city);
  } catch (err: unknown) {
    const partial = err instanceof EmptyReadingError ? err : null;
    return errorResponse(parsed.data.city, toPublicError(err), partial);
  }
}

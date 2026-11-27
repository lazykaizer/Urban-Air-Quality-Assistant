import type { HourPoint, OutlookDay } from "./schema";

/** Stable machine-readable error codes returned by the server. */
export type AirQualityErrorCode =
  | "UNKNOWN_CITY"
  | "UPSTREAM_UNREACHABLE"
  | "EMPTY_READING"
  | "INTERNAL_ERROR";

/** Public, sanitised error shape returned to the client. */
export interface PublicErrorPayload {
  readonly code: AirQualityErrorCode;
  readonly error: string;
  readonly detail: string | null;
}

/**
 * Base typed error for domain and upstream air-quality failures.
 * Separates safe user-facing copy from optional technical detail.
 */
export class AirQualityError extends Error {
  readonly code: AirQualityErrorCode;
  readonly publicMessage: string;
  readonly detail: string | null;

  constructor(
    code: AirQualityErrorCode,
    publicMessage: string,
    detail: string | null = null,
  ) {
    super(publicMessage);
    this.name = new.target.name;
    this.code = code;
    this.publicMessage = publicMessage;
    this.detail = detail;
  }
}

/** Raised when the requested city is not in the server's 48-city table. */
export class UnknownCityError extends AirQualityError {
  constructor(cityName: string) {
    super(
      "UNKNOWN_CITY",
      "Please select one of the 48 supported Indian cities.",
      `Unsupported city: ${cityName}`,
    );
  }
}

/** Raised when the core Open-Meteo upstream request fails or returns unusable JSON. */
export class UpstreamUnreachableError extends AirQualityError {
  constructor(detail: string | null = null) {
    super(
      "UPSTREAM_UNREACHABLE",
      "The live air-quality service couldn't be reached from our server, so no plan has been generated and no reading has been invented.",
      detail,
    );
  }
}

/**
 * Raised when the upstream responds without a current AQI reading.
 * Carries any valid partial hourly or outlook data already shaped.
 */
export class EmptyReadingError extends AirQualityError {
  readonly hourly: readonly HourPoint[];
  readonly outlook: readonly OutlookDay[];
  readonly extrasOk: boolean;

  constructor(
    hourly: readonly HourPoint[] = [],
    outlook: readonly OutlookDay[] = [],
    extrasOk = false,
  ) {
    super(
      "EMPTY_READING",
      "The live feed returned no current air-quality reading for this city right now, so no plan has been generated.",
      "No valid current AQI or PM reading in today's feed.",
    );
    this.hourly = hourly;
    this.outlook = outlook;
    this.extrasOk = extrasOk;
  }
}

/**
 * Converts any thrown value into a safe public error payload.
 * Unexpected non-domain errors collapse to a generic message with `detail: null`
 * so stack traces, file paths, and internal messages never leak.
 */
export function toPublicError(err: unknown): PublicErrorPayload {
  if (err instanceof AirQualityError) {
    return {
      code: err.code,
      error: err.publicMessage,
      detail: err.detail,
    };
  }
  return {
    code: "INTERNAL_ERROR",
    error: "Something went wrong while loading the live air-quality reading.",
    detail: null,
  };
}

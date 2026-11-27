import { describe, expect, it } from "bun:test";
import {
  AirQualityError,
  EmptyReadingError,
  UnknownCityError,
  UpstreamUnreachableError,
  toPublicError,
} from "../server/src/errors";

describe("error hierarchy and sanitiser", () => {
  it("preserves stable codes and curated messages for domain errors", () => {
    const unknown = new UnknownCityError("Atlantis");
    expect(unknown).toBeInstanceOf(AirQualityError);
    expect(toPublicError(unknown)).toEqual({
      code: "UNKNOWN_CITY",
      error: "Please select one of the 48 supported Indian cities.",
      detail: "Unsupported city: Atlantis",
    });

    const unreachable = new UpstreamUnreachableError("HTTP 503");
    expect(toPublicError(unreachable).code).toBe("UPSTREAM_UNREACHABLE");
    expect(toPublicError(unreachable).detail).toBe("HTTP 503");

    const empty = new EmptyReadingError([], [], false);
    expect(toPublicError(empty).code).toBe("EMPTY_READING");
  });

  it("collapses unexpected internal errors without leaking paths or secrets", () => {
    const internal = new Error("ENOENT: open /var/secrets/private.db failed");
    const pub = toPublicError(internal);
    expect(pub.code).toBe("INTERNAL_ERROR");
    expect(pub.detail).toBeNull();
    expect(pub.error).not.toContain("/var/secrets");
  });
});

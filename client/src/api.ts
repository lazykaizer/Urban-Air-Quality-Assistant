import type { Actions } from "../../server/src/schema";

type GetAirQualityInput = Parameters<Actions["getAirQuality"]>[0];
type GetAirQualityOutput = Awaited<ReturnType<Actions["getAirQuality"]>>;

/** Narrow runtime check that the wire payload has the response shape before it is trusted. */
function isAirQualityResponse(value: unknown): value is GetAirQualityOutput {
  return (
    typeof value === "object" &&
    value !== null &&
    "ok" in value &&
    typeof (value as { ok: unknown }).ok === "boolean" &&
    "city" in value &&
    typeof (value as { city: unknown }).city === "string"
  );
}

/** Calls the server's `GET /api/aqi` endpoint; the browser never calls Open-Meteo directly. */
export async function fetchAirQuality(input: GetAirQualityInput): Promise<GetAirQualityOutput> {
  const params = new URLSearchParams({ city: input.city });
  const response = await fetch(`/api/aqi?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data: unknown = await response.json();
  if (!isAirQualityResponse(data)) {
    throw new Error("Unexpected air-quality response shape from the server.");
  }
  return data;
}

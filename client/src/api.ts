import type { Actions } from "../../server/src/schema";

type GetAirQualityInput = Parameters<Actions["getAirQuality"]>[0];
type GetAirQualityOutput = Awaited<ReturnType<Actions["getAirQuality"]>>;

/** Calls the server's `GET /api/aqi` endpoint; the browser never calls Open-Meteo directly. */
export async function fetchAirQuality(input: GetAirQualityInput): Promise<GetAirQualityOutput> {
  const params = new URLSearchParams({ city: input.city });
  const response = await fetch(`/api/aqi?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = (await response.json()) as GetAirQualityOutput;
  return data;
}

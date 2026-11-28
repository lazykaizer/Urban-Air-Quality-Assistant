import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { fetchAirQuality } from "./api";
import { Header } from "./components/Header";
import { SERVER_CONFIG } from "../../server/src/config";
import { PlanResults } from "./components/PlanResults";
import { PlanSetup } from "./components/PlanSetup";
import type { ToolTabId } from "./components/ToolTabs";
import { useTheme } from "./hooks/useTheme";
import {
  bandForAqi,
  scrollToSection,
  type HouseholdInput,
  type SamplePreset,
} from "./lib";

/**
 * How long a fetched reading counts as fresh on the client. Derived from
 * the server's single cache TTL (`SERVER_CONFIG.cacheTtlMs`) so the
 * client, the service cache and the HTTP `max-age` can never drift apart:
 * hourly data only changes hourly, so re-submitting the same city within
 * this window costs no network call.
 */
const AIR_QUALITY_STALE_TIME_MS = SERVER_CONFIG.cacheTtlMs;

const INITIAL_HOUSEHOLD: HouseholdInput = {
  profile: "parent",
  hasKids: true,
  hasSeniors: false,
  commuteMode: "car",
  commuteKm: 10,
  hasPurifier: false,
  hasPlants: false,
};

/** Top-level application shell connecting Step 1/2 setup, live server fetch, and personal plan. */
export function App() {
  const { theme, toggleTheme } = useTheme();
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [submittedCity, setSubmittedCity] = useState<string | null>(null);
  const [household, setHousehold] = useState<HouseholdInput>(INITIAL_HOUSEHOLD);
  const [activeTab, setActiveTab] = useState<ToolTabId>("clean-air");
  const [missingCityError, setMissingCityError] = useState<string | null>(null);
  const [flashStepOne, setFlashStepOne] = useState(false);
  const stepOneRef = useRef<HTMLDivElement | null>(null);

  const query = useQuery({
    queryKey: ["air-quality", submittedCity],
    queryFn: () => fetchAirQuality({ city: submittedCity ?? "" }),
    enabled: submittedCity != null,
    staleTime: AIR_QUALITY_STALE_TIME_MS,
    retry: false,
  });

  const handleSelectCity = (city: string): void => {
    setSelectedCity(city);
    setMissingCityError(null);
    setFlashStepOne(false);
  };

  const handleSubmit = (): void => {
    if (selectedCity == null) {
      setMissingCityError("Please select a city in Step 1 before generating your plan.");
      setFlashStepOne(true);
      scrollToSection(stepOneRef.current);
      stepOneRef.current?.focus();
      return;
    }
    setMissingCityError(null);
    // Same city as the plan already shown: the fresh reading is already
    // on screen (staleTime covers it), so do not refetch. The explicit
    // refresh button in PlanResults still refetches on demand.
    if (submittedCity !== selectedCity) {
      setSubmittedCity(selectedCity);
    }
  };

  const handleSelectSample = (preset: SamplePreset): void => {
    setSelectedCity(preset.city);
    setMissingCityError(null);
    setFlashStepOne(false);
    setHousehold({
      profile: preset.profile,
      hasKids: preset.hasKids,
      hasSeniors: preset.hasSeniors,
      commuteMode: preset.commuteMode,
      commuteKm: preset.commuteKm,
      hasPurifier: preset.hasPurifier,
      hasPlants: preset.hasPlants,
    });
    // Same city as the plan already shown: keep the fresh reading on
    // screen instead of refetching; the household change re-renders the
    // plan from it. The explicit refresh button still refetches on demand.
    if (submittedCity !== preset.city) {
      setSubmittedCity(preset.city);
    }
  };

  const liveData = query.data;
  const liveOk = liveData != null && liveData.ok && liveData.current != null;
  const liveFailureMessage =
    query.isError
      ? "Could not reach the server for a live air-quality reading, so no plan has been generated."
      : liveData != null && !liveData.ok
        ? liveData.error ?? "Live air-quality data is unavailable right now."
        : null;

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectSample={handleSelectSample}
      />

      <main className="flex-1">
        <PlanSetup
          stepOneRef={stepOneRef}
          selectedCity={selectedCity}
          onSelectCity={handleSelectCity}
          household={household}
          onChangeHousehold={setHousehold}
          missingCityError={missingCityError}
          flashStepOne={flashStepOne}
          isLoading={query.isFetching}
          onSubmit={handleSubmit}
        />

        <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
          {query.isFetching && (
            <p
              role="status"
              className="rounded-lg border px-4 py-3 text-sm font-medium"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
            >
              Fetching live Open-Meteo CAMS reading for {submittedCity}...
            </p>
          )}

          {liveOk && liveData.current != null && (
            <p role="status" className="sr-only">
              Loaded {liveData.city}: AQI {liveData.current.aqi}, {bandForAqi(liveData.current.aqi).label}.
            </p>
          )}

          {!query.isFetching && liveFailureMessage != null && (
            <div
              role="alert"
              className="rounded-xl border p-4"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--band-unhealthy-text)",
              }}
            >
              <p className="text-sm font-semibold" style={{ color: "var(--band-unhealthy-text)" }}>
                {liveFailureMessage}
              </p>
              {liveData?.detail != null && (
                <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                  {liveData.detail}
                </p>
              )}
            </div>
          )}
        </div>

        {liveOk && (
          <PlanResults
            reading={liveData}
            household={household}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onRefresh={() => {
              void query.refetch();
            }}
            isRefreshing={query.isFetching}
          />
        )}
      </main>

      <footer
        className="border-t px-4 py-4 text-center text-xs"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
          color: "var(--text-muted)",
        }}
      >
        General exposure guidance derived deterministically from live Open-Meteo CAMS readings (US EPA scale) — not medical advice.
      </footer>
    </div>
  );
}

import type { FormEvent, RefObject } from "react";
import {
  COMMUTE_MODES,
  PROFILE_OPTIONS,
  type CommuteModeId,
  type HouseholdInput,
} from "../lib";
import { CityPicker } from "./CityPicker";

interface PlanSetupProps {
  readonly stepOneRef: RefObject<HTMLDivElement | null>;
  readonly selectedCity: string | null;
  readonly onSelectCity: (city: string) => void;
  readonly household: HouseholdInput;
  readonly onChangeHousehold: (next: HouseholdInput) => void;
  readonly missingCityError: string | null;
  readonly flashStepOne: boolean;
  readonly isLoading: boolean;
  readonly onSubmit: () => void;
}

/** Stacked Step 1 city selector and Step 2 household configuration cards. */
export function PlanSetup({
  stepOneRef,
  selectedCity,
  onSelectCity,
  household,
  onChangeHousehold,
  missingCityError,
  flashStepOne,
  isLoading,
  onSubmit,
}: PlanSetupProps) {
  const handleFormSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section aria-labelledby="setup-heading" className="mx-auto max-w-3xl px-4 pt-3 sm:px-6">
      <h2 id="setup-heading" className="sr-only">
        City and household setup
      </h2>
      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div ref={stepOneRef} tabIndex={-1}>
          <CityPicker
            selectedCity={selectedCity}
            onSelectCity={onSelectCity}
            missingError={missingCityError}
            flashActive={flashStepOne}
          />
        </div>

        <div
          className="space-y-4 rounded-2xl border p-5"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <p className="text-base font-bold">Step 2 · Your household</p>

          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Household profile">
            {PROFILE_OPTIONS.map((option) => {
              const active = household.profile === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeHousehold({ ...household, profile: option.id })}
                  className="rounded-xl border px-3.5 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-soft)" : "var(--surface)",
                    borderColor: active ? "var(--accent)" : "var(--border)",
                  }}
                >
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="mt-0.5 block text-xs" style={{ color: "var(--text-muted)" }}>
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 text-sm">
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={household.hasKids}
                onChange={(event) =>
                  onChangeHousehold({ ...household, hasKids: event.target.checked })
                }
                className="h-4 w-4 accent-[#0d8056]"
              />
              <span>Children at home</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={household.hasSeniors}
                onChange={(event) =>
                  onChangeHousehold({ ...household, hasSeniors: event.target.checked })
                }
                className="h-4 w-4 accent-[#0d8056]"
              />
              <span>Seniors at home</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={household.hasPurifier}
                onChange={(event) =>
                  onChangeHousehold({ ...household, hasPurifier: event.target.checked })
                }
                className="h-4 w-4 accent-[#0d8056]"
              />
              <span>We have an air purifier</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={household.hasPlants}
                onChange={(event) =>
                  onChangeHousehold({ ...household, hasPlants: event.target.checked })
                }
                className="h-4 w-4 accent-[#0d8056]"
              />
              <span>We have indoor plants</span>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              <span>How do you usually travel?</span>
              <select
                value={household.commuteMode}
                onChange={(event) =>
                  onChangeHousehold({
                    ...household,
                    commuteMode: event.target.value as CommuteModeId,
                  })
                }
                className="rounded-lg border px-3 py-2 text-sm"
                style={{
                  backgroundColor: "var(--input-bg)",
                  borderColor: "var(--border)",
                  color: "var(--text)",
                }}
              >
                {COMMUTE_MODES.map((mode) => (
                  <option key={mode.id} value={mode.id}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              <span>One-way distance (km)</span>
              <input
                type="number"
                min={0}
                max={150}
                value={household.commuteKm}
                onChange={(event) =>
                  onChangeHousehold({
                    ...household,
                    commuteKm: Math.max(0, Number(event.target.value) || 0),
                  })
                }
                className="rounded-lg border px-3 py-2 text-sm"
                style={{
                  backgroundColor: "var(--input-bg)",
                  borderColor: "var(--border)",
                  color: "var(--text)",
                }}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            style={{ backgroundColor: "var(--accent-strong)" }}
          >
            {isLoading ? "Loading live air quality..." : "Get my plan for today →"}
          </button>
        </div>
      </form>
    </section>
  );
}

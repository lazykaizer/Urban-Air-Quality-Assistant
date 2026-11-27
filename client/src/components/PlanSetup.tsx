import type { FormEvent, RefObject } from "react";
import {
  COMMUTE_MODES,
  PROFILE_OPTIONS,
  type CommuteModeId,
  type HouseholdInput,
  type HouseholdProfile,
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

/** Step 1 city selection and Step 2 household configuration form. */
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
    <section aria-labelledby="setup-heading" className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
      <h2 id="setup-heading" className="sr-only">
        City and household setup
      </h2>
      <form onSubmit={handleFormSubmit} className="grid gap-4 lg:grid-cols-2">
        <div ref={stepOneRef} tabIndex={-1}>
          <CityPicker
            selectedCity={selectedCity}
            onSelectCity={onSelectCity}
            missingError={missingCityError}
            flashActive={flashStepOne}
          />
        </div>

        <div
          className="flex flex-col justify-between gap-4 rounded-xl border p-4"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div className="space-y-3">
            <p className="text-base font-semibold">Step 2 — Tell us about your household</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium">
                <span>Primary profile</span>
                <select
                  value={household.profile}
                  onChange={(event) =>
                    onChangeHousehold({
                      ...household,
                      profile: event.target.value as HouseholdProfile,
                    })
                  }
                  className="rounded-lg border px-2.5 py-2 text-sm"
                  style={{
                    backgroundColor: "var(--surface-raised)",
                    borderColor: "var(--border)",
                    color: "var(--text)",
                  }}
                >
                  {PROFILE_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium">
                <span>Commute mode</span>
                <select
                  value={household.commuteMode}
                  onChange={(event) =>
                    onChangeHousehold({
                      ...household,
                      commuteMode: event.target.value as CommuteModeId,
                    })
                  }
                  className="rounded-lg border px-2.5 py-2 text-sm"
                  style={{
                    backgroundColor: "var(--surface-raised)",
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
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium">
                <span>One-way commute distance (km)</span>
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
                  className="rounded-lg border px-2.5 py-2 text-sm"
                  style={{
                    backgroundColor: "var(--surface-raised)",
                    borderColor: "var(--border)",
                    color: "var(--text)",
                  }}
                />
              </label>

              <div className="flex flex-col justify-end gap-2 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={household.hasKids}
                    onChange={(event) =>
                      onChangeHousehold({ ...household, hasKids: event.target.checked })
                    }
                  />
                  <span>Children at home</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={household.hasSeniors}
                    onChange={(event) =>
                      onChangeHousehold({ ...household, hasSeniors: event.target.checked })
                    }
                  />
                  <span>Seniors / asthma at home</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={household.hasPurifier}
                  onChange={(event) =>
                    onChangeHousehold({ ...household, hasPurifier: event.target.checked })
                  }
                />
                <span>Have HEPA air purifier</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={household.hasPlants}
                  onChange={(event) =>
                    onChangeHousehold({ ...household, hasPlants: event.target.checked })
                  }
                />
                <span>Indoor plants at home</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            style={{ backgroundColor: "var(--accent-strong)" }}
          >
            {isLoading ? "Loading live air quality..." : "Get my plan"}
          </button>
        </div>
      </form>
    </section>
  );
}

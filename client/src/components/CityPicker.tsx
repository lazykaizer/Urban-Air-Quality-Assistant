import { useRef, useState, type KeyboardEvent } from "react";
import { CITIES, matchCityExact } from "../lib";

interface CityPickerProps {
  readonly selectedCity: string | null;
  readonly onSelectCity: (city: string) => void;
  readonly missingError: string | null;
  readonly flashActive: boolean;
}

/**
 * Step 1 city selector across 48 Indian cities with no default city.
 * Supports instant exact-name matching and a roving-tabindex keyboard listbox.
 */
export function CityPicker({
  selectedCity,
  onSelectCity,
  missingError,
  flashActive,
}: CityPickerProps) {
  const [query, setQuery] = useState("");
  const [focusedIdx, setFocusedIdx] = useState(0);
  const chipRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const normalized = query.trim().toLowerCase();
  const filtered =
    normalized.length === 0
      ? CITIES
      : CITIES.filter(
          (city) =>
            city.name.toLowerCase().includes(normalized) ||
            city.state.toLowerCase().includes(normalized),
        );

  const clampedFocus = filtered.length === 0 ? 0 : Math.min(focusedIdx, filtered.length - 1);

  const handleQueryChange = (nextValue: string): void => {
    setQuery(nextValue);
    setFocusedIdx(0);
    const exact = matchCityExact(nextValue);
    if (exact != null) {
      onSelectCity(exact);
    }
  };

  const moveFocus = (nextIdx: number): void => {
    if (filtered.length === 0) return;
    const bounded = Math.max(0, Math.min(filtered.length - 1, nextIdx));
    setFocusedIdx(bounded);
    chipRefs.current[bounded]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(index + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(filtered.length - 1);
    }
  };

  return (
    <div
      className={`rounded-xl border p-4 ${flashActive ? "step-flash" : ""}`}
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="city-search-input" className="text-base font-semibold">
          Step 1 — Choose your city ({CITIES.length} Indian cities)
        </label>
        {selectedCity != null && (
          <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
            Selected: {selectedCity}
          </span>
        )}
      </div>

      <input
        id="city-search-input"
        type="search"
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        placeholder="Type a city or state (e.g. Delhi, Mumbai, Pune)..."
        className="mt-2.5 w-full rounded-lg border px-3 py-2 text-sm"
        style={{
          backgroundColor: "var(--surface-raised)",
          borderColor: missingError != null ? "var(--band-unhealthy-text)" : "var(--border)",
          color: "var(--text)",
        }}
        aria-describedby={missingError != null ? "city-missing-error" : undefined}
      />

      {missingError != null && (
        <p
          id="city-missing-error"
          role="alert"
          className="mt-2 text-xs font-semibold"
          style={{ color: "var(--band-unhealthy-text)" }}
        >
          {missingError}
        </p>
      )}

      <div
        role="listbox"
        aria-label="Supported Indian cities"
        className="mt-3 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto pr-1"
      >
        {filtered.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            No matching city in the 48-city list.
          </p>
        ) : (
          filtered.map((city, idx) => {
            const isSelected = selectedCity === city.name;
            const isTabStop = idx === clampedFocus;
            return (
              <button
                key={city.name}
                ref={(el) => {
                  chipRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={isTabStop ? 0 : -1}
                onClick={() => {
                  setFocusedIdx(idx);
                  onSelectCity(city.name);
                }}
                onKeyDown={(event) => handleKeyDown(event, idx)}
                className="rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: isSelected ? "var(--accent-strong)" : "var(--surface-raised)",
                  borderColor: isSelected ? "var(--accent)" : "var(--border)",
                  color: isSelected ? "#ffffff" : "var(--text)",
                }}
              >
                {city.name}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

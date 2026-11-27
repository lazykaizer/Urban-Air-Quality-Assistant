import { useEffect, useState } from "react";
import type { ThemeMode } from "../hooks/useTheme";
import { SAMPLE_PRESETS, formatLiveClockIst, type SamplePreset } from "../lib";

interface HeaderProps {
  readonly theme: ThemeMode;
  readonly onToggleTheme: () => void;
  readonly onSelectSample: (preset: SamplePreset) => void;
}

/**
 * Page header with isolated 1-second IST clock, theme toggle, and one-tap household samples.
 * Keeping the interval inside this component prevents page-wide re-renders every second.
 */
export function Header({ theme, onToggleTheme, onSelectSample }: HeaderProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return (
    <header className="mx-auto w-full max-w-3xl px-4 pb-3 pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wider uppercase"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
            color: "var(--text)",
          }}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
          Live Data
        </span>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium tabular-nums" style={{ color: "var(--text-muted)" }}>
            {formatLiveClockIst(now)}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text)",
            }}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? "☀ Light mode" : "☾ Dark mode"}
          </button>
        </div>
      </div>

      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        Clean air, planned around your family
      </h1>
      <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
        Pick your city, tell us who is at home, and get a day plan built from the live air reading —
        when to step out, when to stay in, and the cleanest hour to open the windows.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Sample households">
        {SAMPLE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectSample(preset)}
            className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text)",
            }}
          >
            Sample: {preset.label}
          </button>
        ))}
      </div>
    </header>
  );
}

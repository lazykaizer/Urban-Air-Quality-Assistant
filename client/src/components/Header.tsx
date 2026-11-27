import { useEffect, useState } from "react";
import type { ThemeMode } from "../hooks/useTheme";
import { SAMPLE_PRESETS, formatIstTimestamp, type SamplePreset } from "../lib";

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
    <header
      className="border-b px-4 py-4 sm:px-6"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              style={{ borderColor: "var(--border)", color: "var(--band-good-text)" }}
            >
              <span aria-hidden="true">●</span> Live CAMS feed
            </span>
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              {formatIstTimestamp(now)}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: "var(--surface-raised)",
              borderColor: "var(--border)",
              color: "var(--text)",
            }}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Urban Air Quality Assistant
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
              Live air quality turned into a deterministic day plan for Indian households.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2" aria-label="Sample households">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Quick samples:
            </span>
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectSample(preset)}
                className="rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: "var(--surface-raised)",
                  borderColor: "var(--border)",
                  color: "var(--text)",
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

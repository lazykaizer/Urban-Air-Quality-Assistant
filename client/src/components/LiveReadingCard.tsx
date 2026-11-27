import type { AirQualityResponse } from "../../../server/src/schema";
import {
  AQI_MAX,
  formatIstTimestamp,
  type DerivedPlan,
} from "../lib";
import type { ToolTabId } from "./ToolTabs";

interface LiveReadingCardProps {
  readonly reading: AirQualityResponse;
  readonly plan: DerivedPlan;
  readonly copyStatus: string | null;
  readonly isRefreshing: boolean;
  readonly onRefresh: () => void;
  readonly onCopy: () => void;
  readonly onDownload: () => void;
  readonly onJumpToTool: (tab: ToolTabId) => void;
}

function formatMetric(value: number | null, unit: string): string {
  return value != null ? `${Math.round(value * 10) / 10} ${unit}` : "Unavailable";
}

/** Live AQI gauge, pollutant tiles, source/timestamp header, export actions, and tool jumps. */
export function LiveReadingCard({
  reading,
  plan,
  copyStatus,
  isRefreshing,
  onRefresh,
  onCopy,
  onDownload,
  onJumpToTool,
}: LiveReadingCardProps) {
  if (reading.current == null) {
    return null;
  }

  const gaugePct = Math.min(100, Math.round((plan.currentAqi / AQI_MAX) * 100));

  return (
    <section
      aria-labelledby="reading-heading"
      className="rounded-xl border p-5"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            {reading.source} ·{" "}
            {reading.readingTime != null ? formatIstTimestamp(reading.readingTime) : "Unknown time"}
          </p>
          <h2 id="reading-heading" className="mt-1 text-xl font-bold">
            {reading.city} — Live Air Quality
          </h2>
          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <span className="text-4xl font-extrabold" style={{ color: plan.band.textToken }}>
              {plan.currentAqi}
            </span>
            <span className="text-base font-semibold" style={{ color: plan.band.textToken }}>
              US AQI · {plan.band.label}
            </span>
            {reading.current.derived && (
              <span
                className="rounded-md border px-2 py-0.5 text-xs font-medium"
                style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
              >
                EPA-derived from PM
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm" style={{ color: "var(--text-muted)" }}>
            {plan.band.summary}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
          >
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </button>
          <button
            type="button"
            onClick={onCopy}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
          >
            Copy Plan
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
          >
            Download Plan (.txt)
          </button>
        </div>
      </div>

      {copyStatus != null && (
        <p role="status" className="mt-2 text-xs font-medium" style={{ color: "var(--accent)" }}>
          {copyStatus}
        </p>
      )}

      <div
        className="mt-4 h-3 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--surface-raised)" }}
        role="progressbar"
        aria-valuenow={plan.currentAqi}
        aria-valuemin={0}
        aria-valuemax={AQI_MAX}
        aria-label={`Live AQI ${plan.currentAqi} out of ${AQI_MAX}, ${plan.band.label}`}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${gaugePct}%`, backgroundColor: plan.band.barColor }}
        />
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-4">
        {[
          { name: "PM2.5", value: formatMetric(reading.current.pm25, "µg/m³"), note: "Deep-lung fine dust" },
          { name: "PM10", value: formatMetric(reading.current.pm10, "µg/m³"), note: "Coarse road & construction dust" },
          { name: "NO₂", value: formatMetric(reading.current.no2, "µg/m³"), note: "Traffic & combustion gas" },
          { name: "Ozone (O₃)", value: formatMetric(reading.current.ozone, "µg/m³"), note: "Afternoon sun-driven irritant" },
        ].map((tile) => (
          <div
            key={tile.name}
            className="rounded-lg border p-3"
            style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
          >
            <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              {tile.name}
            </p>
            <p className="mt-0.5 text-base font-bold">{tile.value}</p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {tile.note}
            </p>
          </div>
        ))}
      </div>

      {!reading.extrasOk && (
        <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
          Extended pollutant gases (NO₂ / ozone) and the 3-day outlook feed were unavailable for this fetch.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onJumpToTool("clean-air")}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
          style={{ borderColor: "var(--tool-clean-text)", color: "var(--tool-clean-text)" }}
        >
          Low-Cost Clean-Air Plan
        </button>
        <button
          type="button"
          onClick={() => onJumpToTool("child-health")}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
          style={{ borderColor: "var(--tool-child-text)", color: "var(--tool-child-text)" }}
        >
          Child Health &amp; School Checker
        </button>
        <button
          type="button"
          onClick={() => onJumpToTool("commuter-shield")}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
          style={{ borderColor: "var(--tool-commute-text)", color: "var(--tool-commute-text)" }}
        >
          Commuter &amp; Worker Shield
        </button>
      </div>
    </section>
  );
}

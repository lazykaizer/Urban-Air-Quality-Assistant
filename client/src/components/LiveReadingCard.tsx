import type { AirQualityResponse } from "../../../server/src/schema";
import { AQI_BANDS, AQI_MAX, formatIstTimestamp, type DerivedPlan } from "../lib";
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

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatPollutant(value: number | null): string {
  return value != null ? String(Math.round(value)) : "—";
}

/** Live circular AQI ring gauge, 4 pollutant tiles, 6-band bar, export actions, and 3 tool buttons. */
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

  const ratio = Math.max(0.03, Math.min(1, plan.currentAqi / AQI_MAX));
  const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);

  return (
    <section
      aria-labelledby="reading-heading"
      className="rounded-2xl border p-5 sm:p-6"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div
          className="relative flex h-36 w-36 shrink-0 items-center justify-center"
          role="img"
          aria-label={`Live US AQI ${plan.currentAqi} out of ${AQI_MAX}, ${plan.band.label}`}
        >
          <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
            <circle
              cx={66}
              cy={66}
              r={RING_RADIUS}
              fill="none"
              stroke="var(--surface-raised)"
              strokeWidth={11}
            />
            <circle
              cx={66}
              cy={66}
              r={RING_RADIUS}
              fill="none"
              stroke={plan.band.barColor}
              strokeWidth={11}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-extrabold leading-none">{plan.currentAqi}</span>
            <span className="mt-1 text-[11px] font-semibold tracking-wide uppercase" style={{ color: "var(--text-muted)" }}>
              US AQI
            </span>
          </div>
        </div>

        <div className="w-full flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="reading-heading" className="text-2xl font-bold">
              {reading.city}
            </h2>
            {reading.current.derived && (
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
              >
                EPA-derived
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-semibold" style={{ color: plan.band.textToken }}>
            {plan.band.label}
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            Source: {reading.source}
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Reading:{" "}
            {reading.readingTime != null ? formatIstTimestamp(reading.readingTime) : "Unavailable"}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { name: "PM2.5", value: formatPollutant(reading.current.pm25) },
              { name: "PM10", value: formatPollutant(reading.current.pm10) },
              { name: "NO₂", value: formatPollutant(reading.current.no2) },
              { name: "Ozone", value: formatPollutant(reading.current.ozone) },
            ].map((tile) => (
              <div
                key={tile.name}
                className="rounded-lg px-3 py-2 text-center"
                style={{ backgroundColor: "var(--surface-raised)" }}
              >
                <p className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>
                  {tile.name}
                </p>
                <p className="mt-0.5 text-base font-bold">{tile.value}</p>
                <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  µg/m³
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex h-2 w-full overflow-hidden rounded-full" aria-hidden="true">
          {AQI_BANDS.map((band, idx) => {
            const prevMax = idx === 0 ? 0 : (AQI_BANDS[idx - 1]?.max ?? 0);
            const span = ((band.max - prevMax) / AQI_MAX) * 100;
            return (
              <div
                key={band.key}
                style={{ width: `${span}%`, backgroundColor: band.barColor }}
              />
            );
          })}
        </div>
        <div
          className="mt-1.5 flex justify-between text-[11px] font-medium"
          style={{ color: "var(--text-muted)" }}
        >
          <span>0 Good</span>
          <span>100</span>
          <span>200</span>
          <span>300</span>
          <span>500 Hazardous</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
        >
          {isRefreshing ? "Refreshing..." : "↻ Refresh live data"}
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
        >
          Copy plan
        </button>
        <button
          type="button"
          onClick={onDownload}
          className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
        >
          Download plan (.txt)
        </button>
      </div>

      {copyStatus != null && (
        <p role="status" className="mt-2 text-xs font-medium" style={{ color: "var(--accent)" }}>
          {copyStatus}
        </p>
      )}

      {!reading.extrasOk && (
        <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
          Extended pollutant gases (NO₂ / ozone) and the 3-day outlook feed were unavailable for this fetch.
        </p>
      )}

      <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
        <p className="text-sm font-bold">Your 3 extra tools are right below ↓</p>
        <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
          They also stay pinned at the bottom of your screen while you scroll — tap one any time.
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onJumpToTool("clean-air")}
            className="rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--tool-clean-bg)" }}
          >
            Low-Cost Clean-Air Plan
          </button>
          <button
            type="button"
            onClick={() => onJumpToTool("child-health")}
            className="rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--tool-child-bg)" }}
          >
            Child Health &amp; School-Day Checker
          </button>
          <button
            type="button"
            onClick={() => onJumpToTool("commuter-shield")}
            className="rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--tool-commute-bg)" }}
          >
            Commuter &amp; Outdoor-Worker Shield
          </button>
        </div>
      </div>
    </section>
  );
}

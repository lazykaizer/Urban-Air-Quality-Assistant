import type { HourPoint, OutlookDay } from "../../../server/src/schema";
import { bandForAqi, formatDayLabel, formatHourLabel, type HourExtreme } from "../lib";

interface HourlyChartProps {
  readonly hourly: readonly HourPoint[];
  readonly outlook: readonly OutlookDay[];
  readonly cleanest: HourExtreme | null;
  readonly worst: HourExtreme | null;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 170;
const REFERENCE_AQI = 100;

/** Hand-rendered SVG hourly chart with AQI 100 reference line and 3-day outlook cards. */
export function HourlyChart({ hourly, outlook, cleanest, worst }: HourlyChartProps) {
  const maxObserved = hourly.reduce((max, pt) => Math.max(max, pt.aqi ?? 0), 150);
  const scaleMax = Math.max(150, Math.ceil(maxObserved / 50) * 50);
  const count = Math.max(1, hourly.length);
  const slotWidth = CHART_WIDTH / count;
  const refY = CHART_HEIGHT - (REFERENCE_AQI / scaleMax) * (CHART_HEIGHT - 20);

  return (
    <section
      aria-labelledby="chart-heading"
      className="rounded-2xl border p-5"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="chart-heading" className="text-base font-bold">
          Today, hour by hour
        </h3>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Cleanest: {cleanest != null ? `${cleanest.label} (AQI ${cleanest.aqi})` : "Unavailable"} ·
          Worst: {worst != null ? `${worst.label} (AQI ${worst.aqi})` : "Unavailable"}
        </p>
      </div>

      {hourly.length === 0 ? (
        <p className="mt-3 text-sm" style={{ color: "var(--text-muted)" }}>
          Hourly chart data is unavailable for today.
        </p>
      ) : (
        <>
        {/* Text alternative for the chart: screen readers get every hour's
            value, not just the cleanest/worst summary in the svg label. */}
        <ul className="sr-only">
          {hourly.map((point) => (
            <li key={point.time}>
              {formatHourLabel(point.time)}:{" "}
              {point.aqi != null ? `AQI ${point.aqi}` : "No data"}
            </li>
          ))}
        </ul>
        <div className="mt-3 overflow-x-auto">
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT + 24}`}
            className="h-48 w-full min-w-[460px]"
            role="img"
            aria-label={`24-hour AQI chart. Cleanest hour ${cleanest?.label ?? "unavailable"} at AQI ${cleanest?.aqi ?? "N/A"}. Worst hour ${worst?.label ?? "unavailable"} at AQI ${worst?.aqi ?? "N/A"}.`}
          >
            <line
              x1={0}
              y1={refY}
              x2={CHART_WIDTH}
              y2={refY}
              stroke="var(--text-muted)"
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <text x={4} y={Math.max(12, refY - 4)} fill="var(--text-muted)" fontSize={10}>
              AQI 100
            </text>

            {hourly.map((point, index) => {
              const value = point.aqi ?? 0;
              const barHeight =
                point.aqi == null ? 4 : Math.max(6, (value / scaleMax) * (CHART_HEIGHT - 20));
              const x = index * slotWidth + 3;
              const y = CHART_HEIGHT - barHeight;
              const width = Math.max(4, slotWidth - 6);
              const color = point.aqi == null ? "var(--border)" : bandForAqi(point.aqi).barColor;

              return (
                <g key={point.time}>
                  <rect x={x} y={y} width={width} height={barHeight} rx={3} fill={color}>
                    <title>
                      {`${formatHourLabel(point.time)}: ${point.aqi != null ? `AQI ${point.aqi}` : "No data"}`}
                    </title>
                  </rect>
                  {index % 4 === 0 && (
                    <text
                      x={x + width / 2}
                      y={CHART_HEIGHT + 16}
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize={10}
                    >
                      {formatHourLabel(point.time)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        </>
      )}

      {outlook.length > 0 && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {outlook.map((day) => {
            const band = bandForAqi(day.maxAqi);
            return (
              <div
                key={day.date}
                className="rounded-xl border p-3"
                style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
              >
                <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  {formatDayLabel(day.date)}
                </p>
                <p className="mt-1 text-lg font-bold" style={{ color: band.textToken }}>
                  Peak AQI {day.maxAqi}
                </p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {band.label}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

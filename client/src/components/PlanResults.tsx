import { useRef, useState, type RefObject } from "react";
import type { AirQualityResponse } from "../../../server/src/schema";
import {
  copyTextToClipboard,
  derivePlan,
  downloadTextFile,
  scrollToSection,
  type ActivityVerdict,
  type HouseholdInput,
} from "../lib";
import { HourlyChart } from "./HourlyChart";
import { LiveReadingCard } from "./LiveReadingCard";
import { ToolTabs, type ToolTabId } from "./ToolTabs";

interface PlanResultsProps {
  readonly reading: AirQualityResponse;
  readonly household: HouseholdInput;
  readonly activeTab: ToolTabId;
  readonly onSelectTab: (tab: ToolTabId) => void;
  readonly onRefresh: () => void;
  readonly isRefreshing: boolean;
}

function verdictBg(verdict: ActivityVerdict): string {
  if (verdict === "Go") return "var(--verdict-go-bg)";
  if (verdict === "Limit") return "var(--verdict-limit-bg)";
  return "var(--verdict-avoid-bg)";
}

/** Full live reading, hourly chart, personal day plan, indoor/CO₂ sections, and pinned 3-tool bar. */
export function PlanResults({
  reading,
  household,
  activeTab,
  onSelectTab,
  onRefresh,
  isRefreshing,
}: PlanResultsProps) {
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const toolsRef: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);

  if (reading.current == null) {
    return null;
  }

  const plan = derivePlan(reading, household);

  const jumpToTool = (tab: ToolTabId): void => {
    onSelectTab(tab);
    scrollToSection(toolsRef.current);
  };

  const handleCopy = async (): Promise<void> => {
    const ok = await copyTextToClipboard(plan.planText);
    setCopyStatus(ok ? "Copied plan to clipboard" : "Clipboard unavailable — use Download (.txt)");
  };

  const handleDownload = (): void => {
    const slug = reading.city.toLowerCase().replaceAll(/\s+/gu, "-");
    downloadTextFile(`air-quality-plan-${slug}.txt`, plan.planText);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pb-24 pt-6 sm:px-6">
      <LiveReadingCard
        reading={reading}
        plan={plan}
        copyStatus={copyStatus}
        isRefreshing={isRefreshing}
        onRefresh={onRefresh}
        onCopy={() => {
          void handleCopy();
        }}
        onDownload={handleDownload}
        onJumpToTool={jumpToTool}
      />

      <HourlyChart
        hourly={reading.hourly}
        outlook={reading.outlook}
        cleanest={plan.cleanest}
        worst={plan.worst}
      />

      <section
        aria-labelledby="day-plan-heading"
        className="rounded-xl border p-4"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="day-plan-heading" className="text-lg font-semibold">
            Personal Day Plan &amp; Activity Matrix
          </h3>
          <span
            className="rounded-full px-3 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: verdictBg(plan.playVerdict) }}
          >
            Evening child play: {plan.playVerdict}
          </span>
        </div>
        <p className="mt-2 text-sm">{plan.playLine}</p>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {plan.dayParts.map((part) => (
            <div
              key={part.id}
              className="rounded-lg border p-3"
              style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                {part.title} · {part.windowLabel}
              </p>
              <p className="mt-1 text-xs">{part.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {plan.activities.map((row) => (
            <div
              key={row.activity}
              className="flex items-start justify-between gap-3 rounded-lg border p-3"
              style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
            >
              <div>
                <p className="text-sm font-semibold">{row.activity}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {row.detail}
                </p>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                style={{ backgroundColor: verdictBg(row.verdict) }}
              >
                {row.verdict}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="indoor-co2-heading" className="grid gap-4 md:grid-cols-2">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <h3 id="indoor-co2-heading" className="text-lg font-semibold">
            Indoor Air Actions
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs">
            {plan.indoor.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <h3 className="text-lg font-semibold">Sustainable Alternatives &amp; CO₂ Impact</h3>
          <p className="mt-2 text-sm font-medium">{plan.co2Summary}</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs" style={{ color: "var(--text-muted)" }}>
            {plan.co2Tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      <div ref={toolsRef} tabIndex={-1}>
        <ToolTabs
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          plan={plan}
          household={household}
        />
      </div>

      <nav
        aria-label="Quick tool bar"
        className="fixed inset-x-0 bottom-0 z-20 border-t px-4 py-2 backdrop-blur"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => jumpToTool("clean-air")}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: "var(--tool-clean-text)", color: "var(--tool-clean-text)" }}
          >
            Clean-Air Plan
          </button>
          <button
            type="button"
            onClick={() => jumpToTool("child-health")}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: "var(--tool-child-text)", color: "var(--tool-child-text)" }}
          >
            Child Health
          </button>
          <button
            type="button"
            onClick={() => jumpToTool("commuter-shield")}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: "var(--tool-commute-text)", color: "var(--tool-commute-text)" }}
          >
            Commuter Shield
          </button>
        </div>
      </nav>
    </div>
  );
}

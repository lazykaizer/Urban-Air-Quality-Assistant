import { useRef, type KeyboardEvent } from "react";
import {
  childHealthGuide,
  lowCostSteps,
  type DerivedPlan,
  type HouseholdInput,
} from "../lib";

/** Supported tabs for the three problem-aligned tools. */
export type ToolTabId = "clean-air" | "child-health" | "commuter-shield";

interface ToolTabsProps {
  readonly activeTab: ToolTabId;
  readonly onSelectTab: (tab: ToolTabId) => void;
  readonly plan: DerivedPlan;
  readonly household: HouseholdInput;
}

/** Single source of truth for the three problem tools: full label for the tab buttons and jump buttons, short label for the pinned bottom bar. */
export const TOOL_TABS: readonly {
  readonly id: ToolTabId;
  readonly label: string;
  readonly shortLabel: string;
  readonly bgVar: string;
  readonly textVar: string;
}[] = [
  {
    id: "clean-air",
    label: "Low-Cost Clean-Air Plan",
    shortLabel: "Low-Cost Clean-Air Plan",
    bgVar: "var(--tool-clean-bg)",
    textVar: "var(--tool-clean-text)",
  },
  {
    id: "child-health",
    label: "Child Health & School-Day Checker",
    shortLabel: "Child Health & School Day",
    bgVar: "var(--tool-child-bg)",
    textVar: "var(--tool-child-text)",
  },
  {
    id: "commuter-shield",
    label: "Commuter & Outdoor-Worker Shield",
    shortLabel: "Commuter & Worker Shield",
    bgVar: "var(--tool-commute-bg)",
    textVar: "var(--tool-commute-text)",
  },
];

/** WAI-ARIA tabbed panel implementing arrow-key, Home, and End navigation for the 3 tools. */
export function ToolTabs({ activeTab, onSelectTab, plan, household }: ToolTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cleanSteps = lowCostSteps(plan.cleanest, household);
  const childGuide = childHealthGuide(plan.currentAqi);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % TOOL_TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TOOL_TABS.length) % TOOL_TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TOOL_TABS.length - 1;
    else return;

    event.preventDefault();
    const target = TOOL_TABS[next];
    if (target != null) {
      onSelectTab(target.id);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <section
      aria-labelledby="tools-heading"
      className="rounded-2xl border p-5"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--accent)" }}
    >
      <h3 id="tools-heading" className="text-lg font-bold">
        Pick the one problem you have
      </h3>
      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
        Three separate tools, built from the same live reading for {plan.city} (AQI {plan.currentAqi}).
        Open only the one you need.
      </p>

      <div
        role="tablist"
        aria-label="Clean-air action tools"
        className="mt-3.5 grid gap-2.5 sm:grid-cols-3"
      >
        {TOOL_TABS.map((tab, idx) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelectTab(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, idx)}
              className="rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors"
              style={{
                backgroundColor: selected ? tab.bgVar : "var(--surface)",
                borderColor: tab.bgVar,
                color: selected ? "#ffffff" : "var(--text)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="mt-4"
      >
        {activeTab === "clean-air" && (
          <div className="space-y-2.5">
            <h4 className="text-sm font-bold" style={{ color: "var(--tool-clean-text)" }}>
              Cleaner air without a ₹10,000 purifier
            </h4>
            {cleanSteps.map((step) => (
              <div
                key={step.title}
                className="flex flex-col justify-between gap-2 rounded-xl border px-4 py-3 sm:flex-row sm:items-start"
                style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
              >
                <div>
                  <p className="text-sm font-semibold">{step.title}</p>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                    {step.description}
                  </p>
                </div>
                <span
                  className="shrink-0 text-xs font-bold"
                  style={{ color: "var(--tool-clean-text)" }}
                >
                  {step.cost}
                </span>
              </div>
            ))}
          </div>
        )}

        {activeTab === "child-health" && (
          <div className="space-y-3.5">
            <h4 className="text-sm font-bold" style={{ color: "var(--tool-child-text)" }}>
              Safe outdoor time &amp; school-day guidance
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {childGuide.ageLimits.map((entry) => (
                <div
                  key={entry.group}
                  className="rounded-xl border p-3"
                  style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
                >
                  <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                    {entry.group}
                  </p>
                  <p className="mt-1 text-lg font-bold" style={{ color: "var(--tool-child-text)" }}>
                    {entry.minutes} min/day
                  </p>
                  <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                    {entry.note}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-sm font-medium">{childGuide.schoolGuidance}</p>
            <ul className="list-disc space-y-1 pl-4 text-xs" style={{ color: "var(--text-muted)" }}>
              {childGuide.watchlist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {activeTab === "commuter-shield" && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold" style={{ color: "var(--tool-commute-text)" }}>
              Commute timing, masks &amp; outdoor-worker breaks
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                { label: "Departure window", body: plan.departureWindow },
                { label: "Mask guidance", body: plan.maskGuidance },
                { label: "Outdoor-worker breaks", body: plan.breakPlan },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border p-3"
                  style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
                >
                  <p className="text-xs font-bold" style={{ color: "var(--tool-commute-text)" }}>
                    {card.label}
                  </p>
                  <p className="mt-1 text-xs">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

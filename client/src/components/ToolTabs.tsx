import { useRef, type KeyboardEvent } from "react";
import {
  childHealthGuide,
  lowCostPlan,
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

const TOOL_TABS: readonly {
  readonly id: ToolTabId;
  readonly label: string;
  readonly colorToken: string;
}[] = [
  { id: "clean-air", label: "Low-Cost Clean-Air Plan", colorToken: "var(--tool-clean-text)" },
  {
    id: "child-health",
    label: "Child Health & School-Day Checker",
    colorToken: "var(--tool-child-text)",
  },
  {
    id: "commuter-shield",
    label: "Commuter & Outdoor-Worker Shield",
    colorToken: "var(--tool-commute-text)",
  },
];

/** WAI-ARIA tabbed panel implementing arrow-key, Home, and End navigation for the 3 tools. */
export function ToolTabs({ activeTab, onSelectTab, plan, household }: ToolTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tiers = lowCostPlan(plan.currentAqi, household);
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
      className="rounded-xl border p-4"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
    >
      <h3 id="tools-heading" className="text-lg font-semibold">
        Action Tools
      </h3>

      <div role="tablist" aria-label="Clean-air action tools" className="mt-3 flex flex-wrap gap-2">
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
              className="rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: selected ? "var(--surface-raised)" : "transparent",
                borderColor: selected ? tab.colorToken : "var(--border)",
                color: selected ? tab.colorToken : "var(--text)",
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
          <div className="grid gap-3 md:grid-cols-3">
            {tiers.map((tier) => (
              <div
                key={tier.budget}
                className="rounded-lg border p-3"
                style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
              >
                <p className="text-xs font-bold" style={{ color: "var(--tool-clean-text)" }}>
                  {tier.budget}
                </p>
                <h4 className="mt-0.5 text-sm font-semibold">{tier.title}</h4>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs" style={{ color: "var(--text-muted)" }}>
                  {tier.actions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="mt-2 text-xs font-medium">{tier.pmImpact}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === "child-health" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {childGuide.ageLimits.map((entry) => (
                <div
                  key={entry.group}
                  className="rounded-lg border p-3"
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
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                Symptom watchlist (defer to a doctor if present)
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs" style={{ color: "var(--text-muted)" }}>
                {childGuide.watchlist.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === "commuter-shield" && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--tool-commute-text)" }}>
                Departure window
              </p>
              <p className="mt-1 text-xs">{plan.departureWindow}</p>
            </div>
            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--tool-commute-text)" }}>
                Mask guidance
              </p>
              <p className="mt-1 text-xs">{plan.maskGuidance}</p>
            </div>
            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: "var(--surface-raised)", borderColor: "var(--border)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--tool-commute-text)" }}>
                Outdoor-worker breaks
              </p>
              <p className="mt-1 text-xs">{plan.breakPlan}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

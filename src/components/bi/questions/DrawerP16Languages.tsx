import { useCallback, useMemo, useState } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { AGENTS, HIGHLIGHT_COLOR, NAVY_BG, NAVY_SEQUENTIAL_SCALE } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP16LanguageRows } from "./questionCardHelpers"

type MetricMode = "sharePct" | "mergeRate"

const toggleRowStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  alignItems: "center",
} as const

export default function DrawerP16Languages({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const [metric, setMetric] = useState<MetricMode>("sharePct")
  const rows = useMemo(() => buildP16LanguageRows(data), [data])

  const spec = useMemo(() => {
    const isShare = metric === "sharePct"
    return {
      width: "container",
      height: { step: 30 },
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        x: {
          field: "language",
          type: "ordinal",
          sort: data.universeLanguages,
          title: null,
          axis: { labelAngle: 0, orient: "top" },
        },
        y: { field: "agent", type: "nominal", sort: [...AGENTS], title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: {
            type: "rect",
            stroke: NAVY_BG,
            strokeWidth: 2,
            cornerRadius: 3,
            cursor: "pointer",
          },
          encoding: {
            color: {
              field: metric,
              type: "quantitative",
              title: isShare ? "% dos PRs do agente" : "Taxa de merge (%)",
              scale: {
                range: [NAVY_SEQUENTIAL_SCALE[0], NAVY_SEQUENTIAL_SCALE[5]],
                domain: isShare ? [0, 42] : [45, 92],
              },
            },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "language", title: "Linguagem" },
              { field: "sharePct", title: "Fatia no agente (%)", format: ".1f" },
              { field: "mergeRate", title: "Taxa de merge (%)", format: ".1f" },
              { field: "prs", title: "PRs (universo)", format: "," },
            ],
          },
        },
        {
          mark: { type: "text", fontSize: 12, fontWeight: 600 },
          encoding: {
            text: { field: isShare ? "shareLabel" : "mergeLabel", type: "nominal" },
            color: {
              condition: {
                test: isShare ? "datum.sharePct >= 20" : "datum.mergeRate >= 72",
                value: NAVY_BG,
              },
              value: "#FFFFFF",
            },
          },
        },
      ],
    }
  }, [rows, data.universeLanguages, metric])

  const handleClick = useCallback(
    (datum: unknown, item: unknown) => {
      const agent = agentFromClick(datum, item)
      if (agent) toggleAgent(agent)
    },
    [toggleAgent],
  )

  const handleHover = useCallback((datum: unknown, item: unknown) => {
    setHoveredAgent(agentFromClick(datum, item))
  }, [])

  const signalValues = useMemo(() => ({ focusAgents: focusFilters.agents }), [focusFilters.agents])

  return (
    <>
      <div style={toggleRowStyle} role="group" aria-label="Métrica de linguagem no universo">
        <button
          type="button"
          aria-pressed={metric === "sharePct"}
          onClick={() => setMetric("sharePct")}
          style={{
            minHeight: 38,
            padding: "0 12px",
            borderRadius: 999,
            border: 0,
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            background: metric === "sharePct" ? HIGHLIGHT_COLOR : "#36425F",
            color: metric === "sharePct" ? NAVY_BG : "#E8ECF4",
          }}
        >
          % dos PRs por linguagem
        </button>
        <button
          type="button"
          aria-pressed={metric === "mergeRate"}
          onClick={() => setMetric("mergeRate")}
          style={{
            minHeight: 38,
            padding: "0 12px",
            borderRadius: 999,
            border: 0,
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            background: metric === "mergeRate" ? HIGHLIGHT_COLOR : "#36425F",
            color: metric === "mergeRate" ? NAVY_BG : "#E8ECF4",
          }}
        >
          Taxa de merge (%)
        </button>
      </div>

      <VegaChart
        spec={spec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </>
  )
}

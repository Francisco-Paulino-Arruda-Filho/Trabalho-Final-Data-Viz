import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import type { MergeSummary, MergeTimesData } from "@/lib/types"
import { AGENTS, agentColorScale, HIGHLIGHT_COLOR } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"

const X_TITLE = "Tempo até merge (horas, escala log)"

/** Same vocabulary as Scene 8 ("caixa = 25% a 75% · linha fina = até 90%"), V-18. */
export const BOXPLOT_CAPTION =
  "Caixa = 25% a 75% dos PRs integrados (Q1–Q3); traço amarelo = mediana; linha fina = até 90% " +
  "(P90), como na cena 8. Mínimo e máximo (de segundos a meses) ficam só no tooltip para não " +
  "achatarem a escala; não há pontos individuais de outliers."

const TOOLTIP = [
  { field: "agent", title: "Agente" },
  { field: "n", title: "PRs integrados", format: "," },
  { field: "q1", title: "25% (Q1, h)", format: ",.3~r" },
  { field: "median", title: "Mediana (h)", format: ",.3~r" },
  { field: "q3", title: "75% (Q3, h)", format: ",.3~r" },
  { field: "p90", title: "90% (P90, h)", format: ",.3~r" },
  { field: "min", title: "Mínimo (h)", format: ",.3~r" },
  { field: "max", title: "Máximo (h)", format: ",.3~r" },
]

/** Pure Vega-Lite spec: Q1–Q3 box, median tick and whisker up to P90 (testable without React). */
export function buildMergeBoxplotSpec(summary: MergeSummary[]) {
  return {
    width: "container",
    height: { step: 44 },
    data: { values: summary },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: {
        field: "agent",
        type: "nominal",
        sort: [...AGENTS],
        title: null,
      },
      opacity: agentOpacity(),
    },
    layer: [
      {
        mark: { type: "rule", color: "#AEB8CE", strokeWidth: 1.5 },
        encoding: {
          x: {
            field: "q1",
            type: "quantitative",
            scale: { type: "log" },
            title: X_TITLE,
          },
          x2: { field: "p90" },
          tooltip: TOOLTIP,
        },
      },
      {
        mark: { type: "bar", size: 22, cursor: "pointer" },
        encoding: {
          x: {
            field: "q1",
            type: "quantitative",
            scale: { type: "log" },
            title: X_TITLE,
          },
          x2: { field: "q3" },
          color: {
            field: "agent",
            type: "nominal",
            scale: agentColorScale,
            legend: null,
          },
          tooltip: TOOLTIP,
        },
      },
      {
        mark: {
          type: "tick",
          orient: "vertical",
          color: HIGHLIGHT_COLOR,
          thickness: 3,
          size: 28,
        },
        encoding: {
          x: {
            field: "median",
            type: "quantitative",
            scale: { type: "log" },
            title: X_TITLE,
          },
          tooltip: TOOLTIP,
        },
      },
    ],
  }
}

export default function MergeBoxplotChart({ data }: { data: MergeTimesData }) {
  const { focusAgents, toggleAgent } = useFilters()

  const spec = useMemo(() => buildMergeBoxplotSpec(data.summary), [data.summary])

  return (
    <div>
      <VegaChart
        spec={spec}
        signalValues={{ focusAgents }}
        hoverSignal="hoverAgent"
        onClick={(datum, item) => {
          const agent = agentFromClick(datum, item)
          if (agent) toggleAgent(agent)
        }}
        onHover={(datum, item) => setHoveredAgent(agentFromClick(datum, item))}
      />
      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>{BOXPLOT_CAPTION}</p>
    </div>
  )
}

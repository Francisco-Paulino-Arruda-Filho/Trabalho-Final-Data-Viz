import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import type { MergeTimesData } from "@/lib/types"
import { AGENTS, agentColorScale, HIGHLIGHT_COLOR } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"

export default function MergeBoxplotChart({ data }: { data: MergeTimesData }) {
  const { focusAgents, toggleAgent } = useFilters()

  const spec = useMemo(
    () => ({
      width: "container",
      height: { step: 44 },
      data: { values: data.summary },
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
              field: "min",
              type: "quantitative",
              scale: { type: "log" },
              title: "Tempo até merge (horas, escala log)",
            },
            x2: { field: "max" },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "min", title: "Mínimo", format: ".3g" },
              { field: "max", title: "Máximo", format: ".3g" },
            ],
          },
        },
        {
          mark: { type: "bar", size: 22, cursor: "pointer" },
          encoding: {
            x: {
              field: "q1",
              type: "quantitative",
              scale: { type: "log" },
              title: "Tempo até merge (horas, escala log)",
            },
            x2: { field: "q3" },
            color: {
              field: "agent",
              type: "nominal",
              scale: agentColorScale,
              legend: null,
            },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "n", title: "PRs integrados", format: "," },
              { field: "q1", title: "Q1", format: ".3g" },
              { field: "median", title: "Mediana", format: ".3g" },
              { field: "q3", title: "Q3", format: ".3g" },
            ],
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
              title: "Tempo até merge (horas, escala log)",
            },
          },
        },
      ],
    }),
    [data.summary],
  )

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
      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>
        Caixa = intervalo entre Q1 e Q3; traço amarelo = mediana; linha = mínimo a máximo. É um
        resumo tipo boxplot construído com os quantis agregados disponíveis; não apresenta pontos
        individuais de outliers.
      </p>
    </div>
  )
}

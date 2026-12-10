import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import { AGENT_COLORS } from "@/lib/colors"
import type { DetectionRow } from "@/lib/detectionGap"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"

const DETECTION_AGENTS = ["Claude Code", "Codex", "Devin"]

export default function DetectionRatioChart({ data }: { data: DetectionRow[] }) {
  const { focusAgents, toggleAgent } = useFilters()

  const spec = useMemo(
    () => ({
      width: "container",
      height: 240,
      data: { values: data },
      params: [...AGENT_FOCUS_PARAMS],
      transform: [
        { filter: { field: "query", oneOf: ["Q2", "C1", "C2"] } },
        { filter: "datum.aidev > 0" },
        { calculate: "{Q2: 'Claude Code', C1: 'Codex', C2: 'Devin'}[datum.query]", as: "agent" },
        { calculate: "datum.search / datum.aidev", as: "ratio" },
      ],
      mark: { type: "line", point: true, strokeWidth: 2.5, cursor: "pointer" },
      encoding: {
        x: { field: "month", type: "ordinal", title: "Mês", axis: { labelAngle: 0 } },
        y: { field: "ratio", type: "quantitative", title: "Busca ÷ AIDev" },
        color: {
          field: "agent",
          type: "nominal",
          title: "Agente",
          scale: {
            domain: DETECTION_AGENTS,
            range: DETECTION_AGENTS.map((agent) => AGENT_COLORS[agent]),
          },
        },
        opacity: agentOpacity(),
        tooltip: [
          { field: "agent", title: "Agente" },
          { field: "month", title: "Mês" },
          { field: "ratio", title: "Busca ÷ AIDev", format: ".2f" },
        ],
      },
    }),
    [data],
  )

  return (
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
  )
}

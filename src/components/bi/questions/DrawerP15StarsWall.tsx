import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP15StarsWallRows } from "./questionCardHelpers"

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function DrawerP15StarsWall({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const rows = useMemo(() => buildP15StarsWallRows(data), [data])

  const spec = useMemo(
    () => ({
      width: "container",
      height: 280,
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        x: {
          field: "bucket",
          type: "ordinal",
          sort: data.starBuckets,
          title: "Faixa de estrelas do repositório (universo)",
          axis: { labelAngle: 0 },
        },
        y: {
          field: "mergeRate",
          type: "quantitative",
          scale: { domain: [25, 95] },
          title: "Taxa de merge (%)",
        },
        color: { field: "agent", type: "nominal", title: "Agente", scale: agentColorScale },
        opacity: agentOpacity("agent"),
      },
      layer: [
        { mark: { type: "line", strokeWidth: 2.8 } },
        {
          mark: { type: "point", filled: true, size: 80, cursor: "pointer" },
          encoding: {
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "bucket", title: "Estrelas" },
              { field: "mergeRate", title: "Taxa de merge (%)", format: ".1f" },
              { field: "medianLabel", title: "Mediana até o merge" },
              { field: "prs", title: "PRs no universo", format: "," },
            ],
          },
        },
      ],
    }),
    [rows, data.starBuckets],
  )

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
      <p style={subHeadingStyle}>% de merge por faixa de estrelas (0★ a &gt;10k★)</p>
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

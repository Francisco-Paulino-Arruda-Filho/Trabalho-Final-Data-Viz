import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { NAVY_BG, REVIEW_NAVY_COLORS, agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP13AiEffectRows, buildP13ControlRows } from "./questionCardHelpers"

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function DrawerP13AiReviewer({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const effectRows = useMemo(() => buildP13AiEffectRows(data), [data])
  const controlRows = useMemo(() => buildP13ControlRows(data), [data])

  const effectSpec = useMemo(() => {
    const order = effectRows.map((r) => r.agent)
    return {
      width: "container",
      height: { step: 28 },
      data: { values: effectRows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: { field: "agent", type: "nominal", sort: order, title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: { type: "rule", strokeWidth: 3 },
          encoding: {
            x: {
              field: "commitsWithoutAi",
              type: "quantitative",
              scale: { domain: [0, 8.5] },
              title: "Média de commits até o merge: ○ sem revisor IA → ● com revisor IA",
            },
            x2: { field: "commitsWithAi" },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          },
        },
        {
          mark: {
            type: "circle",
            size: 95,
            fill: NAVY_BG,
            stroke: "#AEB8CE",
            strokeWidth: 2.5,
            cursor: "pointer",
          },
          encoding: { x: { field: "commitsWithoutAi", type: "quantitative" } },
        },
        {
          mark: { type: "circle", size: 120, cursor: "pointer" },
          encoding: {
            x: { field: "commitsWithAi", type: "quantitative" },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "commitsWithoutAi", title: "Commits sem IA", format: ".2f" },
              { field: "commitsWithAi", title: "Commits com IA", format: ".2f" },
              { field: "mergeWithoutAi", title: "Merge sem IA (%)", format: ".1f" },
              { field: "mergeWithAi", title: "Merge com IA (%)", format: ".1f" },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "commitsWithAi", type: "quantitative" },
            text: { field: "summaryLabel", type: "nominal" },
          },
        },
      ],
    }
  }, [effectRows])

  const controlSpec = useMemo(() => {
    const order = controlRows.map((r) => r.label)
    return {
      width: "container",
      height: { step: 28 },
      data: { values: controlRows },
      encoding: {
        y: { field: "label", type: "nominal", sort: order, title: null, axis: { labelLimit: 240 } },
      },
      layer: [
        {
          mark: { type: "bar", cornerRadiusEnd: 3 },
          encoding: {
            x: {
              field: "meanCommitsMerged",
              type: "quantitative",
              scale: { domain: [0, 8.5] },
              title: "Média de commits até o merge (todos os agentes)",
            },
            color: {
              field: "hasHumanReview",
              type: "nominal",
              legend: null,
              scale: { domain: [0, 1], range: [REVIEW_NAVY_COLORS[0], REVIEW_NAVY_COLORS[2]] },
            },
            tooltip: [
              { field: "label", title: "Grupo" },
              { field: "meanCommitsMerged", title: "Média de commits", format: ".2f" },
              { field: "mergeRate", title: "Taxa de merge (%)", format: ".1f" },
              { field: "prs", title: "PRs", format: "," },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "meanCommitsMerged", type: "quantitative" },
            text: { field: "summaryLabel", type: "nominal" },
          },
        },
      ],
    }
  }, [controlRows])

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
      <p style={subHeadingStyle}>
        Média de commits até o merge: sem revisor de IA (○) → com revisor de IA (●)
      </p>
      <VegaChart
        spec={effectSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Controle 2×2 humano × IA (todos os agentes): commits e % merge</p>
      <VegaChart spec={controlSpec} />
    </>
  )
}

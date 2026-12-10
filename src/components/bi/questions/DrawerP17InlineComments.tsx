import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { REVIEW_NAVY_COLORS, agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { AGENT_SPEED_ORDER, buildP17AgentRows, buildP17ExtensionRows } from "./questionCardHelpers"

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function DrawerP17InlineComments({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const agentRows = useMemo(() => buildP17AgentRows(data), [data])
  const extRows = useMemo(() => buildP17ExtensionRows(data), [data])

  const humanRows = useMemo(() => agentRows.filter((r) => r.userType === "User"), [agentRows])
  const botRows = useMemo(() => agentRows.filter((r) => r.userType === "Bot"), [agentRows])

  const humanSpec = useMemo(
    () => ({
      width: "container",
      height: { step: 26 },
      data: { values: humanRows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: { field: "agent", type: "nominal", sort: [...AGENT_SPEED_ORDER], title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: { type: "bar", cornerRadiusEnd: 3, cursor: "pointer" },
          encoding: {
            x: {
              field: "commentsPerReviewedPr",
              type: "quantitative",
              scale: { domain: [0, 5] },
              title: "Comentários inline humanos por PR revisado",
            },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "commentsPerReviewedPr", title: "Comentários / PR revisado", format: ".2f" },
              { field: "replyRatePct", title: "Taxa de resposta (%)", format: ".1f" },
              { field: "prsReviewed", title: "PRs revisados", format: "," },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "commentsPerReviewedPr", type: "quantitative" },
            text: { field: "label", type: "nominal" },
          },
        },
      ],
    }),
    [humanRows],
  )

  const botSpec = useMemo(
    () => ({
      width: "container",
      height: { step: 26 },
      data: { values: botRows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: { field: "agent", type: "nominal", sort: [...AGENT_SPEED_ORDER], title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: {
            type: "bar",
            cornerRadiusEnd: 3,
            color: REVIEW_NAVY_COLORS[1],
            cursor: "pointer",
          },
          encoding: {
            x: {
              field: "commentsPerReviewedPr",
              type: "quantitative",
              scale: { domain: [0, 5] },
              title: "Comentários inline de bots por PR revisado",
            },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "commentsPerReviewedPr", title: "Comentários / PR revisado", format: ".2f" },
              { field: "prsReviewed", title: "PRs revisados", format: "," },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "commentsPerReviewedPr", type: "quantitative" },
            text: { field: "label", type: "nominal" },
          },
        },
      ],
    }),
    [botRows],
  )

  const extOrder = useMemo(() => [...new Set(extRows.map((r) => r.ext))], [extRows])
  const extSpec = useMemo(
    () => ({
      width: "container",
      height: { step: 26 },
      data: { values: extRows },
      mark: { type: "bar" },
      encoding: {
        y: { field: "ext", type: "nominal", sort: extOrder, title: null },
        x: {
          field: "comments",
          type: "quantitative",
          title: "Comentários inline (curado)",
          axis: { format: "~s" },
        },
        color: {
          field: "segment",
          type: "nominal",
          title: "Origem",
          scale: {
            domain: ["Humanos", "Bots"],
            range: [REVIEW_NAVY_COLORS[2], REVIEW_NAVY_COLORS[0]],
          },
        },
        order: { field: "order", type: "quantitative" },
        tooltip: [
          { field: "ext", title: "Extensão" },
          { field: "segment", title: "Origem" },
          { field: "comments", title: "Comentários", format: "," },
          { field: "totalComments", title: "Total na extensão", format: "," },
        ],
      },
    }),
    [extRows, extOrder],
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
      <p style={subHeadingStyle}>Humanos: comentários inline por PR revisado</p>
      <VegaChart
        spec={humanSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Bots: comentários inline por PR revisado</p>
      <VegaChart
        spec={botSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Extensões mais comentadas: humanos (claro) + bots (escuro)</p>
      <VegaChart spec={extSpec} />
    </>
  )
}

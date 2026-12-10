import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { NAVY_BG, agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP14IssueRows } from "./questionCardHelpers"

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function DrawerP14Issues({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const rows = useMemo(() => buildP14IssueRows(data), [data])
  const order = useMemo(() => rows.map((r) => r.agent), [rows])

  const shareSpec = useMemo(
    () => ({
      width: "container",
      height: { step: 26 },
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: { field: "agent", type: "nominal", sort: order, title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: { type: "bar", cornerRadiusEnd: 3, cursor: "pointer" },
          encoding: {
            x: {
              field: "pctWithIssue",
              type: "quantitative",
              scale: { domain: [0, 32] },
              title: "% dos PRs ligados a uma issue",
            },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "pctWithIssue", title: "% com issue", format: ".2f" },
              { field: "prsWithIssue", title: "PRs com issue", format: "," },
              { field: "prs", title: "Total de PRs", format: "," },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "pctWithIssue", type: "quantitative" },
            text: { field: "pctLabel", type: "nominal" },
          },
        },
      ],
    }),
    [rows, order],
  )

  const mergeSpec = useMemo(
    () => ({
      width: "container",
      height: { step: 26 },
      data: { values: rows },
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
              field: "mergeWithoutIssue",
              type: "quantitative",
              scale: { domain: [35, 92] },
              title: "Taxa de merge (%): ○ sem issue → ● com issue",
            },
            x2: { field: "mergeWithIssue" },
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
          encoding: { x: { field: "mergeWithoutIssue", type: "quantitative" } },
        },
        {
          mark: { type: "circle", size: 120, cursor: "pointer" },
          encoding: {
            x: { field: "mergeWithIssue", type: "quantitative" },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "mergeWithoutIssue", title: "Merge sem issue (%)", format: ".1f" },
              { field: "mergeWithIssue", title: "Merge com issue (%)", format: ".1f" },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "mergeWithoutIssue", type: "quantitative" },
            text: { field: "mergeSummary", type: "nominal" },
          },
        },
      ],
    }),
    [rows, order],
  )

  const i2prSpec = useMemo(
    () => ({
      width: "container",
      height: { step: 26 },
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: { field: "agent", type: "nominal", sort: order, title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: { type: "bar", cornerRadiusEnd: 3, cursor: "pointer" },
          encoding: {
            x: {
              field: "issueToPrMedianHours",
              type: "quantitative",
              scale: { domain: [0, 120] },
              title: "Mediana da abertura da issue até o PR (horas)",
            },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "i2prLabel", title: "Mediana issue → PR" },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "issueToPrMedianHours", type: "quantitative" },
            text: { field: "i2prLabel", type: "nominal" },
          },
        },
      ],
    }),
    [rows, order],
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
      <p style={subHeadingStyle}>% dos PRs ligados a uma issue</p>
      <VegaChart
        spec={shareSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Merge sem issue (○) → com issue (●)</p>
      <VegaChart
        spec={mergeSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Mediana da abertura da issue ao PR</p>
      <VegaChart
        spec={i2prSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </>
  )
}

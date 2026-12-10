import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { NAVY_BG, agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP12TestRows } from "./questionCardHelpers"

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function DrawerP12Tests({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const rows = useMemo(() => buildP12TestRows(data), [data])
  const order = useMemo(() => rows.map((r) => r.agent), [rows])

  const testShareSpec = useMemo(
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
              field: "pctWithTest",
              type: "quantitative",
              scale: { domain: [0, 62] },
              title: "% dos PRs com teste",
            },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "pctWithTest", title: "% com teste", format: ".2f" },
              { field: "prs", title: "PRs (curado)", format: "," },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "pctWithTest", type: "quantitative" },
            text: { field: "testLabel", type: "nominal" },
          },
        },
      ],
    }),
    [rows, order],
  )

  const balanceSpec = useMemo(() => {
    const balanceRows = rows.flatMap((r) => [
      { agent: r.agent, part: "Adições", share: r.pctAddShare, order: 0 },
      { agent: r.agent, part: "Deleções", share: r.pctDelShare, order: 1 },
    ])
    return {
      width: "container",
      height: { step: 26 },
      data: { values: balanceRows },
      params: [...AGENT_FOCUS_PARAMS],
      mark: { type: "bar", stroke: NAVY_BG, strokeWidth: 1, cursor: "pointer" },
      encoding: {
        y: { field: "agent", type: "nominal", sort: order, title: null },
        x: {
          field: "share",
          type: "quantitative",
          stack: "normalize",
          title: "Balanço de linhas (%)",
          axis: { format: "%" },
        },
        color: {
          field: "part",
          type: "nominal",
          title: "Linhas",
          scale: { domain: ["Adições", "Deleções"], range: ["#A9CDE6", "#7C87A3"] },
        },
        order: { field: "order", type: "quantitative" },
        opacity: agentOpacity("agent"),
        tooltip: [
          { field: "agent", title: "Agente" },
          { field: "part", title: "Tipo" },
          { field: "share", title: "% das linhas", format: ".1f" },
        ],
      },
    }
  }, [rows, order])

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
              field: "mergeWithoutTest",
              type: "quantitative",
              scale: { domain: [45, 92] },
              title: "Taxa de merge (%): ○ sem teste → ● com teste",
            },
            x2: { field: "mergeWithTest" },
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
          encoding: { x: { field: "mergeWithoutTest", type: "quantitative" } },
        },
        {
          mark: { type: "circle", size: 120, cursor: "pointer" },
          encoding: {
            x: { field: "mergeWithTest", type: "quantitative" },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "mergeWithoutTest", title: "Merge sem teste (%)", format: ".1f" },
              { field: "mergeWithTest", title: "Merge com teste (%)", format: ".1f" },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "mergeWithTest", type: "quantitative" },
            text: { field: "mergeSummary", type: "nominal" },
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
      <p style={subHeadingStyle}>% dos PRs que tocam em testes</p>
      <VegaChart
        spec={testShareSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Linhas adicionadas (claro) × apagadas (cinza)</p>
      <VegaChart
        spec={balanceSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Merge sem teste (○) → com teste (●)</p>
      <VegaChart
        spec={mergeSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </>
  )
}

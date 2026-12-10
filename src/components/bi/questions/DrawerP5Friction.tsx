import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP5FrictionRows, type P5FrictionRow } from "./questionCardHelpers"

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
  gap: 14,
} as const

const subHeadingStyle = {
  margin: "4px 0",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

function makeMetricSpec(
  rows: P5FrictionRow[],
  field: keyof P5FrictionRow,
  xTitle: string,
  formatStr: string,
  domainMax?: number,
) {
  const order = rows.map((r) => r.agent)
  return {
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
            field,
            type: "quantitative",
            title: xTitle,
            ...(domainMax ? { scale: { domain: [0, domainMax] } } : {}),
          },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "mergedPrs", title: "PRs com merge", format: "," },
            { field: "medianCommits", title: "Mediana de commits", format: ".1f" },
            { field: "pctGt1Commit", title: ">1 commit (%)", format: ".2f" },
            {
              field: "pctHumanChangesRequested",
              title: "CHANGES_REQUESTED humano (%)",
              format: ".2f",
            },
            { field: "pctForcePushGe1", title: "Force-push ≥1 (%)", format: ".2f" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field, type: "quantitative" },
          text: { field, type: "quantitative", format: formatStr },
        },
      },
    ],
  }
}

export default function DrawerP5Friction({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const rows = useMemo(() => buildP5FrictionRows(data), [data])

  const medCommitsSpec = useMemo(
    () => makeMetricSpec(rows, "medianCommits", "Mediana de commits (med_commits)", ".0f", 4),
    [rows],
  )
  const gt1Spec = useMemo(
    () => makeMetricSpec(rows, "pctGt1Commit", "% com mais de 1 commit (>1 commit)", ".1f", 112),
    [rows],
  )
  const crHumanSpec = useMemo(
    () =>
      makeMetricSpec(
        rows,
        "pctHumanChangesRequested",
        "% pedido de mudanças humano (CR human)",
        ".1f",
        9.5,
      ),
    [rows],
  )
  const fpSpec = useMemo(
    () => makeMetricSpec(rows, "pctForcePushGe1", "% com force-push (FP ≥1)", ".1f", 24),
    [rows],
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
    <div style={gridStyle}>
      <div>
        <p style={subHeadingStyle}>Mediana de commits até o merge</p>
        <VegaChart
          spec={medCommitsSpec}
          signalValues={signalValues}
          hoverSignal="hoverAgent"
          onClick={handleClick}
          onHover={handleHover}
        />
      </div>
      <div>
        <p style={subHeadingStyle}>% com mais de 1 commit</p>
        <VegaChart
          spec={gt1Spec}
          signalValues={signalValues}
          hoverSignal="hoverAgent"
          onClick={handleClick}
          onHover={handleHover}
        />
      </div>
      <div>
        <p style={subHeadingStyle}>% com pedido de mudanças humano</p>
        <VegaChart
          spec={crHumanSpec}
          signalValues={signalValues}
          hoverSignal="hoverAgent"
          onClick={handleClick}
          onHover={handleHover}
        />
      </div>
      <div>
        <p style={subHeadingStyle}>% com force-push (≥1)</p>
        <VegaChart
          spec={fpSpec}
          signalValues={signalValues}
          hoverSignal="hoverAgent"
          onClick={handleClick}
          onHover={handleHover}
        />
      </div>
    </div>
  )
}

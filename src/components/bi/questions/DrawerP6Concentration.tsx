import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import * as d3 from "d3"
import VegaChart from "@/components/VegaChart"
import { StoryTooltip } from "@/components/story-charts/StoryTooltip"
import { formatDecimal, formatInt, formatPercent } from "@/components/story-charts/d3Helpers"
import { useFilters } from "@/context/FilterContext"
import { getHoveredAgent, setHoveredAgent, subscribeHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData } from "@/data/aggregations"
import { AGENT_COLORS, AGENTS, NAVY_BG, agentColorScale } from "@/lib/colors"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { buildP6LorenzData, getAgentDimOpacity } from "./questionCardHelpers"

interface TooltipState {
  text: string
  x: number
  y: number
}

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

const SVG_W = 640
const SVG_H = 264
const PAD_L = 58
const PAD_R = 24
const PAD_T = 16
const PAD_B = 38

export default function DrawerP6Concentration({ data }: { data: AggregatedData }) {
  const { focusFilters, toggleAgent } = useFilters()
  const hoveredAgent = useSyncExternalStore(subscribeHoveredAgent, getHoveredAgent, () => null)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const lorenz = useMemo(() => buildP6LorenzData(data), [data])

  const xScale = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, 100])
        .range([PAD_L, SVG_W - PAD_R]),
    [],
  )
  const yScale = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, 100])
        .range([SVG_H - PAD_B, PAD_T]),
    [],
  )

  const lineGenerator = useMemo(
    () =>
      d3
        .line<[number, number]>()
        .x((d) => xScale(d[0]))
        .y((d) => yScale(d[1])),
    [xScale, yScale],
  )

  const scopeCurves = useMemo(() => {
    const scopes = ["Todos", ...AGENTS]
    return scopes
      .map((scope) => {
        const pts = lorenz.curves[scope] ?? []
        const cp1 = pts.find((p) => p[0] >= 1) ?? pts[0]
        return {
          scope,
          isTodos: scope === "Todos",
          color: scope === "Todos" ? "#AEB8CE" : AGENT_COLORS[scope],
          pathData: lineGenerator(pts) ?? "",
          dotPoint: cp1,
          gini: data.giniByScope[scope] ?? 0,
        }
      })
      .filter((c) => c.pathData.length > 0)
  }, [lorenz.curves, data.giniByScope, lineGenerator])

  const giniSpec = useMemo(() => {
    const rows = lorenz.giniByAgent.map((r) => ({
      agent: r.agent,
      gini: r.gini,
      label: formatDecimal(r.gini, 2),
    }))
    return {
      width: "container",
      height: { step: 26 },
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: { field: "agent", type: "nominal", sort: rows.map((r) => r.agent), title: null },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: { type: "bar", cornerRadiusEnd: 3, cursor: "pointer" },
          encoding: {
            x: {
              field: "gini",
              type: "quantitative",
              scale: { domain: [0, 1] },
              title: "Índice de Gini (universo)",
            },
            color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "gini", title: "Gini", format: ".4f" },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "gini", type: "quantitative" },
            text: { field: "label", type: "nominal" },
          },
        },
      ],
    }
  }, [lorenz.giniByAgent])

  const topReposSpec = useMemo(() => {
    const rows = lorenz.topRepos.map((r) => ({
      fullName: r.fullName,
      totalPrs: r.totalPrs,
      agent: r.dominantAgent,
      dominantShare: r.dominantShare,
      prsLabel: formatInt(r.totalPrs),
    }))
    return {
      width: "container",
      height: { step: 28 },
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        y: {
          field: "fullName",
          type: "nominal",
          sort: rows.map((r) => r.fullName),
          title: null,
          axis: { labelLimit: 240 },
        },
        opacity: agentOpacity("agent"),
      },
      layer: [
        {
          mark: { type: "bar", cornerRadiusEnd: 3, cursor: "pointer" },
          encoding: {
            x: { field: "totalPrs", type: "quantitative", title: "PRs no universo" },
            color: {
              field: "agent",
              type: "nominal",
              title: "Agente dominante",
              scale: agentColorScale,
            },
            tooltip: [
              { field: "fullName", title: "Repositório" },
              { field: "totalPrs", title: "PRs (universo)", format: "," },
              { field: "agent", title: "Agente dominante" },
              { field: "dominantShare", title: "Fatia dominante (%)", format: ".1f" },
            ],
          },
        },
        {
          mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
          encoding: {
            x: { field: "totalPrs", type: "quantitative" },
            text: { field: "prsLabel", type: "nominal" },
          },
        },
      ],
    }
  }, [lorenz.topRepos])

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

  const yTicks = [0, 25, 50, 75, 100]
  const xTicks = [0, 20, 40, 60, 80, 100]

  return (
    <>
      <p style={subHeadingStyle}>
        Curva de concentração (D3 v7) · tracejado = Todos (Gini {formatDecimal(lorenz.giniTodos, 2)}
        ) · pontos = 1% dos repos
      </p>
      <div
        style={{ position: "relative" }}
        onMouseLeave={() => {
          setTooltip(null)
          setHoveredAgent(null)
        }}
      >
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{ width: "100%", maxWidth: 720, height: "auto", display: "block" }}
          role="img"
          aria-label="Curva de Lorenz de concentração de PRs por repositório no universo"
          data-p6-lorenz="true"
        >
          {yTicks.map((p) => (
            <g key={`yt-${p}`}>
              <line
                x1={PAD_L}
                x2={SVG_W - PAD_R}
                y1={yScale(p)}
                y2={yScale(p)}
                stroke="rgba(255, 255, 255, 0.14)"
              />
              <text x={PAD_L - 8} y={yScale(p) + 4} textAnchor="end" fill="#AEB8CE" fontSize={13}>
                {p}%
              </text>
            </g>
          ))}

          {xTicks.map((p) => (
            <text
              key={`xt-${p}`}
              x={xScale(p)}
              y={SVG_H - 10}
              textAnchor="middle"
              fill="#AEB8CE"
              fontSize={13}
            >
              {p}%
            </text>
          ))}

          <line
            x1={xScale(0)}
            y1={yScale(0)}
            x2={xScale(100)}
            y2={yScale(100)}
            stroke="rgba(255, 255, 255, 0.2)"
            strokeDasharray="3 3"
          />

          {scopeCurves.map((c) => {
            const op = c.isTodos
              ? 1
              : getAgentDimOpacity(c.scope, focusFilters.agents, hoveredAgent, 0.15)
            return (
              <g key={c.scope}>
                <path
                  d={c.pathData}
                  fill="none"
                  stroke={c.color}
                  strokeWidth={c.isTodos ? 3 : 2.2}
                  strokeDasharray={c.isTodos ? "6 5" : undefined}
                  opacity={op}
                />
                {!c.isTodos && c.dotPoint ? (
                  <circle
                    cx={xScale(c.dotPoint[0])}
                    cy={yScale(c.dotPoint[1])}
                    r={6}
                    fill={c.color}
                    stroke={NAVY_BG}
                    strokeWidth={2}
                    opacity={op}
                    style={{ cursor: "pointer" }}
                    onClick={() => toggleAgent(c.scope)}
                    onMouseEnter={() => {
                      setHoveredAgent(c.scope)
                      setTooltip({
                        text: `${c.scope} (universo): 1% dos repos = ${formatPercent(c.dotPoint![1], 1)} dos PRs\nGini ${formatDecimal(c.gini, 2)}`,
                        x: xScale(c.dotPoint![0]),
                        y: yScale(c.dotPoint![1]),
                      })
                    }}
                  />
                ) : null}
              </g>
            )
          })}
        </svg>

        {tooltip ? (
          <StoryTooltip text={tooltip.text} x={tooltip.x} y={tooltip.y} containerWidth={SVG_W} />
        ) : null}
      </div>

      <p style={subHeadingStyle}>Coeficiente de Gini por agente (universo)</p>
      <VegaChart
        spec={giniSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>P7 · Maiores repositórios do universo (cor = agente dominante)</p>
      <VegaChart
        spec={topReposSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </>
  )
}

import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import * as d3 from "d3"
import VegaChart from "@/components/VegaChart"
import { StoryTooltip } from "@/components/story-charts/StoryTooltip"
import { formatDateBR, formatInt, formatMonthLabel } from "@/components/story-charts/d3Helpers"
import { useFilters } from "@/context/FilterContext"
import { getHoveredAgent, setHoveredAgent, subscribeHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import { AGENT_COLORS, AGENTS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import { agentFromClick } from "@/lib/vegaHelpers"
import { QuestionCardShell } from "./QuestionCardShell"
import {
  buildP9WeekdayRows,
  buildP9WeekdaySpec,
  getAgentDimOpacity,
  getIgnoredFiltersMessage,
} from "./questionCardHelpers"

interface Props {
  data: AggregatedData
  raw?: RawDatasets
}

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
const STRIP_H = 48
const LEFT_PAD = 120
const RIGHT_PAD = 16
const BOTTOM_PAD = 26
const SVG_H = AGENTS.length * STRIP_H + BOTTOM_PAD

export default function QuestionP9Card({ data }: Props) {
  const { focusFilters, toggleAgent } = useFilters()
  const hoveredAgent = useSyncExternalStore(subscribeHoveredAgent, getHoveredAgent, () => null)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const weekdayRows = useMemo(() => buildP9WeekdayRows(data), [data])
  const weekdaySpec = useMemo(() => buildP9WeekdaySpec(weekdayRows), [weekdayRows])

  const ignoredMessage = useMemo(
    () => getIgnoredFiltersMessage(focusFilters, ["agent", "period"]),
    [focusFilters],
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

  const totalDays = Math.max(2, data.universeDailyCount)
  const day0Ms = Date.parse(data.universeDailyStart)
  const dayIndex = useCallback(
    (isoDate: string) => Math.round((Date.parse(isoDate) - day0Ms) / 86_400_000),
    [day0Ms],
  )

  const xScale = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, totalDays - 1])
        .range([LEFT_PAD, SVG_W - RIGHT_PAD]),
    [totalDays],
  )

  const periodBand = useMemo(() => {
    if (!focusFilters.range) return null
    const [startMonth, endMonth] = focusFilters.range
    const endYear = Number(endMonth.slice(0, 4))
    const endMon = Number(endMonth.slice(5, 7))
    const endIso = new Date(Date.UTC(endYear, endMon, 0)).toISOString().slice(0, 10)
    const i0 = Math.max(0, dayIndex(`${startMonth}-01`))
    const i1 = Math.min(totalDays - 1, dayIndex(endIso))
    const x0 = xScale(i0)
    const x1 = xScale(i1)
    return { x: x0, width: Math.max(4, x1 - x0) }
  }, [focusFilters.range, dayIndex, totalDays, xScale])

  const monthTicks = useMemo(
    () =>
      ["2025-01", "2025-04", "2025-07", "2025-10", "2026-01"].map((m) => ({
        month: m,
        label: formatMonthLabel(m),
        x: xScale(Math.max(0, Math.min(totalDays - 1, dayIndex(`${m}-01`)))),
      })),
    [dayIndex, totalDays, xScale],
  )

  const seriesByAgent = useMemo(() => {
    return AGENTS.map((agent, rowIdx) => {
      const values = data.universeDailyByAgent[agent] ?? []
      const maxPrs = Math.max(1, ...values)
      const yTop = rowIdx * STRIP_H + 6
      const yBottom = (rowIdx + 1) * STRIP_H - 6
      const yScale = d3.scaleLinear().domain([0, maxPrs]).range([yBottom, yTop])

      const sampled = values
        .map((v, idx) => ({ idx, v }))
        .filter((d) => d.idx % 2 === 0 || d.idx === values.length - 1)
      const pathGenerator = d3
        .line<{ idx: number; v: number }>()
        .x((d) => xScale(d.idx))
        .y((d) => yScale(d.v))

      const peak = data.universePeakByAgent[agent]
      const peakIdx = peak ? Math.max(0, Math.min(totalDays - 1, dayIndex(peak.date))) : 0
      return {
        agent,
        rowIdx,
        yCenter: rowIdx * STRIP_H + STRIP_H / 2 + 5,
        yBottom,
        pathData: pathGenerator(sampled) ?? "",
        peak,
        peakX: xScale(peakIdx),
        peakY: peak ? yScale(peak.prs) : yBottom,
      }
    })
  }, [data.universeDailyByAgent, data.universePeakByAgent, dayIndex, totalDays, xScale])

  return (
    <QuestionCardShell
      numberLabel="P9"
      title="Atividade diária no universo"
      question="Quando cada agente teve seu pico, e em que dia da semana trabalha? Cada linha tem escala própria."
      sliceLabel="universo · 463 dias"
      reactsToLabels={["agente", "período (faixa)"]}
      ignoredMessage={ignoredMessage}
      note="Cinco agentes têm pico às terças; Jules é a exceção com pico no domingo (29,1% no fim de semana)."
      testId="question-card-p9"
    >
      <p style={subHeadingStyle}>
        PRs por dia (universo) · ponto amarelo = pico (escala Y independente por agente)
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
          style={{ width: "100%", height: "auto", display: "block" }}
          role="img"
          aria-label="Série diária de PRs no universo por agente em small multiples com marcadores de pico"
          data-p9-small-multiples="true"
        >
          {periodBand ? (
            <rect
              x={periodBand.x}
              y={0}
              width={periodBand.width}
              height={AGENTS.length * STRIP_H}
              fill="rgba(242, 193, 78, 0.16)"
            />
          ) : null}

          {seriesByAgent.map((s) => {
            const op = getAgentDimOpacity(s.agent, focusFilters.agents, hoveredAgent, 0.2)
            return (
              <g key={s.agent}>
                <line
                  x1={LEFT_PAD}
                  x2={SVG_W - RIGHT_PAD}
                  y1={s.yBottom}
                  y2={s.yBottom}
                  stroke="rgba(255, 255, 255, 0.10)"
                />
                <text
                  x={LEFT_PAD - 10}
                  y={s.yCenter}
                  textAnchor="end"
                  fill={AGENT_COLORS[s.agent]}
                  fontSize={14}
                  fontWeight={600}
                  opacity={Math.max(0.3, op)}
                  style={{ cursor: "pointer" }}
                  onClick={() => toggleAgent(s.agent)}
                  onMouseEnter={() => setHoveredAgent(s.agent)}
                >
                  {s.agent}
                </text>
                <path
                  d={s.pathData}
                  fill="none"
                  stroke={AGENT_COLORS[s.agent]}
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                  opacity={op}
                />
                {s.peak ? (
                  <g
                    opacity={Math.max(0.25, op)}
                    style={{ cursor: "pointer" }}
                    onClick={() => toggleAgent(s.agent)}
                    onMouseEnter={() => {
                      setHoveredAgent(s.agent)
                      setTooltip({
                        text: `${s.agent} · pico em ${formatDateBR(s.peak!.date)}: ${formatInt(s.peak!.prs)} PRs (universo)\nEixo Y próprio por agente`,
                        x: s.peakX,
                        y: s.peakY,
                      })
                    }}
                  >
                    <circle
                      cx={s.peakX}
                      cy={s.peakY}
                      r={5}
                      fill={HIGHLIGHT_COLOR}
                      stroke={NAVY_BG}
                      strokeWidth={2}
                    />
                    <text
                      x={s.peakX > SVG_W - 140 ? s.peakX - 8 : s.peakX + 8}
                      y={s.peakY + 4}
                      textAnchor={s.peakX > SVG_W - 140 ? "end" : "start"}
                      fill={HIGHLIGHT_COLOR}
                      fontSize={11}
                      fontWeight={600}
                    >
                      {formatInt(s.peak.prs)}
                    </text>
                  </g>
                ) : null}
              </g>
            )
          })}

          {monthTicks.map((tick) => (
            <text
              key={tick.month}
              x={tick.x}
              y={SVG_H - 6}
              textAnchor="middle"
              fill="#AEB8CE"
              fontSize={13}
            >
              {tick.label}
            </text>
          ))}
        </svg>

        {tooltip ? (
          <StoryTooltip text={tooltip.text} x={tooltip.x} y={tooltip.y} containerWidth={SVG_W} />
        ) : null}
      </div>

      <p style={subHeadingStyle}>% dos PRs por dia da semana (universo)</p>
      <VegaChart
        spec={weekdaySpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </QuestionCardShell>
  )
}

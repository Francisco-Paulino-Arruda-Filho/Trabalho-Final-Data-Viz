import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react"
import * as d3 from "d3"
import type { AggregatedData } from "@/data/aggregations"
import type { InsightDefinition, ScaleMode, StoryChartProps } from "@/data/storyScript"
import { AGENT_COLORS, AGENTS, NAVY_BG, NEUTRAL_COLORS } from "@/lib/colors"
import {
  formatCompact,
  formatInt,
  formatMonthLabel,
  formatPercent,
  getTransitionMs,
  niceStep,
  useChartSize,
} from "@/components/story-charts/d3Helpers"

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

const PT_MONTH_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
]

function shortMonthOnly(isoMonth: string): string {
  const m = Number(isoMonth.slice(5, 7))
  return PT_MONTH_SHORT[m - 1] ?? isoMonth.slice(5, 7)
}

export interface ExplosionCalloutLine {
  text: string
  color: string
  swatchSize: number
}

export interface ExplosionSegmentModel {
  agent: string
  color: string
  value: number
  rawValue: number
  y: number
  height: number
  opacity: number
  active: boolean
}

export interface ExplosionColumnModel {
  month: string
  index: number
  isPartial: boolean
  axisLabel: string
  axisHighlighted: boolean
  x: number
  width: number
  opacity: number
  allTotal: number
  filteredTotal: number
  showGhost: boolean
  ghostY: number
  ghostHeight: number
  segments: ExplosionSegmentModel[]
  calloutVisible: boolean
  calloutY: number
  calloutLines: ExplosionCalloutLine[]
  tooltipText: string
  ariaLabel: string
}

export interface ExplosionTickModel {
  value: number
  y: number
  label: string
}

export interface ExplosionChartModel {
  width: number
  height: number
  plotLeft: number
  plotRight: number
  plotTop: number
  plotBottom: number
  isShare: boolean
  isAdjusted: boolean
  yTop: number
  ticks: ExplosionTickModel[]
  columns: ExplosionColumnModel[]
  note: string
}

/**
 * Computes the pure D3 layout model for Scene 1 (A explosao) stacked monthly columns.
 */
export function buildExplosionChartModel(
  insight: InsightDefinition,
  scaleMode: ScaleMode,
  data: AggregatedData,
  width: number,
  height: number,
): ExplosionChartModel {
  const safeW = Math.max(540, width)
  const safeH = Math.max(320, height)
  const plotLeft = 78
  const plotRight = safeW - 30
  const plotTop = 58
  const plotBottom = safeH - 64

  const months = data.months
  const activeAgents = insight.filters.agents.length > 0 ? insight.filters.agents : [...AGENTS]
  const isAgentFiltered = insight.filters.agents.length > 0
  const period = insight.filters.period ?? null
  const highlightList = Array.isArray(insight.highlight) ? insight.highlight : []
  const highlightSet = new Set(highlightList)
  const showSliceGhost = Boolean(insight.showSliceGhost)

  const resolvedMode: ScaleMode = scaleMode || (insight.defaultShare ? "share" : "adjusted")
  const isShare = resolvedMode === "share"
  const isTotal = resolvedMode === "total"

  const allTotals = months.map((_, k) =>
    AGENTS.reduce((sum, agent) => sum + (data.monthlyUniverse[agent]?.[k] ?? 0), 0),
  )
  const filteredTotals = months.map((_, k) =>
    activeAgents.reduce((sum, agent) => sum + (data.monthlyUniverse[agent]?.[k] ?? 0), 0),
  )

  const rawMax = isTotal
    ? Math.max(1, ...allTotals)
    : Math.max(
        1,
        ...months.map((m, k) =>
          showSliceGhost && highlightSet.has(m) ? allTotals[k] : filteredTotals[k],
        ),
      )

  const yStep = isShare ? 25 : niceStep(rawMax, 4)
  const yTop = isShare ? 100 : Math.ceil(rawMax / yStep) * yStep

  const xScale = d3
    .scaleBand<string>()
    .domain(months)
    .range([plotLeft, plotRight])
    .paddingInner(0.18)
    .paddingOuter(0.04)

  const yScale = d3.scaleLinear().domain([0, yTop]).range([plotBottom, plotTop])

  type StackDatum = { month: string } & Record<string, number>
  const stackInput: StackDatum[] = months.map((m, k) => {
    const row: Record<string, number> = {}
    const totalMonth = Math.max(1, allTotals[k])
    for (const agent of AGENTS) {
      const rawVal = data.monthlyUniverse[agent]?.[k] ?? 0
      const active = activeAgents.includes(agent)
      row[agent] = active ? (isShare ? (rawVal / totalMonth) * 100 : rawVal) : 0
    }
    return { month: m, ...row } as StackDatum
  })

  const stackedSeries = d3.stack<StackDatum>().keys([...AGENTS])(stackInput)

  const ticks: ExplosionTickModel[] = []
  for (let v = 0; v <= yTop + 1e-9; v += yStep) {
    ticks.push({
      value: v,
      y: yScale(v),
      label: isShare ? `${Math.round(v)}%` : v === 0 ? "0" : formatCompact(v),
    })
  }

  const labelStep = width < 680 ? 3 : 2
  const columns: ExplosionColumnModel[] = months.map((m, k) => {
    const x = xScale(m) ?? plotLeft
    const colW = xScale.bandwidth()
    const inPeriod = !period || (m >= period[0] && m <= period[1])
    const isHl = highlightSet.has(m)
    const isPartial = k === 0
    const prevHl = k > 0 && highlightSet.has(months[k - 1])
    const nextHl = k < months.length - 1 && highlightSet.has(months[k + 1])

    let axisLabel = ""
    if (isHl) {
      axisLabel = prevHl ? shortMonthOnly(m) : `${formatMonthLabel(m)}${isPartial ? "*" : ""}`
    } else if (isPartial && !nextHl) {
      axisLabel = "dez/24*"
    } else if (
      k >= labelStep &&
      k % labelStep === 0 &&
      !(k === 2 && width < 880) &&
      !prevHl &&
      !nextHl
    ) {
      axisLabel = formatMonthLabel(m)
    }

    const allTotal = allTotals[k]
    const filteredTotal = filteredTotals[k]
    const showGhost = !isShare && showSliceGhost && isHl
    const ghostTopValue = showGhost ? allTotal : 0
    const ghostY = yScale(ghostTopValue)
    const ghostHeight = Math.max(0, plotBottom - ghostY)

    const segments: ExplosionSegmentModel[] = AGENTS.map((agent, agentIdx) => {
      const point = stackedSeries[agentIdx][k]
      const y0 = yScale(point[0])
      const y1 = yScale(point[1])
      const segH = Math.max(0, y0 - y1)
      const active = activeAgents.includes(agent)
      const rawVal = data.monthlyUniverse[agent]?.[k] ?? 0
      return {
        agent,
        color: AGENT_COLORS[agent],
        value: point[1] - point[0],
        rawValue: rawVal,
        y: y1,
        height: segH,
        opacity: active ? 1 : 0,
        active,
      }
    })

    let calloutLines: ExplosionCalloutLine[] = []
    if (isShare) {
      const topAgent = [...AGENTS].sort(
        (a, b) => (data.monthlyUniverse[b]?.[k] ?? 0) - (data.monthlyUniverse[a]?.[k] ?? 0),
      )[0]
      const topVal = data.monthlyUniverse[topAgent]?.[k] ?? 0
      calloutLines = [
        {
          text: formatPercent((topVal / Math.max(1, allTotal)) * 100, 0),
          color: AGENT_COLORS[topAgent],
          swatchSize: 10,
        },
      ]
    } else if (showGhost) {
      calloutLines = [
        {
          text: formatCompact(filteredTotal),
          color: AGENT_COLORS[activeAgents[0]],
          swatchSize: 10,
        },
        {
          text: `de ${formatCompact(allTotal)}`,
          color: "transparent",
          swatchSize: 0,
        },
      ]
    } else if (activeAgents.length > 1 && isAgentFiltered) {
      calloutLines = [...AGENTS]
        .filter((a) => activeAgents.includes(a))
        .reverse()
        .map((a) => ({
          text: formatCompact(data.monthlyUniverse[a]?.[k] ?? 0),
          color: AGENT_COLORS[a],
          swatchSize: 10,
        }))
    } else {
      calloutLines = [
        {
          text: formatCompact(filteredTotal),
          color: "transparent",
          swatchSize: 0,
        },
      ]
    }

    const topValueForCallout = isShare ? 100 : showGhost ? allTotal : filteredTotal
    const minCalloutTop = calloutLines.length > 1 ? 42 : 24
    const calloutY = Math.min(
      plotBottom - 18,
      Math.max(minCalloutTop, yScale(topValueForCallout) - 12),
    )

    const agentParts = AGENTS.filter((a) => (data.monthlyUniverse[a]?.[k] ?? 0) > 0).map((a) => {
      const v = data.monthlyUniverse[a][k]
      return `${a} ${formatInt(v)} (${formatPercent((v / Math.max(1, allTotal)) * 100)})`
    })
    const pairedLines: string[] = []
    for (let j = 0; j < agentParts.length; j += 2) {
      pairedLines.push(agentParts.slice(j, j + 2).join(" · "))
    }
    const tooltipText =
      `${formatMonthLabel(m)}${isPartial ? " (só 24–31/12)" : ""} · ${formatInt(allTotal)} PRs no universo\n` +
      pairedLines.join("\n") +
      "\nclique: destacar o mês · na cor: isolar o agente"

    return {
      month: m,
      index: k,
      isPartial,
      axisLabel,
      axisHighlighted: isHl,
      x,
      width: colW,
      opacity: inPeriod ? 1 : 0.28,
      allTotal,
      filteredTotal,
      showGhost,
      ghostY,
      ghostHeight,
      segments,
      calloutVisible: isHl,
      calloutY,
      calloutLines,
      tooltipText,
      ariaLabel: `${formatMonthLabel(m)}: ${formatInt(allTotal)} PRs`,
    }
  })

  const note = isShare
    ? "* dez/2024: só de 24 a 31/12 · cada coluna = 100% dos PRs do mês"
    : `* dez/2024: só de 24 a 31/12 (início da coleta)${showSliceGhost ? " · contorno = total do mês" : ""}`

  return {
    width: safeW,
    height: safeH,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    isShare,
    isAdjusted: isAgentFiltered && resolvedMode === "adjusted",
    yTop,
    ticks,
    columns,
    note,
  }
}

export function ExplosionChart({
  insight,
  scaleMode,
  data,
  onSelect,
  onHoverTooltip,
}: StoryChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const size = useChartSize(containerRef, { width: 820, height: 420 })

  const model = useMemo(
    () => buildExplosionChartModel(insight, scaleMode, data, size.width, size.height),
    [insight, scaleMode, data, size.width, size.height],
  )

  const prevSnapshotRef = useRef<Map<
    string,
    { y: number; height: number; opacity: number }
  > | null>(null)

  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const nextSnapshot = new Map<string, { y: number; height: number; opacity: number }>()
    for (const col of model.columns) {
      for (const seg of col.segments) {
        nextSnapshot.set(`${col.month}|${seg.agent}`, {
          y: seg.y,
          height: seg.height,
          opacity: seg.opacity,
        })
      }
    }

    const prevSnapshot = prevSnapshotRef.current
    prevSnapshotRef.current = nextSnapshot

    const duration = getTransitionMs(450)
    if (!prevSnapshot || duration <= 0) return

    const root = d3.select(svg)
    root.selectAll<SVGRectElement, unknown>("rect[data-seg-key]").each(function () {
      const key = this.getAttribute("data-seg-key")
      if (!key) return
      const prev = prevSnapshot.get(key)
      const next = nextSnapshot.get(key)
      if (!prev || !next) return
      if (prev.y === next.y && prev.height === next.height && prev.opacity === next.opacity) return
      d3.select(this)
        .interrupt()
        .attr("y", prev.y)
        .attr("height", prev.height)
        .attr("opacity", prev.opacity)
        .transition()
        .duration(duration)
        .ease(d3.easeCubicInOut)
        .attr("y", next.y)
        .attr("height", next.height)
        .attr("opacity", next.opacity)
    })
  }, [model])

  const emitTooltip = useCallback(
    (month: string, clientX?: number, clientY?: number) => {
      if (!onHoverTooltip) return
      const col = model.columns.find((c) => c.month === month)
      if (!col) return
      const container = containerRef.current
      if (container && clientX !== undefined && clientY !== undefined) {
        const rect = container.getBoundingClientRect()
        if (rect.width > 0) {
          onHoverTooltip(col.tooltipText, clientX - rect.left, clientY - rect.top)
          return
        }
      }
      onHoverTooltip(col.tooltipText, col.x + col.width / 2, col.calloutY)
    },
    [model.columns, onHoverTooltip],
  )

  const handleColumnHover = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const month = event.currentTarget.dataset.month
      if (!month) return
      const rect = event.currentTarget.getBoundingClientRect()
      emitTooltip(month, rect.left + rect.width / 2, rect.top)
    },
    [emitTooltip],
  )

  const handleColumnFocus = useCallback(
    (event: FocusEvent<SVGGElement>) => {
      const month = event.currentTarget.dataset.month
      if (!month) return
      emitTooltip(month)
    },
    [emitTooltip],
  )

  const handleClearTooltip = useCallback(() => {
    onHoverTooltip?.(null)
  }, [onHoverTooltip])

  const handleColumnClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const month = event.currentTarget.dataset.month
      if (month) onSelect("month", month)
    },
    [onSelect],
  )

  const handleColumnKeyDown = useCallback(
    (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        const month = event.currentTarget.dataset.month
        if (month) onSelect("month", month)
      }
    },
    [onSelect],
  )

  const handleSegmentClick = useCallback(
    (event: MouseEvent<SVGRectElement>) => {
      event.stopPropagation()
      const agent = event.currentTarget.dataset.agent
      if (agent) onSelect("agent", agent)
    },
    [onSelect],
  )

  return (
    <div
      ref={containerRef}
      className="story-d3-chart"
      style={{ position: "relative", width: "100%", height: "100%", minHeight: 160 }}
      onMouseLeave={handleClearTooltip}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${model.width} ${model.height}`}
        width="100%"
        height="100%"
        role="img"
        aria-label="PRs abertos por mês, por agente no universo"
        style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <pattern id="explosion-crate-slats" width={16} height={14} patternUnits="userSpaceOnUse">
            <line x1={0} y1={0} x2={16} y2={0} stroke="rgba(35, 44, 69, 0.22)" strokeWidth={1.5} />
          </pattern>
        </defs>

        {/* Horizontal gridlines & y-axis labels */}
        <g aria-hidden="true">
          {model.ticks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={model.plotLeft}
                x2={model.plotRight}
                y1={tick.y}
                y2={tick.y}
                stroke={NEUTRAL_COLORS.grid}
                strokeWidth={1}
              />
              <text
                x={model.plotLeft - 12}
                y={tick.y + 5}
                textAnchor="end"
                fontSize={16}
                fontFamily="var(--font-mono)"
                fill={NEUTRAL_COLORS.muted}
              >
                {tick.label}
              </text>
            </g>
          ))}
        </g>

        {/* Monthly stacked columns */}
        {model.columns.map((col) => {
          const barX = col.x + col.width * 0.08
          const barW = Math.max(4, col.width * 0.84)
          return (
            <g
              key={col.month}
              data-month={col.month}
              role="button"
              tabIndex={0}
              aria-label={col.ariaLabel}
              opacity={col.opacity}
              style={{ cursor: "pointer" }}
              onMouseEnter={handleColumnHover}
              onFocus={handleColumnFocus}
              onBlur={handleClearTooltip}
              onClick={handleColumnClick}
              onKeyDown={handleColumnKeyDown}
            >
              {/* Hit area covering full column height for effortless hovering & clicking */}
              <rect
                x={col.x}
                y={model.plotTop}
                width={col.width}
                height={model.plotBottom - model.plotTop}
                fill="transparent"
              />

              {/* Stacked agent segments */}
              {col.segments.map((seg) => (
                <g key={seg.agent}>
                  <rect
                    data-seg-key={`${col.month}|${seg.agent}`}
                    data-agent={seg.agent}
                    x={barX}
                    y={seg.y}
                    width={barW}
                    height={seg.height}
                    rx={2}
                    fill={seg.color}
                    opacity={seg.opacity}
                    stroke={seg.height > 2 ? NAVY_BG : "none"}
                    strokeWidth={1.5}
                    onClick={handleSegmentClick}
                  />
                  {seg.height > 4 && seg.opacity > 0 && (
                    <rect
                      x={barX}
                      y={seg.y}
                      width={barW}
                      height={seg.height}
                      fill="url(#explosion-crate-slats)"
                      pointerEvents="none"
                    />
                  )}
                </g>
              ))}

              {/* Partial dec/2024 marker badge on column */}
              {col.isPartial && (
                <rect
                  x={barX - 1}
                  y={Math.min(model.plotBottom - 8, model.plotBottom - col.ghostHeight - 2)}
                  width={barW + 2}
                  height={Math.max(8, col.ghostHeight + 2)}
                  fill="none"
                  stroke="#F2C14E"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  rx={3}
                  pointerEvents="none"
                />
              )}

              {/* Ghost outline of total month when slice ghost is active */}
              {col.showGhost && col.ghostHeight > 0 && (
                <rect
                  data-ghost-month={col.month}
                  x={barX}
                  y={col.ghostY}
                  width={barW}
                  height={col.ghostHeight}
                  rx={4}
                  fill="none"
                  stroke="#C9D1E2"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  pointerEvents="none"
                />
              )}

              {/* Pallet base under each month */}
              <rect
                x={col.x + col.width * 0.04}
                y={model.plotBottom + 2}
                width={col.width * 0.92}
                height={6}
                rx={2}
                fill="#4A5677"
                pointerEvents="none"
              />

              {/* X-axis month label */}
              {col.axisLabel && (
                <text
                  x={col.x + col.width / 2}
                  y={model.plotBottom + 28}
                  textAnchor={col.index === 0 ? "start" : "middle"}
                  fontSize={16}
                  fontFamily="var(--font-mono)"
                  fontWeight={col.axisHighlighted ? 700 : 400}
                  fill={col.axisHighlighted ? "#FFFFFF" : NEUTRAL_COLORS.muted}
                  pointerEvents="none"
                >
                  {col.axisLabel}
                </text>
              )}

              {/* Direct callout above highlighted columns */}
              {col.calloutVisible && (
                <g pointerEvents="none">
                  {col.calloutLines.map((line, lineIdx) => {
                    const lineY = col.calloutY - (col.calloutLines.length - 1 - lineIdx) * 20
                    const centerX = col.x + col.width / 2
                    return (
                      <g key={`${line.text}-${lineIdx}`}>
                        {line.swatchSize > 0 && (
                          <rect
                            x={centerX - line.text.length * 4.5 - 14}
                            y={lineY - 11}
                            width={line.swatchSize}
                            height={line.swatchSize}
                            rx={2}
                            fill={line.color}
                          />
                        )}
                        <text
                          x={centerX + (line.swatchSize > 0 ? 4 : 0)}
                          y={lineY}
                          textAnchor="middle"
                          fontSize={17}
                          fontFamily="var(--font-display)"
                          fontWeight={700}
                          fill="#FFFFFF"
                          style={{ paintOrder: "stroke", stroke: NAVY_BG, strokeWidth: 4 }}
                        >
                          {line.text}
                        </text>
                      </g>
                    )
                  })}
                </g>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

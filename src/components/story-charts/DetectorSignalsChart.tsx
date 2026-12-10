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
import type {
  ClaudeSignalKey,
  InsightDefinition,
  ScaleMode,
  StoryChartProps,
} from "@/data/storyScript"
import { AGENT_COLORS, NAVY_BG, NEUTRAL_COLORS } from "@/lib/colors"
import {
  ensureDiagonalHatchPattern,
  formatCompact,
  formatInt,
  formatMonthLabel,
  formatPercent,
  getTransitionMs,
  niceStep,
  useChartSize,
} from "@/components/story-charts/d3Helpers"

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

export const SIGNAL_KEYS: ClaudeSignalKey[] = ["so", "ambos", "ganho", "outros"]

const SIGNAL_LABELS: Record<ClaudeSignalKey, string> = {
  so: "só Co-Authored-By",
  ambos: "ambos os sinais",
  ganho: "só “Generated with”",
  outros: "outros meios",
}

const SIGNAL_SHORT_LABELS: Record<ClaudeSignalKey, string> = {
  so: "só Co-Authored-By",
  ambos: "ambos",
  ganho: "só “Generated with”",
  outros: "outros",
}

const SIGNAL_COLORS: Record<ClaudeSignalKey, string> = {
  so: "#F4B49A",
  ambos: AGENT_COLORS["Claude Code"],
  ganho: AGENT_COLORS["Claude Code"],
  outros: "#7C87A3",
}

const HATCH_PATTERN_ID = "detector-signals-hatch"

export interface DetectorSegmentModel {
  key: ClaudeSignalKey
  label: string
  fill: string
  rawValue: number
  y: number
  height: number
  opacity: number
  active: boolean
}

export interface DetectorColumnModel {
  month: string
  index: number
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
  segments: DetectorSegmentModel[]
  calloutVisible: boolean
  calloutY: number
  calloutLines: Array<{ text: string; color: string; swatchSize: number }>
  tooltipText: string
  ariaLabel: string
}

export interface DetectorTickModel {
  value: number
  y: number
  label: string
}

export interface DetectorSignalsModel {
  width: number
  height: number
  plotLeft: number
  plotRight: number
  plotTop: number
  plotBottom: number
  activeSignals: ClaudeSignalKey[]
  isPartial: boolean
  isZoom: boolean
  isShare: boolean
  yTop: number
  ticks: DetectorTickModel[]
  columns: DetectorColumnModel[]
  note: string
}

/**
 * Computes the pure D3 layout model for Scene 3 (Detector) Claude Code signal stacks.
 */
export function buildDetectorSignalsModel(
  insight: InsightDefinition,
  scaleMode: ScaleMode | "zoom",
  data: AggregatedData,
  width: number,
  height: number,
): DetectorSignalsModel {
  const safeW = Math.max(540, width)
  const safeH = Math.max(320, height)
  const plotLeft = 78
  const plotRight = safeW - 30
  const plotTop = 48
  const plotBottom = safeH - 96

  const activeSignals: ClaudeSignalKey[] =
    insight.filters.signals && insight.filters.signals.length > 0
      ? insight.filters.signals
      : [...SIGNAL_KEYS]
  const isPartial = activeSignals.length < SIGNAL_KEYS.length

  const resolvedMode = scaleMode || "total"
  const isShare = resolvedMode === "share"
  const isZoom = resolvedMode === "adjusted" || resolvedMode === "zoom"
  const dimOpacity = insight.dimBackground ?? 1

  const rows = data.claudeSignals
  const months = rows.map((r) => r.month)

  const getSignalValue = (row: (typeof rows)[number], key: ClaudeSignalKey): number => {
    switch (key) {
      case "so":
        return row.coAuthOnly
      case "ambos":
        return row.both
      case "ganho":
        return row.netGain
      case "outros":
        return row.other
    }
  }

  const allTotals = rows.map((r) => r.coAuthOnly + r.both + r.netGain + r.other)
  const filteredTotals = rows.map((r) =>
    activeSignals.reduce((sum, key) => sum + getSignalValue(r, key), 0),
  )

  const rawMax = isZoom ? Math.max(1, ...filteredTotals) : Math.max(1, ...allTotals)
  const yStep = isShare ? 25 : niceStep(rawMax, 4)
  const yTop = isShare ? 100 : Math.ceil(rawMax / yStep) * yStep

  const xScale = d3
    .scaleBand<string>()
    .domain(months)
    .range([plotLeft, plotRight])
    .paddingInner(0.16)
    .paddingOuter(0.04)

  const yScale = d3.scaleLinear().domain([0, yTop]).range([plotBottom, plotTop])

  type StackDatum = { month: string } & Record<ClaudeSignalKey, number>
  const stackInput: StackDatum[] = rows.map((row, k) => {
    const total = Math.max(1, allTotals[k])
    const entry: Record<string, number | string> = { month: row.month }
    for (const key of SIGNAL_KEYS) {
      const val = getSignalValue(row, key)
      entry[key] = activeSignals.includes(key) ? (isShare ? (val / total) * 100 : val) : 0
    }
    return entry as StackDatum
  })

  const stackedSeries = d3.stack<StackDatum, ClaudeSignalKey>().keys(SIGNAL_KEYS)(stackInput)

  const ticks: DetectorTickModel[] = []
  for (let v = 0; v <= yTop + 1e-9; v += yStep) {
    ticks.push({
      value: v,
      y: yScale(v),
      label: isShare ? `${Math.round(v)}%` : v === 0 ? "0" : formatCompact(v),
    })
  }

  const columns: DetectorColumnModel[] = rows.map((row, k) => {
    const x = xScale(row.month) ?? plotLeft
    const colW = xScale.bandwidth()
    const allTotal = allTotals[k]
    const filteredTotal = filteredTotals[k]
    const isLast = k === rows.length - 1
    const showGhost = isPartial && !isZoom
    const ghostTopVal = showGhost ? (isShare ? 100 : allTotal) : 0
    const ghostY = yScale(ghostTopVal)
    const ghostHeight = Math.max(0, plotBottom - ghostY)

    const segments: DetectorSegmentModel[] = SIGNAL_KEYS.map((key, sigIdx) => {
      const pt = stackedSeries[sigIdx][k]
      const y0 = yScale(pt[0])
      const y1 = yScale(pt[1])
      const segH = Math.max(0, y0 - y1)
      const active = activeSignals.includes(key)
      return {
        key,
        label: SIGNAL_LABELS[key],
        fill: key === "ganho" ? `url(#${HATCH_PATTERN_ID})` : SIGNAL_COLORS[key],
        rawValue: getSignalValue(row, key),
        y: y1,
        height: segH,
        opacity: active ? 1 : 0,
        active,
      }
    })

    const calloutLines = isPartial
      ? [
          {
            text: formatCompact(filteredTotal),
            color: activeSignals.includes("ganho") ? AGENT_COLORS["Claude Code"] : "#F4B49A",
            swatchSize: 10,
          },
          ...(isZoom
            ? []
            : [{ text: `de ${formatCompact(allTotal)}`, color: "transparent", swatchSize: 0 }]),
        ]
      : [{ text: formatCompact(filteredTotal), color: "transparent", swatchSize: 0 }]

    const topVal = isShare
      ? isPartial
        ? 100
        : (filteredTotal / Math.max(1, allTotal)) * 100
      : showGhost
        ? allTotal
        : filteredTotal
    const calloutY = Math.max(20, yScale(topVal) - 8)

    const tooltipLines = SIGNAL_KEYS.map((key) => {
      const val = getSignalValue(row, key)
      return `${SIGNAL_LABELS[key]}: ${formatInt(val)} (${formatPercent((val / Math.max(1, allTotal)) * 100)})`
    })
    const tooltipText =
      `${formatMonthLabel(row.month)} · Claude Code: ${formatInt(allTotal)} PRs (universo)\n` +
      tooltipLines.join("\n") +
      "\nclique na cor: isolar o sinal"

    return {
      month: row.month,
      index: k,
      axisLabel: k % 2 === 1 ? formatMonthLabel(row.month) : "",
      axisHighlighted: isLast,
      x,
      width: colW,
      opacity: dimOpacity,
      allTotal,
      filteredTotal,
      showGhost,
      ghostY,
      ghostHeight,
      segments,
      calloutVisible: isLast && !insight.dimBackground,
      calloutY,
      calloutLines,
      tooltipText,
      ariaLabel: `${formatMonthLabel(row.month)}: ${formatInt(allTotal)} PRs`,
    }
  })

  const note = isPartial
    ? "contorno = todos os PRs do Claude Code no mês · “outros” = detectado por outros meios"
    : "Universo · Claude Code = 1.567.100 PRs; “outros” = detectado por outros meios"

  return {
    width: safeW,
    height: safeH,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    activeSignals,
    isPartial,
    isZoom,
    isShare,
    yTop,
    ticks,
    columns,
    note,
  }
}

export function DetectorSignalsChart({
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
    () => buildDetectorSignalsModel(insight, scaleMode, data, size.width, size.height),
    [insight, scaleMode, data, size.width, size.height],
  )

  const prevSnapshotRef = useRef<Map<
    string,
    { y: number; height: number; opacity: number }
  > | null>(null)

  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const root = d3.select(svg)
    ensureDiagonalHatchPattern(root, HATCH_PATTERN_ID, AGENT_COLORS["Claude Code"], "#B05A3D", 7, 3)

    const nextSnapshot = new Map<string, { y: number; height: number; opacity: number }>()
    for (const col of model.columns) {
      for (const seg of col.segments) {
        nextSnapshot.set(`${col.month}|${seg.key}`, {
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

    root.selectAll<SVGRectElement, unknown>("rect[data-signal-seg]").each(function () {
      const key = this.getAttribute("data-signal-seg")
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

  const handleSegmentClick = useCallback(
    (event: MouseEvent<SVGRectElement>) => {
      event.stopPropagation()
      const sig = event.currentTarget.dataset.signal
      if (sig) onSelect("signal", sig)
    },
    [onSelect],
  )

  const handleSegmentKeyDown = useCallback(
    (event: KeyboardEvent<SVGRectElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        event.stopPropagation()
        const sig = event.currentTarget.dataset.signal
        if (sig) onSelect("signal", sig)
      }
    },
    [onSelect],
  )

  const handleLegendClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const sig = event.currentTarget.dataset.signal
      if (sig) onSelect("signal", sig)
    },
    [onSelect],
  )

  return (
    <div
      ref={containerRef}
      className="story-d3-chart"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 320,
        display: "flex",
        flexDirection: "column",
      }}
      onMouseLeave={handleClearTooltip}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${model.width} ${model.height}`}
        width="100%"
        height="100%"
        role="img"
        aria-label="Sinais de detecção do Claude Code por mês no universo"
        style={{ display: "block", flex: "1 1 auto", overflow: "visible" }}
      >
        <defs>
          <pattern
            id={HATCH_PATTERN_ID}
            patternUnits="userSpaceOnUse"
            width={10}
            height={10}
            patternTransform="rotate(45)"
          >
            <rect className="hatch-bg" width={10} height={10} fill="#B05A3D" />
            <rect className="hatch-fg" width={7} height={10} fill={AGENT_COLORS["Claude Code"]} />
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

        {/* Monthly stacked signal columns */}
        {model.columns.map((col) => {
          const barX = col.x + col.width * 0.08
          const barW = Math.max(4, col.width * 0.84)
          return (
            <g
              key={col.month}
              data-month={col.month}
              tabIndex={0}
              aria-label={col.ariaLabel}
              opacity={col.opacity}
              onMouseEnter={handleColumnHover}
              onFocus={handleColumnFocus}
              onBlur={handleClearTooltip}
            >
              <rect
                x={col.x}
                y={model.plotTop}
                width={col.width}
                height={model.plotBottom - model.plotTop}
                fill="transparent"
              />

              {col.segments.map((seg) => (
                <rect
                  key={seg.key}
                  data-signal-seg={`${col.month}|${seg.key}`}
                  data-signal={seg.key}
                  role="button"
                  tabIndex={seg.active && seg.height > 2 ? 0 : -1}
                  aria-label={`${formatMonthLabel(col.month)} · ${seg.label}: ${formatInt(seg.rawValue)} PRs`}
                  x={barX}
                  y={seg.y}
                  width={barW}
                  height={seg.height}
                  rx={2}
                  fill={seg.fill}
                  opacity={seg.opacity}
                  stroke={seg.height > 2 ? NAVY_BG : "none"}
                  strokeWidth={1.5}
                  style={{ cursor: seg.active ? "pointer" : "default" }}
                  onClick={handleSegmentClick}
                  onKeyDown={handleSegmentKeyDown}
                />
              ))}

              {/* Ghost outline for total Claude Code PRs when partial */}
              {col.showGhost && col.ghostHeight > 0 && (
                <rect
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

              {/* Pallet base */}
              <rect
                x={col.x + col.width * 0.04}
                y={model.plotBottom + 2}
                width={col.width * 0.92}
                height={6}
                rx={2}
                fill="#4A5677"
                pointerEvents="none"
              />

              {col.axisLabel && (
                <text
                  x={col.x + col.width / 2}
                  y={model.plotBottom + 28}
                  textAnchor="middle"
                  fontSize={16}
                  fontFamily="var(--font-mono)"
                  fontWeight={col.axisHighlighted ? 700 : 400}
                  fill={col.axisHighlighted ? "#FFFFFF" : NEUTRAL_COLORS.muted}
                  pointerEvents="none"
                >
                  {col.axisLabel}
                </text>
              )}

              {/* Last month callout */}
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

        {/* Bottom footnote */}
        <text
          x={model.plotLeft}
          y={model.plotBottom + 56}
          fontSize={16}
          fill={NEUTRAL_COLORS.muted}
        >
          {model.note}
        </text>
      </svg>

      {/* Clickable signal legend */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
          paddingTop: 6,
          paddingLeft: 12,
          fontSize: 16,
        }}
      >
        {SIGNAL_KEYS.map((key) => {
          const active = model.activeSignals.includes(key)
          const swatchBg =
            key === "ganho"
              ? `repeating-linear-gradient(135deg, ${AGENT_COLORS["Claude Code"]} 0 6px, #B05A3D 6px 10px)`
              : SIGNAL_COLORS[key]
          return (
            <button
              key={key}
              type="button"
              data-signal={key}
              aria-pressed={active && model.isPartial}
              onClick={handleLegendClick}
              style={{
                minHeight: 44,
                padding: "0 10px",
                border: "1px solid #4A5677",
                borderRadius: 8,
                background: active ? "rgba(255,255,255,0.08)" : "transparent",
                color: active ? "#FFFFFF" : "#AEB8CE",
                opacity: active ? 1 : 0.45,
                fontSize: 16,
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 12,
                  borderRadius: 3,
                  background: swatchBg,
                  display: "inline-block",
                }}
              />
              {SIGNAL_SHORT_LABELS[key]}
            </button>
          )
        })}
      </div>
    </div>
  )
}

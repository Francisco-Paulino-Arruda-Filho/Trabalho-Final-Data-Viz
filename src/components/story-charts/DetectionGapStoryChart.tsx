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
  AuditSeriesKey,
  InsightDefinition,
  ScaleMode,
  StoryChartProps,
} from "@/data/storyScript"
import { AGENT_COLORS, HIGHLIGHT_COLOR, NAVY_BG, NEUTRAL_COLORS } from "@/lib/colors"
import {
  ensureDiagonalHatchPattern,
  formatCompact,
  formatDecimal,
  formatInt,
  formatMonthLabel,
  getTransitionMs,
  niceStep,
  useChartSize,
} from "@/components/story-charts/d3Helpers"

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

const SERIES_AGENT: Record<AuditSeriesKey, string> = {
  Q2: "Claude Code",
  Q1: "Claude Code",
  C1: "Codex",
  C2: "Devin",
}

const SERIES_NAME: Record<AuditSeriesKey, string> = {
  Q2: "Claude Code · “Generated with”",
  Q1: "Claude Code · réplica Co-Authored-By",
  C1: "Codex (controle)",
  C2: "Devin (controle)",
}

const ALL_SERIES: AuditSeriesKey[] = ["Q2", "Q1", "C1", "C2"]

export interface DetectionGapColumnModel {
  month: string
  axisLabel: string
  x: number
  width: number
  aidev: number
  search: number
  aidevY: number
  aidevHeight: number
  searchY: number
  searchHeight: number
  opacity: number
  ratio: number | null
  ratioText: string
  ratioColor: string
  ratioY: number
  isOutsideControlBand: boolean
  tooltipText: string
  ariaLabel: string
}

export interface DetectionGapTickModel {
  value: number
  y: number
  label: string
}

export interface DetectionGapModel {
  width: number
  height: number
  plotLeft: number
  plotRight: number
  plotTop: number
  plotBottom: number
  series: AuditSeriesKey
  seriesLabel: string
  seriesColor: string
  patternId: string
  yTop: number
  ticks: DetectionGapTickModel[]
  columns: DetectionGapColumnModel[]
  totalAidev: number
  totalSearch: number
  totalRatioText: string
  summaryNote: string
}

/**
 * Computes the pure D3 layout model for Scene 2 (A pista externa) paired audit bars.
 */
export function buildDetectionGapModel(
  insight: InsightDefinition,
  scaleMode: ScaleMode,
  data: AggregatedData,
  width: number,
  height: number,
): DetectionGapModel {
  const safeW = Math.max(540, width)
  const safeH = Math.max(340, height)
  const plotLeft = 78
  const plotRight = safeW - 22
  const plotTop = 44
  const plotBottom = safeH - 96

  const series: AuditSeriesKey = insight.filters.series ?? "Q2"
  const seriesColor = AGENT_COLORS[SERIES_AGENT[series]] ?? AGENT_COLORS["Claude Code"]
  const seriesLabel = SERIES_NAME[series]
  const pairs = data.detectionGap[series] ?? []
  const months = data.detectionGapMonths
  const highlightList = Array.isArray(insight.highlight) ? insight.highlight : []
  const highlightSet = new Set(highlightList)

  const isCommon = scaleMode === "common"
  const rawMax = isCommon
    ? Math.max(
        1,
        ...ALL_SERIES.flatMap((q) =>
          (data.detectionGap[q] ?? []).map((p) => Math.max(p.aidev, p.search)),
        ),
      )
    : Math.max(1, ...pairs.map((p) => Math.max(p.aidev, p.search)))

  const yStep = niceStep(rawMax, 4)
  const yTop = Math.ceil(rawMax / yStep) * yStep

  const xScale = d3
    .scaleBand<string>()
    .domain(months)
    .range([plotLeft, plotRight])
    .paddingInner(0.24)
    .paddingOuter(0.06)

  const yScale = d3.scaleLinear().domain([0, yTop]).range([plotBottom, plotTop])

  const ticks: DetectionGapTickModel[] = []
  for (let v = 0; v <= yTop + 1e-9; v += yStep) {
    ticks.push({
      value: v,
      y: yScale(v),
      label: v === 0 ? "0" : formatCompact(v),
    })
  }

  let totalAidev = 0
  let totalSearch = 0
  const columns: DetectionGapColumnModel[] = months.map((m, idx) => {
    const pair = pairs[idx] ?? { aidev: 0, search: 0 }
    totalAidev += pair.aidev
    totalSearch += pair.search

    const x = xScale(m) ?? plotLeft
    const colW = xScale.bandwidth()
    const aidevY = yScale(pair.aidev)
    const searchY = yScale(pair.search)
    const aidevHeight = Math.max(0, plotBottom - aidevY)
    const searchHeight = Math.max(0, plotBottom - searchY)

    const ratio = pair.aidev > 0 ? pair.search / pair.aidev : null
    const ratioText = ratio === null ? "—" : `${formatDecimal(ratio, ratio >= 10 ? 1 : 2)}×`
    const isOutsideControlBand = ratio !== null && series !== "Q2" && (ratio < 0.8 || ratio > 1.2)
    const ratioColor = isOutsideControlBand ? HIGHLIGHT_COLOR : "#FFFFFF"
    const ratioY = Math.max(22, Math.min(aidevY, searchY) - 10)
    const on = highlightSet.size === 0 || highlightSet.has(m)

    const tooltipText =
      `${formatMonthLabel(m)} · ${seriesLabel}\n` +
      `AIDev original: ${formatInt(pair.aidev)} PRs\n` +
      `busca no GitHub: ${formatInt(pair.search)} PRs\n` +
      `razão busca ÷ AIDev: ${ratio === null ? "— (AIDev = 0)" : `${formatDecimal(ratio, 2)}×`}` +
      `${isOutsideControlBand ? " · fora da faixa 0,8–1,2" : ""}`

    return {
      month: m,
      axisLabel: formatMonthLabel(m),
      x,
      width: colW,
      aidev: pair.aidev,
      search: pair.search,
      aidevY,
      aidevHeight,
      searchY,
      searchHeight,
      opacity: on ? 1 : 0.45,
      ratio,
      ratioText,
      ratioColor,
      ratioY,
      isOutsideControlBand,
      tooltipText,
      ariaLabel: `${formatMonthLabel(m)}: AIDev ${formatInt(pair.aidev)}, busca ${formatInt(pair.search)}`,
    }
  })

  const totalRatio = totalAidev > 0 ? totalSearch / totalAidev : 0
  const totalRatioText = `${formatDecimal(totalRatio, 2)}×`
  const summaryNote = `mar–set/2025: busca ${formatInt(totalSearch)} ÷ AIDev ${formatInt(totalAidev)} = ${totalRatioText} · auditoria histórica: janela e fonte diferentes da P18 (não somar)`

  return {
    width: safeW,
    height: safeH,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    series,
    seriesLabel,
    seriesColor,
    patternId: `detection-gap-hatch-${series}`,
    yTop,
    ticks,
    columns,
    totalAidev,
    totalSearch,
    totalRatioText,
    summaryNote,
  }
}

export function DetectionGapStoryChart({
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
    () => buildDetectionGapModel(insight, scaleMode, data, size.width, size.height),
    [insight, scaleMode, data, size.width, size.height],
  )

  const prevBarsRef = useRef<Map<string, { y: number; height: number }> | null>(null)

  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const root = d3.select(svg)
    ensureDiagonalHatchPattern(
      root,
      model.patternId,
      model.seriesColor,
      "rgba(35, 44, 69, 0.9)",
      5,
      4,
    )

    const nextBars = new Map<string, { y: number; height: number }>()
    for (const col of model.columns) {
      nextBars.set(`${col.month}|aidev`, { y: col.aidevY, height: col.aidevHeight })
      nextBars.set(`${col.month}|search`, { y: col.searchY, height: col.searchHeight })
    }

    const prevBars = prevBarsRef.current
    prevBarsRef.current = nextBars

    const duration = getTransitionMs(450)
    if (!prevBars || duration <= 0) return

    root.selectAll<SVGRectElement, unknown>("rect[data-gap-bar]").each(function () {
      const key = this.getAttribute("data-gap-bar")
      if (!key) return
      const prev = prevBars.get(key)
      const next = nextBars.get(key)
      if (!prev || !next) return
      if (prev.y === next.y && prev.height === next.height) return
      d3.select(this)
        .interrupt()
        .attr("y", prev.y)
        .attr("height", prev.height)
        .transition()
        .duration(duration)
        .ease(d3.easeCubicInOut)
        .attr("y", next.y)
        .attr("height", next.height)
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
      onHoverTooltip(col.tooltipText, col.x + col.width / 2, col.ratioY)
    },
    [model.columns, onHoverTooltip],
  )

  const handleMonthHover = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const month = event.currentTarget.dataset.month
      if (!month) return
      const rect = event.currentTarget.getBoundingClientRect()
      emitTooltip(month, rect.left + rect.width / 2, rect.top)
    },
    [emitTooltip],
  )

  const handleMonthFocus = useCallback(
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

  const handleMonthClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const month = event.currentTarget.dataset.month
      if (month) onSelect("month", month)
    },
    [onSelect],
  )

  const handleMonthKeyDown = useCallback(
    (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        const month = event.currentTarget.dataset.month
        if (month) onSelect("month", month)
      }
    },
    [onSelect],
  )

  const handleSeriesClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const seriesKey = event.currentTarget.dataset.series
      if (seriesKey) onSelect("series", seriesKey)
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
        minHeight: 340,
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
        aria-label={`Auditoria externa: ${model.seriesLabel}`}
        style={{ display: "block", flex: "1 1 auto", overflow: "visible" }}
      >
        <defs>
          <pattern
            id={model.patternId}
            patternUnits="userSpaceOnUse"
            width={9}
            height={9}
            patternTransform="rotate(45)"
          >
            <rect className="hatch-bg" width={9} height={9} fill="rgba(35, 44, 69, 0.9)" />
            <rect className="hatch-fg" width={5} height={9} fill={model.seriesColor} />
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

        {/* Paired monthly bars */}
        {model.columns.map((col) => {
          const barW = Math.max(8, col.width * 0.44)
          const aidevX = col.x + col.width * 0.04
          const searchX = col.x + col.width - barW - col.width * 0.04
          return (
            <g
              key={col.month}
              data-month={col.month}
              role="button"
              tabIndex={0}
              aria-label={col.ariaLabel}
              opacity={col.opacity}
              style={{ cursor: "pointer" }}
              onMouseEnter={handleMonthHover}
              onFocus={handleMonthFocus}
              onBlur={handleClearTooltip}
              onClick={handleMonthClick}
              onKeyDown={handleMonthKeyDown}
            >
              <rect
                x={col.x}
                y={model.plotTop}
                width={col.width}
                height={model.plotBottom - model.plotTop}
                fill="transparent"
              />

              {/* AIDev original (solid bar) */}
              <rect
                data-gap-bar={`${col.month}|aidev`}
                x={aidevX}
                y={col.aidevY}
                width={barW}
                height={col.aidevHeight}
                rx={4}
                fill={model.seriesColor}
              />

              {/* GitHub search (diagonal hatch pattern + crisp outline) */}
              <rect
                data-gap-bar={`${col.month}|search`}
                x={searchX}
                y={col.searchY}
                width={barW}
                height={col.searchHeight}
                rx={4}
                fill={`url(#${model.patternId})`}
                stroke={model.seriesColor}
                strokeWidth={2}
              />

              {/* Ratio annotation above pair */}
              <text
                x={col.x + col.width / 2}
                y={col.ratioY}
                textAnchor="middle"
                fontSize={19}
                fontFamily="var(--font-display)"
                fontWeight={700}
                fill={col.ratioColor}
                style={{ paintOrder: "stroke", stroke: NAVY_BG, strokeWidth: 4 }}
                pointerEvents="none"
              >
                {col.ratioText}
              </text>

              {/* X-axis month label */}
              <text
                x={col.x + col.width / 2}
                y={model.plotBottom + 24}
                textAnchor="middle"
                fontSize={16}
                fontFamily="var(--font-mono)"
                fill={NEUTRAL_COLORS.muted}
                pointerEvents="none"
              >
                {col.axisLabel}
              </text>
            </g>
          )
        })}

        {/* Summary ratio & non-additive warning */}
        <text x={model.plotLeft} y={model.plotBottom + 54} fontSize={16} fill={HIGHLIGHT_COLOR}>
          {model.summaryNote}
        </text>
      </svg>

      {/* Series legend / clickable switcher */}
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
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#C9D1E2" }}>
          <span
            style={{
              width: 18,
              height: 12,
              borderRadius: 3,
              background: model.seriesColor,
              display: "inline-block",
            }}
          />
          AIDev original
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#C9D1E2" }}>
          <span
            style={{
              width: 18,
              height: 12,
              borderRadius: 3,
              border: `2px solid ${model.seriesColor}`,
              background: `repeating-linear-gradient(135deg, ${model.seriesColor} 0 4px, rgba(35,44,69,0.9) 4px 7px)`,
              display: "inline-block",
            }}
          />
          busca no GitHub
        </span>
        <span style={{ flex: 1 }} />
        {ALL_SERIES.map((key) => {
          const active = model.series === key
          const color = AGENT_COLORS[SERIES_AGENT[key]]
          return (
            <button
              key={key}
              type="button"
              data-series={key}
              aria-pressed={active}
              onClick={handleSeriesClick}
              style={{
                minHeight: 44,
                padding: "0 10px",
                border: active ? `2px solid ${HIGHLIGHT_COLOR}` : "1px solid #4A5677",
                borderRadius: 8,
                background: active ? "rgba(255,255,255,0.12)" : "transparent",
                color: active ? "#FFFFFF" : "#C9D1E2",
                fontSize: 16,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  background: color,
                  display: "inline-block",
                }}
              />
              {key} · {SERIES_AGENT[key]}
            </button>
          )
        })}
      </div>
    </div>
  )
}

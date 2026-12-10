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
  CalendarHighlight,
  InsightDefinition,
  ScaleMode,
  StoryChartProps,
} from "@/data/storyScript"
import { AGENT_COLORS, AGENTS, HIGHLIGHT_COLOR, NEUTRAL_COLORS } from "@/lib/colors"
import {
  formatDateBR,
  formatInt,
  formatMonthLabel,
  getTransitionMs,
  useChartSize,
} from "@/components/story-charts/d3Helpers"

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

const CALENDAR_START_UTC = Date.UTC(2024, 11, 24)
const CALENDAR_DAYS = 463
const WEEKS_PER_BAND = 23
const DOW_SHORT = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"] as const
const OPACITY_LEVELS = [0.4, 0.58, 0.78, 1] as const

function calendarIsoDate(dayIndex: number): string {
  return new Date(CALENDAR_START_UTC + dayIndex * 86400000).toISOString().slice(0, 10)
}

export interface CalendarCellModel {
  index: number
  date: string
  week: number
  dow: number
  band: number
  x: number
  y: number
  width: number
  height: number
  value: number
  level: number
  fill: string
  stroke: string
  opacity: number
  tooltipText: string
  ariaLabel: string
}

export interface CalendarMonthLabel {
  month: string
  label: string
  x: number
  y: number
  band: number
}

export interface CalendarWeekdayLabel {
  label: string
  x: number
  y: number
}

export interface CalendarFrameModel {
  x: number
  y: number
  width: number
  height: number
}

export interface CalendarAnnotationModel {
  x: number
  y: number
  width: number
  text: string
}

export interface CalendarLegendSwatch {
  label: string
  fill: string
  opacity: number
  hasBorder: boolean
}

export interface RhythmCalendarModel {
  width: number
  height: number
  svgHeight: number
  baseColor: string
  selectionLabel: string
  isCommonScale: boolean
  maxVal: number
  cells: CalendarCellModel[]
  monthLabels: CalendarMonthLabel[]
  weekdayLabels: CalendarWeekdayLabel[]
  highlightFrames: CalendarFrameModel[]
  annotations: CalendarAnnotationModel[]
  legendSwatches: CalendarLegendSwatch[]
}

/**
 * Computes the pure D3 layout model for Scene 5 (Ritmo) 463-day curated calendar heatmap.
 */
export function buildRhythmCalendarModel(
  insight: InsightDefinition,
  scaleMode: ScaleMode,
  data: AggregatedData,
  width: number,
  height: number,
): RhythmCalendarModel {
  const safeW = Math.max(560, width)
  const safeH = Math.max(360, height)
  const plotLeft = 56
  const plotRight = safeW - 14
  const gap = 3
  const cellW = Math.max(
    14,
    Math.floor((plotRight - plotLeft - (WEEKS_PER_BAND - 1) * gap) / WEEKS_PER_BAND),
  )
  const cellH = Math.max(10, Math.min(14, Math.floor((safeH - 150) / 21) - gap))
  const topOffset = 28
  const bandStep = 7 * (cellH + gap) + 32

  const activeAgents = insight.filters.agents.length > 0 ? insight.filters.agents : [...AGENTS]
  const baseColor =
    activeAgents.length === 1 ? (AGENT_COLORS[activeAgents[0]] ?? "#C9D1E2") : "#C9D1E2"
  const selectionLabel =
    activeAgents.length === 1
      ? activeAgents[0]
      : activeAgents.length === AGENTS.length
        ? "todos os agentes"
        : `${activeAgents.length} agentes`

  const dailyValues: number[] = []
  let globalMax = 1
  for (let i = 0; i < CALENDAR_DAYS; i++) {
    const activeSum = activeAgents.reduce(
      (sum, agent) => sum + (data.calendarByAgent[agent]?.[i] ?? 0),
      0,
    )
    const allSum = AGENTS.reduce((sum, agent) => sum + (data.calendarByAgent[agent]?.[i] ?? 0), 0)
    dailyValues.push(activeSum)
    if (allSum > globalMax) globalMax = allSum
  }

  const isCommonScale = scaleMode === "common"
  const maxVal = isCommonScale ? globalMax : Math.max(1, ...dailyValues)
  const thresholds = [0, 0.05, 0.15, 0.4].map((ratio) => Math.round(ratio * maxVal))

  const levelScale = d3
    .scaleThreshold<number, number>()
    .domain([thresholds[1] + 1e-6, thresholds[2] + 1e-6, thresholds[3] + 1e-6])
    .range([0, 1, 2, 3])

  const posOf = (dayIndex: number) => {
    const w = Math.floor((dayIndex + 1) / 7)
    const d = (dayIndex + 1) % 7
    const b = Math.floor(w / WEEKS_PER_BAND)
    return {
      week: w,
      dow: d,
      band: b,
      x: plotLeft + (w - b * WEEKS_PER_BAND) * (cellW + gap),
      y: topOffset + b * bandStep + d * (cellH + gap),
    }
  }

  const agentSuffix =
    activeAgents.length === AGENTS.length
      ? ""
      : ` de ${activeAgents.length === 1 ? activeAgents[0] : `${activeAgents.length} agentes`}`

  const cells: CalendarCellModel[] = dailyValues.map((value, i) => {
    const p = posOf(i)
    const date = calendarIsoDate(i)
    const level = value <= 0 ? -1 : levelScale(value)
    const opacity = level < 0 ? 1 : OPACITY_LEVELS[level]
    const tooltipText = `${DOW_SHORT[p.dow]}, ${formatDateBR(date)} · ${formatInt(value)} PRs${agentSuffix} (curado)\nclique: marcar o dia`

    return {
      index: i,
      date,
      week: p.week,
      dow: p.dow,
      band: p.band,
      x: p.x,
      y: p.y,
      width: cellW,
      height: cellH,
      value,
      level,
      fill: level < 0 ? "transparent" : baseColor,
      stroke: level < 0 ? "rgba(255, 255, 255, 0.16)" : "none",
      opacity,
      tooltipText,
      ariaLabel: `${DOW_SHORT[p.dow]}, ${formatDateBR(date)}: ${formatInt(value)} PRs`,
    }
  })

  // Month labels along top of each band
  const rawMonths: CalendarMonthLabel[] = []
  let lastMonth = ""
  let lastBand = -1
  let lastX = -999
  for (let i = 0; i < CALENDAR_DAYS; i++) {
    const isoMonth = cells[i].date.slice(0, 7)
    const p = cells[i]
    if (isoMonth !== lastMonth || p.band !== lastBand) {
      const pw = cells[Math.min(CALENDAR_DAYS - 1, i + 6)]
      const xCandidate =
        p.band !== lastBand
          ? plotLeft +
            (p.dow <= 1
              ? (p.week - p.band * WEEKS_PER_BAND) * (cellW + gap)
              : (pw.week - pw.band * WEEKS_PER_BAND) * (cellW + gap))
          : p.dow <= 1
            ? p.x
            : pw.x
      const xPos = pw.band !== p.band ? p.x : xCandidate
      if (p.band === lastBand && xPos - lastX < 68) {
        rawMonths.pop()
      }
      rawMonths.push({
        month: isoMonth,
        label: formatMonthLabel(isoMonth),
        x: xPos,
        y: p.band * bandStep + 18,
        band: p.band,
      })
      lastMonth = isoMonth
      lastBand = p.band
      lastX = xPos
    }
  }

  const numBands = cells[CALENDAR_DAYS - 1].band + 1
  const weekdayLabels: CalendarWeekdayLabel[] = []
  const labelDows = [
    { dow: 0, text: "seg" },
    { dow: 2, text: "qua" },
    { dow: 4, text: "sex" },
    { dow: 6, text: "dom" },
  ]
  for (const item of labelDows) {
    for (let b = 0; b < numBands; b++) {
      weekdayLabels.push({
        label: item.text,
        x: 4,
        y: topOffset + b * bandStep + item.dow * (cellH + gap) + cellH - 1,
      })
    }
  }

  const rawHl = insight.highlight
  const hl: CalendarHighlight = Array.isArray(rawHl)
    ? {}
    : {
        day: "day" in rawHl ? rawHl.day : undefined,
        months: "months" in rawHl ? rawHl.months : undefined,
        monthsSecondary: "monthsSecondary" in rawHl ? rawHl.monthsSecondary : undefined,
        weekend: "weekend" in rawHl ? rawHl.weekend : undefined,
      }

  const highlightFrames: CalendarFrameModel[] = []
  const addMonthRangeFrame = (monthsList: string[]) => {
    const sorted = [...monthsList].sort()
    const startDate = `${sorted[0]}-01`
    const endDate = `${sorted[sorted.length - 1]}-31`
    const touchedWeeks = new Set<number>()
    for (const c of cells) {
      if (c.date >= startDate && c.date <= endDate) touchedWeeks.add(c.week)
    }
    for (const c of cells) {
      if ((c.date < startDate || c.date > endDate) && touchedWeeks.has(c.week) && c.level >= 0) {
        c.opacity = 0.15
      }
    }
    const bandSpans = new Map<number, { x0: number; x1: number; y: number }>()
    for (const c of cells) {
      if (c.date >= startDate && c.date <= endDate) {
        const cur = bandSpans.get(c.band)
        const baseY = topOffset + c.band * bandStep
        if (!cur) {
          bandSpans.set(c.band, { x0: c.x, x1: c.x, y: baseY })
        } else {
          cur.x0 = Math.min(cur.x0, c.x)
          cur.x1 = Math.max(cur.x1, c.x)
        }
      }
    }
    for (const span of bandSpans.values()) {
      highlightFrames.push({
        x: span.x0 - 4,
        y: span.y - 4,
        width: span.x1 - span.x0 + cellW + 8,
        height: 7 * (cellH + gap) + 5,
      })
    }
  }

  if (hl.day) {
    const idx = Math.round((Date.parse(hl.day) - CALENDAR_START_UTC) / 86400000)
    const c = cells[idx]
    if (c) {
      highlightFrames.push({
        x: c.x - 4,
        y: c.y - 4,
        width: cellW + 8,
        height: cellH + 8,
      })
    }
  }
  if (hl.months && hl.months.length > 0) {
    addMonthRangeFrame(hl.months)
  }
  if (hl.monthsSecondary && hl.monthsSecondary.length > 0) {
    addMonthRangeFrame(hl.monthsSecondary)
  }
  if (hl.weekend) {
    for (let b = 0; b < numBands; b++) {
      highlightFrames.push({
        x: plotLeft - 4,
        y: topOffset + b * bandStep + 5 * (cellH + gap) - 4,
        width: WEEKS_PER_BAND * (cellW + gap) + 5,
        height: 2 * (cellH + gap) + 5,
      })
    }
  }

  const bandGridRight = plotLeft + WEEKS_PER_BAND * (cellW + gap)
  const annotations: CalendarAnnotationModel[] = (insight.annotations ?? []).map((an) => {
    const pillW = Math.round(an.text.length * 10 + 32)
    let x0 = plotLeft
    let x1 = plotLeft + cellW
    let targetBand = 0

    if (an.day) {
      const idx = Math.round((Date.parse(an.day) - CALENDAR_START_UTC) / 86400000)
      const c = cells[idx]
      if (c) {
        x0 = c.x
        x1 = c.x + cellW
        targetBand = c.band
      }
    } else if (an.months && an.months.length > 0) {
      const sorted = [...an.months].sort()
      const startDate = `${sorted[0]}-01`
      const endDate = `${sorted[sorted.length - 1]}-31`
      const bandCounts = new Map<number, number>()
      for (const c of cells) {
        if (c.date >= startDate && c.date <= endDate) {
          bandCounts.set(c.band, (bandCounts.get(c.band) ?? 0) + 1)
        }
      }
      targetBand = [...bandCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
      x0 = 1e9
      x1 = -1
      for (const c of cells) {
        if (c.date >= startDate && c.date <= endDate && c.band === targetBand) {
          x0 = Math.min(x0, c.x)
          x1 = Math.max(x1, c.x + cellW)
        }
      }
      if (x0 > 1e8) {
        x0 = plotLeft
        x1 = plotLeft + cellW
      }
    }

    const xClamped = x0 + pillW <= bandGridRight ? x0 : Math.max(plotLeft, x1 - pillW)
    return {
      x: xClamped,
      y: targetBand * bandStep + 2,
      width: pillW,
      text: an.text,
    }
  })

  const monthLabels = rawMonths.filter(
    (m) =>
      !annotations.some(
        (a) => Math.abs(m.y - 16 - a.y) < 30 && m.x + 64 > a.x && m.x < a.x + a.width,
      ),
  )

  const legendSwatches: CalendarLegendSwatch[] = [
    { label: "0", fill: "transparent", opacity: 1, hasBorder: true },
    ...OPACITY_LEVELS.map((op, j) => {
      const label =
        j === 0
          ? `1–${formatInt(thresholds[1])}`
          : j < 3
            ? `${formatInt(thresholds[j] + 1)}–${formatInt(thresholds[j + 1])}`
            : `${formatInt(thresholds[3] + 1)}–${formatInt(maxVal)}`
      return { label, fill: baseColor, opacity: op, hasBorder: false }
    }),
  ]

  const svgHeight = numBands * bandStep + 8

  return {
    width: safeW,
    height: safeH,
    svgHeight,
    baseColor,
    selectionLabel,
    isCommonScale,
    maxVal,
    cells,
    monthLabels,
    weekdayLabels,
    highlightFrames,
    annotations,
    legendSwatches,
  }
}

export function RhythmCalendarChart({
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
    () => buildRhythmCalendarModel(insight, scaleMode, data, size.width, size.height),
    [insight, scaleMode, data, size.width, size.height],
  )

  const prevCellsRef = useRef<Map<number, { fill: string; opacity: number }> | null>(null)

  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const nextCells = new Map<number, { fill: string; opacity: number }>()
    for (const c of model.cells) {
      nextCells.set(c.index, { fill: c.fill, opacity: c.opacity })
    }

    const prevCells = prevCellsRef.current
    prevCellsRef.current = nextCells

    const duration = getTransitionMs(450)
    if (!prevCells || duration <= 0) return

    const root = d3.select(svg)
    root.selectAll<SVGRectElement, unknown>("rect[data-day-idx]").each(function () {
      const idxAttr = this.getAttribute("data-day-idx")
      if (!idxAttr) return
      const idx = Number(idxAttr)
      const prev = prevCells.get(idx)
      const next = nextCells.get(idx)
      if (!prev || !next) return
      if (prev.fill === next.fill && prev.opacity === next.opacity) return
      d3.select(this)
        .interrupt()
        .attr("fill", prev.fill)
        .attr("opacity", prev.opacity)
        .transition()
        .duration(duration)
        .ease(d3.easeCubicInOut)
        .attr("fill", next.fill)
        .attr("opacity", next.opacity)
    })
  }, [model])

  const emitTooltip = useCallback(
    (dayIndex: number, clientX?: number, clientY?: number) => {
      if (!onHoverTooltip) return
      const cell = model.cells[dayIndex]
      if (!cell) return
      const container = containerRef.current
      if (container && clientX !== undefined && clientY !== undefined) {
        const rect = container.getBoundingClientRect()
        if (rect.width > 0) {
          onHoverTooltip(cell.tooltipText, clientX - rect.left, clientY - rect.top)
          return
        }
      }
      onHoverTooltip(cell.tooltipText, cell.x + cell.width / 2, cell.y)
    },
    [model.cells, onHoverTooltip],
  )

  const handleCellHover = useCallback(
    (event: MouseEvent<SVGRectElement>) => {
      const idxAttr = event.currentTarget.dataset.dayIdx
      if (!idxAttr) return
      const rect = event.currentTarget.getBoundingClientRect()
      emitTooltip(Number(idxAttr), rect.left + rect.width / 2, rect.top)
    },
    [emitTooltip],
  )

  const handleCellFocus = useCallback(
    (event: FocusEvent<SVGRectElement>) => {
      const idxAttr = event.currentTarget.dataset.dayIdx
      if (!idxAttr) return
      emitTooltip(Number(idxAttr))
    },
    [emitTooltip],
  )

  const handleClearTooltip = useCallback(() => {
    onHoverTooltip?.(null)
  }, [onHoverTooltip])

  const handleCellClick = useCallback(
    (event: MouseEvent<SVGRectElement>) => {
      const date = event.currentTarget.dataset.date
      if (date) onSelect("day", date)
    },
    [onSelect],
  )

  const handleCellKeyDown = useCallback(
    (event: KeyboardEvent<SVGRectElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        const date = event.currentTarget.dataset.date
        if (date) onSelect("day", date)
      }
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
        gap: 6,
      }}
      onMouseLeave={handleClearTooltip}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${model.width} ${model.svgHeight}`}
        width="100%"
        height="100%"
        role="img"
        aria-label="Calendário diário de PRs no curado (24/12/2024 a 31/03/2026)"
        style={{ display: "block", flex: "1 1 auto", overflow: "visible" }}
      >
        {/* Month headers */}
        <g aria-hidden="true">
          {model.monthLabels.map((m) => (
            <text
              key={`${m.band}-${m.month}`}
              x={m.x}
              y={m.y}
              fontSize={16}
              fontFamily="var(--font-mono)"
              fill={NEUTRAL_COLORS.muted}
            >
              {m.label}
            </text>
          ))}
        </g>

        {/* Weekday labels */}
        <g aria-hidden="true">
          {model.weekdayLabels.map((w, idx) => (
            <text
              key={`${w.label}-${idx}`}
              x={w.x}
              y={w.y}
              fontSize={16}
              fontFamily="var(--font-mono)"
              fill={NEUTRAL_COLORS.muted}
            >
              {w.label}
            </text>
          ))}
        </g>

        {/* 463 daily tiles */}
        {model.cells.map((cell) => (
          <rect
            key={cell.date}
            data-day-idx={cell.index}
            data-date={cell.date}
            role="button"
            tabIndex={0}
            aria-label={cell.ariaLabel}
            x={cell.x}
            y={cell.y}
            width={cell.width}
            height={cell.height}
            rx={3}
            fill={cell.fill}
            opacity={cell.opacity}
            stroke={cell.stroke}
            strokeWidth={cell.level < 0 ? 1 : 0}
            style={{ cursor: "pointer" }}
            onMouseEnter={handleCellHover}
            onFocus={handleCellFocus}
            onBlur={handleClearTooltip}
            onClick={handleCellClick}
            onKeyDown={handleCellKeyDown}
          />
        ))}

        {/* Yellow highlight callout frames */}
        <g pointerEvents="none">
          {model.highlightFrames.map((frame, idx) => (
            <rect
              key={`frame-${idx}`}
              x={frame.x}
              y={frame.y}
              width={frame.width}
              height={frame.height}
              rx={7}
              fill="none"
              stroke={HIGHLIGHT_COLOR}
              strokeWidth={3}
            />
          ))}
        </g>

        {/* Pill annotations */}
        <g pointerEvents="none">
          {model.annotations.map((an, idx) => (
            <g key={`an-${idx}`}>
              <rect
                x={an.x}
                y={an.y}
                width={an.width}
                height={26}
                rx={13}
                fill="#1B2340"
                stroke={HIGHLIGHT_COLOR}
                strokeWidth={2}
              />
              <text x={an.x + 14} y={an.y + 18} fontSize={16} fontWeight={700} fill="#FFFFFF">
                {an.text}
              </text>
            </g>
          ))}
        </g>
      </svg>

      {/* Color scale legend */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "center",
          fontSize: 16,
          color: "#C9D1E2",
        }}
      >
        <span>
          cor: escala {model.isCommonScale ? "comum a todos" : `de ${model.selectionLabel}`}
        </span>
        {model.legendSwatches.map((sw) => (
          <span key={sw.label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                width: 22,
                height: 14,
                borderRadius: 4,
                backgroundColor: sw.fill,
                opacity: sw.opacity,
                border: sw.hasBorder ? "1px solid rgba(255,255,255,0.35)" : "none",
                display: "inline-block",
              }}
            />
            {sw.label}
          </span>
        ))}
      </div>
    </div>
  )
}

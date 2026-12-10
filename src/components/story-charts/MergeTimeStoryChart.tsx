import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react"
import * as d3 from "d3"
import { AGENT_COLORS, CREAM_BG, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { InsightDefinition, ScaleMode, StoryChartProps } from "@/data/storyScript"
import { RobotAvatar } from "@/components/story-charts/RobotAvatar"
import {
  formatDuration,
  formatInt,
  formatPercent,
  getTransitionMs,
} from "@/components/story-charts/d3Helpers"

export const MERGE_TIME_AGENT_ORDER = [
  "Codex",
  "Jules",
  "Claude Code",
  "Cursor",
  "Devin",
  "Copilot",
] as const

const LOG_MIN_HOURS = 0.0025
const LOG_MAX_HOURS = 240
const LINEAR_MAX_HOURS = 48
const TRACK_VIEWBOX_WIDTH = 520
const TRACK_VIEWBOX_HEIGHT = 38
const TRACK_PAD_X = 18

export interface MergeTimeRowModel {
  agent: string
  color: string
  mergedPrs: number
  q1Hours: number
  medianHours: number
  q3Hours: number
  p90Hours: number
  universeMedianHours: number
  q1Pct: number
  medianPct: number
  q3Pct: number
  p90Pct: number
  universePct: number
  q1Px: number
  medianPx: number
  q3Px: number
  p90Px: number
  universePx: number
  clockAngleDeg: number
  isFocused: boolean
  dimmed: boolean
  showUniverseDiamond: boolean
  badgeText: string
  medianLabel: string
  tooltipText: string
}

export interface MergeTimeTick {
  hours: number
  pct: number
  label: string
  /** Hidden on narrow plot areas (CSS container query) so labels never collide (V-30). */
  minor?: boolean
}

export interface MergeTimeModel {
  isLinear: boolean
  hasFocusedFilter: boolean
  rows: MergeTimeRowModel[]
  ticks: MergeTimeTick[]
  axisCaption: string
}

function createHourScale(isLinear: boolean): (hours: number) => number {
  if (isLinear) {
    const scale = d3.scaleLinear().domain([0, LINEAR_MAX_HOURS]).range([0, 100]).clamp(true)
    return (hours: number) => scale(Math.max(0, hours))
  }
  const scale = d3.scaleLog().domain([LOG_MIN_HOURS, LOG_MAX_HOURS]).range([0, 100]).clamp(true)
  return (hours: number) => scale(Math.max(LOG_MIN_HOURS, hours))
}

export function buildMergeTimeModel(
  data: AggregatedData,
  insight: InsightDefinition,
  scaleMode: ScaleMode,
): MergeTimeModel {
  const isLinear = scaleMode === "linear"
  const pctScale = createHourScale(isLinear)
  const pxScale = d3
    .scaleLinear()
    .domain([0, 100])
    .range([TRACK_PAD_X, TRACK_VIEWBOX_WIDTH - TRACK_PAD_X])

  const focusedAgents = insight.filters.agents
  const hasFocusedFilter = focusedAgents.length > 0
  const showAllUniverse = Boolean(insight.showAllUniverseDiamonds)
  const hasUniverseSlice = insight.filters.extraSlice === "universo"

  const rows: MergeTimeRowModel[] = MERGE_TIME_AGENT_ORDER.map((agent) => {
    const summary = data.mergeTimesSummary[agent] ?? {
      agent,
      n: 0,
      min: 0,
      q1: 0.1,
      median: 1,
      q3: 10,
      p90: 48,
      p95: 96,
      max: 240,
    }
    const univ = data.mergeTimeSlices[`U|${agent}`] ?? {
      p25Hours: 0,
      medianHours: summary.median,
      p75Hours: 0,
      p90Hours: 0,
      mergedPrs: 0,
      pctUnder1h: 0,
      pctUnder24h: 0,
    }
    const isFocused = !hasFocusedFilter || focusedAgents.includes(agent)
    const dimmed = hasFocusedFilter && !isFocused

    const q1Pct = pctScale(summary.q1)
    const medianPct = pctScale(summary.median)
    const q3Pct = pctScale(summary.q3)
    const p90Pct = pctScale(summary.p90)
    const universeHours = showAllUniverse ? univ.medianHours : 0.011
    const universePct = pctScale(universeHours)

    const showUniverseDiamond = showAllUniverse || (agent === "Codex" && hasUniverseSlice)
    let badgeText = ""
    if (showAllUniverse) {
      badgeText = `univ. ${formatDuration(univ.medianHours)}`
    } else if (agent === "Codex" && hasUniverseSlice) {
      badgeText = "universo: ~40 s"
    } else if (insight.showQ3Callout && hasFocusedFilter && isFocused) {
      badgeText = `1 em 4 > ${formatDuration(summary.q3)}`
    }

    const tooltipText =
      `${agent} · ${formatInt(summary.n)} PRs com merge (curado)\n` +
      `25%: ${formatDuration(summary.q1)} · mediana: ${formatDuration(summary.median)} · 75%: ${formatDuration(summary.q3)}\n` +
      `90%: ${formatDuration(summary.p90)}\n` +
      `universo (${formatInt(univ.mergedPrs)} com merge): mediana ${formatDuration(univ.medianHours)} · ${formatPercent(univ.pctUnder1h, 1)} em <1 h\n` +
      `clique: focar ${agent}`

    return {
      agent,
      color: AGENT_COLORS[agent] ?? "#C9D1E2",
      mergedPrs: summary.n,
      q1Hours: summary.q1,
      medianHours: summary.median,
      q3Hours: summary.q3,
      p90Hours: summary.p90,
      universeMedianHours: univ.medianHours,
      q1Pct,
      medianPct,
      q3Pct,
      p90Pct,
      universePct,
      q1Px: pxScale(q1Pct),
      medianPx: pxScale(medianPct),
      q3Px: pxScale(q3Pct),
      p90Px: pxScale(p90Pct),
      universePx: pxScale(universePct),
      clockAngleDeg: Math.round(Math.min(330, (medianPct / 100) * 330)),
      isFocused,
      dimmed,
      showUniverseDiamond,
      badgeText,
      medianLabel: formatDuration(summary.median),
      tooltipText,
    }
  })

  const rawTicks: Array<[number, string, boolean?]> = isLinear
    ? [
        [0, "0"],
        [6, "6 h"],
        [12, "12 h"],
        [24, "24 h"],
        [36, "36 h"],
        [48, "48 h"],
      ]
    : [
        [10 / 3600, "10 s", true],
        [1 / 60, "1 min"],
        [10 / 60, "10 min", true],
        [1, "1 h"],
        // V-30: no "6 h" tick — it crowded "1 dia" on narrow axes
        [24, "1 dia"],
        [168, "7 dias", true],
      ]

  const ticks: MergeTimeTick[] = rawTicks.map(([hours, label, minor]) => ({
    hours,
    pct: pctScale(hours),
    label,
    ...(minor ? { minor: true } : {}),
  }))

  return {
    isLinear,
    hasFocusedFilter,
    rows,
    ticks,
    axisCaption: isLinear ? "eixo linear, corta em 48 h" : "eixo em escala log",
  }
}

function getRelativePosition(target: Element | null, container: HTMLElement | null) {
  if (!target) return { x: 0, y: 0 }
  const host = target.closest?.("[data-plot]") ?? container ?? target
  const tRect = target.getBoundingClientRect()
  const hRect = host.getBoundingClientRect()
  return {
    x: tRect.left + tRect.width / 2 - hRect.left,
    y: tRect.top - hRect.top,
  }
}

/**
 * Scene 8 (Tempo): Horizontal boxplot (Q1-Q3 box, P90 whisker, clock median, P4 universe diamond).
 */
export function MergeTimeStoryChart({
  insight,
  scaleMode,
  data,
  onSelect,
  onHoverTooltip,
}: StoryChartProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const prevMarksRef = useRef<
    Map<
      string,
      {
        q1Px: number
        q3Px: number
        p90Px: number
        medianPx: number
        universePx: number
        angle: number
      }
    >
  >(new Map())

  const model = useMemo(
    () => buildMergeTimeModel(data, insight, scaleMode),
    [data, insight, scaleMode],
  )

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ms = getTransitionMs(450)
    const rootSel = d3.select(root)

    model.rows.forEach((row) => {
      const prev = prevMarksRef.current.get(row.agent)
      const next = {
        q1Px: row.q1Px,
        q3Px: row.q3Px,
        p90Px: row.p90Px,
        medianPx: row.medianPx,
        universePx: row.universePx,
        angle: row.clockAngleDeg,
      }
      if (prev && ms > 0) {
        const whisker = rootSel.select<SVGLineElement>(`[data-mt-whisker="${row.agent}"]`)
        if (!whisker.empty()) {
          whisker
            .interrupt()
            .attr("x1", prev.q3Px)
            .attr("x2", prev.p90Px)
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr("x1", next.q3Px)
            .attr("x2", next.p90Px)
        }
        const box = rootSel.select<SVGRectElement>(`[data-mt-box="${row.agent}"]`)
        if (!box.empty()) {
          box
            .interrupt()
            .attr("x", prev.q1Px)
            .attr("width", Math.max(4, prev.q3Px - prev.q1Px))
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr("x", next.q1Px)
            .attr("width", Math.max(4, next.q3Px - next.q1Px))
        }
        const clock = rootSel.select<SVGGElement>(`[data-mt-clock="${row.agent}"]`)
        if (!clock.empty()) {
          clock
            .interrupt()
            .attr("transform", `translate(${prev.medianPx}, ${TRACK_VIEWBOX_HEIGHT / 2})`)
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr("transform", `translate(${next.medianPx}, ${TRACK_VIEWBOX_HEIGHT / 2})`)
        }
        const hand = rootSel.select<SVGLineElement>(`[data-mt-hand="${row.agent}"]`)
        if (!hand.empty()) {
          hand
            .interrupt()
            .attr("transform", `rotate(${prev.angle})`)
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr("transform", `rotate(${next.angle})`)
        }
        const diamond = rootSel.select<SVGRectElement>(`[data-mt-diamond="${row.agent}"]`)
        if (!diamond.empty()) {
          diamond
            .interrupt()
            .attr(
              "transform",
              `translate(${prev.universePx}, ${TRACK_VIEWBOX_HEIGHT / 2}) rotate(45)`,
            )
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr(
              "transform",
              `translate(${next.universePx}, ${TRACK_VIEWBOX_HEIGHT / 2}) rotate(45)`,
            )
        }
      }
      prevMarksRef.current.set(row.agent, next)
    })
  }, [model])

  const handleRowEnter = (
    row: MergeTimeRowModel,
    event: MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
  ) => {
    const { x, y } = getRelativePosition(event.currentTarget, rootRef.current)
    onHoverTooltip?.(row.tooltipText, x, y)
  }

  const handleRowKeyDown = (agent: string, event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      event.stopPropagation()
      onSelect("agent", agent)
    }
  }

  const transitionMs = getTransitionMs(450)
  const padPct = (TRACK_PAD_X / TRACK_VIEWBOX_WIDTH) * 100
  const usablePct = ((TRACK_VIEWBOX_WIDTH - 2 * TRACK_PAD_X) / TRACK_VIEWBOX_WIDTH) * 100

  return (
    <div
      ref={rootRef}
      onMouseLeave={() => onHoverTooltip?.(null)}
      style={{
        position: "relative",
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-around",
        gap: "6px",
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-around",
          gap: "4px",
        }}
      >
        {model.rows.map((row) => (
          <div
            key={row.agent}
            className="story-interactive"
            role="button"
            tabIndex={0}
            aria-label={`${row.agent}: mediana ${row.medianLabel}`}
            onMouseEnter={(e) => handleRowEnter(row, e)}
            onFocus={(e) => handleRowEnter(row, e)}
            onClick={() => onSelect("agent", row.agent)}
            onKeyDown={(e) => handleRowKeyDown(row.agent, e)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              borderRadius: "8px",
              padding: "2px 4px",
            }}
          >
            <div
              style={{
                width: "204px",
                flex: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "10px",
                opacity: row.dimmed ? 0.72 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              <div style={{ textAlign: "right", lineHeight: 1.15 }}>
                <div
                  style={{
                    fontSize: "18px",
                    fontWeight: row.isFocused && model.hasFocusedFilter ? 700 : 500,
                    color: "#FFFFFF",
                  }}
                >
                  {row.agent}
                </div>
                <div style={{ fontSize: "16px", color: "#C9D1E2" }}>
                  {formatInt(row.mergedPrs)} com merge
                </div>
              </div>
              <RobotAvatar
                agent={row.agent}
                width={30}
                height={42}
                glow={model.hasFocusedFilter && row.isFocused}
              />
            </div>

            <div
              style={{
                flex: 1,
                minWidth: 0,
                height: `${TRACK_VIEWBOX_HEIGHT}px`,
                opacity: row.dimmed ? 0.3 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              <svg
                viewBox={`0 0 ${TRACK_VIEWBOX_WIDTH} ${TRACK_VIEWBOX_HEIGHT}`}
                style={{ width: "100%", height: `${TRACK_VIEWBOX_HEIGHT}px`, display: "block" }}
                aria-hidden="true"
              >
                <rect
                  x={TRACK_PAD_X}
                  y={TRACK_VIEWBOX_HEIGHT / 2 - 2}
                  width={TRACK_VIEWBOX_WIDTH - 2 * TRACK_PAD_X}
                  height={4}
                  rx={2}
                  fill="#36425F"
                />
                <line
                  data-mt-whisker={row.agent}
                  x1={row.q3Px}
                  x2={row.p90Px}
                  y1={TRACK_VIEWBOX_HEIGHT / 2}
                  y2={TRACK_VIEWBOX_HEIGHT / 2}
                  stroke={row.color}
                  strokeWidth={4}
                  strokeOpacity={0.8}
                />
                <rect
                  data-mt-box={row.agent}
                  x={row.q1Px}
                  y={TRACK_VIEWBOX_HEIGHT / 2 - 11}
                  width={Math.max(4, row.q3Px - row.q1Px)}
                  height={22}
                  rx={11}
                  fill={row.color}
                />
                <rect
                  data-mt-diamond={row.agent}
                  x={-8}
                  y={-8}
                  width={16}
                  height={16}
                  rx={2}
                  fill={HIGHLIGHT_COLOR}
                  stroke={NAVY_BG}
                  strokeWidth={2}
                  opacity={row.showUniverseDiamond ? 1 : 0}
                  transform={`translate(${row.universePx}, ${TRACK_VIEWBOX_HEIGHT / 2}) rotate(45)`}
                />
                <g
                  data-mt-clock={row.agent}
                  transform={`translate(${row.medianPx}, ${TRACK_VIEWBOX_HEIGHT / 2})`}
                >
                  <circle
                    cx={0}
                    cy={0}
                    r={15}
                    fill={CREAM_BG}
                    stroke={row.isFocused && model.hasFocusedFilter ? HIGHLIGHT_COLOR : NAVY_BG}
                    strokeWidth={3}
                  />
                  <line
                    data-mt-hand={row.agent}
                    x1={0}
                    y1={0}
                    x2={0}
                    y2={-10}
                    stroke={NAVY_BG}
                    strokeWidth={3}
                    strokeLinecap="round"
                    transform={`rotate(${row.clockAngleDeg})`}
                  />
                  <circle cx={0} cy={0} r={2.2} fill={NAVY_BG} />
                </g>
              </svg>
            </div>

            <div
              style={{
                width: "290px",
                flex: "none",
                fontSize: "18px",
                color: "#E8ECF4",
                whiteSpace: "nowrap",
                opacity: row.dimmed ? 0.72 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              mediana <strong>{row.medianLabel}</strong>
              {row.badgeText && (
                <span
                  style={{
                    marginLeft: "6px",
                    padding: "1px 8px",
                    borderRadius: "6px",
                    background: HIGHLIGHT_COLOR,
                    color: NAVY_BG,
                    fontSize: "16px",
                    fontWeight: 600,
                  }}
                >
                  {row.badgeText}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
        <span style={{ width: "204px", flex: "none" }} />
        <div
          style={{
            flex: 1,
            position: "relative",
            height: "28px",
            borderTop: "2px solid #58678A",
          }}
        >
          {model.ticks.map((tick) => (
            <span
              key={tick.label}
              className={tick.minor ? "merge-axis-minor" : undefined}
              style={{
                position: "absolute",
                left: `${padPct + (tick.pct / 100) * usablePct}%`,
                top: 0,
                transform: "translateX(-50%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "16px",
                color: "#AEB8CE",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ width: "2px", height: "6px", background: "#58678A" }} />
              {tick.label}
            </span>
          ))}
        </div>
        <span
          style={{
            width: "290px",
            flex: "none",
            fontSize: "16px",
            color: "#AEB8CE",
            paddingLeft: "8px",
            boxSizing: "border-box",
          }}
        >
          {model.axisCaption}
        </span>
      </div>
    </div>
  )
}

export default MergeTimeStoryChart

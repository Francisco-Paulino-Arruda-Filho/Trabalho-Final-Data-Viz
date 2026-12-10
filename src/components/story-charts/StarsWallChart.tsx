import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react"
import * as d3 from "d3"
import { AGENT_COLORS, AGENTS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { InsightDefinition, ScaleMode, StoryChartProps } from "@/data/storyScript"
import {
  formatDuration,
  formatInt,
  formatPercent,
  getTransitionMs,
} from "@/components/story-charts/d3Helpers"

const VIEWBOX_WIDTH = 900
const VIEWBOX_HEIGHT = 420
const MARGIN = { left: 64, right: 210, top: 24, bottom: 46 }

export interface StarsWallPointModel {
  agent: string
  bucket: string
  bucketIndex: number
  x: number
  y: number
  r: number
  color: string
  opacity: number
  mergeRate: number
  medianHours: number
  prs: number
  tooltipText: string
}

export interface StarsWallLineModel {
  agent: string
  color: string
  pointsAttr: string
  strokeWidth: number
  opacity: number
  isFocused: boolean
}

export interface StarsWallLabelModel {
  key: string
  x: number
  y: number
  text: string
  color: string
  anchor: "start" | "end"
  opacity: number
}

export interface StarsWallBandModel {
  bucket: string
  x: number
  y: number
  width: number
  height: number
}

export interface StarsWallModel {
  yMin: 0 | 30
  yTicks: Array<{ value: number; y: number; label: string }>
  xTicks: Array<{ bucket: string; x: number; y: number; highlighted: boolean }>
  highlightBands: StarsWallBandModel[]
  lines: StarsWallLineModel[]
  points: StarsWallPointModel[]
  calloutLabels: StarsWallLabelModel[]
  endLabels: StarsWallLabelModel[]
}

function resolveEndLabelCollisions(
  items: Array<{ agent: string; x: number; y: number; rate: number; opacity: number }>,
): StarsWallLabelModel[] {
  const sorted = [...items].sort((a, b) => a.y - b.y)
  const placedYs: number[] = []
  sorted.forEach((item, idx) => {
    const prevY = idx > 0 ? placedYs[idx - 1] : -Infinity
    placedYs.push(idx > 0 && item.y - prevY < 22 ? prevY + 22 : item.y)
  })
  return sorted.map((item, idx) => ({
    key: `end-${item.agent}`,
    x: item.x,
    y: placedYs[idx] + 6,
    text: `${item.agent} ${formatPercent(item.rate, 0)}`,
    color: AGENT_COLORS[item.agent] ?? "#FFFFFF",
    anchor: "start",
    opacity: item.opacity,
  }))
}

export function buildStarsWallModel(
  data: AggregatedData,
  insight: InsightDefinition,
  scaleMode: ScaleMode,
): StarsWallModel {
  const yMin: 0 | 30 = scaleMode === "from0" ? 0 : 30
  const buckets = data.starBuckets
  const nb = Math.max(1, buckets.length)
  const plotW = VIEWBOX_WIDTH - MARGIN.left - MARGIN.right
  const bandW = plotW / nb

  const xCenter = (j: number) => MARGIN.left + ((j + 0.5) * plotW) / nb
  const yScale = d3
    .scaleLinear()
    .domain([yMin, 100])
    .range([VIEWBOX_HEIGHT - MARGIN.bottom, MARGIN.top])

  const focusedAgents = insight.filters.agents
  const hasFocused = focusedAgents.length > 0
  const highlightedBuckets = Array.isArray(insight.highlight) ? insight.highlight : []
  const highlightSet = new Set(highlightedBuckets)
  const isAgentActive = (agent: string) => !hasFocused || focusedAgents.includes(agent)

  const lines: StarsWallLineModel[] = AGENTS.map((agent) => {
    const cells = data.starsWall[agent] ?? []
    const pts = buckets.map((_, j) => {
      const rate = cells[j]?.mergeRate ?? 0
      return `${xCenter(j)},${yScale(rate)}`
    })
    const active = isAgentActive(agent)
    const focused = focusedAgents.includes(agent)
    return {
      agent,
      color: AGENT_COLORS[agent] ?? "#FFFFFF",
      pointsAttr: pts.join(" "),
      strokeWidth: focused ? 5 : 3,
      opacity: active ? 1 : 0.15,
      isFocused: focused,
    }
  })

  const points: StarsWallPointModel[] = []
  AGENTS.forEach((agent) => {
    const cells = data.starsWall[agent] ?? []
    const active = isAgentActive(agent)
    const focused = focusedAgents.includes(agent)
    buckets.forEach((bucket, j) => {
      const cell = cells[j] ?? { mergeRate: 0, medianHours: 0, prs: 0 }
      points.push({
        agent,
        bucket,
        bucketIndex: j,
        x: xCenter(j),
        y: yScale(cell.mergeRate),
        r: focused && highlightSet.has(bucket) ? 9 : 5,
        color: AGENT_COLORS[agent] ?? "#FFFFFF",
        opacity: active ? 1 : 0.15,
        mergeRate: cell.mergeRate,
        medianHours: cell.medianHours,
        prs: cell.prs,
        tooltipText: `${agent} · repos ${bucket} · ${formatInt(cell.prs)} PRs (universo)\nmerge ${formatPercent(cell.mergeRate, 1)} · mediana até o merge ${formatDuration(cell.medianHours)}\nclique: focar ${agent}`,
      })
    })
  })

  const calloutLabels: StarsWallLabelModel[] = []
  if (hasFocused) {
    focusedAgents.forEach((agent) => {
      const cells = data.starsWall[agent] ?? []
      highlightedBuckets.forEach((bucket) => {
        const j = buckets.indexOf(bucket)
        if (j < 0) return
        const cell = cells[j]
        if (!cell) return
        const isLast = j === nb - 1
        calloutLabels.push({
          key: `callout-${agent}-${bucket}`,
          x: isLast ? xCenter(j) - 16 : xCenter(j) + 16,
          y: yScale(cell.mergeRate) - 16,
          text: `${formatPercent(cell.mergeRate, 0)} · ${formatDuration(cell.medianHours)}`,
          color: AGENT_COLORS[agent] ?? "#FFFFFF",
          anchor: isLast ? "end" : "start",
          opacity: 1,
        })
      })
    })
  }

  const endLabels = resolveEndLabelCollisions(
    AGENTS.map((agent) => {
      const cells = data.starsWall[agent] ?? []
      const last = cells[nb - 1] ?? { mergeRate: 0 }
      return {
        agent,
        // V-24: start past the highlight band of the last bucket so its border never crosses the text
        x: xCenter(nb - 1) + bandW / 2 + 4,
        y: yScale(last.mergeRate),
        rate: last.mergeRate,
        opacity: isAgentActive(agent) ? 1 : 0.3,
      }
    }),
  )

  const tickValues = yMin === 30 ? [30, 50, 70, 90] : [0, 25, 50, 75, 100]
  const yTicks = tickValues.map((value) => ({
    value,
    y: yScale(value),
    label: `${value}%`,
  }))

  const xTicks = buckets.map((bucket, j) => ({
    bucket,
    x: xCenter(j),
    y: VIEWBOX_HEIGHT - 14,
    highlighted: highlightSet.has(bucket),
  }))

  const highlightBands: StarsWallBandModel[] = highlightedBuckets
    .map((bucket) => {
      const j = buckets.indexOf(bucket)
      if (j < 0) return null
      return {
        bucket,
        x: xCenter(j) - bandW / 2 + 4,
        y: MARGIN.top,
        width: bandW - 8,
        height: VIEWBOX_HEIGHT - MARGIN.top - MARGIN.bottom,
      }
    })
    .filter((b): b is StarsWallBandModel => b !== null)

  return {
    yMin,
    yTicks,
    xTicks,
    highlightBands,
    lines,
    points,
    calloutLabels,
    endLabels,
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
 * Scene 9 (Muro): Multi-agent merge rate across 6 universe star buckets (0★ to >10k★).
 */
export function StarsWallChart({
  insight,
  scaleMode,
  data,
  onSelect,
  onHoverTooltip,
}: StoryChartProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const prevRef = useRef<{
    lines: Map<string, string>
    points: Map<string, { cy: number; r: number }>
    endLabels: Map<string, number>
  }>({
    lines: new Map(),
    points: new Map(),
    endLabels: new Map(),
  })

  const model = useMemo(
    () => buildStarsWallModel(data, insight, scaleMode),
    [data, insight, scaleMode],
  )

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ms = getTransitionMs(450)
    const rootSel = d3.select(root)

    model.lines.forEach((line) => {
      const prevPts = prevRef.current.lines.get(line.agent)
      const el = rootSel.select<SVGPolylineElement>(`[data-wall-line="${line.agent}"]`)
      if (prevPts && ms > 0 && !el.empty() && prevPts !== line.pointsAttr) {
        el.interrupt()
          .attr("points", prevPts)
          .transition()
          .duration(ms)
          .ease(d3.easeCubicOut)
          .attr("points", line.pointsAttr)
      }
      prevRef.current.lines.set(line.agent, line.pointsAttr)
    })

    model.points.forEach((pt) => {
      const key = `${pt.agent}|${pt.bucket}`
      const prevPt = prevRef.current.points.get(key)
      const el = rootSel.select<SVGCircleElement>(`[data-wall-pt="${key}"]`)
      if (prevPt && ms > 0 && !el.empty() && (prevPt.cy !== pt.y || prevPt.r !== pt.r)) {
        el.interrupt()
          .attr("cy", prevPt.cy)
          .attr("r", prevPt.r)
          .transition()
          .duration(ms)
          .ease(d3.easeCubicOut)
          .attr("cy", pt.y)
          .attr("r", pt.r)
      }
      prevRef.current.points.set(key, { cy: pt.y, r: pt.r })
    })

    model.endLabels.forEach((lbl) => {
      const prevY = prevRef.current.endLabels.get(lbl.key)
      const el = rootSel.select<SVGTextElement>(`[data-wall-end="${lbl.key}"]`)
      if (prevY !== undefined && ms > 0 && !el.empty() && Math.abs(prevY - lbl.y) > 0.5) {
        el.interrupt()
          .attr("y", prevY)
          .transition()
          .duration(ms)
          .ease(d3.easeCubicOut)
          .attr("y", lbl.y)
      }
      prevRef.current.endLabels.set(lbl.key, lbl.y)
    })
  }, [model])

  const handlePointEnter = (
    pt: StarsWallPointModel,
    event: MouseEvent<SVGCircleElement> | React.FocusEvent<SVGCircleElement>,
  ) => {
    const { x, y } = getRelativePosition(event.currentTarget, rootRef.current)
    onHoverTooltip?.(pt.tooltipText, x, y)
  }

  const handlePointKeyDown = (agent: string, event: KeyboardEvent<SVGCircleElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      event.stopPropagation()
      onSelect("agent", agent)
    }
  }

  const transitionMs = getTransitionMs(450)
  const xGridEnd = VIEWBOX_WIDTH - MARGIN.right + 8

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
        justifyContent: "center",
      }}
    >
      <svg
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        style={{ width: "100%", maxHeight: "100%", display: "block" }}
        role="img"
        aria-label="Gráfico de linhas: taxa de merge por faixa de estrelas do repositório no universo"
      >
        {model.highlightBands.map((band) => (
          <rect
            key={band.bucket}
            x={band.x}
            y={band.y}
            width={band.width}
            height={band.height}
            rx={8}
            fill="rgba(242, 193, 78, 0.12)"
            stroke={HIGHLIGHT_COLOR}
            strokeWidth={2}
          />
        ))}

        {model.yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={MARGIN.left}
              x2={xGridEnd}
              y1={tick.y}
              y2={tick.y}
              stroke="rgba(255, 255, 255, 0.14)"
            />
            <text x={MARGIN.left - 10} y={tick.y + 6} textAnchor="end" fontSize={16} fill="#AEB8CE">
              {tick.label}
            </text>
          </g>
        ))}

        {model.xTicks.map((tick) => (
          <text
            key={tick.bucket}
            x={tick.x}
            y={tick.y}
            textAnchor="middle"
            fontSize={18}
            fontWeight={tick.highlighted ? 700 : 400}
            fill={tick.highlighted ? "#FFFFFF" : "#AEB8CE"}
          >
            {tick.bucket}
          </text>
        ))}

        {model.lines.map((line) => (
          <polyline
            key={line.agent}
            data-wall-line={line.agent}
            points={line.pointsAttr}
            fill="none"
            stroke={line.color}
            strokeWidth={line.strokeWidth}
            strokeLinejoin="round"
            opacity={line.opacity}
            style={{
              pointerEvents: "none",
              transition: `opacity ${transitionMs}ms ease, stroke-width ${transitionMs}ms ease`,
            }}
          />
        ))}

        {model.points.map((pt) => {
          const key = `${pt.agent}|${pt.bucket}`
          return (
            <circle
              key={key}
              data-wall-pt={key}
              className="story-interactive-svg"
              cx={pt.x}
              cy={pt.y}
              r={pt.r}
              fill={pt.color}
              stroke={NAVY_BG}
              strokeWidth={2}
              opacity={pt.opacity}
              role="button"
              tabIndex={0}
              aria-label={`${pt.agent} em ${pt.bucket}: ${formatPercent(pt.mergeRate, 1)} de merge`}
              onMouseEnter={(e) => handlePointEnter(pt, e)}
              onFocus={(e) => handlePointEnter(pt, e)}
              onClick={() => onSelect("agent", pt.agent)}
              onKeyDown={(e) => handlePointKeyDown(pt.agent, e)}
              style={{
                cursor: "pointer",
                transition: `opacity ${transitionMs}ms ease`,
              }}
            />
          )
        })}

        {[...model.calloutLabels, ...model.endLabels].map((lbl) => (
          <text
            key={lbl.key}
            data-wall-end={lbl.key.startsWith("end-") ? lbl.key : undefined}
            x={lbl.x}
            y={lbl.y}
            textAnchor={lbl.anchor}
            fontSize={18}
            fontWeight={700}
            fill={lbl.color}
            opacity={lbl.opacity}
            style={{
              pointerEvents: "none",
              paintOrder: "stroke",
              stroke: NAVY_BG,
              strokeWidth: "5px",
              transition: `opacity ${transitionMs}ms ease`,
            }}
          >
            {lbl.text}
          </text>
        ))}
      </svg>
    </div>
  )
}

export default StarsWallChart

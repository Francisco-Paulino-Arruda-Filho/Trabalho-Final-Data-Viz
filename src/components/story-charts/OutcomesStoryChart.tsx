import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react"
import * as d3 from "d3"
import { AGENT_COLORS, HIGHLIGHT_COLOR } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { InsightDefinition, StoryChartProps } from "@/data/storyScript"
import { RobotAvatar } from "@/components/story-charts/RobotAvatar"
import {
  ensureDiagonalHatchPattern,
  formatInt,
  formatPercent,
  getTransitionMs,
} from "@/components/story-charts/d3Helpers"

export const OUTCOMES_AGENT_ORDER = [
  "Codex",
  "Claude Code",
  "Copilot",
  "Jules",
  "Devin",
  "Cursor",
] as const

const BAR_VIEWBOX_WIDTH = 500
const BAR_VIEWBOX_HEIGHT = 32
const CLOSED_PATTERN_ID = "outcomes-closed-hatch"

export type OutcomeSegmentKey = "merged" | "closed" | "open"

export interface OutcomeSegmentModel {
  key: OutcomeSegmentKey
  label: string
  count: number
  pct: number
  xPx: number
  widthPx: number
  highlighted: boolean
  tooltipText: string
}

export interface OutcomeRowModel {
  agent: string
  color: string
  total: number
  merged: number
  closed: number
  open: number
  mergedPct: number
  closedPct: number
  openPct: number
  resolvedMergeRate: number
  isFocused: boolean
  dimmed: boolean
  summaryLabel: string
  secondaryNote: string
  segments: OutcomeSegmentModel[]
}

export interface OutcomesModel {
  rows: OutcomeRowModel[]
  hasFocusedFilter: boolean
  fixedScaleNotice: string
}

export function buildOutcomesModel(
  data: AggregatedData,
  insight: InsightDefinition,
): OutcomesModel {
  const focusedAgents = insight.filters.agents
  const hasFocusedFilter = focusedAgents.length > 0
  const highlightList = Array.isArray(insight.highlight) ? insight.highlight : []
  const highlightSet = new Set(highlightList)
  const xScale = d3.scaleLinear().domain([0, 100]).range([0, BAR_VIEWBOX_WIDTH]).clamp(true)

  const rows: OutcomeRowModel[] = OUTCOMES_AGENT_ORDER.map((agent) => {
    const counts = data.outcomes[agent] ?? { merged: 0, closed: 0, open: 0 }
    const total = counts.merged + counts.closed + counts.open
    const mergedPct = total > 0 ? (counts.merged / total) * 100 : 0
    const closedPct = total > 0 ? (counts.closed / total) * 100 : 0
    const openPct = total > 0 ? (counts.open / total) * 100 : 0
    const resolvedTotal = counts.merged + counts.closed
    const resolvedMergeRate = resolvedTotal > 0 ? (counts.merged / resolvedTotal) * 100 : 0
    const isFocused = !hasFocusedFilter || focusedAgents.includes(agent)
    const dimmed = hasFocusedFilter && !isFocused

    const mergedW = xScale(mergedPct)
    const closedW = xScale(closedPct)
    const openW = Math.max(0, BAR_VIEWBOX_WIDTH - mergedW - closedW)
    const gap = 2

    const resolvedLine = `merge entre resolvidos: ${formatPercent(resolvedMergeRate, 1)} (${formatInt(counts.merged)} de ${formatInt(resolvedTotal)})`

    const segments: OutcomeSegmentModel[] = [
      {
        key: "merged",
        label: "aceito (merge)",
        count: counts.merged,
        pct: mergedPct,
        xPx: 0,
        widthPx: Math.max(0, mergedW - (closedW > 0 ? gap / 2 : 0)),
        highlighted: hasFocusedFilter && isFocused && highlightSet.has("merged"),
        tooltipText: `${agent} · aceito (merge): ${formatPercent(mergedPct, 1)} de todos os PRs\n${formatInt(counts.merged)} de ${formatInt(total)} PRs (curado)\n${resolvedLine}\nclique: focar ${agent}`,
      },
      {
        key: "closed",
        label: "descartado (fechado)",
        count: counts.closed,
        pct: closedPct,
        xPx: mergedW + gap / 2,
        widthPx: Math.max(0, closedW - gap),
        highlighted: hasFocusedFilter && isFocused && highlightSet.has("closed"),
        tooltipText: `${agent} · descartado (fechado): ${formatPercent(closedPct, 1)} de todos os PRs\n${formatInt(counts.closed)} de ${formatInt(total)} PRs (curado)\n${resolvedLine}\nclique: focar ${agent}`,
      },
      {
        key: "open",
        label: "na fila (aberto)",
        count: counts.open,
        pct: openPct,
        xPx: mergedW + closedW + gap / 2,
        widthPx: Math.max(0, openW - gap / 2),
        highlighted: hasFocusedFilter && isFocused && highlightSet.has("open"),
        tooltipText: `${agent} · na fila (aberto): ${formatPercent(openPct, 1)} de todos os PRs\n${formatInt(counts.open)} de ${formatInt(total)} PRs (curado)\n${resolvedLine}\nclique: focar ${agent}`,
      },
    ]

    return {
      agent,
      color: AGENT_COLORS[agent] ?? "#C9D1E2",
      total,
      merged: counts.merged,
      closed: counts.closed,
      open: counts.open,
      mergedPct,
      closedPct,
      openPct,
      resolvedMergeRate,
      isFocused,
      dimmed,
      summaryLabel: `${formatPercent(mergedPct, 1)} aceitos · ${formatPercent(closedPct, 1)} fechados`,
      secondaryNote:
        insight.secondaryNote && hasFocusedFilter && isFocused ? insight.secondaryNote : "",
      segments,
    }
  })

  return {
    rows,
    hasFocusedFilter,
    fixedScaleNotice: "escala: 0–100% (barras 100% · única honesta para partes de um todo)",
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
 * Scene 7 (Desfecho): 100% stacked horizontal outcome bars per agent with RobotAvatar and resolved-rate tooltips.
 */
export function OutcomesStoryChart({ insight, data, onSelect, onHoverTooltip }: StoryChartProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const prevSegsRef = useRef<Map<string, { x: number; width: number }>>(new Map())
  const model = useMemo(() => buildOutcomesModel(data, insight), [data, insight])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ms = getTransitionMs(450)
    const rootSel = d3.select(root)

    rootSel.selectAll<SVGSVGElement, unknown>("svg[data-outcome-svg]").each(function () {
      ensureDiagonalHatchPattern(d3.select(this), CLOSED_PATTERN_ID, "#7C87A3", "#5F6A88", 6, 4)
    })

    model.rows.forEach((row) => {
      row.segments.forEach((seg) => {
        const key = `${row.agent}|${seg.key}`
        const rect = rootSel.select<SVGRectElement>(`[data-outcome-seg="${key}"]`)
        const prev = prevSegsRef.current.get(key)
        const next = { x: seg.xPx, width: seg.widthPx }
        if (prev && ms > 0 && !rect.empty()) {
          if (Math.abs(prev.x - next.x) > 0.2 || Math.abs(prev.width - next.width) > 0.2) {
            rect
              .interrupt()
              .attr("x", prev.x)
              .attr("width", prev.width)
              .transition()
              .duration(ms)
              .ease(d3.easeCubicOut)
              .attr("x", next.x)
              .attr("width", next.width)
          }
        }
        prevSegsRef.current.set(key, next)
      })
    })
  }, [model])

  const handleSegmentEnter = (
    seg: OutcomeSegmentModel,
    event: MouseEvent<SVGRectElement> | React.FocusEvent<SVGRectElement>,
  ) => {
    const { x, y } = getRelativePosition(event.currentTarget, rootRef.current)
    onHoverTooltip?.(seg.tooltipText, x, y)
  }

  const handleRowKeyDown = (agent: string, event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      event.stopPropagation()
      onSelect("agent", agent)
    }
  }

  const transitionMs = getTransitionMs(450)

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
        gap: "8px",
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-around",
          gap: "6px",
        }}
      >
        {model.rows.map((row) => (
          <div
            key={row.agent}
            className="story-interactive"
            role="button"
            tabIndex={0}
            aria-label={`Focar ${row.agent}: ${row.summaryLabel}`}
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
                width: "196px",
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
                <div style={{ fontSize: "16px", color: "#C9D1E2" }}>{formatInt(row.total)} PRs</div>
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
                height: "32px",
                opacity: row.dimmed ? 0.42 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              <svg
                data-outcome-svg={row.agent}
                viewBox={`0 0 ${BAR_VIEWBOX_WIDTH} ${BAR_VIEWBOX_HEIGHT}`}
                preserveAspectRatio="none"
                style={{ width: "100%", height: "32px", display: "block" }}
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id={CLOSED_PATTERN_ID}
                    patternUnits="userSpaceOnUse"
                    width={10}
                    height={10}
                    patternTransform="rotate(45)"
                  >
                    <rect className="hatch-bg" width={10} height={10} fill="#5F6A88" />
                    <rect className="hatch-fg" width={6} height={10} fill="#7C87A3" />
                  </pattern>
                </defs>
                {row.segments.map((seg) => {
                  const fill =
                    seg.key === "merged"
                      ? row.color
                      : seg.key === "closed"
                        ? `url(#${CLOSED_PATTERN_ID})`
                        : "transparent"
                  const stroke = seg.highlighted
                    ? HIGHLIGHT_COLOR
                    : seg.key === "open"
                      ? "#AEB8CE"
                      : "none"
                  const strokeWidth = seg.highlighted ? 3 : seg.key === "open" ? 2 : 0

                  return (
                    <rect
                      key={seg.key}
                      data-outcome-seg={`${row.agent}|${seg.key}`}
                      x={seg.xPx}
                      y={1}
                      width={seg.widthPx}
                      height={BAR_VIEWBOX_HEIGHT - 2}
                      rx={4}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      onMouseEnter={(e) => handleSegmentEnter(seg, e)}
                    />
                  )
                })}
              </svg>
            </div>

            <div
              style={{
                width: "290px",
                flex: "none",
                display: "flex",
                flexDirection: "column",
                lineHeight: 1.2,
                opacity: row.dimmed ? 0.72 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              <span style={{ fontSize: "18px", color: "#E8ECF4", whiteSpace: "nowrap" }}>
                {row.summaryLabel}
              </span>
              {row.secondaryNote && (
                <span style={{ fontSize: "18px", fontWeight: 700, color: HIGHLIGHT_COLOR }}>
                  {row.secondaryNote}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
        <span style={{ width: "196px", flex: "none" }} />
        <div
          style={{
            flex: 1,
            position: "relative",
            height: "24px",
            borderTop: "2px solid #58678A",
            fontFamily: "var(--font-mono)",
            fontSize: "16px",
            color: "#AEB8CE",
          }}
        >
          <span style={{ position: "absolute", left: 0, top: "2px" }}>0%</span>
          <span
            style={{ position: "absolute", left: "50%", top: "2px", transform: "translateX(-50%)" }}
          >
            50%
          </span>
          <span style={{ position: "absolute", right: 0, top: "2px" }}>100%</span>
        </div>
        <span style={{ width: "290px", flex: "none" }} />
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          fontSize: "16px",
          color: "#C9D1E2",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                width: "22px",
                height: "14px",
                borderRadius: "4px",
                background: "linear-gradient(90deg, #D97757 0 33%, #FFFFFF 33% 66%, #964BF0 66%)",
              }}
            />
            aceito · cor do agente
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                width: "22px",
                height: "14px",
                borderRadius: "4px",
                background: "repeating-linear-gradient(135deg, #7C87A3 0 6px, #5F6A88 6px 10px)",
              }}
            />
            descartado
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                width: "22px",
                height: "14px",
                borderRadius: "4px",
                boxShadow: "inset 0 0 0 2px #AEB8CE",
              }}
            />
            na fila
          </span>
        </div>
        <span style={{ color: "#AEB8CE" }}>{model.fixedScaleNotice}</span>
      </div>
    </div>
  )
}

export default OutcomesStoryChart

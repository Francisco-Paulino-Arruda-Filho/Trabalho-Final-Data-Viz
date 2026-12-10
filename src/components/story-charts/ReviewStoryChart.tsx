import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react"
import * as d3 from "d3"
import { AGENT_COLORS, AGENTS, HIGHLIGHT_COLOR, REVIEW_NAVY_COLORS } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { InsightDefinition, StoryChartProps } from "@/data/storyScript"
import { RobotAvatar } from "@/components/story-charts/RobotAvatar"
import {
  ensureDiagonalHatchPattern,
  formatDuration,
  formatInt,
  formatPercent,
  getTransitionMs,
} from "@/components/story-charts/d3Helpers"

export const REVIEW_AGENT_ORDER = [
  "Codex",
  "Jules",
  "Claude Code",
  "Cursor",
  "Devin",
  "Copilot",
] as const

const BAR_VIEWBOX_WIDTH = 500
const BAR_VIEWBOX_HEIGHT = 32
const CHANGES_PATTERN_ID = "review-human-changes-hatch"
const DUMBBELL_WIDTH = 88
const DUMBBELL_HEIGHT = 24

export type ReviewSegmentKey = "none" | "bot" | "human" | "changes"

export interface ReviewSegmentModel {
  key: ReviewSegmentKey
  label: string
  count: number
  pct: number
  xPx: number
  widthPx: number
  highlighted: boolean
  tooltipText: string
}

export interface ReviewRowModel {
  agent: string
  color: string
  total: number
  noHumanPct: number
  withHumanPct: number
  mergeWithoutReview: number
  mergeWithReview: number
  dumbbellX1: number
  dumbbellX2: number
  showDumbbell: boolean
  isFocused: boolean
  dimmed: boolean
  rightPrimary: string
  rightSecondary: string
  segments: ReviewSegmentModel[]
}

export interface ReviewStatesCalloutModel {
  header: string
  rows: Array<{
    label: string
    value: string
    widthPct: number
    color: string
  }>
}

export interface ReviewModel {
  rows: ReviewRowModel[]
  hasFocusedFilter: boolean
  anyDumbbell: boolean
  statesCallout: ReviewStatesCalloutModel | null
  stampText: string | null
  fixedScaleNotice: string
}

function buildStatesCallout(data: AggregatedData): ReviewStatesCalloutModel {
  const botTotals = [0, 0, 0, 0]
  const userTotals = [0, 0, 0, 0]

  for (const agent of AGENTS) {
    const bot = data.reviewStates[`${agent}|Bot`] ?? [0, 0, 0, 0]
    const user = data.reviewStates[`${agent}|User`] ?? [0, 0, 0, 0]
    for (let j = 0; j < 4; j += 1) {
      botTotals[j] += bot[j]
      userTotals[j] += user[j]
    }
  }

  const botSum = Math.max(
    1,
    botTotals.reduce((acc, v) => acc + v, 0),
  )
  const userSum = Math.max(
    1,
    userTotals.reduce((acc, v) => acc + v, 0),
  )
  const allSum =
    botTotals.reduce((acc, v) => acc + v, 0) + userTotals.reduce((acc, v) => acc + v, 0)

  const row = (label: string, count: number, denom: number, color: string) => {
    const pct = (count / denom) * 100
    return {
      label,
      value: formatPercent(pct, 1),
      widthPct: pct,
      color,
    }
  }

  return {
    header: `Estado das revisões · curado (${formatInt(allSum)})`,
    rows: [
      row("bots: só comentam", botTotals[1], botSum, REVIEW_NAVY_COLORS[1]),
      row("bots: aprovam", botTotals[0], botSum, REVIEW_NAVY_COLORS[1]),
      row("humanos: comentam", userTotals[1], userSum, REVIEW_NAVY_COLORS[2]),
      row("humanos: aprovam", userTotals[0], userSum, REVIEW_NAVY_COLORS[2]),
      row("humanos: pedem mudanças", userTotals[2], userSum, REVIEW_NAVY_COLORS[2]),
    ],
  }
}

export function buildReviewModel(data: AggregatedData, insight: InsightDefinition): ReviewModel {
  const focusedAgents = insight.filters.agents
  const hasFocusedFilter = focusedAgents.length > 0
  const highlightList = Array.isArray(insight.highlight) ? insight.highlight : []
  const highlightSet = new Set(highlightList)
  const xScale = d3.scaleLinear().domain([0, 100]).range([0, BAR_VIEWBOX_WIDTH]).clamp(true)
  const dumbbellScale = d3
    .scaleLinear()
    .domain([0, 100])
    .range([8, DUMBBELL_WIDTH - 8])
    .clamp(true)

  const isRevCallout = insight.calloutId === "rev"
  const isMergeOverlay = Boolean(insight.showMergeOverlay)

  const rows: ReviewRowModel[] = REVIEW_AGENT_ORDER.map((agent) => {
    const counts = data.reviewTypes[agent] ?? { none: 0, botOnly: 0, human: 0, humanChanges: 0 }
    const total = counts.none + counts.botOnly + counts.human + counts.humanChanges
    const rel = data.reviewReliability[agent] ?? {
      mergeWithoutReview: 0,
      mergeWithReview: 0,
      pctWithHumanReview: 0,
    }
    const medianHours = data.mergeTimesSummary[agent]?.median ?? 0

    const isFocused = !hasFocusedFilter || focusedAgents.includes(agent)
    const dimmed = hasFocusedFilter && !isFocused
    const focusMatch = hasFocusedFilter && focusedAgents.includes(agent)

    const pctNone = total > 0 ? (counts.none / total) * 100 : 0
    const pctBot = total > 0 ? (counts.botOnly / total) * 100 : 0
    const pctHuman = total > 0 ? (counts.human / total) * 100 : 0
    const pctChanges = total > 0 ? (counts.humanChanges / total) * 100 : 0
    const noHumanPct = pctNone + pctBot
    const withHumanPct = pctHuman + pctChanges

    const wNone = xScale(pctNone)
    const wBot = xScale(pctBot)
    const wHuman = xScale(pctHuman)
    const wChanges = Math.max(0, BAR_VIEWBOX_WIDTH - wNone - wBot - wHuman)
    const gap = 2

    const relNote = `merge sem revisão humana: ${formatPercent(rel.mergeWithoutReview, 1)} → com: ${formatPercent(rel.mergeWithReview, 1)} (associação, não causa)`

    const segDefs: Array<{
      key: ReviewSegmentKey
      label: string
      count: number
      pct: number
      x: number
      w: number
    }> = [
      { key: "none", label: "nenhuma revisão", count: counts.none, pct: pctNone, x: 0, w: wNone },
      { key: "bot", label: "só bots", count: counts.botOnly, pct: pctBot, x: wNone, w: wBot },
      {
        key: "human",
        label: "revisão humana",
        count: counts.human,
        pct: pctHuman,
        x: wNone + wBot,
        w: wHuman,
      },
      {
        key: "changes",
        label: "humana pedindo mudanças",
        count: counts.humanChanges,
        pct: pctChanges,
        x: wNone + wBot + wHuman,
        w: wChanges,
      },
    ]

    const segments: ReviewSegmentModel[] = segDefs.map((s, idx) => ({
      key: s.key,
      label: s.label,
      count: s.count,
      pct: s.pct,
      xPx: s.x + (idx > 0 ? gap / 2 : 0),
      widthPx: Math.max(0, s.w - (idx > 0 && idx < 3 ? gap : gap / 2)),
      highlighted: focusMatch && highlightSet.has(s.key),
      tooltipText: `${agent} · ${s.label}: ${formatPercent(s.pct, 1)}\n${formatInt(s.count)} de ${formatInt(total)} PRs (curado)\n${relNote}\nclique: focar ${agent}`,
    }))

    const showDumbbell = (isRevCallout && focusMatch) || (isMergeOverlay && focusMatch)
    let rightPrimary = `${formatPercent(noHumanPct, 0)} sem humano · ${formatPercent(withHumanPct, 0)} com`
    let rightSecondary = ""

    if (isRevCallout && focusMatch) {
      rightPrimary = `merge ${formatPercent(rel.mergeWithoutReview, 0)} → ${formatPercent(rel.mergeWithReview, 0)}`
    } else if (isMergeOverlay && focusMatch) {
      rightPrimary = `${formatPercent(noHumanPct, 0)} sem humano`
      rightSecondary = `merge ${formatPercent(rel.mergeWithoutReview, 0)} → ${formatPercent(rel.mergeWithReview, 0)}`
    } else if (insight.showMedianLabels) {
      rightPrimary = `${formatPercent(noHumanPct, 0)} sem humano · ${formatDuration(medianHours)}`
    }

    return {
      agent,
      color: AGENT_COLORS[agent] ?? "#C9D1E2",
      total,
      noHumanPct,
      withHumanPct,
      mergeWithoutReview: rel.mergeWithoutReview,
      mergeWithReview: rel.mergeWithReview,
      dumbbellX1: dumbbellScale(rel.mergeWithoutReview),
      dumbbellX2: dumbbellScale(rel.mergeWithReview),
      showDumbbell,
      isFocused,
      dimmed,
      rightPrimary,
      rightSecondary,
      segments,
    }
  })

  const firstFocused = focusedAgents.length > 0 ? focusedAgents[0] : "Codex"
  const stampPct = data.reviewReliability[firstFocused]?.pctWithHumanReview ?? 11.0

  return {
    rows,
    hasFocusedFilter,
    anyDumbbell: rows.some((r) => r.showDumbbell),
    statesCallout: insight.calloutId === "estados" ? buildStatesCallout(data) : null,
    stampText: insight.showStamp ? `${formatPercent(stampPct, 0)} com revisão humana` : null,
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
 * Scene 10 (Revisão): 100% stacked review composition bars with RobotAvatar, P8 states callout, and REL merge overlay.
 */
export function ReviewStoryChart({ insight, data, onSelect, onHoverTooltip }: StoryChartProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const prevSegsRef = useRef<Map<string, { x: number; width: number }>>(new Map())
  const model = useMemo(() => buildReviewModel(data, insight), [data, insight])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ms = getTransitionMs(450)
    const rootSel = d3.select(root)

    rootSel.selectAll<SVGSVGElement, unknown>("svg[data-review-svg]").each(function () {
      ensureDiagonalHatchPattern(
        d3.select(this),
        CHANGES_PATTERN_ID,
        REVIEW_NAVY_COLORS[2],
        REVIEW_NAVY_COLORS[3],
        6,
        4,
      )
    })

    model.rows.forEach((row) => {
      row.segments.forEach((seg) => {
        const key = `${row.agent}|${seg.key}`
        const rect = rootSel.select<SVGRectElement>(`[data-review-seg="${key}"]`)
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
    seg: ReviewSegmentModel,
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
            aria-label={`Focar ${row.agent}: ${row.rightPrimary}`}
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
                opacity: row.dimmed ? 0.45 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              <svg
                data-review-svg={row.agent}
                viewBox={`0 0 ${BAR_VIEWBOX_WIDTH} ${BAR_VIEWBOX_HEIGHT}`}
                preserveAspectRatio="none"
                style={{ width: "100%", height: "32px", display: "block" }}
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id={CHANGES_PATTERN_ID}
                    patternUnits="userSpaceOnUse"
                    width={10}
                    height={10}
                    patternTransform="rotate(45)"
                  >
                    <rect
                      className="hatch-bg"
                      width={10}
                      height={10}
                      fill={REVIEW_NAVY_COLORS[3]}
                    />
                    <rect className="hatch-fg" width={6} height={10} fill={REVIEW_NAVY_COLORS[2]} />
                  </pattern>
                </defs>
                {row.segments.map((seg) => {
                  const fill =
                    seg.key === "none"
                      ? REVIEW_NAVY_COLORS[0]
                      : seg.key === "bot"
                        ? REVIEW_NAVY_COLORS[1]
                        : seg.key === "human"
                          ? REVIEW_NAVY_COLORS[2]
                          : `url(#${CHANGES_PATTERN_ID})`
                  const stroke = seg.highlighted
                    ? HIGHLIGHT_COLOR
                    : seg.key === "none"
                      ? "#8F9BBD"
                      : "none"
                  const strokeWidth = seg.highlighted ? 3 : seg.key === "none" ? 2 : 0

                  return (
                    <rect
                      key={seg.key}
                      data-review-seg={`${row.agent}|${seg.key}`}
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
                width: "310px",
                flex: "none",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                opacity: row.dimmed ? 0.72 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              {row.showDumbbell && (
                <svg
                  width={DUMBBELL_WIDTH}
                  height={DUMBBELL_HEIGHT}
                  viewBox={`0 0 ${DUMBBELL_WIDTH} ${DUMBBELL_HEIGHT}`}
                  aria-hidden="true"
                  style={{ flex: "none" }}
                >
                  <line
                    x1={0}
                    x2={DUMBBELL_WIDTH}
                    y1={DUMBBELL_HEIGHT / 2}
                    y2={DUMBBELL_HEIGHT / 2}
                    stroke="#58678A"
                    strokeWidth={2}
                  />
                  <line
                    x1={Math.min(row.dumbbellX1, row.dumbbellX2)}
                    x2={Math.max(row.dumbbellX1, row.dumbbellX2)}
                    y1={DUMBBELL_HEIGHT / 2}
                    y2={DUMBBELL_HEIGHT / 2}
                    stroke={HIGHLIGHT_COLOR}
                    strokeWidth={4}
                  />
                  <circle cx={row.dumbbellX1} cy={DUMBBELL_HEIGHT / 2} r={6} fill="#7C87A3" />
                  <circle
                    cx={row.dumbbellX2}
                    cy={DUMBBELL_HEIGHT / 2}
                    r={6}
                    fill={HIGHLIGHT_COLOR}
                  />
                </svg>
              )}
              <div
                style={{ display: "flex", flexDirection: "column", lineHeight: 1.2, minWidth: 0 }}
              >
                <span
                  style={{
                    fontSize: "18px",
                    fontWeight: row.showDumbbell && !row.rightSecondary ? 700 : 400,
                    color: "#E8ECF4",
                    whiteSpace: "nowrap",
                  }}
                >
                  {row.rightPrimary}
                </span>
                {row.rightSecondary && (
                  <span style={{ fontSize: "18px", fontWeight: 700, color: HIGHLIGHT_COLOR }}>
                    {row.rightSecondary}
                  </span>
                )}
              </div>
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
        <span style={{ width: "310px", flex: "none" }} />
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
                background: REVIEW_NAVY_COLORS[0],
                boxShadow: "inset 0 0 0 1px #8F9BBD",
              }}
            />
            nenhuma
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                width: "22px",
                height: "14px",
                borderRadius: "4px",
                background: REVIEW_NAVY_COLORS[1],
              }}
            />
            só bots
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                width: "22px",
                height: "14px",
                borderRadius: "4px",
                background: REVIEW_NAVY_COLORS[2],
              }}
            />
            humana
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                width: "22px",
                height: "14px",
                borderRadius: "4px",
                background: `repeating-linear-gradient(135deg, ${REVIEW_NAVY_COLORS[2]} 0 6px, ${REVIEW_NAVY_COLORS[3]} 6px 10px)`,
              }}
            />
            pedindo mudanças
          </span>
          {model.anyDumbbell && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                color: HIGHLIGHT_COLOR,
              }}
            >
              merge sem → com revisão (associação, não causa)
            </span>
          )}
        </div>
        <span style={{ color: "#AEB8CE" }}>{model.fixedScaleNotice}</span>
      </div>

      {model.statesCallout && (
        <aside
          aria-label="Quadro de estados das revisões"
          style={{
            position: "absolute",
            right: "12px",
            top: "8px",
            width: "min(420px, 52%)",
            boxSizing: "border-box",
            padding: "12px 16px",
            borderRadius: "16px",
            background: "#11182B",
            boxShadow: `0 0 0 2px ${HIGHLIGHT_COLOR}`,
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            pointerEvents: "none",
          }}
        >
          <div style={{ fontSize: "16px", fontWeight: 600, color: "#E8ECF4" }}>
            {model.statesCallout.header}
          </div>
          {model.statesCallout.rows.map((item) => (
            <div key={item.label} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "10px",
                  fontSize: "16px",
                  color: "#E8ECF4",
                }}
              >
                <span>{item.label}</span>
                <strong style={{ whiteSpace: "nowrap", fontSize: "16px", color: "#E8ECF4" }}>
                  {item.value}
                </strong>
              </div>
              <div style={{ height: "8px", borderRadius: "4px", background: "#36425F" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, Math.max(0.5, item.widthPct))}%`,
                    borderRadius: "4px",
                    background: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </aside>
      )}

      {model.stampText && (
        <div
          style={{
            position: "absolute",
            right: "16px",
            top: "12px",
            padding: "6px 14px",
            borderRadius: "10px",
            border: `2px solid ${HIGHLIGHT_COLOR}`,
            background: "#11182B",
            color: HIGHLIGHT_COLOR,
            fontFamily: "var(--font-mono)",
            fontSize: "16px",
            fontWeight: 700,
            pointerEvents: "none",
          }}
        >
          {model.stampText}
        </div>
      )}
    </div>
  )
}

export default ReviewStoryChart

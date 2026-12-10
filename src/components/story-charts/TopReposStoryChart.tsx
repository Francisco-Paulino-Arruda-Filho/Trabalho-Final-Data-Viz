import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react"
import * as d3 from "d3"
import { AGENT_COLORS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { InsightDefinition, ScaleMode, StoryChartProps } from "@/data/storyScript"
import {
  formatDecimal,
  formatInt,
  formatPercent,
  formatStars,
  getTransitionMs,
  niceStep,
} from "@/components/story-charts/d3Helpers"

const BAR_VIEWBOX_WIDTH = 440
const BAR_VIEWBOX_HEIGHT = 24
const CURATED_TOTAL_PRS_FALLBACK = 361296

export interface TopRepoRowModel {
  fullName: string
  stars: number
  starsLabel: string
  totalPrs: number
  dominantAgent: string
  dominantShare: number
  dominantColor: string
  excluded: boolean
  visible: boolean
  highlighted: boolean
  dimmed: boolean
  dominantWidthPx: number
  otherWidthPx: number
  otherStartPx: number
  rightLabel: string
  tooltipText: string
}

export interface TopReposCalloutRow {
  label: string
  value: string
  widthPct: number
  color: string
  isHeader?: boolean
}

export interface TopReposCalloutModel {
  id: "top10" | "pareto"
  rows: TopReposCalloutRow[]
}

export interface TopReposModel {
  rows: TopRepoRowModel[]
  visibleRows: TopRepoRowModel[]
  visibleCount: number
  axisMax: number
  ticks: Array<{ value: number; pct: number; label: string }>
  isAdjustedAfterExclusion: boolean
  callout: TopReposCalloutModel | null
}

function buildCallout(
  data: AggregatedData,
  insight: InsightDefinition,
): TopReposCalloutModel | null {
  if (insight.calloutId === "top10") {
    const totalRepos = data.raw?.meta?.total_repositories ?? 25402
    const totalPrs = data.raw?.meta?.total_prs ?? CURATED_TOTAL_PRS_FALLBACK
    const top10Prs = data.topCuratedRepos.slice(0, 10).reduce((sum, r) => sum + r.totalPrs, 0)
    const repoPct = totalRepos > 0 ? (10 / totalRepos) * 100 : 0.04
    const prPct = totalPrs > 0 ? (top10Prs / totalPrs) * 100 : 12.0
    return {
      id: "top10",
      rows: [
        {
          label: `Curado: ${formatInt(totalRepos)} repositórios · ${formatInt(totalPrs)} PRs`,
          value: "",
          widthPct: 0,
          color: "transparent",
          isHeader: true,
        },
        {
          label: "10 maiores = % dos repositórios",
          value: formatPercent(repoPct, 2),
          widthPct: repoPct,
          color: "#C9D1E2",
        },
        {
          label: `10 maiores = % dos PRs (${formatInt(top10Prs)})`,
          value: formatPercent(prPct, 1),
          widthPct: prPct,
          color: HIGHLIGHT_COLOR,
        },
      ],
    }
  }

  if (insight.calloutId === "pareto") {
    const ck = data.paretoCheckpoints.Todos
    const gini = data.giniByScope.Todos ?? 0.7732
    const top1 = ck?.top1Pct ?? 35.92
    const top10 = ck?.top10Pct ?? 72.28
    const top20 = ck?.top20Pct ?? 82.66
    const reposCount = ck?.repos ?? 957209
    return {
      id: "pareto",
      rows: [
        {
          label: `Universo (${Math.round(reposCount / 1000)} mil repos): % dos PRs · Gini ${formatDecimal(gini, 2)}`,
          value: "",
          widthPct: 0,
          color: "transparent",
          isHeader: true,
        },
        {
          label: "1% dos repositórios",
          value: formatPercent(top1, 1),
          widthPct: top1,
          color: HIGHLIGHT_COLOR,
        },
        {
          label: "10% dos repositórios",
          value: formatPercent(top10, 1),
          widthPct: top10,
          color: "#C9D1E2",
        },
        {
          label: "20% dos repositórios",
          value: formatPercent(top20, 1),
          widthPct: top20,
          color: "#C9D1E2",
        },
      ],
    }
  }

  return null
}

export function buildTopReposModel(
  data: AggregatedData,
  insight: InsightDefinition,
  scaleMode: ScaleMode,
): TopReposModel {
  const excludedSet = new Set(insight.filters.excludeRepos ?? [])
  const highlightList = Array.isArray(insight.highlight) ? insight.highlight : []
  const highlightSet = new Set(highlightList)
  const curatedTotal = data.raw?.meta?.total_prs ?? CURATED_TOTAL_PRS_FALLBACK

  const visiblePool = data.topCuratedRepos.filter((r) => !excludedSet.has(r.fullName)).slice(0, 10)
  const visibleNames = new Set(visiblePool.map((r) => r.fullName))

  const maxVisiblePrs = visiblePool[0]?.totalPrs ?? 1
  const maxGlobalPrs = data.topCuratedRepos[0]?.totalPrs ?? maxVisiblePrs
  const rawMax = scaleMode === "fixed" ? maxGlobalPrs : maxVisiblePrs
  const step = niceStep(rawMax)
  const axisMax = Math.max(step, Math.ceil(rawMax / step) * step)

  const xScale = d3.scaleLinear().domain([0, axisMax]).range([0, BAR_VIEWBOX_WIDTH]).clamp(true)

  const rows: TopRepoRowModel[] = data.topCuratedRepos.map((repo) => {
    const excluded = excludedSet.has(repo.fullName)
    const visible = visibleNames.has(repo.fullName)
    const highlighted = highlightSet.has(repo.fullName)
    const dimmed = visible && highlightSet.size > 0 && !highlighted
    const dominantPrs = (repo.totalPrs * repo.dominantShare) / 100
    const totalW = xScale(repo.totalPrs)
    const domW = xScale(dominantPrs)
    const gap = domW > 0 && totalW - domW > 2 ? 2 : 0
    const otherW = Math.max(0, totalW - domW - gap)
    const shareOfCurated = curatedTotal > 0 ? (repo.totalPrs / curatedTotal) * 100 : 0

    return {
      fullName: repo.fullName,
      stars: repo.stars,
      starsLabel: formatStars(repo.stars),
      totalPrs: repo.totalPrs,
      dominantAgent: repo.dominantAgent,
      dominantShare: repo.dominantShare,
      dominantColor: AGENT_COLORS[repo.dominantAgent] ?? "#C9D1E2",
      excluded,
      visible,
      highlighted,
      dimmed,
      dominantWidthPx: domW,
      otherWidthPx: otherW,
      otherStartPx: domW + gap,
      rightLabel: `${formatInt(repo.totalPrs)} · ${repo.dominantAgent} ${formatDecimal(repo.dominantShare, 0)}%`,
      tooltipText: `${repo.fullName} · ${formatStars(repo.stars)}\n${formatInt(repo.totalPrs)} PRs no curado · ${repo.dominantAgent} ${formatDecimal(repo.dominantShare, 1)}%\n(${formatPercent(shareOfCurated, 2)} dos ${formatInt(curatedTotal)} PRs do curado)\nclique: destacar`,
    }
  })

  const ticks: TopReposModel["ticks"] = []
  for (let v = 0; v <= axisMax + 1e-9; v += step) {
    ticks.push({
      value: v,
      pct: (v / axisMax) * 100,
      label: formatInt(v),
    })
  }

  return {
    rows,
    visibleRows: rows.filter((r) => r.visible),
    visibleCount: visiblePool.length,
    axisMax,
    ticks,
    isAdjustedAfterExclusion: excludedSet.size > 0 && scaleMode !== "fixed",
    callout: buildCallout(data, insight),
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
 * Scene 6 (Repositórios): Top curated repositories with animated mochi exclusion and Pareto callout.
 */
export function TopReposStoryChart({
  insight,
  scaleMode,
  data,
  onSelect,
  onHoverTooltip,
}: StoryChartProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const prevBarsRef = useRef<Map<string, { domW: number; otherX: number; otherW: number }>>(
    new Map(),
  )

  const model = useMemo(
    () => buildTopReposModel(data, insight, scaleMode),
    [data, insight, scaleMode],
  )

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ms = getTransitionMs(450)
    const selection = d3.select(root)

    model.rows.forEach((row) => {
      const domEl = selection.select<SVGRectElement>(`[data-dom-bar="${row.fullName}"]`)
      const otherEl = selection.select<SVGRectElement>(`[data-other-bar="${row.fullName}"]`)
      const prev = prevBarsRef.current.get(row.fullName)
      const next = {
        domW: row.dominantWidthPx,
        otherX: row.otherStartPx,
        otherW: row.otherWidthPx,
      }

      if (prev && ms > 0) {
        if (!domEl.empty() && Math.abs(prev.domW - next.domW) > 0.2) {
          domEl
            .interrupt()
            .attr("width", prev.domW)
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr("width", next.domW)
        }
        if (
          !otherEl.empty() &&
          (Math.abs(prev.otherX - next.otherX) > 0.2 || Math.abs(prev.otherW - next.otherW) > 0.2)
        ) {
          otherEl
            .interrupt()
            .attr("x", prev.otherX)
            .attr("width", prev.otherW)
            .transition()
            .duration(ms)
            .ease(d3.easeCubicOut)
            .attr("x", next.otherX)
            .attr("width", next.otherW)
        }
      }
      prevBarsRef.current.set(row.fullName, next)
    })
  }, [model])

  const handleEnter = (
    row: TopRepoRowModel,
    event: MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
  ) => {
    if (!row.visible) return
    const { x, y } = getRelativePosition(event.currentTarget, rootRef.current)
    onHoverTooltip?.(row.tooltipText, x, y)
  }

  const handleKeyDown = (fullName: string, event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      event.stopPropagation()
      onSelect("repo", fullName)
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
        justifyContent: "center",
        gap: "4px",
      }}
    >
      {model.isAdjustedAfterExclusion && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginBottom: "2px",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 10px",
              borderRadius: "8px",
              background: HIGHLIGHT_COLOR,
              color: NAVY_BG,
              fontFamily: "var(--font-mono)",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            escala ajustada
          </span>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column" }}>
        {model.rows.map((row) => (
          <div
            key={row.fullName}
            className={row.visible ? "story-interactive" : undefined}
            role={row.visible ? "button" : undefined}
            tabIndex={row.visible ? 0 : -1}
            aria-hidden={row.visible ? undefined : true}
            aria-label={`${row.fullName}, ${formatInt(row.totalPrs)} PRs, ${row.dominantAgent} ${formatDecimal(row.dominantShare, 0)}%`}
            onMouseEnter={(e) => handleEnter(row, e)}
            onFocus={(e) => handleEnter(row, e)}
            onClick={() => {
              if (row.visible) onSelect("repo", row.fullName)
            }}
            onKeyDown={(e) => {
              if (row.visible) handleKeyDown(row.fullName, e)
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              height: row.visible ? "34px" : "0px",
              opacity: row.visible ? (row.dimmed ? 0.72 : 1) : 0,
              overflow: "hidden",
              borderRadius: "6px",
              pointerEvents: row.visible ? "auto" : "none",
              transition: `height ${transitionMs}ms var(--ease-standard), opacity ${transitionMs}ms ease`,
            }}
          >
            <div
              style={{
                width: "280px",
                flex: "none",
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                fontSize: "16px",
                whiteSpace: "nowrap",
              }}
            >
              <span
                style={{
                  fontWeight: row.highlighted ? 700 : 500,
                  color: "#FFFFFF",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  textDecoration: row.excluded ? "line-through" : "none",
                }}
              >
                {row.fullName}
              </span>
              <span style={{ color: "#AEB8CE" }}>{row.starsLabel}</span>
            </div>

            <div
              style={{
                flex: 1,
                minWidth: 0,
                height: "24px",
                opacity: row.dimmed ? 0.4 : 1,
                transition: `opacity ${transitionMs}ms ease`,
              }}
            >
              <svg
                viewBox={`0 0 ${BAR_VIEWBOX_WIDTH} ${BAR_VIEWBOX_HEIGHT}`}
                preserveAspectRatio="none"
                style={{ width: "100%", height: "24px", display: "block" }}
                aria-hidden="true"
              >
                <rect
                  data-dom-bar={row.fullName}
                  x={0}
                  y={1}
                  width={row.dominantWidthPx}
                  height={22}
                  rx={4}
                  fill={row.dominantColor}
                  stroke={row.highlighted ? HIGHLIGHT_COLOR : "none"}
                  strokeWidth={row.highlighted ? 3 : 0}
                />
                {row.otherWidthPx > 0.5 && (
                  <rect
                    data-other-bar={row.fullName}
                    x={row.otherStartPx}
                    y={2}
                    width={row.otherWidthPx}
                    height={20}
                    rx={4}
                    fill="transparent"
                    stroke="#7C87A3"
                    strokeWidth={2}
                  />
                )}
              </svg>
            </div>

            <div
              style={{
                width: "230px",
                flex: "none",
                fontSize: "16px",
                color: "#E8ECF4",
                whiteSpace: "nowrap",
                fontWeight: row.highlighted ? 700 : 400,
              }}
            >
              {row.rightLabel}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "6px" }}>
        <span style={{ width: "280px", flex: "none" }} />
        <div
          style={{
            flex: 1,
            position: "relative",
            height: "26px",
            borderTop: "2px solid #58678A",
          }}
        >
          {model.ticks.map((tick, idx) => (
            <span
              key={tick.value}
              style={{
                position: "absolute",
                left: `${tick.pct}%`,
                top: "4px",
                transform:
                  idx === 0
                    ? "translateX(0)"
                    : idx === model.ticks.length - 1
                      ? "translateX(-100%)"
                      : "translateX(-50%)",
                fontFamily: "var(--font-mono)",
                fontSize: "16px",
                color: "#AEB8CE",
                whiteSpace: "nowrap",
              }}
            >
              {tick.label}
            </span>
          ))}
        </div>
        <span style={{ width: "230px", flex: "none", fontSize: "16px", color: "#AEB8CE" }}>
          PRs no curado
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          paddingTop: "4px",
          fontSize: "16px",
          color: "#C9D1E2",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "22px",
              height: "14px",
              borderRadius: "4px",
              boxShadow: "inset 0 0 0 2px #7C87A3",
            }}
          />
          demais agentes no repositório
        </span>
      </div>

      {model.callout && (
        <aside
          aria-label="Quadro de concentração dos repositórios"
          style={{
            position: "absolute",
            right: "16px",
            bottom: "48px",
            width: "min(450px, 56%)",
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
          {model.callout.rows.map((item) => (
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
                {item.value && (
                  <strong style={{ whiteSpace: "nowrap", fontSize: "16px", color: "#E8ECF4" }}>
                    {item.value}
                  </strong>
                )}
              </div>
              {!item.isHeader && (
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
              )}
            </div>
          ))}
        </aside>
      )}
    </div>
  )
}

export default TopReposStoryChart

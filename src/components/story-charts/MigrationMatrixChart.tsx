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
  InsightDefinition,
  MigrationHighlight,
  ScaleMode,
  StoryChartProps,
} from "@/data/storyScript"
import { AGENT_COLORS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import {
  formatInt,
  formatPercent,
  getTransitionMs,
  heatBucket,
  heatColor,
  useChartSize,
} from "@/components/story-charts/d3Helpers"

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

const BOT_BREAKDOWN_ORDER = ["Codex", "Claude Code", "Cursor", "Copilot", "Jules", "Devin"] as const

export interface MigrationCellModel {
  fromAgent: string
  toAgent: string
  rowIdx: number
  colIdx: number
  x: number
  y: number
  width: number
  height: number
  users: number
  pctOfFrom: number
  pctText: string
  usersText: string
  colorBucket: number
  bgColor: string
  fgColor: string
  isHighlighted: boolean
  opacity: number
  tooltipText: string
}

export interface MigrationRowModel {
  agent: string
  color: string
  totalUsers: number
  totalText: string
  y: number
  height: number
  opacity: number
  cells: MigrationCellModel[]
}

export interface BotAuditRowModel {
  agent: string
  color: string
  humanUsers: number
  pctHumanPrs: number
  pctText: string
  barWidthPct: number
}

export interface MigrationMatrixModel {
  width: number
  height: number
  matrixLeft: number
  matrixTop: number
  agents: string[]
  colCenters: number[]
  colWidth: number
  rows: MigrationRowModel[]
  isLinear: boolean
  showBotCallout: boolean
  botRows: BotAuditRowModel[]
  warningPillText: string
  footerNote: string
}

/**
 * Computes the pure D3 layout model for Scene 4 (Migracao) 4x4 developer transition matrix.
 */
export function buildMigrationMatrixModel(
  insight: InsightDefinition,
  scaleMode: ScaleMode,
  data: AggregatedData,
  width: number,
  height: number,
): MigrationMatrixModel {
  const safeW = Math.max(580, width)
  const safeH = Math.max(360, height)
  const matrixLeft = 216
  const matrixRight = safeW - 18
  const matrixTop = 76
  const matrixBottom = safeH - 54

  const { agents, transitions, loyalty, botAudit } = data.migration
  const hl: MigrationHighlight =
    !Array.isArray(insight.highlight) && "row" in insight.highlight
      ? insight.highlight
      : !Array.isArray(insight.highlight) && "bot" in insight.highlight
        ? insight.highlight
        : {}

  const isLinear = scaleMode === "linear"
  const showBotCallout = insight.calloutId === "bot" || Boolean(hl.bot)

  const xScale = d3
    .scaleBand<string>()
    .domain(agents)
    .range([matrixLeft, matrixRight])
    .paddingInner(0.08)
    .paddingOuter(0.02)

  const yScale = d3
    .scaleBand<string>()
    .domain(agents)
    .range([matrixTop, matrixBottom])
    .paddingInner(0.1)
    .paddingOuter(0.02)

  const rowTotals = transitions.map((row) => row.reduce((sum, cell) => sum + cell.users, 0))

  const rows: MigrationRowModel[] = agents.map((fromAgent, i) => {
    const rowY = yScale(fromAgent) ?? matrixTop
    const rowH = yScale.bandwidth()
    const rowOpacity = hl.row && hl.row !== fromAgent && !hl.col ? 0.45 : 1

    const cells: MigrationCellModel[] = agents.map((toAgent, j) => {
      const cell = transitions[i]?.[j] ?? { users: 0, pctOfFrom: 0 }
      const colX = xScale(toAgent) ?? matrixLeft
      const colW = xScale.bandwidth()

      const isHighlighted =
        !hl.bot &&
        ((hl.row === fromAgent && hl.col === toAgent) ||
          (!hl.row && hl.col === toAgent) ||
          (hl.row === fromAgent && !hl.col))

      const colorBucket = isLinear
        ? cell.pctOfFrom <= 0
          ? -1
          : Math.min(4, Math.floor((cell.pctOfFrom / 100) * 5))
        : heatBucket(cell.pctOfFrom, 100)

      const bgColor = colorBucket < 0 ? "#2E3A5C" : heatColor(colorBucket)
      const fgColor = colorBucket >= 3 ? NAVY_BG : "#FFFFFF"
      const cellOpacity = hl.bot ? 0.3 : (hl.row || hl.col) && !isHighlighted ? 0.4 : 1

      const tooltipText =
        `usou ${fromAgent} em 2025 → ${toAgent} em 2026\n` +
        `${formatInt(cell.users)} devs = ${formatPercent(cell.pctOfFrom, 2)} dos ${formatInt(rowTotals[i])} devs de ${fromAgent} em 2025`

      return {
        fromAgent,
        toAgent,
        rowIdx: i,
        colIdx: j,
        x: colX,
        y: rowY,
        width: colW,
        height: rowH,
        users: cell.users,
        pctOfFrom: cell.pctOfFrom,
        pctText: formatPercent(cell.pctOfFrom, 1),
        usersText: `${formatInt(cell.users)} devs`,
        colorBucket,
        bgColor,
        fgColor,
        isHighlighted,
        opacity: cellOpacity,
        tooltipText,
      }
    })

    return {
      agent: fromAgent,
      color: AGENT_COLORS[fromAgent],
      totalUsers: rowTotals[i],
      totalText: `${formatInt(rowTotals[i])} devs`,
      y: rowY,
      height: rowH,
      opacity: rowOpacity,
      cells,
    }
  })

  const botRows: BotAuditRowModel[] = BOT_BREAKDOWN_ORDER.map((agent) => {
    const entry = botAudit[agent] ?? {
      totalPrs: 0,
      botPrs: 0,
      humanPrs: 0,
      humanUsers: 0,
      pctHumanPrs: 0,
    }
    return {
      agent,
      color: AGENT_COLORS[agent],
      humanUsers: entry.humanUsers,
      pctHumanPrs: entry.pctHumanPrs,
      pctText: formatPercent(entry.pctHumanPrs, entry.pctHumanPrs < 1 ? 2 : 1),
      barWidthPct: Math.max(0, Math.min(100, entry.pctHumanPrs)),
    }
  })

  const l0 = loyalty[0] ?? { pct: 0, users: 0 }
  const l1 = loyalty[1] ?? { pct: 0, users: 0 }
  const l2 = loyalty[2] ?? { pct: 0, users: 0 }
  const loyaltyTotal = l0.users + l1.users + l2.users

  const footerNote = `devs humanos: 1 agente ${formatPercent(l0.pct, 1)} · 2 agentes ${formatPercent(l1.pct, 1)} · 3+ ${formatPercent(l2.pct, 1)} (de ${formatInt(loyaltyTotal)})`

  return {
    width: safeW,
    height: safeH,
    matrixLeft,
    matrixTop,
    agents,
    colCenters: agents.map((a) => (xScale(a) ?? matrixLeft) + xScale.bandwidth() / 2),
    colWidth: xScale.bandwidth(),
    rows,
    isLinear,
    showBotCallout,
    botRows,
    warningPillText: "Devin e Jules usam só contas bot · fora da matriz",
    footerNote,
  }
}

export function getBreakdownScrollTop(top: number, bottom: number, viewportHeight: number): number {
  return Math.max(0, Math.min(top, bottom - viewportHeight))
}

export function MigrationMatrixChart({
  insight,
  scaleMode,
  data,
  onSelect,
  onHoverTooltip,
}: StoryChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const breakdownRef = useRef<HTMLElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const size = useChartSize(containerRef, { width: 820, height: 420 })

  const model = useMemo(
    () => buildMigrationMatrixModel(insight, scaleMode, data, size.width, size.height),
    [insight, scaleMode, data, size.width, size.height],
  )

  const prevCellsRef = useRef<Map<string, { fill: string; opacity: number }> | null>(null)

  useIsomorphicLayoutEffect(() => {
    const scroll = scrollRef.current
    const breakdown = breakdownRef.current
    if (!scroll) return
    if (!model.showBotCallout || !breakdown) {
      scroll.scrollTo({ top: 0 })
      return
    }

    const top = breakdown.offsetTop
    const target = getBreakdownScrollTop(top, top + breakdown.offsetHeight, scroll.clientHeight)
    scroll.scrollTo({ top: target, behavior: getTransitionMs(450) > 0 ? "smooth" : "auto" })
  }, [model.showBotCallout])

  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const nextCells = new Map<string, { fill: string; opacity: number }>()
    for (const row of model.rows) {
      for (const cell of row.cells) {
        nextCells.set(`${cell.fromAgent}|${cell.toAgent}`, {
          fill: cell.bgColor,
          opacity: cell.opacity,
        })
      }
    }

    const prevCells = prevCellsRef.current
    prevCellsRef.current = nextCells

    const duration = getTransitionMs(450)
    if (!prevCells || duration <= 0) return

    const root = d3.select(svg)
    root.selectAll<SVGRectElement, unknown>("rect[data-matrix-cell]").each(function () {
      const key = this.getAttribute("data-matrix-cell")
      if (!key) return
      const prev = prevCells.get(key)
      const next = nextCells.get(key)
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

  const emitCellTooltip = useCallback(
    (fromAgent: string, toAgent: string, clientX?: number, clientY?: number) => {
      if (!onHoverTooltip) return
      const row = model.rows.find((r) => r.agent === fromAgent)
      const cell = row?.cells.find((c) => c.toAgent === toAgent)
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
    [model.rows, onHoverTooltip],
  )

  const handleCellHover = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const fromAgent = event.currentTarget.dataset.fromAgent
      const toAgent = event.currentTarget.dataset.toAgent
      if (!fromAgent || !toAgent) return
      const rect = event.currentTarget.getBoundingClientRect()
      emitCellTooltip(fromAgent, toAgent, rect.left + rect.width / 2, rect.top)
    },
    [emitCellTooltip],
  )

  const handleCellFocus = useCallback(
    (event: FocusEvent<SVGGElement>) => {
      const fromAgent = event.currentTarget.dataset.fromAgent
      const toAgent = event.currentTarget.dataset.toAgent
      if (!fromAgent || !toAgent) return
      emitCellTooltip(fromAgent, toAgent)
    },
    [emitCellTooltip],
  )

  const handleClearTooltip = useCallback(() => {
    onHoverTooltip?.(null)
  }, [onHoverTooltip])

  const handleAgentClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const agent = event.currentTarget.dataset.agent
      if (agent) onSelect("agent", agent)
    },
    [onSelect],
  )

  const handleAgentKeyDown = useCallback(
    (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        const agent = event.currentTarget.dataset.agent
        if (agent) onSelect("agent", agent)
      }
    },
    [onSelect],
  )

  return (
    <div
      ref={scrollRef}
      className={`story-d3-chart migration-chart${model.showBotCallout ? " migration-chart-with-breakdown" : ""}`}
      tabIndex={model.showBotCallout ? 0 : undefined}
      aria-label={
        model.showBotCallout
          ? "Matriz e quadro de contas humanas; role para ver todo o conteúdo"
          : undefined
      }
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 170,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        overflow: "auto",
      }}
      onMouseLeave={handleClearTooltip}
    >
      <div
        ref={containerRef}
        className="migration-matrix-plot"
        style={{ position: "relative", flex: "1 1 0", minHeight: 300, minWidth: 580 }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${model.width} ${model.height}`}
          preserveAspectRatio="none"
          width="100%"
          height="100%"
          role="img"
          aria-label="Matriz de migração de desenvolvedores humanos de 2025 para 2026"
          style={{ display: "block", overflow: "visible" }}
        >
          {/* Column axis title */}
          <text
            x={(model.matrixLeft + model.width - 18) / 2}
            y={20}
            textAnchor="middle"
            fontSize={16}
            fill="#C9D1E2"
          >
            usou em 2026 →
          </text>

          {/* Column headers */}
          {model.agents.map((agent, j) => {
            const cx = model.colCenters[j]
            const barW = model.colWidth
            return (
              <g key={agent}>
                <text
                  x={cx}
                  y={48}
                  textAnchor="middle"
                  fontSize={18}
                  fontWeight={700}
                  fill="#FFFFFF"
                >
                  {agent}
                </text>
                <rect
                  x={cx - barW / 2}
                  y={56}
                  width={barW}
                  height={4}
                  rx={2}
                  fill={AGENT_COLORS[agent]}
                />
              </g>
            )
          })}

          {/* Matrix rows */}
          {model.rows.map((row) => (
            <g key={row.agent} opacity={row.opacity}>
              {/* Clickable row header */}
              <g
                data-agent={row.agent}
                role="button"
                tabIndex={0}
                aria-label={`Destacar linha ${row.agent} em 2025 (${row.totalText})`}
                style={{ cursor: "pointer" }}
                onClick={handleAgentClick}
                onKeyDown={handleAgentKeyDown}
              >
                <rect
                  x={4}
                  y={row.y}
                  width={model.matrixLeft - 14}
                  height={row.height}
                  rx={6}
                  fill="transparent"
                />
                <text
                  x={model.matrixLeft - 24}
                  y={row.y + row.height / 2 - 4}
                  textAnchor="end"
                  fontSize={18}
                  fontWeight={700}
                  fill="#FFFFFF"
                >
                  {row.agent} em 2025
                </text>
                <text
                  x={model.matrixLeft - 24}
                  y={row.y + row.height / 2 + 18}
                  textAnchor="end"
                  fontSize={16}
                  fill="#C9D1E2"
                >
                  {row.totalText}
                </text>
                <rect
                  x={model.matrixLeft - 16}
                  y={row.y + 4}
                  width={4}
                  height={Math.max(8, row.height - 8)}
                  rx={2}
                  fill={row.color}
                />
              </g>

              {/* 4 transition cells */}
              {row.cells.map((cell) => (
                <g
                  key={`${cell.fromAgent}-${cell.toAgent}`}
                  data-agent={cell.fromAgent}
                  data-from-agent={cell.fromAgent}
                  data-to-agent={cell.toAgent}
                  role="button"
                  tabIndex={0}
                  aria-label={`${cell.fromAgent} em 2025 para ${cell.toAgent} em 2026: ${cell.pctText}, ${cell.usersText}`}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={handleCellHover}
                  onFocus={handleCellFocus}
                  onBlur={handleClearTooltip}
                  onClick={handleAgentClick}
                  onKeyDown={handleAgentKeyDown}
                >
                  <rect
                    data-matrix-cell={`${cell.fromAgent}|${cell.toAgent}`}
                    x={cell.x}
                    y={cell.y}
                    width={cell.width}
                    height={cell.height}
                    rx={8}
                    fill={cell.bgColor}
                    opacity={cell.opacity}
                    stroke={cell.isHighlighted ? HIGHLIGHT_COLOR : "none"}
                    strokeWidth={cell.isHighlighted ? 4 : 0}
                  />
                  <text
                    x={cell.x + cell.width / 2}
                    y={cell.y + cell.height / 2 - 2}
                    textAnchor="middle"
                    fontSize={22}
                    fontFamily="var(--font-display)"
                    fontWeight={700}
                    fill={cell.fgColor}
                    opacity={cell.opacity}
                    pointerEvents="none"
                  >
                    {cell.pctText}
                  </text>
                  <text
                    x={cell.x + cell.width / 2}
                    y={cell.y + cell.height / 2 + 20}
                    textAnchor="middle"
                    fontSize={16}
                    fill={cell.fgColor}
                    opacity={cell.opacity}
                    pointerEvents="none"
                  >
                    {cell.usersText}
                  </text>
                </g>
              ))}
            </g>
          ))}

          {/* Loyalty & bot footer note */}
          <text x={model.matrixLeft} y={model.height - 14} fontSize={16} fill={HIGHLIGHT_COLOR}>
            {model.footerNote}
          </text>
        </svg>
      </div>

      {/* Bot breakdown is in the flow so it never covers the matrix. */}
      {model.showBotCallout && (
        <aside
          ref={breakdownRef}
          className="migration-bot-breakdown"
          aria-label="% dos PRs no universo abertos por contas humanas"
          style={{
            flex: "none",
            boxSizing: "border-box",
            width: "100%",
            background: "#1A2238",
            border: `2px solid ${HIGHLIGHT_COLOR}`,
            borderRadius: 12,
            padding: "12px 16px",
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.45)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 700, color: "#FFFFFF" }}>
            % dos PRs (universo) abertos por contas humanas
          </div>
          {model.botRows.map((row) => (
            <div key={row.agent} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  fontSize: 16,
                  color: "#E8ECF4",
                }}
              >
                <span>
                  {row.agent} · {formatInt(row.humanUsers)} devs
                </span>
                <span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{row.pctText}</span>
              </div>
              <div
                style={{
                  height: 8,
                  borderRadius: 4,
                  background: "rgba(255, 255, 255, 0.12)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${row.barWidthPct}%`,
                    height: "100%",
                    background: row.color,
                    borderRadius: 4,
                  }}
                />
              </div>
            </div>
          ))}
        </aside>
      )}
    </div>
  )
}

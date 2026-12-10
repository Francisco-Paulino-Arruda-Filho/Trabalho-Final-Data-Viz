import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import * as d3 from "d3"
import VegaChart from "@/components/VegaChart"
import { StoryTooltip } from "@/components/story-charts/StoryTooltip"
import {
  formatInt,
  formatPercent,
  heatBucket,
  heatColor,
} from "@/components/story-charts/d3Helpers"
import { useFilters } from "@/context/FilterContext"
import { getHoveredAgent, setHoveredAgent, subscribeHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import { AGENT_COLORS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import { agentFromClick } from "@/lib/vegaHelpers"
import { QuestionCardShell } from "./QuestionCardShell"
import {
  buildP10BotAuditRows,
  buildP10BotAuditSpec,
  buildP10CohortRows,
  buildP10CohortSpec,
  buildP10FollowerRows,
  buildP10FollowersSpec,
  getAgentDimOpacity,
  getIgnoredFiltersMessage,
} from "./questionCardHelpers"

interface Props {
  data: AggregatedData
  raw?: RawDatasets
}

interface TooltipState {
  text: string
  x: number
  y: number
}

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

const botNoticeStyle = {
  margin: 0,
  padding: "8px 12px",
  borderRadius: 8,
  background: "rgba(217, 119, 87, 0.14)",
  borderLeft: `3px solid ${HIGHLIGHT_COLOR}`,
  fontSize: 15,
  color: "#E8ECF4",
} as const

const SVG_W = 620
const SVG_H = 216
const LABEL_W = 130
const TOP_H = 44
const CELL_GAP = 4

export default function QuestionP10P11Card({ data }: Props) {
  const { focusFilters, toggleAgent } = useFilters()
  const hoveredAgent = useSyncExternalStore(subscribeHoveredAgent, getHoveredAgent, () => null)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const cohortRows = useMemo(() => buildP10CohortRows(data), [data])
  const followerRows = useMemo(() => buildP10FollowerRows(data), [data])
  const botAuditRows = useMemo(() => buildP10BotAuditRows(data), [data])

  const cohortSpec = useMemo(
    () => buildP10CohortSpec(cohortRows, data.migration.cohortLabels),
    [cohortRows, data.migration.cohortLabels],
  )
  const followerSpec = useMemo(() => buildP10FollowersSpec(followerRows), [followerRows])
  const botAuditSpec = useMemo(() => buildP10BotAuditSpec(botAuditRows), [botAuditRows])

  const ignoredMessage = useMemo(
    () => getIgnoredFiltersMessage(focusFilters, ["agent"]),
    [focusFilters],
  )

  const handleClick = useCallback(
    (datum: unknown, item: unknown) => {
      const agent = agentFromClick(datum, item)
      if (agent) toggleAgent(agent)
    },
    [toggleAgent],
  )

  const handleHover = useCallback((datum: unknown, item: unknown) => {
    setHoveredAgent(agentFromClick(datum, item))
  }, [])

  const signalValues = useMemo(() => ({ focusAgents: focusFilters.agents }), [focusFilters.agents])

  const migrationAgents = data.migration.agents
  const colScale = useMemo(
    () =>
      d3
        .scaleBand<string>()
        .domain(migrationAgents)
        .range([LABEL_W, SVG_W - 8])
        .paddingInner(0.06),
    [migrationAgents],
  )
  const rowScale = useMemo(
    () =>
      d3
        .scaleBand<string>()
        .domain(migrationAgents)
        .range([TOP_H, SVG_H - 8])
        .paddingInner(0.08),
    [migrationAgents],
  )

  const rowTotals = useMemo(
    () => data.migration.transitions.map((row) => row.reduce((acc, cell) => acc + cell.users, 0)),
    [data.migration.transitions],
  )

  const cellWidth = colScale.bandwidth()
  const cellHeight = rowScale.bandwidth()

  return (
    <QuestionCardShell
      numberLabel="P10–11"
      title="Migração e perfil dos devs"
      question="Quem trocou de agente de 2025 para 2026, e quem são os devs? Só contas humanas (universo)."
      sliceLabel="universo · contas humanas"
      reactsToLabels={["agente"]}
      ignoredMessage={ignoredMessage}
      note="5,2% dos 399.474 devs humanos usaram 2+ agentes. Claude Code reteve 91,3% e recebeu 17% do Codex e 26% do Cursor."
      testId="question-card-p10-p11"
    >
      <p style={botNoticeStyle}>
        Contas bot apenas: <strong>Devin (0% humano)</strong> e{" "}
        <strong>Jules (0,01% humano)</strong> ficam fora da matriz 4×4; Copilot tem apenas{" "}
        <strong>1,3%</strong> de PRs em contas humanas.
      </p>

      <p style={subHeadingStyle}>
        Matriz de transição 2025 (linhas) → 2026 (colunas) · % da linha (D3)
      </p>
      <div
        style={{ position: "relative" }}
        onMouseLeave={() => {
          setTooltip(null)
          setHoveredAgent(null)
        }}
      >
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{ width: "100%", height: "auto", display: "block" }}
          role="img"
          aria-label="Matriz 4 por 4 de migração de desenvolvedores entre Claude Code, Codex, Copilot e Cursor de 2025 para 2026"
          data-migration-matrix="true"
        >
          {migrationAgents.map((colAgent) => {
            const x = colScale(colAgent) ?? 0
            const op = getAgentDimOpacity(colAgent, focusFilters.agents, hoveredAgent, 0.35)
            return (
              <g
                key={`col-${colAgent}`}
                opacity={op}
                style={{ cursor: "pointer" }}
                onClick={() => toggleAgent(colAgent)}
                onMouseEnter={() => setHoveredAgent(colAgent)}
              >
                <text
                  x={x + cellWidth / 2}
                  y={20}
                  textAnchor="middle"
                  fill="#E8ECF4"
                  fontSize={14}
                  fontWeight={600}
                >
                  {colAgent}
                </text>
                <line
                  x1={x + 4}
                  x2={x + cellWidth - 4}
                  y1={28}
                  y2={28}
                  stroke={AGENT_COLORS[colAgent]}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              </g>
            )
          })}

          {migrationAgents.map((fromAgent, rowIdx) => {
            const y = rowScale(fromAgent) ?? 0
            const rowOp = getAgentDimOpacity(fromAgent, focusFilters.agents, hoveredAgent, 0.35)
            const totalFrom = rowTotals[rowIdx] ?? 0

            return (
              <g key={`row-${fromAgent}`}>
                <text
                  x={LABEL_W - 10}
                  y={y + cellHeight / 2 + 5}
                  textAnchor="end"
                  fill={AGENT_COLORS[fromAgent]}
                  fontSize={14}
                  fontWeight={600}
                  opacity={rowOp}
                  style={{ cursor: "pointer" }}
                  onClick={() => toggleAgent(fromAgent)}
                  onMouseEnter={() => setHoveredAgent(fromAgent)}
                >
                  {fromAgent}
                </text>

                {migrationAgents.map((toAgent, colIdx) => {
                  const cell = data.migration.transitions[rowIdx]?.[colIdx] ?? {
                    users: 0,
                    pctOfFrom: 0,
                  }
                  const x = colScale(toAgent) ?? 0
                  const bucket = heatBucket(cell.pctOfFrom, 100)
                  const fill = bucket < 0 ? "#2E3A5C" : heatColor(bucket)
                  const textColor = bucket >= 3 ? NAVY_BG : "#FFFFFF"
                  const cellActive =
                    focusFilters.agents.length === 0 ||
                    focusFilters.agents.includes(fromAgent) ||
                    focusFilters.agents.includes(toAgent)
                  const cellOp = cellActive ? 1 : 0.22

                  return (
                    <g
                      key={`cell-${fromAgent}-${toAgent}`}
                      opacity={cellOp}
                      style={{ cursor: "pointer" }}
                      onClick={() => toggleAgent(fromAgent)}
                      onMouseEnter={() => {
                        setHoveredAgent(fromAgent)
                        setTooltip({
                          text: `${fromAgent} (2025) → ${toAgent} (2026)\n${formatInt(cell.users)} devs = ${formatPercent(cell.pctOfFrom, 2)} dos ${formatInt(totalFrom)}`,
                          x: x + cellWidth / 2,
                          y: y + CELL_GAP,
                        })
                      }}
                    >
                      <rect x={x} y={y} width={cellWidth} height={cellHeight} rx={5} fill={fill} />
                      <text
                        x={x + cellWidth / 2}
                        y={y + cellHeight / 2 + 5}
                        textAnchor="middle"
                        fill={textColor}
                        fontSize={14}
                        fontWeight={600}
                      >
                        {formatPercent(cell.pctOfFrom, 0)}
                      </text>
                    </g>
                  )
                })}
              </g>
            )
          })}
        </svg>

        {tooltip ? (
          <StoryTooltip
            text={tooltip.text}
            x={tooltip.x}
            y={tooltip.y}
            containerWidth={SVG_W}
            targetHeight={cellHeight}
          />
        ) : null}
      </div>

      <p style={subHeadingStyle}>
        Idade da conta GitHub (P11): &lt;2016 · 2016–19 · 2020–23 · 2024–26
      </p>
      <VegaChart
        spec={cohortSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>Taxa de merge: autores com 0 seg. (○) → 100+ seg. (●)</p>
      <VegaChart
        spec={followerSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>% dos PRs de contas humanas (Devin e Jules: apenas bots)</p>
      <VegaChart
        spec={botAuditSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </QuestionCardShell>
  )
}

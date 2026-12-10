import { useMemo, useSyncExternalStore } from "react"
import * as d3 from "d3"
import type { NetworkData, Repo } from "@/lib/types"
import { AGENTS, AGENT_COLORS, HIGHLIGHT_COLOR, SEQUENTIAL_RANGE } from "@/lib/colors"
import { fmtInt } from "@/lib/vegaHelpers"
import { DOMINANT_MIN_PRS, matchRepo, useFilters } from "@/context/FilterContext"
import { getHoveredAgent, setHoveredAgent, subscribeHoveredAgent } from "@/context/hoverStore"
import {
  buildNetworkMatrix,
  filterNetworkMatrix,
  networkAgentOpacity,
  networkRowCells,
} from "@/lib/networkMatrix"

const CELL = 24
const LABEL_WIDTH = 190
const TOP = 177
const ROW_HEIGHT = 40

/** Baseline of the "Compartilhados (n)" / "Exclusivos (n)" group titles. */
export const GROUP_TITLE_Y = 18
/** Longest repository name drawn above a column; the full name stays in the <title> tooltip. */
export const REPO_LABEL_MAX_CHARS = 18
const REPO_LABEL_FONT = 10
/** Conservative average glyph width (px) for 10 px Inter. */
const REPO_LABEL_CHAR_W = 6
const REPO_LABEL_ANGLE = 60
const REPO_LABEL_Y = TOP - 36

export function truncateRepoLabel(name: string, maxChars = REPO_LABEL_MAX_CHARS): string {
  return name.length <= maxChars ? name : `${name.slice(0, maxChars - 1)}…`
}

/**
 * Geometry of the rotated repository labels (V-12): the topmost pixel reached by the longest
 * allowed label and how far it overflows to the right of its column anchor.
 */
export function networkHeaderLayout() {
  const length = REPO_LABEL_MAX_CHARS * REPO_LABEL_CHAR_W
  const radians = (REPO_LABEL_ANGLE * Math.PI) / 180
  return {
    labelTop: REPO_LABEL_Y - length * Math.sin(radians) - REPO_LABEL_FONT,
    rightOverflow: Math.ceil(length * Math.cos(radians) + REPO_LABEL_FONT),
  }
}

const HEADER_LAYOUT = networkHeaderLayout()

export default function NetworkChart({ data, repos }: { data: NetworkData; repos: Repo[] }) {
  const { focusFilters, focusAgents, toggleAgent, toggleRepo } = useFilters()
  const matrix = useMemo(() => buildNetworkMatrix(data, repos, AGENTS), [data, repos])
  const repoById = useMemo(() => new Map(repos.map((repo) => [repo.repo_id, repo])), [repos])
  const hoveredAgent = useSyncExternalStore(subscribeHoveredAgent, getHoveredAgent, () => null)
  const focusedAgents = new Set(focusAgents)
  const connected = new Set<string>()
  data.edges.forEach((edge) => {
    const agent = edge.source.replace(/^agent:/, "")
    if (!focusedAgents.size || focusedAgents.has(agent)) connected.add(edge.target)
  })

  const visibleRepoIds = new Set(
    matrix.repositories.flatMap(({ repoId }) => {
      const info = repoById.get(repoId)
      if (!info || (focusFilters.hideDominant && info.n_pr >= DOMINANT_MIN_PRS)) return []
      return matchRepo(info, focusFilters, { ignoreAgents: true }) ? [repoId] : []
    }),
  )
  const visibleMatrix = filterNetworkMatrix(matrix, visibleRepoIds)

  const maxPrs =
    d3.max(visibleMatrix.rows.flatMap((row) => row.values.filter((value) => value !== null))) ?? 1
  const color = d3
    .scaleSqrt<string>()
    .domain([0, maxPrs])
    .range([...SEQUENTIAL_RANGE])
  const sharedEnd = visibleMatrix.repositories.findIndex((repo) => !repo.shared)
  const width = Math.max(
    900,
    LABEL_WIDTH + visibleMatrix.repositories.length * CELL + CELL / 2 + HEADER_LAYOUT.rightOverflow,
  )
  const height = TOP + AGENTS.length * ROW_HEIGHT + 12
  const sharedCount = sharedEnd < 0 ? visibleMatrix.repositories.length : sharedEnd
  const exclusiveCount = visibleMatrix.repositories.length - sharedCount

  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width, maxWidth: "none", height }}
          role="img"
          aria-label="Matriz agente–repositório. As linhas são agentes e as colunas são repositórios."
        >
          {sharedCount > 0 && (
            <text
              x={LABEL_WIDTH + (sharedCount * CELL) / 2}
              y={GROUP_TITLE_Y}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill="#FFFFFF"
            >
              Compartilhados ({sharedCount})
            </text>
          )}
          {exclusiveCount > 0 && (
            <text
              x={LABEL_WIDTH + sharedCount * CELL + (exclusiveCount * CELL) / 2}
              y={GROUP_TITLE_Y}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill="#FFFFFF"
            >
              Exclusivos ({exclusiveCount})
            </text>
          )}
          {sharedCount > 0 && exclusiveCount > 0 && (
            <line
              x1={LABEL_WIDTH + sharedCount * CELL}
              x2={LABEL_WIDTH + sharedCount * CELL}
              y1={28}
              y2={height - 4}
              stroke="#58678A"
              strokeDasharray="3 3"
            />
          )}

          {visibleMatrix.repositories.map((repo, index) => {
            const x = LABEL_WIDTH + index * CELL
            const isActive = !focusAgents.length || connected.has(`repo:${repo.repoId}`)
            const groupMarker = repo.shared ? "C" : "E"
            return (
              <g key={repo.repoId} opacity={isActive ? 1 : 0.16}>
                <text
                  x={x + CELL / 2}
                  y={REPO_LABEL_Y}
                  textAnchor="start"
                  transform={`rotate(-${REPO_LABEL_ANGLE} ${x + CELL / 2} ${REPO_LABEL_Y})`}
                  fontSize={REPO_LABEL_FONT}
                  fill="#C9D1E2"
                  style={{ cursor: "pointer" }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${repo.shared ? "Compartilhado" : "Exclusivo"}, ${repo.degree} agentes: ${repo.repo}. Selecionar repositório`}
                  onClick={() => toggleRepo(repo.repo)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") toggleRepo(repo.repo)
                  }}
                >
                  {truncateRepoLabel(repo.repo)}
                  <title>{`${repo.repo} · ${repo.shared ? "compartilhado" : "exclusivo"} · ${repo.degree} agente(s) · ${fmtInt(repo.totalPrs)} PRs`}</title>
                </text>
                <text x={x + CELL / 2} y={TOP - 8} textAnchor="middle" fontSize={10} fill="#AEB8CE">
                  {groupMarker}·{repo.degree}
                </text>
              </g>
            )
          })}

          {visibleMatrix.rows.map((row, rowIndex) => {
            const y = TOP + rowIndex * ROW_HEIGHT
            const opacity = networkAgentOpacity(row.agent, focusAgents, hoveredAgent)
            return (
              <g
                key={row.agent}
                opacity={opacity}
                onMouseEnter={() => setHoveredAgent(row.agent)}
                onMouseLeave={() => setHoveredAgent(null)}
              >
                <text
                  x={LABEL_WIDTH - 10}
                  y={y + 15}
                  textAnchor="end"
                  fill={AGENT_COLORS[row.agent]}
                  fontWeight={600}
                  style={{ cursor: "pointer" }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Selecionar agente ${row.agent}`}
                  onClick={() => toggleAgent(row.agent)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") toggleAgent(row.agent)
                  }}
                  onFocus={() => setHoveredAgent(row.agent)}
                  onBlur={() => setHoveredAgent(null)}
                >
                  {row.agent}
                </text>
                {networkRowCells(visibleMatrix, row).map(
                  ({ repository: repo, value, columnIndex }) => {
                    const x = LABEL_WIDTH + columnIndex * CELL + 4
                    const cellY = y
                    return (
                      <rect
                        key={repo.repoId}
                        x={x}
                        y={cellY}
                        width={CELL - 8}
                        height={CELL - 8}
                        rx={2}
                        fill={color(value)}
                        stroke={focusFilters.repo === repo.repo ? HIGHLIGHT_COLOR : "#4A5677"}
                        strokeWidth={focusFilters.repo === repo.repo ? 2 : 1.2}
                      >
                        <title>{`${row.agent} · ${repo.repo} · ${fmtInt(value)} PRs`}</title>
                      </rect>
                    )
                  },
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginTop: "8px",
          fontSize: "13px",
          color: "#C9D1E2",
        }}
      >
        {AGENTS.map((agent) => (
          <span key={agent} style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <span
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "50%",
                display: "inline-block",
                background: AGENT_COLORS[agent],
              }}
            />
            {agent}
          </span>
        ))}
        <span>C = compartilhado · E = exclusivo · número = agentes conectados</span>
      </div>
      <div
        aria-label="Escala de PRs por célula"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px",
          marginTop: "6px",
          fontSize: "13px",
          color: "#C9D1E2",
        }}
      >
        <span>PRs por célula:</span>
        <span
          aria-hidden="true"
          style={{
            display: "inline-block",
            width: 120,
            height: 10,
            borderRadius: 2,
            background: `linear-gradient(to right, ${SEQUENTIAL_RANGE[0]}, ${SEQUENTIAL_RANGE[1]})`,
          }}
        />
        <span>0–{fmtInt(maxPrs)} (escala raiz quadrada)</span>
      </div>
      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>
        Cada célula indica PRs daquele agente no repositório; célula vazia indica que não há
        relação. A cor usa uma escala comum de contagens. Repositórios são ordenados por
        compartilhados, número de agentes, total de PRs e nome. A matriz cobre os 100 repositórios
        mais ativos. Role horizontalmente para acessar as demais colunas. Clique no nome do agente
        ou repositório para filtrar; passe o mouse sobre uma célula para ver a contagem.
      </p>
    </div>
  )
}

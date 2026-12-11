import type { Filters } from "@/context/FilterContext"
import type { AggregatedData } from "@/data/aggregations"
import {
  formatDuration,
  formatInt,
  formatMonthLabel,
  formatPercent,
} from "@/components/story-charts/d3Helpers"
import {
  AGENT_COLORS,
  AGENTS,
  HIGHLIGHT_COLOR,
  NAVY_BG,
  NAVY_SEQUENTIAL_SCALE,
  OUTCOME_NAVY_COLORS,
  REVIEW_NAVY_COLORS,
  agentColorScale,
} from "@/lib/colors"
import type { AuditSeriesKey } from "@/data/storyScript"
import { SMALL_BASE_THRESHOLD } from "@/components/story-charts/DetectionGapStoryChart"
import { AGENT_FOCUS_PARAMS, agentOpacity } from "@/lib/vegaHelpers"

// ======================================================
// 1. SHARED CONSTANTS & FILTER HELPERS
// ======================================================

export type FilterKey = "agent" | "period" | "language" | "stars" | "repo" | "dominant"

export const FILTER_LABELS: Record<FilterKey, string> = {
  agent: "agente",
  period: "período",
  language: "linguagem",
  stars: "estrelas",
  repo: "repositório",
  dominant: "dominantes",
}

export const AGENT_SPEED_ORDER = [
  "Codex",
  "Jules",
  "Claude Code",
  "Cursor",
  "Devin",
  "Copilot",
] as const

export const WEEKDAY_SHORT = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"] as const

export const WEEKDAY_FULL = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
] as const

export function getIgnoredFiltersMessage(filters: Filters, reactsTo: readonly FilterKey[]): string {
  const activeChecks: Array<[FilterKey, boolean]> = [
    ["agent", filters.agents.length > 0],
    ["period", filters.range !== null],
    ["language", filters.language !== null],
    ["stars", filters.starsRange !== null],
    ["repo", filters.repo !== null],
    ["dominant", filters.hideDominant],
  ]

  const ignored = activeChecks
    .filter(([key, isActive]) => isActive && !reactsTo.includes(key))
    .map(([key]) => FILTER_LABELS[key])

  if (ignored.length === 0) return ""
  return `ignora ${ignored.join(", ")} (sem dado)`
}

export function isAgentInFocus(agent: string, focusAgents: readonly string[]): boolean {
  return focusAgents.length === 0 || focusAgents.includes(agent)
}

export function getAgentDimOpacity(
  agent: string,
  focusAgents: readonly string[],
  hoveredAgent: string | null,
  dimmedValue = 0.18,
): number {
  if (focusAgents.length > 0 && !focusAgents.includes(agent)) return dimmedValue
  if (hoveredAgent !== null && agent !== hoveredAgent) return 0.25
  return 1
}

export function formatRatioBr(value: number): string {
  return `${value.toFixed(2).replace(".", ",")}×`
}

// ======================================================
// 2. A4 · DETECTION GAP (HISTORICAL AUDIT)
// ======================================================

export interface A4SeriesMeta {
  query: AuditSeriesKey
  agent: string
  label: string
  dashed: boolean
}

export const A4_SERIES_META: readonly A4SeriesMeta[] = [
  { query: "Q2", agent: "Claude Code", label: "Q2 · Claude “Generated with”", dashed: false },
  { query: "Q1", agent: "Claude Code", label: "Q1 · Claude réplica", dashed: true },
  { query: "C1", agent: "Codex", label: "C1 · Codex (controle)", dashed: false },
  { query: "C2", agent: "Devin", label: "C2 · Devin (controle)", dashed: false },
]

export interface A4RatioRow {
  query: AuditSeriesKey
  seriesLabel: string
  agent: string
  dashed: boolean
  month: string
  monthLabel: string
  aidev: number
  search: number
  ratio: number
  inRange: boolean
  outsideBand: boolean
  /** AIDev base below SMALL_BASE_THRESHOLD: the ratio is unstable (same rule as Scene 2, V-23). */
  smallBase: boolean
}

export interface A4TotalRow {
  query: AuditSeriesKey
  seriesLabel: string
  agent: string
  aidevTotal: number
  searchTotal: number
  ratio: number
  baseline: number
  ratioLabel: string
}

export function buildA4RatioRows(
  data: AggregatedData,
  range: [string, string] | null,
): A4RatioRow[] {
  const rows: A4RatioRow[] = []
  for (const meta of A4_SERIES_META) {
    const pairs = data.detectionGap[meta.query] ?? []
    data.detectionGapMonths.forEach((month, idx) => {
      const pair = pairs[idx]
      if (!pair || pair.aidev <= 0) return
      const ratio = pair.search / pair.aidev
      const inRange = !range || (month >= range[0] && month <= range[1])
      const outsideBand = meta.query !== "Q2" && (ratio < 0.8 || ratio > 1.2)
      rows.push({
        query: meta.query,
        seriesLabel: meta.label,
        agent: meta.agent,
        dashed: meta.dashed,
        month,
        monthLabel: formatMonthLabel(month),
        aidev: pair.aidev,
        search: pair.search,
        ratio,
        inRange,
        outsideBand,
        smallBase: pair.aidev < SMALL_BASE_THRESHOLD,
      })
    })
  }
  return rows
}

export function buildA4TotalRows(data: AggregatedData): A4TotalRow[] {
  return A4_SERIES_META.map((meta) => {
    const pairs = data.detectionGap[meta.query] ?? []
    const aidevTotal = pairs.reduce((acc, p) => acc + p.aidev, 0)
    const searchTotal = pairs.reduce((acc, p) => acc + p.search, 0)
    const ratio = aidevTotal > 0 ? searchTotal / aidevTotal : 0
    return {
      query: meta.query,
      seriesLabel: meta.label,
      agent: meta.agent,
      aidevTotal,
      searchTotal,
      ratio,
      baseline: 1,
      ratioLabel: formatRatioBr(ratio),
    }
  })
}

export function buildA4RatioSpec(rows: A4RatioRow[]) {
  const monthOrder = [...new Set(rows.map((r) => r.monthLabel))]
  const bandData = [{ lo: 0.8, hi: 1.2, label: "Faixa de controle (0,8–1,2×)" }]
  return {
    width: "container",
    height: 230,
    params: [...AGENT_FOCUS_PARAMS],
    layer: [
      {
        data: { values: bandData },
        mark: { type: "rect", color: HIGHLIGHT_COLOR, opacity: 0.18 },
        encoding: {
          y: { field: "lo", type: "quantitative", scale: { type: "log", domain: [0.5, 40] } },
          y2: { field: "hi" },
        },
      },
      {
        data: { values: [{ ref: 1 }] },
        mark: { type: "rule", color: "#AEB8CE", strokeDash: [4, 4], strokeWidth: 1.2 },
        encoding: { y: { field: "ref", type: "quantitative" } },
      },
      {
        data: { values: rows },
        mark: { type: "line", strokeWidth: 2.5 },
        encoding: {
          x: {
            field: "monthLabel",
            type: "ordinal",
            sort: monthOrder,
            // month only ("mar"); the year goes in the title so labels never overlap (V-16)
            title: "2025",
            axis: { labelAngle: 0, labelExpr: "split(datum.label, '/')[0]" },
          },
          y: {
            field: "ratio",
            type: "quantitative",
            scale: { type: "log", domain: [0.5, 40] },
            title: "Razão busca ÷ AIDev (log)",
            axis: { values: [0.5, 1, 2, 5, 10, 30], format: ".1f" },
          },
          color: {
            field: "agent",
            type: "nominal",
            title: "Agente",
            scale: agentColorScale,
            // only the agents audited here, not the full six-agent palette
            legend: { values: [...new Set(A4_SERIES_META.map((m) => m.agent))] },
          },
          detail: { field: "seriesLabel", type: "nominal" },
          strokeDash: {
            field: "dashed",
            type: "nominal",
            scale: {
              domain: [false, true],
              range: [
                [1, 0],
                [6, 5],
              ],
            },
            legend: null,
          },
          opacity: agentOpacity("agent"),
        },
      },
      {
        data: { values: rows },
        mark: { type: "point", filled: true, size: 70, cursor: "pointer" },
        encoding: {
          x: { field: "monthLabel", type: "ordinal", sort: monthOrder },
          y: { field: "ratio", type: "quantitative" },
          color: { field: "agent", type: "nominal", scale: agentColorScale },
          stroke: {
            condition: { test: "datum.outsideBand", value: HIGHLIGHT_COLOR },
            value: NAVY_BG,
          },
          strokeWidth: {
            condition: { test: "datum.outsideBand", value: 2 },
            value: 1,
          },
          opacity: {
            condition: [
              {
                test: "length(focusAgents) > 0 && indexof(focusAgents, datum.agent) < 0",
                value: 0.12,
              },
              { test: "hoverAgent != null && datum.agent != hoverAgent", value: 0.25 },
              { test: "!datum.inRange", value: 0.25 },
              // small AIDev base → unstable ratio: lighter, as in Scene 2 (V-16/V-23)
              { test: "datum.smallBase", value: 0.5 },
            ],
            value: 1,
          },
          tooltip: [
            { field: "seriesLabel", title: "Série" },
            { field: "monthLabel", title: "Mês" },
            { field: "aidev", title: "n (PRs no AIDev)", format: "," },
            { field: "search", title: "Busca GitHub", format: "," },
            { field: "ratio", title: "Busca ÷ AIDev", format: ".2f" },
          ],
        },
      },
    ],
  }
}

export function buildA4TotalsSpec(rows: A4TotalRow[]) {
  const order = rows.map((r) => r.seriesLabel)
  return {
    width: "container",
    height: { step: 30 },
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: {
        field: "seriesLabel",
        type: "nominal",
        sort: order,
        title: null,
        axis: { labelLimit: 240 },
      },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "rule", strokeWidth: 3 },
        encoding: {
          x: {
            field: "baseline",
            type: "quantitative",
            // room for the "10,85×" label to the right of the largest dot (V-16)
            scale: { domain: [0, 15] },
            title: "Razão mar–set/25 (×)",
          },
          x2: { field: "ratio" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
        },
      },
      {
        mark: { type: "circle", size: 95, fill: NAVY_BG, stroke: "#AEB8CE", strokeWidth: 2.5 },
        encoding: { x: { field: "baseline", type: "quantitative" } },
      },
      {
        mark: { type: "circle", size: 120, cursor: "pointer" },
        encoding: {
          x: { field: "ratio", type: "quantitative" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          tooltip: [
            { field: "seriesLabel", title: "Série" },
            { field: "aidevTotal", title: "AIDev (mar–set/25)", format: "," },
            { field: "searchTotal", title: "Busca (mar–set/25)", format: "," },
            { field: "ratio", title: "Razão", format: ".2f" },
          ],
        },
      },
      {
        mark: {
          type: "text",
          align: "left",
          dx: 10,
          fontSize: 12,
          fontWeight: 600,
          color: "#E8ECF4",
        },
        encoding: {
          x: { field: "ratio", type: "quantitative" },
          text: { field: "ratioLabel", type: "nominal" },
        },
      },
    ],
  }
}

// ======================================================
// 3. P4 · UNIVERSE VS CURATED SPEED
// ======================================================

export interface P4SpeedRow {
  agent: string
  universeMedianHours: number
  curatedMedianHours: number
  universePctUnder1h: number
  curatedPctUnder1h: number
  universeLabel: string
  curatedLabel: string
  speedSummary: string
  pctSummary: string
}

export function buildP4Rows(data: AggregatedData): P4SpeedRow[] {
  return AGENT_SPEED_ORDER.map((agent) => {
    const u = data.mergeTimeSlices[`U|${agent}`]
    const c = data.mergeTimeSlices[`C|${agent}`]
    const uMed = u?.medianHours ?? 0
    const cMed = c?.medianHours ?? 0
    const uPct = u?.pctUnder1h ?? 0
    const cPct = c?.pctUnder1h ?? 0
    return {
      agent,
      universeMedianHours: uMed,
      curatedMedianHours: cMed,
      universePctUnder1h: uPct,
      curatedPctUnder1h: cPct,
      universeLabel: formatDuration(uMed),
      curatedLabel: formatDuration(cMed),
      speedSummary: `${formatDuration(uMed)} → ${formatDuration(cMed)}`,
      pctSummary: `${formatPercent(uPct, 0)} → ${formatPercent(cPct, 0)}`,
    }
  })
}

/** Right padding (px) that keeps dumbbell value labels inside the card (V-17). */
const LABEL_ROOM_WIDE = 76
const LABEL_ROOM = 48
const labelRoom = (right: number) => ({ left: 5, top: 5, bottom: 5, right })

export function buildP4MedianSpec(rows: P4SpeedRow[]) {
  const order = rows.map((r) => r.agent)
  return {
    width: "container",
    height: { step: 28 },
    padding: labelRoom(LABEL_ROOM_WIDE),
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: { field: "agent", type: "nominal", sort: order, title: null },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "rule", strokeWidth: 3 },
        encoding: {
          x: {
            field: "universeMedianHours",
            type: "quantitative",
            scale: { type: "log", domain: [0.005, 10] },
            title: "Mediana até o merge (horas, escala log)",
            // one tick per decade: 0.1 and 0.2 collided (V-17)
            axis: { values: [0.01, 0.1, 1, 10] },
          },
          x2: { field: "curatedMedianHours" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
        },
      },
      {
        mark: {
          type: "circle",
          size: 95,
          fill: NAVY_BG,
          stroke: "#AEB8CE",
          strokeWidth: 2.5,
          cursor: "pointer",
        },
        encoding: {
          x: { field: "universeMedianHours", type: "quantitative" },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "universeLabel", title: "Universo (mediana)" },
            { field: "curatedLabel", title: "Curado ≥100★ (mediana)" },
          ],
        },
      },
      {
        mark: { type: "circle", size: 120, cursor: "pointer" },
        encoding: {
          x: { field: "curatedMedianHours", type: "quantitative" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "universeLabel", title: "Universo (mediana)" },
            { field: "curatedLabel", title: "Curado ≥100★ (mediana)" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "curatedMedianHours", type: "quantitative" },
          text: { field: "speedSummary", type: "nominal" },
        },
      },
    ],
  }
}

export function buildP4Under1hSpec(rows: P4SpeedRow[]) {
  const order = rows.map((r) => r.agent)
  return {
    width: "container",
    height: { step: 28 },
    padding: labelRoom(LABEL_ROOM_WIDE),
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: { field: "agent", type: "nominal", sort: order, title: null },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "rule", strokeWidth: 3 },
        encoding: {
          x: {
            field: "curatedPctUnder1h",
            type: "quantitative",
            scale: { domain: [0, 105] },
            title: "% de PRs integrados em menos de 1 h",
          },
          x2: { field: "universePctUnder1h" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
        },
      },
      {
        mark: {
          type: "circle",
          size: 95,
          fill: NAVY_BG,
          stroke: "#AEB8CE",
          strokeWidth: 2.5,
          cursor: "pointer",
        },
        encoding: { x: { field: "universePctUnder1h", type: "quantitative" } },
      },
      {
        mark: { type: "circle", size: 120, cursor: "pointer" },
        encoding: {
          x: { field: "curatedPctUnder1h", type: "quantitative" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "universePctUnder1h", title: "Universo < 1h (%)", format: ".1f" },
            { field: "curatedPctUnder1h", title: "Curado < 1h (%)", format: ".1f" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "universePctUnder1h", type: "quantitative" },
          text: { field: "pctSummary", type: "nominal" },
        },
      },
    ],
  }
}

// ======================================================
// 4. P8 · REVIEW STATES & MERGE RELIABILITY
// ======================================================

export const REVIEW_STATE_DISPLAY: Record<string, { label: string; color: string; order: number }> =
  {
    APPROVED: { label: "APPROVED · aprovou", color: "#A9CDE6", order: 0 },
    COMMENTED: { label: "COMMENTED · só comentou", color: "#5D6C95", order: 1 },
    CHANGES_REQUESTED: { label: "CHANGES_REQUESTED · pediu mudanças", color: "#CBD3E4", order: 2 },
    DISMISSED: { label: "DISMISSED · descartada", color: "#36425F", order: 3 },
  }

export interface P8StateRow {
  userType: "User" | "Bot"
  userLabel: string
  state: string
  stateLabel: string
  reviews: number
  sharePct: number
  order: number
}

export interface P8ReliabilityRow {
  agent: string
  mergeWithoutReview: number
  mergeWithReview: number
  pctWithHumanReview: number
  summaryLabel: string
}

export function buildP8StateRows(
  data: AggregatedData,
  focusAgents: readonly string[],
): P8StateRow[] {
  const active = focusAgents.length > 0 ? focusAgents : AGENTS
  const groups: Array<{ userType: "User" | "Bot"; userLabel: string }> = [
    { userType: "User", userLabel: "Humanos" },
    { userType: "Bot", userLabel: "Bots" },
  ]
  const rows: P8StateRow[] = []

  for (const g of groups) {
    const counts = data.reviewStateNames.map((_, idx) =>
      active.reduce(
        (acc, agent) => acc + (data.reviewStates[`${agent}|${g.userType}`]?.[idx] ?? 0),
        0,
      ),
    )
    const total = counts.reduce((acc, v) => acc + v, 0)
    data.reviewStateNames.forEach((state, idx) => {
      const meta = REVIEW_STATE_DISPLAY[state] ?? { label: state, color: "#5D6C95", order: idx }
      rows.push({
        userType: g.userType,
        userLabel: g.userLabel,
        state,
        stateLabel: meta.label,
        reviews: counts[idx],
        sharePct: total > 0 ? (100 * counts[idx]) / total : 0,
        order: meta.order,
      })
    })
  }
  return rows
}

export function buildP8ReliabilityRows(data: AggregatedData): P8ReliabilityRow[] {
  return AGENT_SPEED_ORDER.map((agent) => {
    const rel = data.reviewReliability[agent]
    const sem = rel?.mergeWithoutReview ?? 0
    const com = rel?.mergeWithReview ?? 0
    return {
      agent,
      mergeWithoutReview: sem,
      mergeWithReview: com,
      pctWithHumanReview: rel?.pctWithHumanReview ?? 0,
      summaryLabel: `${formatPercent(sem, 0)} → ${formatPercent(com, 0)}`,
    }
  })
}

export function buildP8StatesSpec(rows: P8StateRow[]) {
  const domain = ["APPROVED", "COMMENTED", "CHANGES_REQUESTED", "DISMISSED"]
  const range = domain.map((s) => REVIEW_STATE_DISPLAY[s].color)
  return {
    width: "container",
    height: { step: 32 },
    data: { values: rows },
    mark: { type: "bar", stroke: NAVY_BG, strokeWidth: 1 },
    encoding: {
      y: { field: "userLabel", type: "nominal", sort: ["Humanos", "Bots"], title: null },
      x: {
        field: "sharePct",
        type: "quantitative",
        stack: "normalize",
        title: "Distribuição das revisões (%)",
        axis: { format: "%" },
      },
      color: {
        field: "state",
        type: "nominal",
        title: "Estado da revisão",
        scale: { domain, range },
        legend: {
          // below the bars, one entry per line, never truncated (V-17)
          orient: "bottom",
          direction: "vertical",
          labelLimit: 0,
          labelExpr:
            "{'APPROVED':'APPROVED (aprovou)','COMMENTED':'COMMENTED (só comentou)','CHANGES_REQUESTED':'CHANGES_REQUESTED (mudanças)','DISMISSED':'DISMISSED (descartada)'}[datum.label]",
        },
      },
      order: { field: "order", type: "quantitative" },
      tooltip: [
        { field: "userLabel", title: "Revisor" },
        { field: "stateLabel", title: "Estado" },
        { field: "reviews", title: "Revisões", format: "," },
        { field: "sharePct", title: "% no grupo", format: ".1f" },
      ],
    },
  }
}

export function buildP8ReliabilitySpec(rows: P8ReliabilityRow[]) {
  const order = rows.map((r) => r.agent)
  return {
    width: "container",
    height: { step: 28 },
    padding: labelRoom(LABEL_ROOM),
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: { field: "agent", type: "nominal", sort: order, title: null },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "rule", strokeWidth: 3 },
        encoding: {
          x: {
            field: "mergeWithoutReview",
            type: "quantitative",
            scale: { domain: [0, 105] },
            title: "Merge (%): ○ sem → ● com revisão humana",
          },
          x2: { field: "mergeWithReview" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
        },
      },
      {
        mark: {
          type: "circle",
          size: 95,
          fill: NAVY_BG,
          stroke: "#7C87A3",
          strokeWidth: 2.5,
          cursor: "pointer",
        },
        encoding: { x: { field: "mergeWithoutReview", type: "quantitative" } },
      },
      {
        mark: { type: "circle", size: 120, color: HIGHLIGHT_COLOR, cursor: "pointer" },
        encoding: {
          x: { field: "mergeWithReview", type: "quantitative" },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "mergeWithoutReview", title: "Sem revisão humana (%)", format: ".1f" },
            { field: "mergeWithReview", title: "Com revisão humana (%)", format: ".1f" },
            { field: "pctWithHumanReview", title: "% PRs com revisão humana", format: ".1f" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "mergeWithReview", type: "quantitative" },
          text: { field: "summaryLabel", type: "nominal" },
        },
      },
    ],
  }
}

// ======================================================
// 5. P10–P11 · MIGRATION & DEVELOPER PROFILE
// ======================================================

export interface P10CohortRow {
  agent: string
  cohort: string
  order: number
  users: number
  pct: number
}

export interface P10FollowerRow {
  agent: string
  mergeZero: number
  merge100Plus: number
  summaryLabel: string
  prsZero: number
  prs100Plus: number
}

export interface P10BotAuditRow {
  agent: string
  pctHumanPrs: number
  humanPrs: number
  botPrs: number
  totalPrs: number
  humanUsers: number
  label: string
}

export function buildP10CohortRows(data: AggregatedData): P10CohortRow[] {
  const rows: P10CohortRow[] = []
  for (const agent of data.migration.agents) {
    const entries = data.migration.cohorts[agent] ?? []
    data.migration.cohortLabels.forEach((cohort, idx) => {
      const cell = entries[idx] ?? { users: 0, pct: 0 }
      rows.push({ agent, cohort, order: idx, users: cell.users, pct: cell.pct })
    })
  }
  return rows
}

export function buildP10FollowerRows(data: AggregatedData): P10FollowerRow[] {
  return data.migration.agents.map((agent) => {
    const tiers = data.migration.followers[agent] ?? []
    const zero = tiers[0] ?? { prs: 0, mergeRate: 0, sharePct: 0 }
    const top = tiers[tiers.length - 1] ?? { prs: 0, mergeRate: 0, sharePct: 0 }
    return {
      agent,
      mergeZero: zero.mergeRate,
      merge100Plus: top.mergeRate,
      summaryLabel: `${formatPercent(zero.mergeRate, 0)} → ${formatPercent(top.mergeRate, 0)}`,
      prsZero: zero.prs,
      prs100Plus: top.prs,
    }
  })
}

export function buildP10BotAuditRows(data: AggregatedData): P10BotAuditRow[] {
  return AGENTS.map((agent) => {
    const row = data.migration.botAudit[agent]
    const pct = row?.pctHumanPrs ?? 0
    return {
      agent,
      pctHumanPrs: pct,
      humanPrs: row?.humanPrs ?? 0,
      botPrs: row?.botPrs ?? 0,
      totalPrs: row?.totalPrs ?? 0,
      humanUsers: row?.humanUsers ?? 0,
      label: pct < 1 ? formatPercent(pct, 2) : formatPercent(pct, 1),
    }
  })
}

export function buildP10CohortSpec(rows: P10CohortRow[], cohortLabels: string[]) {
  const palette = [
    NAVY_SEQUENTIAL_SCALE[5],
    NAVY_SEQUENTIAL_SCALE[4],
    NAVY_SEQUENTIAL_SCALE[3],
    NAVY_SEQUENTIAL_SCALE[2],
  ]
  return {
    width: "container",
    height: { step: 28 },
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    mark: { type: "bar", stroke: NAVY_BG, strokeWidth: 1, cursor: "pointer" },
    encoding: {
      y: {
        field: "agent",
        type: "nominal",
        sort: [...new Set(rows.map((r) => r.agent))],
        title: null,
      },
      x: {
        field: "pct",
        type: "quantitative",
        stack: "normalize",
        title: "Idade da conta GitHub (%)",
        axis: { format: "%" },
      },
      color: {
        field: "cohort",
        type: "nominal",
        title: "Coorte",
        scale: { domain: cohortLabels, range: palette },
      },
      order: { field: "order", type: "quantitative" },
      opacity: agentOpacity("agent"),
      tooltip: [
        { field: "agent", title: "Agente" },
        { field: "cohort", title: "Conta criada" },
        { field: "users", title: "Devs humanos", format: "," },
        { field: "pct", title: "% no agente", format: ".1f" },
      ],
    },
  }
}

export function buildP10FollowersSpec(rows: P10FollowerRow[]) {
  const order = rows.map((r) => r.agent)
  return {
    width: "container",
    height: { step: 28 },
    padding: labelRoom(LABEL_ROOM),
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: { field: "agent", type: "nominal", sort: order, title: null },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "rule", strokeWidth: 3 },
        encoding: {
          x: {
            field: "mergeZero",
            type: "quantitative",
            scale: { domain: [45, 102] },
            title: "Merge (%): ○ 0 seg. → ● 100+ seg.",
          },
          x2: { field: "merge100Plus" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
        },
      },
      {
        mark: {
          type: "circle",
          size: 95,
          fill: NAVY_BG,
          stroke: "#AEB8CE",
          strokeWidth: 2.5,
          cursor: "pointer",
        },
        encoding: { x: { field: "mergeZero", type: "quantitative" } },
      },
      {
        mark: { type: "circle", size: 120, cursor: "pointer" },
        encoding: {
          x: { field: "merge100Plus", type: "quantitative" },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "mergeZero", title: "Merge 0 seg. (%)", format: ".1f" },
            { field: "merge100Plus", title: "Merge 100+ seg. (%)", format: ".1f" },
          ],
        },
      },
      {
        // label starts after the rightmost dot (it sat on top of the Cursor dot — V-17)
        transform: [{ calculate: "max(datum.mergeZero, datum.merge100Plus)", as: "labelX" }],
        mark: { type: "text", align: "left", dx: 10, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "labelX", type: "quantitative" },
          text: { field: "summaryLabel", type: "nominal" },
        },
      },
    ],
  }
}

export function buildP10BotAuditSpec(rows: P10BotAuditRow[]) {
  const order = rows.map((r) => r.agent)
  return {
    width: "container",
    height: { step: 26 },
    padding: labelRoom(LABEL_ROOM),
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      y: { field: "agent", type: "nominal", sort: order, title: null },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "bar", cornerRadiusEnd: 3, cursor: "pointer" },
        encoding: {
          x: {
            field: "pctHumanPrs",
            type: "quantitative",
            scale: { domain: [0, 108] },
            title: "% dos PRs vindos de contas humanas (universo)",
          },
          color: { field: "agent", type: "nominal", scale: agentColorScale, legend: null },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "pctHumanPrs", title: "% contas humanas", format: ".2f" },
            { field: "humanUsers", title: "Devs humanos", format: "," },
            { field: "totalPrs", title: "Total de PRs", format: "," },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "pctHumanPrs", type: "quantitative" },
          text: { field: "label", type: "nominal" },
        },
      },
    ],
  }
}

// ======================================================
// 6. P9 · UNIVERSE DAILY ACTIVITY & WEEKDAY PROFILE
// ======================================================

export interface P9WeekdayRow {
  agent: string
  dayShort: string
  dayFull: string
  dow: number
  sharePct: number
  prs: number
  label: string
}

export function buildP9WeekdayRows(data: AggregatedData): P9WeekdayRow[] {
  const rows: P9WeekdayRow[] = []
  for (const agent of AGENTS) {
    const profile = data.weekdayProfileByAgent[agent] ?? []
    WEEKDAY_SHORT.forEach((dayShort, dow) => {
      const cell = profile[dow] ?? { sharePct: 0, prs: 0 }
      rows.push({
        agent,
        dayShort,
        dayFull: WEEKDAY_FULL[dow],
        dow,
        sharePct: cell.sharePct,
        prs: cell.prs,
        label: `${Math.round(cell.sharePct)}%`,
      })
    })
  }
  return rows
}

export function buildP9WeekdaySpec(rows: P9WeekdayRow[]) {
  return {
    width: "container",
    height: { step: 28 },
    data: { values: rows },
    params: [...AGENT_FOCUS_PARAMS],
    encoding: {
      x: {
        field: "dayShort",
        type: "ordinal",
        sort: [...WEEKDAY_SHORT],
        title: null,
        axis: { labelAngle: 0, orient: "top" },
      },
      y: { field: "agent", type: "nominal", sort: [...AGENTS], title: null },
      opacity: agentOpacity("agent"),
    },
    layer: [
      {
        mark: { type: "rect", stroke: NAVY_BG, strokeWidth: 2, cornerRadius: 3, cursor: "pointer" },
        encoding: {
          color: {
            field: "sharePct",
            type: "quantitative",
            title: "% dos PRs",
            scale: { range: [NAVY_SEQUENTIAL_SCALE[0], NAVY_SEQUENTIAL_SCALE[5]], domain: [6, 22] },
          },
          tooltip: [
            { field: "agent", title: "Agente" },
            { field: "dayFull", title: "Dia" },
            { field: "sharePct", title: "% dos PRs", format: ".1f" },
            { field: "prs", title: "PRs (universo)", format: "," },
          ],
        },
      },
      {
        mark: { type: "text", fontSize: 12, fontWeight: 600 },
        encoding: {
          text: { field: "label", type: "nominal" },
          color: {
            condition: { test: "datum.sharePct >= 15", value: NAVY_BG },
            value: "#FFFFFF",
          },
        },
      },
    ],
  }
}

// ======================================================
// 7. DRAWER TABS (P1–P17) DATA & VEGA-LITE BUILDERS
// ======================================================

export interface DrawerTabMeta {
  id: string
  buttonLabel: string
  numberLabel: string
  title: string
  question: string
  sliceLabel: string
  reactsTo: readonly FilterKey[]
  reactsToLabels: string[]
  note?: string
}

export const DRAWER_TABS: readonly DrawerTabMeta[] = [
  {
    id: "P1",
    buttonLabel: "P1–3 equipes",
    numberLabel: "P1–3",
    title: "Vários agentes no mesmo PR",
    question: "Quantos PRs envolvem mais de um agente, e quais duplas aparecem?",
    sliceLabel: "curado ≥100★",
    reactsTo: ["agent"],
    reactsToLabels: ["agente (destaca equipes)"],
  },
  {
    id: "P5",
    buttonLabel: "P5 atrito",
    numberLabel: "P5",
    title: "Atrito antes do merge",
    question: "Quantas correções os PRs aceitos precisaram? Curado, só PRs com merge.",
    sliceLabel: "curado ≥100★ · PRs com merge",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
    note: "Barras na escala do maior valor de cada bloco.",
  },
  {
    id: "P6",
    buttonLabel: "P6–7 concentração",
    numberLabel: "P6–7",
    title: "Concentração no universo (Lorenz/Gini)",
    question:
      "Que parcela dos PRs está nos repositórios mais ativos? x = % dos repositórios (maiores primeiro), y = % dos PRs.",
    sliceLabel: "universo · 957 mil repos",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
  },
  {
    id: "P12",
    buttonLabel: "P12 testes",
    numberLabel: "P12",
    title: "Testes e balanço de código",
    question: "Que agentes mexem em testes, e quem mais apaga do que adiciona? Curado.",
    sliceLabel: "curado ≥100★",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
    note: "Devin é o único agente com predomínio de deleções (63,1% deleções vs 36,9% adições).",
  },
  {
    id: "P13",
    buttonLabel: "P13 revisor IA",
    numberLabel: "P13",
    title: "Efeito do revisor de IA",
    question:
      "PRs revisados por bot de IA precisam de mais commits até o merge? Associação, não causa.",
    sliceLabel: "curado ≥100★",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
    note: "Atenção: associação, não causa. O controle 2×2 mostra aumento de commits com IA tanto sem quanto com revisão humana.",
  },
  {
    id: "P14",
    buttonLabel: "P14 issues",
    numberLabel: "P14",
    title: "PRs ligados a issues",
    question: "Quem trabalha a partir de issues, e o merge muda? Curado; associação, não causa.",
    sliceLabel: "curado ≥100★",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
    note: "Atenção: associação, não causa. PRs ligados a issues tendem a enfrentar tarefas mais complexas.",
  },
  {
    id: "P15",
    buttonLabel: "P15 estrelas",
    numberLabel: "P15",
    title: "Muro das estrelas (universo)",
    question: "A taxa de merge cai com as estrelas do repositório? Versão completa da cena 9.",
    sliceLabel: "universo · 0★ a >10k★",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
  },
  {
    id: "P16",
    buttonLabel: "P16 linguagens",
    numberLabel: "P16",
    title: "Em que linguagens cada agente atua (universo)",
    question:
      "Participação e taxa de merge de cada linguagem nos PRs do agente. Complementa a análise de aceitação por linguagem.",
    sliceLabel: "universo",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
  },
  {
    id: "P17",
    buttonLabel: "P17 inline",
    numberLabel: "P17",
    title: "Comentários linha a linha",
    question: "Quem recebe comentários inline por PR revisado, humanos ou bots? Curado.",
    sliceLabel: "curado ≥100★",
    reactsTo: ["agent"],
    reactsToLabels: ["agente"],
  },
]

// P1-3 builders
export function buildP1DistributionSpec(data: AggregatedData) {
  const rows = data.multiAgentTeams.distribution.map((d) => ({
    label: `${d.nAgents} ${d.nAgents === 1 ? "agente" : "agentes"}`,
    prs: d.prs,
    pct: d.pct,
    pctLabel: formatPercent(d.pct, 2),
  }))
  return {
    width: "container",
    height: { step: 26 },
    padding: labelRoom(64),
    data: { values: rows },
    encoding: {
      y: { field: "label", type: "nominal", sort: rows.map((r) => r.label), title: null },
    },
    layer: [
      {
        mark: { type: "bar", color: "#C9D1E2", cornerRadiusEnd: 3 },
        encoding: {
          x: {
            field: "pct",
            type: "quantitative",
            // a share never exceeds 100%: no "110" tick (V-28)
            scale: { domain: [0, 100], nice: false },
            axis: { values: [0, 25, 50, 75, 100] },
            title: "% dos PRs do curado",
          },
          tooltip: [
            { field: "label", title: "Composição" },
            { field: "prs", title: "PRs", format: "," },
            { field: "pct", title: "% do curado", format: ".2f" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "pct", type: "quantitative" },
          text: { field: "pctLabel", type: "nominal" },
        },
      },
    ],
  }
}

export function buildP1TeamsSpec(data: AggregatedData, focusAgents: readonly string[]) {
  const rows = data.multiAgentTeams.topTeams.slice(0, 8).map((t) => ({
    team: t.team,
    nAgents: t.nAgents,
    tier: t.nAgents === 2 ? "Dupla" : t.nAgents === 3 ? "Trio" : "Quarteto",
    prs: t.prs,
    pctMulti: t.pctMulti,
    inFocus: focusAgents.length === 0 || focusAgents.some((a) => t.team.includes(a)),
    prsLabel: formatInt(t.prs),
  }))
  return {
    width: "container",
    height: { step: 26 },
    padding: labelRoom(LABEL_ROOM),
    data: { values: rows },
    encoding: {
      y: {
        field: "team",
        type: "nominal",
        sort: rows.map((r) => r.team),
        title: null,
        axis: { labelLimit: 240 },
      },
    },
    layer: [
      {
        mark: { type: "bar", cornerRadiusEnd: 3 },
        encoding: {
          x: { field: "prs", type: "quantitative", title: "PRs multiagente" },
          color: {
            field: "tier",
            type: "nominal",
            title: "Tamanho",
            scale: {
              domain: ["Dupla", "Trio", "Quarteto"],
              range: ["#8F9BBD", "#CBD3E4", HIGHLIGHT_COLOR],
            },
            // below the plot so it never covers the largest value label (V-28)
            legend: { orient: "bottom", direction: "horizontal" },
          },
          opacity: { condition: { test: "datum.inFocus", value: 1 }, value: 0.25 },
          tooltip: [
            { field: "team", title: "Equipe" },
            { field: "prs", title: "PRs", format: "," },
            { field: "pctMulti", title: "% dos multiagente", format: ".2f" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "prs", type: "quantitative" },
          text: { field: "prsLabel", type: "nominal" },
          opacity: { condition: { test: "datum.inFocus", value: 1 }, value: 0.25 },
        },
      },
    ],
  }
}

export function buildP1BotsSpec(data: AggregatedData) {
  const rows = data.multiAgentTeams.externalBots.map((b) => ({
    bot: b.bot,
    prs: b.prs,
    pctCurated: b.pctCurated,
    label: formatPercent(b.pctCurated, 1),
  }))
  return {
    width: "container",
    height: { step: 26 },
    padding: labelRoom(LABEL_ROOM),
    data: { values: rows },
    encoding: {
      y: {
        field: "bot",
        type: "nominal",
        sort: rows.map((r) => r.bot),
        title: null,
        axis: { labelLimit: 220 },
      },
    },
    layer: [
      {
        mark: { type: "bar", color: "#5D6C95", cornerRadiusEnd: 3 },
        encoding: {
          x: { field: "pctCurated", type: "quantitative", title: "% dos PRs do curado" },
          tooltip: [
            { field: "bot", title: "Bot externo" },
            { field: "prs", title: "PRs revisados", format: "," },
            { field: "pctCurated", title: "% do curado", format: ".2f" },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 6, fontSize: 12, color: "#E8ECF4" },
        encoding: {
          x: { field: "pctCurated", type: "quantitative" },
          text: { field: "label", type: "nominal" },
        },
      },
    ],
  }
}

// P5 builders
export interface P5FrictionRow {
  agent: string
  mergedPrs: number
  medianCommits: number
  pctGt1Commit: number
  pctHumanChangesRequested: number
  pctForcePushGe1: number
}

export function buildP5FrictionRows(data: AggregatedData): P5FrictionRow[] {
  return AGENT_SPEED_ORDER.map((agent) => {
    const f = data.frictionFixes[agent]
    return {
      agent,
      mergedPrs: f?.mergedPrs ?? 0,
      medianCommits: f?.medianCommits ?? 0,
      pctGt1Commit: f?.pctGt1Commit ?? 0,
      pctHumanChangesRequested: f?.pctHumanChangesRequested ?? 0,
      pctForcePushGe1: f?.pctForcePushGe1 ?? 0,
    }
  })
}

// P6-7 builders
export function buildP6LorenzData(data: AggregatedData) {
  return {
    giniTodos: data.giniByScope.Todos ?? 0,
    giniByAgent: AGENT_SPEED_ORDER.map((agent) => ({
      agent,
      gini: data.giniByScope[agent] ?? 0,
    })),
    curves: data.paretoCurves,
    checkpoints: data.paretoCheckpoints,
    topRepos: data.topUniverseRepos,
  }
}

// P12 builders
export interface P12TestRow {
  agent: string
  prs: number
  pctWithTest: number
  mergeWithTest: number
  mergeWithoutTest: number
  pctAddShare: number
  pctDelShare: number
  testLabel: string
  mergeSummary: string
}

export function buildP12TestRows(data: AggregatedData): P12TestRow[] {
  return AGENT_SPEED_ORDER.map((agent) => {
    const t = data.testsBalance[agent]
    const pctWithTest = t?.pctWithTest ?? 0
    const mergeWithTest = t?.mergeWithTest ?? 0
    const mergeWithoutTest = t?.mergeWithoutTest ?? 0
    return {
      agent,
      prs: t?.prs ?? 0,
      pctWithTest,
      mergeWithTest,
      mergeWithoutTest,
      pctAddShare: t?.pctAddShare ?? 0,
      pctDelShare: t?.pctDelShare ?? 0,
      testLabel: formatPercent(pctWithTest, 1),
      mergeSummary: `${formatPercent(mergeWithoutTest, 0)} → ${formatPercent(mergeWithTest, 0)}`,
    }
  })
}

// P13 builders
export interface P13AiEffectRow {
  agent: string
  commitsWithoutAi: number
  commitsWithAi: number
  mergeWithoutAi: number
  mergeWithAi: number
  prsWithoutAi: number
  prsWithAi: number
  summaryLabel: string
}

export interface P13ControlRow {
  label: string
  hasHumanReview: number
  hasAiReview: number
  prs: number
  mergeRate: number
  meanCommitsMerged: number
  summaryLabel: string
}

export function buildP13AiEffectRows(data: AggregatedData): P13AiEffectRow[] {
  return AGENT_SPEED_ORDER.map((agent) => {
    const s0 = data.aiReviewerEffect[`${agent}|0`]
    const s1 = data.aiReviewerEffect[`${agent}|1`]
    const c0 = s0?.meanCommitsMerged ?? 0
    const c1 = s1?.meanCommitsMerged ?? 0
    return {
      agent,
      commitsWithoutAi: c0,
      commitsWithAi: c1,
      mergeWithoutAi: s0?.mergeRate ?? 0,
      mergeWithAi: s1?.mergeRate ?? 0,
      prsWithoutAi: s0?.prs ?? 0,
      prsWithAi: s1?.prs ?? 0,
      summaryLabel: `${c0.toFixed(1).replace(".", ",")} → ${c1.toFixed(1).replace(".", ",")}`,
    }
  })
}

export function buildP13ControlRows(data: AggregatedData): P13ControlRow[] {
  return data.humanAiControl.map((r) => {
    const label = `${r.hasHumanReview ? "Com humano" : "Sem humano"} · ${r.hasAiReview ? "Com IA" : "Sem IA"}`
    return {
      label,
      hasHumanReview: r.hasHumanReview,
      hasAiReview: r.hasAiReview,
      prs: r.prs,
      mergeRate: r.mergeRate,
      meanCommitsMerged: r.meanCommitsMerged,
      summaryLabel: `${r.meanCommitsMerged.toFixed(2).replace(".", ",")} commits · ${formatPercent(r.mergeRate, 0)}`,
    }
  })
}

// P14 builders
export interface P14IssueRow {
  agent: string
  prs: number
  prsWithIssue: number
  pctWithIssue: number
  mergeWithIssue: number
  mergeWithoutIssue: number
  issueToPrMedianHours: number
  pctLabel: string
  mergeSummary: string
  i2prLabel: string
}

export function buildP14IssueRows(data: AggregatedData): P14IssueRow[] {
  return AGENT_SPEED_ORDER.map((agent) => {
    const r = data.issueResolution[agent]
    const pctWithIssue = r?.pctWithIssue ?? 0
    const mergeWithIssue = r?.mergeWithIssue ?? 0
    const mergeWithoutIssue = r?.mergeWithoutIssue ?? 0
    const i2pr = r?.issueToPrMedianHours ?? 0
    return {
      agent,
      prs: r?.prs ?? 0,
      prsWithIssue: r?.prsWithIssue ?? 0,
      pctWithIssue,
      mergeWithIssue,
      mergeWithoutIssue,
      issueToPrMedianHours: i2pr,
      pctLabel: formatPercent(pctWithIssue, 1),
      mergeSummary: `${formatPercent(mergeWithoutIssue, 0)} → ${formatPercent(mergeWithIssue, 0)}`,
      i2prLabel: formatDuration(i2pr),
    }
  })
}

// P15 builders
export interface P15StarsWallRow {
  agent: string
  bucket: string
  bucketIndex: number
  mergeRate: number
  medianHours: number
  medianLabel: string
  prs: number
}

export function buildP15StarsWallRows(data: AggregatedData): P15StarsWallRow[] {
  const rows: P15StarsWallRow[] = []
  for (const agent of AGENTS) {
    const cells = data.starsWall[agent] ?? []
    data.starBuckets.forEach((bucket, idx) => {
      const cell = cells[idx] ?? { mergeRate: 0, medianHours: 0, prs: 0 }
      rows.push({
        agent,
        bucket,
        bucketIndex: idx,
        mergeRate: cell.mergeRate,
        medianHours: cell.medianHours,
        medianLabel: formatDuration(cell.medianHours),
        prs: cell.prs,
      })
    })
  }
  return rows
}

// P16 builders
export interface P16LanguageRow {
  agent: string
  language: string
  sharePct: number
  mergeRate: number
  prs: number
  shareLabel: string
  mergeLabel: string
}

export function buildP16LanguageRows(data: AggregatedData): P16LanguageRow[] {
  const rows: P16LanguageRow[] = []
  for (const agent of AGENTS) {
    const cells = data.universeLanguageByAgent[agent] ?? []
    data.universeLanguages.forEach((language, idx) => {
      const cell = cells[idx] ?? { sharePct: 0, prs: 0, mergeRate: 0 }
      rows.push({
        agent,
        language,
        sharePct: cell.sharePct,
        mergeRate: cell.mergeRate,
        prs: cell.prs,
        shareLabel: `${Math.round(cell.sharePct)}%`,
        mergeLabel: `${Math.round(cell.mergeRate)}%`,
      })
    })
  }
  return rows
}

// P17 builders
export interface P17AgentRow {
  agent: string
  userType: "User" | "Bot"
  userLabel: string
  inlineComments: number
  prsReviewed: number
  commentsPerReviewedPr: number
  replyRatePct: number
  label: string
}

export interface P17ExtensionRow {
  ext: string
  segment: "Humanos" | "Bots"
  comments: number
  totalComments: number
  order: number
}

export function buildP17AgentRows(data: AggregatedData): P17AgentRow[] {
  const rows: P17AgentRow[] = []
  for (const agent of AGENT_SPEED_ORDER) {
    for (const [userType, userLabel] of [
      ["User", "Humanos"],
      ["Bot", "Bots"],
    ] as const) {
      const stats = data.inlineByAgent[`${agent}|${userType}`] ?? {
        inlineComments: 0,
        prsReviewed: 0,
        commentsPerReviewedPr: 0,
        replyRatePct: 0,
      }
      const valStr = stats.commentsPerReviewedPr.toFixed(2).replace(".", ",")
      rows.push({
        agent,
        userType,
        userLabel,
        inlineComments: stats.inlineComments,
        prsReviewed: stats.prsReviewed,
        commentsPerReviewedPr: stats.commentsPerReviewedPr,
        replyRatePct: stats.replyRatePct,
        label:
          userType === "User"
            ? `${valStr} · ${formatPercent(stats.replyRatePct, 0)} resp.`
            : valStr,
      })
    }
  }
  return rows
}

export function buildP17ExtensionRows(data: AggregatedData): P17ExtensionRow[] {
  const rows: P17ExtensionRow[] = []
  for (const item of data.inlineTopExtensions.slice(0, 6)) {
    const totalComments = item.humanComments + item.botComments
    rows.push({
      ext: item.ext,
      segment: "Humanos",
      comments: item.humanComments,
      totalComments,
      order: 0,
    })
    rows.push({
      ext: item.ext,
      segment: "Bots",
      comments: item.botComments,
      totalComments,
      order: 1,
    })
  }
  return rows
}

export { AGENT_COLORS, NAVY_BG, OUTCOME_NAVY_COLORS, REVIEW_NAVY_COLORS }

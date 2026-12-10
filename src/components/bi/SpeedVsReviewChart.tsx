import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import { agentColorScale, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import type { MergeSummary, ReviewTypeRow } from "@/lib/types"
import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"

export interface SpeedVsReviewRow {
  agent: string
  medianHours: number
  pctHumanReview: number
  n: number
}

/**
 * Combines median time-to-merge with human review share per agent.
 */
export function prepareSpeedVsReviewRows(
  summary: MergeSummary[],
  reviewTypes: ReviewTypeRow[],
): SpeedVsReviewRow[] {
  const humanCounts = new Map<string, { human: number; total: number }>()

  reviewTypes.forEach((row) => {
    const entry = humanCounts.get(row.agent) ?? { human: 0, total: 0 }
    if (row.review_type === "human" || row.review_type === "human_changes") {
      entry.human += row.count
    }
    entry.total = Math.max(entry.total, row.total_agent)
    humanCounts.set(row.agent, entry)
  })

  return summary.map((item) => {
    const rev = humanCounts.get(item.agent)
    const pctHumanReview = rev && rev.total > 0 ? rev.human / rev.total : 0
    return {
      agent: item.agent,
      medianHours: item.median,
      pctHumanReview,
      n: item.n,
    }
  })
}

export default function SpeedVsReviewChart({
  summary,
  reviewTypes,
}: {
  summary: MergeSummary[]
  reviewTypes: ReviewTypeRow[]
}) {
  const { focusAgents, toggleAgent } = useFilters()

  const rows = useMemo(() => prepareSpeedVsReviewRows(summary, reviewTypes), [summary, reviewTypes])

  const spec = useMemo(
    () => ({
      width: "container",
      height: 280,
      data: { values: rows },
      params: [...AGENT_FOCUS_PARAMS],
      encoding: {
        x: {
          field: "medianHours",
          type: "quantitative",
          scale: { type: "log" },
          title: "Mediana até o merge (horas, escala log)",
        },
        y: {
          field: "pctHumanReview",
          type: "quantitative",
          scale: { domain: [0, 1] },
          title: "% com revisão humana",
          axis: { format: "%" },
        },
        color: {
          field: "agent",
          type: "nominal",
          title: "Agente",
          scale: agentColorScale,
          legend: null,
        },
        opacity: agentOpacity(),
      },
      layer: [
        {
          mark: {
            type: "circle",
            size: 220,
            cursor: "pointer",
            stroke: NAVY_BG,
            strokeWidth: 1.5,
          },
          encoding: {
            tooltip: [
              { field: "agent", title: "Agente" },
              { field: "medianHours", title: "Mediana até merge (h)", format: ".2f" },
              { field: "pctHumanReview", title: "Com revisão humana", format: ".1%" },
              { field: "n", title: "PRs integrados", format: "," },
            ],
          },
        },
        {
          mark: {
            type: "text",
            align: "left",
            dx: 10,
            dy: -4,
            fontSize: 13,
            fontWeight: 600,
          },
          encoding: {
            text: { field: "agent", type: "nominal" },
          },
        },
      ],
    }),
    [rows],
  )

  return (
    <div>
      <VegaChart
        spec={spec}
        signalValues={{ focusAgents }}
        hoverSignal="hoverAgent"
        onClick={(datum, item) => {
          const agent = agentFromClick(datum, item)
          if (agent) toggleAgent(agent)
        }}
        onHover={(datum, item) => setHoveredAgent(agentFromClick(datum, item))}
      />
      <p style={{ margin: "8px 0 0", fontSize: "13px", color: HIGHLIGHT_COLOR, fontWeight: 600 }}>
        Correlação de Spearman: ρ = 0,83 (n = 6 agentes). Associação não implica causalidade.
      </p>
    </div>
  )
}

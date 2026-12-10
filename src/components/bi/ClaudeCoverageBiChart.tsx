import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import type { ClaudeFilterCoverageRaw } from "@/data/aggregations"
import { AGENT_COLORS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import { PT_BR_MONTH_LABEL_EXPR } from "@/lib/locale"
import { fmtInt } from "@/lib/vegaHelpers"
import { formatMonthLabel } from "@/components/story-charts/d3Helpers"

export const SIGNAL_TYPES = [
  { key: "so_coauth", label: "Só Co-Authored-By", color: AGENT_COLORS["Claude Code"] },
  { key: "ambos", label: "Ambos os sinais", color: HIGHLIGHT_COLOR },
  { key: "ganho_liquido", label: "Ganho líquido (novo filtro)", color: "#73A6CF" },
  { key: "outros", label: "Outros sinais", color: "#5D6C95" },
] as const

/** Pure Vega-Lite spec for the Claude Code coverage card (testable without React). */
export function buildClaudeCoverageSpec(rows: unknown[]) {
  return {
    width: "container",
    height: 250,
    data: { values: rows },
    mark: {
      type: "bar",
      cursor: "pointer",
      stroke: NAVY_BG,
      strokeWidth: 0.6,
    },
    encoding: {
      x: {
        field: "month",
        type: "ordinal",
        title: "Mês",
        // V-06: "fev/25" like the narrative; horizontal labels thinned by parity when crowded.
        axis: { labelExpr: PT_BR_MONTH_LABEL_EXPR, labelAngle: 0, labelOverlap: "parity" },
      },
      y: {
        field: "prs",
        type: "quantitative",
        // Título curto cabe na altura do gráfico; "Claude Code · universo" já está no cartão (V-05).
        title: "PRs por mês",
        axis: { format: "~s" },
      },
      color: {
        field: "signal",
        type: "nominal",
        title: "Sinal de detecção",
        scale: {
          domain: SIGNAL_TYPES.map((s) => s.label),
          range: SIGNAL_TYPES.map((s) => s.color),
        },
        legend: { orient: "bottom", direction: "horizontal", columns: 2, labelLimit: 220 },
      },
      order: { field: "order", type: "quantitative" },
      opacity: {
        field: "opacity",
        type: "quantitative",
        scale: { domain: [0, 1], range: [0, 1] },
        legend: null,
      },
      tooltip: [
        { field: "monthLabel", title: "Mês" },
        { field: "signal", title: "Sinal" },
        { field: "prs", title: "PRs", format: "," },
        { field: "total", title: "Total no mês", format: "," },
      ],
    },
  }
}

export default function ClaudeCoverageBiChart({ data }: { data: ClaudeFilterCoverageRaw }) {
  const { focusAgents, filters, toggleAgent } = useFilters()
  const { range } = filters

  const isDimmedByAgent = focusAgents.length > 0 && !focusAgents.includes("Claude Code")

  const rows = useMemo(() => {
    const startMonth = range ? range[0].slice(0, 7) : null
    const endMonth = range ? range[1].slice(0, 7) : null

    return data.monthly_signals.flatMap((m) => {
      const inRange = !startMonth || !endMonth || (m.month >= startMonth && m.month <= endMonth)
      return SIGNAL_TYPES.map((sig, order) => ({
        month: m.month,
        monthLabel: formatMonthLabel(m.month),
        signal: sig.label,
        order,
        prs: m[sig.key],
        total: m.total,
        opacity: inRange ? 1 : 0.25,
      }))
    })
  }, [data.monthly_signals, range])

  const spec = useMemo(() => buildClaudeCoverageSpec(rows), [rows])

  return (
    <div style={{ opacity: isDimmedByAgent ? 0.28 : 1, transition: "opacity 0.2s ease" }}>
      <VegaChart spec={spec} onClick={() => toggleAgent("Claude Code")} />

      <div
        style={{
          marginTop: "10px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "8px",
        }}
      >
        {data.curated_bias.map((bias) => (
          <div
            key={bias.grupo}
            style={{
              padding: "8px 12px",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              fontSize: "13px",
              color: "#E8ECF4",
            }}
          >
            <div style={{ fontWeight: 700, color: "#FFFFFF" }}>{bias.grupo}</div>
            <div style={{ color: "#C9D1E2" }}>
              {fmtInt(bias.prs)} PRs · merge {bias.merge_rate_pct.toFixed(1).replace(".", ",")}% ·
              mediana {bias.med_merge_h.toFixed(1).replace(".", ",")} h
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

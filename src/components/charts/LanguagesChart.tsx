import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import type { LanguageRow } from "@/lib/types"
import { AGENTS, HIGHLIGHT_COLOR, NAVY_BG, NAVY_SEQUENTIAL_SCALE } from "@/lib/colors"
import { useFilters, type Filters } from "@/context/FilterContext"

export const MIN_RESOLVED_LANGUAGE_PRS = 30

const LAST = ["Outras", "Desconhecida"]

export interface LanguageCell {
  language: string
  agent: string
  merged: number
  closed: number
  open: number
  resolved: number
  rate: number
  op: number
  selw: number
  label: string
}

/**
 * Pure aggregation for LanguagesChart:
 * - computes resolved merge rate = merged / (merged + closed)
 * - omits cells with resolved < 30 (CHRT-012)
 */
export function prepareLanguageCells(
  data: LanguageRow[],
  filters: Pick<Filters, "agents" | "language">,
): {
  rows: LanguageCell[]
  langOrder: string[]
} {
  const map = new Map<
    string,
    { language: string; agent: string; merged: number; closed: number; open: number }
  >()

  data.forEach((r) => {
    const key = `${r.language}|${r.agent}`
    let cell = map.get(key)
    if (!cell) {
      cell = { language: r.language, agent: r.agent, merged: 0, closed: 0, open: 0 }
      map.set(key, cell)
    }

    const count = Number(r.count) || 0
    if (r.outcome === "merged") cell.merged += count
    else if (r.outcome === "closed") cell.closed += count
    else if (r.outcome === "open") cell.open += count
  })

  const totals = new Map<string, number>()
  const qualified: Array<{
    language: string
    agent: string
    merged: number
    closed: number
    open: number
    resolved: number
    rate: number
  }> = []

  map.forEach((cell) => {
    const resolved = cell.merged + cell.closed
    totals.set(
      cell.language,
      (totals.get(cell.language) ?? 0) + cell.merged + cell.closed + cell.open,
    )

    if (resolved < MIN_RESOLVED_LANGUAGE_PRS) return

    qualified.push({
      ...cell,
      resolved,
      rate: cell.merged / resolved,
    })
  })

  const real = [...totals.keys()].filter((item) => !LAST.includes(item))
  real.sort((a, b) => (totals.get(b) ?? 0) - (totals.get(a) ?? 0))

  const rows: LanguageCell[] = qualified.map((cell) => {
    let opacity = 1
    if (filters.agents.length > 0 && !filters.agents.includes(cell.agent)) {
      opacity *= 0.25
    }
    if (filters.language && cell.language !== filters.language) {
      opacity *= 0.4
    }

    const percentage = Math.round(cell.rate * 100)
    return {
      ...cell,
      op: opacity,
      selw: filters.language === cell.language ? 2.5 : 0,
      label: `${percentage}%`,
    }
  })

  return {
    rows,
    langOrder: [...real, ...LAST.filter((item) => totals.has(item))],
  }
}

/** Pure Vega-Lite spec for the language × agent heatmap (testable without React). */
export function buildLanguagesSpec(rows: LanguageCell[], langOrder: string[]) {
  return {
    width: "container",
    height: { step: 28 },
    data: { values: rows },
    encoding: {
      x: {
        field: "agent",
        type: "nominal",
        sort: [...AGENTS],
        title: null,
        axis: {
          orient: "top",
          labelAngle: 0,
          labelFontSize: 12,
          // "Claude Code" em duas linhas: colunas estreitas sem sobreposição (V-01).
          labelExpr: "split(datum.label, ' ')",
          labelLineHeight: 13,
          // Vega desenha a 2ª linha abaixo da base: folga para não tocar as células.
          labelPadding: 19,
        },
      },
      y: {
        field: "language",
        type: "nominal",
        sort: langOrder,
        title: null,
        axis: { labelFontSize: 12 },
      },
    },
    layer: [
      {
        mark: {
          type: "rect",
          cursor: "pointer",
          stroke: NAVY_BG,
        },
        encoding: {
          color: {
            field: "rate",
            type: "quantitative",
            title: "Taxa de merge (resolvidos)",
            scale: {
              domain: [0, 1],
              range: [...NAVY_SEQUENTIAL_SCALE],
            },
            // Legenda abaixo da grade libera a largura do cartão para as colunas (V-01).
            legend: {
              format: "%",
              orient: "bottom",
              direction: "horizontal",
              gradientLength: 180,
              titleLimit: 260,
            },
          },
          opacity: {
            field: "op",
            type: "quantitative",
            scale: { domain: [0, 1], range: [0, 1] },
            legend: null,
          },
          stroke: {
            condition: { test: "datum.selw > 0", value: HIGHLIGHT_COLOR },
            value: NAVY_BG,
          },
          strokeWidth: {
            condition: { test: "datum.selw > 0", value: 2.5 },
            value: 1,
          },
          tooltip: [
            { field: "language", title: "Linguagem" },
            { field: "agent", title: "Agente" },
            { field: "rate", title: "Taxa de merge (entre resolvidos)", format: ".1%" },
            { field: "resolved", title: "PRs resolvidos", format: "," },
            { field: "merged", title: "Integrados", format: "," },
            { field: "closed", title: "Fechados sem merge", format: "," },
            { field: "open", title: "Abertos (fora da taxa)", format: "," },
          ],
        },
      },
      {
        mark: {
          type: "text",
          fontSize: 11,
          fontWeight: 600,
          baseline: "middle",
        },
        encoding: {
          text: { field: "label", type: "nominal" },
          color: {
            condition: { test: "datum.rate > 0.55", value: "#0F1526" },
            value: "#FFFFFF",
          },
          opacity: {
            field: "op",
            type: "quantitative",
            scale: { domain: [0, 1], range: [0, 1] },
            legend: null,
          },
        },
      },
    ],
  }
}

export default function LanguagesChart({ data }: { data: LanguageRow[] }) {
  const { focusFilters, toggleLanguage } = useFilters()

  const { rows, langOrder } = useMemo(
    () => prepareLanguageCells(data, focusFilters),
    [data, focusFilters],
  )

  const spec = useMemo(() => buildLanguagesSpec(rows, langOrder), [rows, langOrder])

  return (
    <div>
      <VegaChart
        spec={spec}
        onClick={(datum) => {
          if (datum?.language) toggleLanguage(datum.language)
        }}
      />
      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>
        Base: % de merge entre PRs resolvidos (integrados ÷ integrados + fechados sem merge).
        Células com menos de {MIN_RESOLVED_LANGUAGE_PRS} PRs resolvidos são omitidas. Clique numa
        célula para filtrar por linguagem.
      </p>
    </div>
  )
}

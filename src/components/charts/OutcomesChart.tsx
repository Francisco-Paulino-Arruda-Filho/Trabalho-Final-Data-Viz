import { useMemo, useState } from "react"

import VegaChart from "@/components/VegaChart"

import type { OutcomeRow } from "@/lib/types"

import {
  AGENTS,
  HIGHLIGHT_COLOR,
  NAVY_BG,
  OUTCOMES,
  OUTCOME_COLORS,
  OUTCOME_LABEL_EXPR,
} from "@/lib/colors"

import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"
import { prepareOutcomeRows } from "@/lib/outcomeChart"

import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"

type Mode = "percent" | "count"

/** Segments below this share (in %) get no inline label; the value stays in the tooltip (V-03). */
export const OUTCOME_LABEL_MIN_PCT = 10

export function outcomeLabelVisible(percentage: number) {
  return percentage >= OUTCOME_LABEL_MIN_PCT
}

/** Inline label color per outcome, chosen for >= 4.5:1 on OUTCOME_COLORS. */
export const OUTCOME_LABEL_TEXT_COLORS: Record<(typeof OUTCOMES)[number], string> = {
  merged: "#1B2340",
  closed: "#1B2340",
  open: "#FFFFFF",
}

export default function OutcomesChart({ data }: { data: OutcomeRow[] }) {
  const { focusAgents, toggleAgent } = useFilters()

  const [mode, setMode] = useState<Mode>("percent")

  // ======================================================
  // 1. PREPARAÇÃO DOS DADOS
  // ======================================================

  const { rows, order, rates } = useMemo(() => {
    const prepared = prepareOutcomeRows(data, AGENTS)
    const rates = new Map<string, number>()
    prepared.forEach((row) => {
      if (row.resolvedMergeRate !== null) rates.set(row.agent, row.resolvedMergeRate)
    })
    const order = [...rates.keys()].sort((a, b) => (rates.get(b) ?? 0) - (rates.get(a) ?? 0))
    return {
      order,
      rates,
      rows: prepared.map((row) => ({ ...row, ord: OUTCOMES.indexOf(row.outcome) })),
    }
  }, [data])

  // ======================================================
  // 3. ESPECIFICAÇÃO VEGA-LITE
  // ======================================================

  const spec = useMemo(() => buildOutcomesSpec({ rows, order, mode }), [rows, order, mode])

  // ======================================================
  // 4. EVENTOS
  // ======================================================

  function handleAgentHover(datum: unknown, item: unknown) {
    setHoveredAgent(agentFromClick(datum, item))
  }

  // ======================================================
  // 5. RENDERIZAÇÃO
  // ======================================================

  return (
    <div>
      <div
        role="group"
        aria-label="Escala das barras"
        style={{
          display: "inline-flex",
          marginBottom: "10px",
          border: "1px solid rgba(255, 255, 255, 0.2)",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      >
        <button
          type="button"
          aria-pressed={mode === "percent"}
          onClick={() => setMode("percent")}
          style={{
            minHeight: "36px",
            padding: "4px 14px",
            border: 0,
            background: mode === "percent" ? HIGHLIGHT_COLOR : "rgba(255, 255, 255, 0.06)",
            color: mode === "percent" ? "#1B2340" : "#E8ECF4",
            fontWeight: mode === "percent" ? 700 : 500,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Proporção
        </button>

        <button
          type="button"
          aria-pressed={mode === "count"}
          onClick={() => setMode("count")}
          style={{
            minHeight: "36px",
            padding: "4px 14px",
            border: 0,
            background: mode === "count" ? HIGHLIGHT_COLOR : "rgba(255, 255, 255, 0.06)",
            color: mode === "count" ? "#1B2340" : "#E8ECF4",
            fontWeight: mode === "count" ? 700 : 500,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Quantidade
        </button>
      </div>

      <p style={{ margin: "0 0 8px", fontSize: "13px", color: "#C9D1E2" }}>
        Base: todos os PRs do agente, com abertos. A taxa de merge no tooltip considera apenas PRs
        resolvidos (integrados ÷ integrados + fechados sem merge).
      </p>

      <VegaChart
        spec={spec}
        signalValues={{ focusAgents }}
        hoverSignal="hoverAgent"
        onClick={(datum, item) => {
          const agent = agentFromClick(datum, item)

          if (agent) {
            toggleAgent(agent)
          }
        }}
        onHover={handleAgentHover}
      />

      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>
        Ordenado pela taxa de merge entre PRs resolvidos:{" "}
        {order
          .map((agent) => `${agent} ${((rates.get(agent) ?? 0) * 100).toFixed(0)}%`)
          .join(" · ")}
        .
      </p>
    </div>
  )
}

/** Pure Vega-Lite spec for the outcomes card (testable without React). */
export function buildOutcomesSpec({
  rows,
  order,
  mode,
}: {
  rows: unknown[]
  order: string[]
  mode: Mode
}) {
  {
    const pct = mode === "percent"

    return {
      width: "container",

      height: {
        step: 36,
      },

      data: {
        values: rows,
      },

      params: [...AGENT_FOCUS_PARAMS],

      encoding: {
        y: {
          field: "agent",
          type: "nominal",
          sort: order,
          title: null,

          axis: {
            labelFontSize: 12,
          },
        },

        x: {
          field: "count",
          type: "quantitative",

          stack: pct ? "normalize" : "zero",

          title: pct ? "Proporção dos PRs do agente" : "Quantidade de PRs",

          axis: {
            format: pct ? "%" : "~s",
          },
        },

        color: {
          field: "outcome",
          type: "nominal",
          title: "Desfecho",

          scale: {
            domain: [...OUTCOMES],
            range: OUTCOME_COLORS,
          },

          legend: {
            labelExpr: OUTCOME_LABEL_EXPR,
            orient: "bottom",
            direction: "vertical",
          },
        },

        order: {
          field: "ord",
          type: "quantitative",
        },

        // Dirigida pelos params focusAgents / hoverAgent.
        opacity: agentOpacity(),
      },

      layer: [
        // Barras empilhadas
        {
          mark: {
            type: "bar",
            cursor: "pointer",
            stroke: NAVY_BG,
            strokeWidth: 1,
          },

          encoding: {
            tooltip: [
              {
                field: "agent",
                title: "Agente",
              },
              {
                field: "outcome",
                title: "Desfecho",
              },
              {
                field: "count",
                title: "PRs",
                format: ",",
              },
              {
                field: "percentage",
                title: "% do agente",
                format: ".1f",
              },
              {
                field: "total_agent",
                title: "Base do percentual: todos os PRs",
                format: ",",
              },
              {
                field: "resolvedTotal",
                title: "Base da taxa: PRs resolvidos",
                format: ",",
              },
              {
                field: "resolvedMergeRate",
                title: "Taxa de merge (integrados ÷ resolvidos)",
                format: ".1%",
              },
            ],
          },
        },

        // Rótulos das proporções
        ...(pct
          ? [
              {
                transform: [
                  {
                    filter: `datum.percentage >= ${OUTCOME_LABEL_MIN_PCT}`,
                  },
                  {
                    calculate: "format(datum.percentage, '.0f') + '%'",
                    as: "label",
                  },
                ],

                mark: {
                  type: "text",
                  align: "right",
                  dx: -5,
                  fontSize: 11,
                  fontWeight: 600,
                },

                encoding: {
                  text: {
                    field: "label",
                    type: "nominal",
                  },

                  // Cor por condição (não por campo) para não compartilhar a escala de cor do desfecho.
                  color: {
                    condition: {
                      test: "datum.outcome === 'open'",
                      value: OUTCOME_LABEL_TEXT_COLORS.open,
                    },
                    value: OUTCOME_LABEL_TEXT_COLORS.merged,
                  },
                },
              },
            ]
          : []),
      ],
    }
  }
}

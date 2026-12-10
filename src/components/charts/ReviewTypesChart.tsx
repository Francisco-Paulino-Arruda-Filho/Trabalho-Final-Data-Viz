import { useMemo, useState } from "react"

import VegaChart from "@/components/VegaChart"

import type { ReviewTypeRow } from "@/lib/types"

import {
  AGENTS,
  HIGHLIGHT_COLOR,
  NAVY_BG,
  REVIEW_TYPES,
  reviewTypeColorScale,
  REVIEW_TYPE_LABEL_EXPR,
} from "@/lib/colors"

import { AGENT_FOCUS_PARAMS, agentFromClick, agentOpacity } from "@/lib/vegaHelpers"

import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"

// ======================================================
// 1. MODOS DE VISUALIZAÇÃO
// ======================================================

type Mode = "percent" | "count"

// ======================================================
// 2. COMPONENTE
// ======================================================

export default function ReviewTypesChart({ data }: { data: ReviewTypeRow[] }) {
  const { focusAgents, toggleAgent } = useFilters()

  const [mode, setMode] = useState<Mode>("percent")

  // ====================================================
  // 3. PREPARAÇÃO DOS DADOS
  // ====================================================

  const rows = useMemo(
    () =>
      data.map((row) => ({
        ...row,
        reviewOrder: REVIEW_TYPES.indexOf(row.review_type as (typeof REVIEW_TYPES)[number]),
      })),
    [data],
  )

  // ====================================================
  // 5. ESPECIFICAÇÃO VEGA-LITE
  // ====================================================

  const spec = useMemo(() => {
    const percentage = mode === "percent"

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
          sort: [...AGENTS],
          title: null,
        },

        x: {
          field: "count",
          type: "quantitative",

          stack: percentage ? "normalize" : "zero",

          title: percentage ? "Proporção dos PRs do agente" : "Quantidade de PRs",

          axis: {
            format: percentage ? "%" : "~s",
          },
        },

        color: {
          field: "review_type",
          type: "nominal",
          title: "Tipo de revisão",

          scale: reviewTypeColorScale,

          legend: {
            labelExpr: REVIEW_TYPE_LABEL_EXPR,
          },
        },

        order: {
          field: "reviewOrder",
          type: "quantitative",
        },

        // Dirigida pelos params focusAgents / hoverAgent.
        opacity: agentOpacity(),
      },

      layer: [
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
                field: "review_type",
                title: "Tipo de revisão",
                type: "nominal",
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
                title: "Total de PRs do agente",
                format: ",",
              },
            ],
          },
        },
      ],
    }
  }, [rows, mode])

  // ====================================================
  // 6. EVENTOS
  // ====================================================

  function handleAgentHover(datum: unknown, item: unknown) {
    setHoveredAgent(agentFromClick(datum, item))
  }

  // ====================================================
  // 7. RENDERIZAÇÃO
  // ====================================================

  return (
    <div>
      <div
        role="group"
        aria-label="Escala dos tipos de revisão"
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
        As categorias representam a classificação de revisão fornecida no dataset. Passe o mouse
        sobre um agente para destacá-lo nas demais perspectivas ou clique para filtrar o agente.
      </p>
    </div>
  )
}

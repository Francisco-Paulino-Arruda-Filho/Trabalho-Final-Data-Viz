import { useMemo } from "react"

import VegaChart from "@/components/VegaChart"

import { DETECTION_COLORS } from "@/lib/colors"
import { summarizeDetection, type DetectionRow } from "@/lib/detectionGap"

const fmtRatio = (value: number | null) =>
  value === null
    ? "—"
    : `${value.toLocaleString("pt-BR", { maximumFractionDigits: value < 10 ? 2 : 1 })}×`

export default function DetectionGapChart({ data }: { data: DetectionRow[] }) {
  const summary = useMemo(() => summarizeDetection(data), [data])

  const spec = useMemo(
    () => ({
      width: "container",
      height: 260,
      data: { values: summary.bars },
      mark: { type: "bar" },
      encoding: {
        x: {
          field: "month",
          type: "ordinal",
          title: "Mês de criação do PR",
          axis: { labelAngle: 0 },
        },
        xOffset: { field: "source", type: "nominal", sort: ["AIDev", "Busca"] },
        y: { field: "prs", type: "quantitative", title: "PRs do Claude Code" },
        color: {
          field: "source",
          type: "nominal",
          title: "Fonte",
          scale: { domain: ["AIDev", "Busca"], range: DETECTION_COLORS },
        },
        tooltip: [
          { field: "month", title: "Mês" },
          { field: "source", title: "Fonte" },
          { field: "prs", title: "PRs", format: "," },
        ],
      },
    }),
    [summary],
  )

  return (
    <div>
      <p
        style={{
          margin: "0 0 12px",
          display: "flex",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: "8px",
          color: "#E8ECF4",
        }}
      >
        <strong style={{ fontSize: "36px", lineHeight: 1, color: "#FFFFFF" }}>
          {fmtRatio(summary.ratio)}
        </strong>
        <span>o volume do AIDev é o que a busca pela assinatura na descrição encontra</span>
      </p>

      {summary.failed.length > 0 && (
        <p
          role="alert"
          style={{
            margin: "0 0 12px",
            padding: "8px 12px",
            borderLeft: "3px solid #F2C14E",
            background: "rgba(242, 193, 78, 0.12)",
            color: "#F2C14E",
            fontSize: "13px",
            borderRadius: "4px",
          }}
        >
          A calibração falhou em {summary.failed.join(" e ")}: parte da diferença pode vir do método
          de busca, e não só da assinatura.
        </p>
      )}

      <VegaChart spec={spec} />

      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>
        Auditoria histórica do AIDev v4 (mar–set/2025) no universo completo, separada do snapshot
        atualizado exibido nos demais gráficos. Controles, busca ÷ AIDev:{" "}
        {summary.controls.map((c) => `${c.agent} ${fmtRatio(c.ratio)}`).join(", ")}. Réplica da
        consulta do AIDev para o Claude Code: {fmtRatio(summary.replicaRatio)}. A busca é de
        dezembro de 2026, não vê mensagens de commit e pode incluir PRs que apenas citam a frase.
      </p>
    </div>
  )
}

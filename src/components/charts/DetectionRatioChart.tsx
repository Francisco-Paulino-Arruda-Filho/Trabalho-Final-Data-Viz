import VegaChart from "@/components/VegaChart"

import { AGENT_COLORS } from "@/lib/colors"
import type { DetectionRow } from "@/lib/detectionGap"

const AGENTS = ["Claude Code", "Codex", "Devin"]

export default function DetectionRatioChart({ data }: { data: DetectionRow[] }) {
  const spec = {
    width: "container",
    height: 240,
    data: { values: data },
    transform: [
      { filter: { field: "query", oneOf: ["Q2", "C1", "C2"] } },
      { filter: "datum.aidev > 0" },
      { calculate: "{Q2: 'Claude Code', C1: 'Codex', C2: 'Devin'}[datum.query]", as: "agent" },
      { calculate: "datum.search / datum.aidev", as: "ratio" },
    ],
    mark: { type: "line", point: true },
    encoding: {
      x: { field: "month", type: "ordinal", title: "Mês", axis: { labelAngle: 0 } },
      y: { field: "ratio", type: "quantitative", title: "Busca ÷ AIDev" },
      color: {
        field: "agent",
        type: "nominal",
        title: "Agente",
        scale: { domain: AGENTS, range: AGENTS.map((agent) => AGENT_COLORS[agent]) },
      },
      tooltip: [
        { field: "agent", title: "Agente" },
        { field: "month", title: "Mês" },
        { field: "ratio", title: "Busca ÷ AIDev", format: ".2f" },
      ],
    },
  }

  return <VegaChart spec={spec} />
}

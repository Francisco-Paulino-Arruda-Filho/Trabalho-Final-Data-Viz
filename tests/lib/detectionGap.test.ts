import { describe, expect, it } from "bun:test"
import { summarizeDetection, type DetectionRow } from "@/lib/detectionGap"

const row = (query: string, month: string, aidev: number, search: number): DetectionRow => ({
  query,
  month,
  aidev,
  search,
})

const rows = [
  row("Q1", "2025-03", 10, 20),
  row("Q2", "2025-03", 10, 40),
  row("Q2", "2025-04", 30, 60),
  row("C1", "2025-03", 100, 95),
  row("C1", "2025-04", 100, 105),
  row("C2", "2025-03", 100, 200),
  row("C2", "2025-04", 100, 110),
]

describe("subcontagem do Claude Code", () => {
  it("calcula a razão pelo total da janela, não pela média dos meses", () => {
    const summary = summarizeDetection(rows)

    expect(summary.ratio).toBe(2.5)
    expect(summary.replicaRatio).toBe(2)
  })

  it("gera uma barra do AIDev e uma da busca por mês, usando a Q2", () => {
    expect(summarizeDetection(rows).bars).toEqual([
      { month: "2025-03", source: "AIDev", prs: 10 },
      { month: "2025-03", source: "Busca", prs: 40 },
      { month: "2025-04", source: "AIDev", prs: 30 },
      { month: "2025-04", source: "Busca", prs: 60 },
    ])
  })

  it("reprova a calibração só quando mais da metade dos meses foge de 0,8 a 1,2", () => {
    expect(summarizeDetection(rows).failed).toEqual([])

    const bad = [...rows, row("C2", "2025-05", 100, 300)]

    expect(summarizeDetection(bad).failed).toEqual(["Devin"])
  })
})

import { describe, expect, it } from "bun:test"
import { prepareMonthlyRows } from "@/lib/monthlyChartData"
import type { MonthlyRow } from "@/lib/types"

const rows: MonthlyRow[] = [
  { month: "2024-12", agent: "Codex", prs: 8 },
  { month: "2025-01", agent: "Codex", prs: 10 },
  { month: "2025-10", agent: "Codex", prs: 2 },
]

describe("CHRT-009: cobertura mensal", () => {
  it("marca somente os meses de borda como parciais e preserva os valores observados", () => {
    const result = prepareMonthlyRows(rows)

    expect(result.rows.map(({ month, partial, prs }) => ({ month, partial, prs }))).toEqual([
      { month: "2024-12", partial: true, prs: 8 },
      { month: "2025-01", partial: false, prs: 10 },
      { month: "2025-10", partial: true, prs: 2 },
    ])
  })

  it("não marca nenhum mês como parcial quando não há dados", () => {
    expect(prepareMonthlyRows([])).toEqual({ rows: [], ticks: [] })
  })

  it("usa dateMin e dateMax para marcar apenas meses de borda realmente incompletos", () => {
    const rows2026: MonthlyRow[] = [
      { month: "2024-12", agent: "Devin", prs: 72 },
      { month: "2025-01", agent: "Devin", prs: 444 },
      { month: "2026-03", agent: "Devin", prs: 1000 },
    ]
    const result = prepareMonthlyRows(rows2026, {
      dateMin: "2024-12-24",
      dateMax: "2026-03-31",
    })

    expect(result.rows.map(({ month, partial }) => ({ month, partial }))).toEqual([
      { month: "2024-12", partial: true },
      { month: "2025-01", partial: false },
      { month: "2026-03", partial: false },
    ])
  })

  it("não marca nenhum mês como parcial quando dateMin inicia no dia 01 e dateMax fecha fevereiro não bissexto no dia 28", () => {
    const rowsComplete: MonthlyRow[] = [
      { month: "2025-01", agent: "Devin", prs: 100 },
      { month: "2025-02", agent: "Devin", prs: 200 },
    ]
    const result = prepareMonthlyRows(rowsComplete, {
      dateMin: "2025-01-01",
      dateMax: "2025-02-28",
    })

    expect(result.rows.map(({ month, partial }) => ({ month, partial }))).toEqual([
      { month: "2025-01", partial: false },
      { month: "2025-02", partial: false },
    ])
  })
})

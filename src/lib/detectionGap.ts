/** Linha de public/data/detection_gap.json (gerado de data/comparacao.csv). */
export interface DetectionRow {
  query: string
  month: string
  aidev: number
  search: number
}

const CONTROLS = { C1: "Codex", C2: "Devin" } as const

function totalRatio(rows: DetectionRow[]) {
  const aidev = rows.reduce((sum, row) => sum + row.aidev, 0)
  const search = rows.reduce((sum, row) => sum + row.search, 0)

  return aidev > 0 ? search / aidev : null
}

function outOfRange(row: DetectionRow) {
  const ratio = totalRatio([row])

  return ratio === null || ratio < 0.8 || ratio > 1.2
}

export function summarizeDetection(rows: DetectionRow[]) {
  const of = (query: string) => rows.filter((row) => row.query === query)
  const main = of("Q2")

  const controls = Object.entries(CONTROLS).map(([query, agent]) => ({
    agent,
    ratio: totalRatio(of(query)),
    failed: of(query).filter(outOfRange).length > of(query).length / 2,
  }))

  return {
    ratio: totalRatio(main),
    replicaRatio: totalRatio(of("Q1")),
    controls,
    failed: controls.filter((control) => control.failed).map((control) => control.agent),
    bars: main.flatMap((row) => [
      { month: row.month, source: "AIDev", prs: row.aidev },
      { month: row.month, source: "Busca", prs: row.search },
    ]),
  }
}

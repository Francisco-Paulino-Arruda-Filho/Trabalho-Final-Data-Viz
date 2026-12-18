import { describe, expect, it } from "bun:test"
import { AGENTS } from "@/lib/colors"
import {
  buildSpeedVsReviewSpec,
  SPEED_REVIEW_LABEL_PLACEMENT,
} from "@/components/bi/SpeedVsReviewChart"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

const rows = AGENTS.map((agent, i) => ({
  agent,
  medianHours: i + 1,
  pctHumanReview: 0.1 * i,
  n: 10,
}))

describe("SpeedVsReviewChart (V-25)", () => {
  const spec: AnySpec = buildSpeedVsReviewSpec(rows)
  const textLayers = spec.layer.filter((l: AnySpec) => l.mark.type === "text")

  it("CHRT-015: todo agente tem posição de rótulo definida", () => {
    AGENTS.forEach((agent) => expect(SPEED_REVIEW_LABEL_PLACEMENT[agent]).toBeDefined())
  })

  it("CHRT-015: pares que colidem ficam em lados opostos (Devin × Copilot, Jules × Cursor)", () => {
    const side = (a: string) => SPEED_REVIEW_LABEL_PLACEMENT[a].align
    expect(side("Devin")).not.toBe(side("Copilot"))
    expect(side("Jules")).not.toBe(side("Cursor"))
  })

  it("CHRT-015: cada agente é rotulado por exatamente uma camada de texto", () => {
    const placements = new Set(Object.values(SPEED_REVIEW_LABEL_PLACEMENT).map((p) => p.key))
    expect(textLayers.length).toBe(placements.size)
    textLayers.forEach((layer: AnySpec) => {
      expect(layer.transform[0].filter).toContain("datum.labelPos")
      expect(layer.encoding.text.field).toBe("agent")
    })
    expect(spec.data.values.every((r: AnySpec) => typeof r.labelPos === "string")).toBe(true)
  })
})

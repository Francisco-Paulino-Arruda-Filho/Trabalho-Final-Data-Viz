import { describe, expect, it } from "bun:test"
import {
  buildP8ReliabilitySpec,
  buildP8StatesSpec,
} from "@/components/bi/questions/questionCardHelpers"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("QuestionP8Card (V-17, layout nos builders do questionCardHelpers)", () => {
  const states: AnySpec = buildP8StatesSpec([])
  const rel: AnySpec = buildP8ReliabilitySpec([])

  it("CHRT-015: legenda de estados fica abaixo e sem truncar rótulos", () => {
    expect(states.encoding.color.legend.orient).toBe("bottom")
    expect(states.encoding.color.legend.labelLimit).toBe(0)
    expect(states.encoding.color.legend.labelExpr).toBeDefined()
  })

  it("CHRT-015: dumbbell reserva padding à direita e usa título de eixo curto", () => {
    expect(rel.padding.right).toBeGreaterThanOrEqual(40)
    const rule = rel.layer.find((l: AnySpec) => l.mark.type === "rule")
    expect(rule.encoding.x.title.length).toBeLessThanOrEqual(40)
  })
})

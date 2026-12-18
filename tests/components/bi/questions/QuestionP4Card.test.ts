import { describe, expect, it } from "bun:test"
import {
  buildP4MedianSpec,
  buildP4Under1hSpec,
} from "@/components/bi/questions/questionCardHelpers"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("QuestionP4Card (V-17, layout nos builders do questionCardHelpers)", () => {
  const median: AnySpec = buildP4MedianSpec([])
  const under: AnySpec = buildP4Under1hSpec([])

  it("CHRT-015: reserva padding à direita para os rótulos de valor", () => {
    expect(median.padding.right).toBeGreaterThanOrEqual(60)
    expect(under.padding.right).toBeGreaterThanOrEqual(60)
  })

  it("CHRT-015: eixo log usa ticks por década (sem 0.1 e 0.2 colados)", () => {
    const rule = median.layer.find((l: AnySpec) => l.mark.type === "rule")
    expect(rule.encoding.x.axis.values).toEqual([0.01, 0.1, 1, 10])
  })
})

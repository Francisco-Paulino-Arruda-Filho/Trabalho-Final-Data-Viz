import { describe, expect, it } from "bun:test"
import { SIGNAL_TYPES, buildClaudeCoverageSpec } from "@/components/bi/ClaudeCoverageBiChart"
import { PT_BR_MONTH_LABEL_EXPR } from "@/lib/locale"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

// Inter 13px: ~7.2 px per char is a safe upper estimate for these labels.
const PX_PER_CHAR = 7.2

describe("ClaudeCoverageBiChart (V-05)", () => {
  const spec: AnySpec = buildClaudeCoverageSpec([])

  it("y-axis title fits along the 250 px plot height", () => {
    const title: string = spec.encoding.y.title
    expect(title.length * PX_PER_CHAR).toBeLessThan(spec.height)
  })

  it("legend label limit fits the longest signal label", () => {
    const longest = Math.max(...SIGNAL_TYPES.map((s) => s.label.length))
    expect(spec.encoding.color.legend.labelLimit).toBeGreaterThanOrEqual(longest * PX_PER_CHAR)
  })
})

describe("ClaudeCoverageBiChart (V-06: month labels like the rest of the app)", () => {
  const spec: AnySpec = buildClaudeCoverageSpec([])

  it("x axis shows 'fev/25' (pt-BR abbreviated month) without rotation", () => {
    expect(spec.encoding.x.axis.labelExpr).toBe(PT_BR_MONTH_LABEL_EXPR)
    expect(spec.encoding.x.axis.labelAngle).toBe(0)
    expect(spec.encoding.x.axis.labelOverlap).toBeTruthy()
  })

  it("tooltip month uses the same pt-BR label", () => {
    const monthTip = spec.encoding.tooltip.find((t: AnySpec) => t.title === "Mês")
    expect(monthTip.field).toBe("monthLabel")
  })
})

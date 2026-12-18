import { describe, expect, it } from "bun:test"
import { buildLanguagesSpec } from "@/components/charts/LanguagesChart"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("LanguagesChart (V-01)", () => {
  const spec: AnySpec = buildLanguagesSpec([], ["TypeScript"])

  it("moves the gradient legend below the grid so the columns get the card width", () => {
    const rect = spec.layer.find((l: AnySpec) => l.mark.type === "rect")
    expect(rect.encoding.color.legend.orient).toBe("bottom")
  })

  it("breaks multi-word agent names into lines so column labels never overlap", () => {
    const axis = spec.encoding.x.axis
    expect(axis.orient).toBe("top")
    expect(axis.labelExpr).toContain("split(")
  })

  it("cell labels use a compact font so '100%' fits in a column", () => {
    const text = spec.layer.find((l: AnySpec) => l.mark.type === "text")
    expect(text.mark.fontSize).toBeLessThanOrEqual(11)
  })
})

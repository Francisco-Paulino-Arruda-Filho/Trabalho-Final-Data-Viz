import { describe, expect, it } from "bun:test"
import { compile } from "vega-lite"
import { BOXPLOT_CAPTION, buildMergeBoxplotSpec } from "@/components/charts/MergeBoxplotChart"
import type { MergeSummary } from "@/lib/types"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

const summary = [
  {
    agent: "Claude Code",
    n: 123813,
    min: 0.001,
    q1: 0.151,
    median: 0.982,
    q3: 14.613,
    p90: 74.11,
    p95: 167.87,
    max: 9182.872,
  },
] as MergeSummary[]

describe("MergeBoxplotChart (V-18: aligned with Scene 8)", () => {
  const spec: AnySpec = buildMergeBoxplotSpec(summary)
  const rule = spec.layer.find((l: AnySpec) => l.mark.type === "rule")

  it("compiles", () => {
    expect(() => compile(spec)).not.toThrow()
  })

  it("whisker ends at P90, not at the min/max extremes", () => {
    const fields = [rule.encoding.x.field, rule.encoding.x2.field]
    expect(fields).toContain("p90")
    expect(fields).not.toContain("min")
    expect(fields).not.toContain("max")
  })

  it("no mark is positioned on min or max (they stay in the tooltip only)", () => {
    for (const layer of spec.layer) {
      expect(["min", "max"]).not.toContain(layer.encoding.x.field)
      expect(["min", "max"]).not.toContain(layer.encoding.x2?.field)
    }
    const tooltipFields = spec.layer.flatMap((l: AnySpec) =>
      (l.encoding.tooltip ?? []).map((t: AnySpec) => t.field),
    )
    expect(tooltipFields).toEqual(expect.arrayContaining(["p90", "min", "max"]))
  })

  it("caption uses the same vocabulary as Scene 8 (25% a 75% · até 90%)", () => {
    expect(BOXPLOT_CAPTION).toContain("25% a 75%")
    expect(BOXPLOT_CAPTION).toContain("até 90%")
    expect(BOXPLOT_CAPTION).not.toContain("mínimo a máximo")
  })
})

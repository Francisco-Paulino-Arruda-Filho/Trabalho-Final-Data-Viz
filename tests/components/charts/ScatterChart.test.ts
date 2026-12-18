import { describe, expect, it } from "bun:test"
import { NAVY_BG } from "@/lib/colors"
import { buildScatterSpec } from "@/components/charts/ScatterChart"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe("ScatterChart (V-08)", () => {
  const spec: AnySpec = buildScatterSpec([], undefined, null)
  const points = spec.layer.find((l: AnySpec) => l.mark.type === "circle")
  const legend = points.encoding.size.legend

  it("size legend shows at most 3 reference values", () => {
    expect(legend.values.length).toBeLessThanOrEqual(3)
  })

  it("size legend symbols are light and outlined so they read on navy", () => {
    const navy = luminance(NAVY_BG)
    expect((luminance(legend.symbolStrokeColor) + 0.05) / (navy + 0.05)).toBeGreaterThanOrEqual(3)
    expect((luminance(legend.symbolFillColor) + 0.05) / (navy + 0.05)).toBeGreaterThanOrEqual(3)
  })
})

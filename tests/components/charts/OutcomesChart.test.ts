import { describe, expect, it } from "bun:test"
import { OUTCOME_COLORS, OUTCOMES } from "@/lib/colors"
import {
  OUTCOME_LABEL_MIN_PCT,
  OUTCOME_LABEL_TEXT_COLORS,
  buildOutcomesSpec,
  outcomeLabelVisible,
} from "@/components/charts/OutcomesChart"

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("OutcomesChart (V-02, V-03)", () => {
  it("V-03: hides percentage labels on segments narrower than 10%", () => {
    expect(OUTCOME_LABEL_MIN_PCT).toBe(10)
    expect(outcomeLabelVisible(8)).toBe(false)
    expect(outcomeLabelVisible(9.9)).toBe(false)
    expect(outcomeLabelVisible(10)).toBe(true)
    expect(outcomeLabelVisible(75)).toBe(true)
  })

  it("V-03: the text layer filters with the same threshold", () => {
    const spec: AnySpec = buildOutcomesSpec({ rows: [], order: [], mode: "percent" })
    const textLayer = spec.layer.find((l: AnySpec) => l.mark?.type === "text")
    expect(textLayer.transform[0]).toEqual({
      filter: `datum.percentage >= ${OUTCOME_LABEL_MIN_PCT}`,
    })
  })

  it("V-02: colors outcomes with the neutral outcome palette and legend below the bars", () => {
    const spec: AnySpec = buildOutcomesSpec({ rows: [], order: [], mode: "percent" })
    expect(spec.encoding.color.scale).toEqual({ domain: [...OUTCOMES], range: OUTCOME_COLORS })
    expect(spec.encoding.color.legend.orient).toBe("bottom")
  })

  it("V-02: label text keeps >= 4.5:1 contrast on its own segment color", () => {
    OUTCOMES.forEach((outcome, i) => {
      expect(
        contrast(OUTCOME_LABEL_TEXT_COLORS[outcome], OUTCOME_COLORS[i]),
      ).toBeGreaterThanOrEqual(4.5)
    })
  })

  it("count mode has no percentage labels", () => {
    const spec: AnySpec = buildOutcomesSpec({ rows: [], order: [], mode: "count" })
    expect(spec.layer.some((l: AnySpec) => l.mark?.type === "text")).toBe(false)
  })
})

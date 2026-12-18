import { describe, expect, it } from "bun:test"
import { parse, View } from "vega"
import { compile } from "vega-lite"
import { buildVegaFullSpec, getVegaThemeConfig } from "@/components/VegaChart"
import { PT_BR_MONTH_LABEL_EXPR, PT_BR_VEGA_LOCALE } from "@/lib/locale"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

/** Compiles through the shared VegaChart wrapper (theme + locale) and renders headless SVG. */
async function renderThroughVegaChart(spec: AnySpec): Promise<string> {
  const full: AnySpec = buildVegaFullSpec({ ...spec, width: 400 }, "navy")
  full.autosize = { type: "pad" }
  const view = new View(parse(compile(full).spec), { renderer: "none" })
  const svg = await view.toSVG()
  view.finalize()
  return svg
}

/** Visible text labels of a rendered SVG (ignores aria descriptions). */
function svgTexts(svg: string): string[] {
  return [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1])
}

describe("V-15: VegaChart applies the pt-BR locale to every Vega-Lite chart", () => {
  it("both themes carry the pt-BR locale in config", () => {
    expect(getVegaThemeConfig("navy").locale).toBe(PT_BR_VEGA_LOCALE)
    expect(getVegaThemeConfig("light").locale).toBe(PT_BR_VEGA_LOCALE)
  })

  it("keeps the locale even when a chart passes its own config", () => {
    const full = buildVegaFullSpec({ mark: "bar", config: { axis: { grid: false } } }, "navy")
    expect(full.config.locale).toBe(PT_BR_VEGA_LOCALE)
    expect(full.config.axis.grid).toBe(false)
  })

  it("renders axis and text labels with pt-BR separators (14.000 / 0,5)", async () => {
    const svg = await renderThroughVegaChart({
      data: {
        values: [
          { k: "a", v: 14000, r: 0.5 },
          { k: "b", v: 2000, r: 0.25 },
        ],
      },
      layer: [
        {
          mark: "bar",
          encoding: {
            y: { field: "k", type: "nominal" },
            x: { field: "v", type: "quantitative" },
          },
        },
        {
          mark: { type: "text", dy: -12 },
          encoding: {
            y: { field: "k", type: "nominal" },
            x: { field: "v", type: "quantitative" },
            text: { field: "v", type: "quantitative", format: "," },
          },
        },
        {
          mark: "text",
          encoding: {
            y: { field: "k", type: "nominal" },
            x: { field: "v", type: "quantitative" },
            text: { field: "r", type: "quantitative", format: ".1f" },
          },
        },
      ],
    })
    const texts = svgTexts(svg)
    expect(texts).toContain("14.000")
    expect(texts).toContain("0,5")
    expect(texts).not.toContain("14,000")
  })

  it("month label expression renders 'fev/25' from '2025-02'", async () => {
    const svg = await renderThroughVegaChart({
      data: { values: [{ m: "2025-02", v: 1 }] },
      mark: "bar",
      encoding: {
        x: { field: "m", type: "ordinal", axis: { labelExpr: PT_BR_MONTH_LABEL_EXPR } },
        y: { field: "v", type: "quantitative" },
      },
    })
    expect(svgTexts(svg)).toContain("fev/25")
    expect(svgTexts(svg)).not.toContain("2025-02")
  })
})

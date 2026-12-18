import { afterEach, describe, expect, it, vi } from "bun:test"
import { compile } from "vega-lite"
import {
  buildP6GiniSpec,
  createLorenzDotHover,
} from "@/components/bi/questions/DrawerP6Concentration"
import { getHoveredAgent, setHoveredAgent } from "@/context/hoverStore"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

const gini = [
  { agent: "Claude Code", gini: 0.76 },
  { agent: "Copilot", gini: 0.68 },
  { agent: "Codex", gini: 0.8 },
  { agent: "Jules", gini: 0.77 },
]

describe("P6 Gini bars (V-27)", () => {
  const spec: AnySpec = buildP6GiniSpec(gini)

  it("compiles", () => {
    expect(() => compile(spec)).not.toThrow()
  })

  it("sorts bars by Gini, highest first", () => {
    expect(spec.encoding.y.sort).toEqual(["Codex", "Jules", "Claude Code", "Copilot"])
    expect(spec.data.values.map((r: AnySpec) => r.agent)).toEqual([
      "Codex",
      "Jules",
      "Claude Code",
      "Copilot",
    ])
  })

  it("x axis uses few ticks in pt-BR decimal format (no 0.00/0.05 overlap)", () => {
    const x = spec.layer[0].encoding.x
    expect(x.axis.values).toEqual([0, 0.25, 0.5, 0.75, 1])
    expect(x.axis.format).toBe(".2f")
  })

  it("bar labels use pt-BR decimals", () => {
    expect(spec.data.values[0].label).toBe("0,80")
  })

  it("opacity depends only on focus/hover params (no highlight baked into the data)", () => {
    expect(spec.params.map((p: AnySpec) => p.name)).toEqual(["focusAgents", "hoverAgent"])
    for (const row of spec.data.values)
      expect(Object.keys(row).sort()).toEqual(["agent", "gini", "label"])
  })
})

describe("P6 Lorenz dots hover (V-27)", () => {
  afterEach(() => setHoveredAgent(null))

  it("leaving a dot clears the global hover and the tooltip", () => {
    const setTooltip = vi.fn()
    const handlers = createLorenzDotHover("Codex", { text: "Codex", x: 1, y: 2 }, setTooltip)
    handlers.onMouseEnter()
    expect(getHoveredAgent()).toBe("Codex")
    expect(setTooltip).toHaveBeenLastCalledWith({ text: "Codex", x: 1, y: 2 })
    handlers.onMouseLeave()
    expect(getHoveredAgent()).toBeNull()
    expect(setTooltip).toHaveBeenLastCalledWith(null)
  })
})

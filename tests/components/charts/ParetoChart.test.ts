import { describe, expect, it } from "bun:test"
import { buildParetoSpec, PARETO_TICK_VALUES } from "@/components/charts/ParetoChart"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

function rows(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    repo: `org/repo-${i + 1}`,
    n_pr: 100 - i,
    main_agent: "Codex",
    rank: i + 1,
    cumulative_share: (i + 1) / 100,
  }))
}

describe("ParetoChart (V-10)", () => {
  const spec: AnySpec = buildParetoSpec(rows(25) as AnySpec, null)
  const bars = spec.layer.find((l: AnySpec) => l.mark.type === "bar")

  it("CHRT-015: eixo X mostra no máximo 6 ticks de posição (1, 5, 10, 15, 20, 25)", () => {
    expect(PARETO_TICK_VALUES).toEqual([1, 5, 10, 15, 20, 25])
    expect(bars.encoding.x.axis.values).toEqual([1, 5, 10, 15, 20, 25])
    expect(bars.encoding.x.axis.labelAngle).toBe(0)
  })

  it("CHRT-015: título do eixo X é curto o suficiente para não ser truncado", () => {
    expect(bars.encoding.x.title.length).toBeLessThanOrEqual(28)
    spec.layer.forEach((layer: AnySpec) => {
      expect(layer.encoding.x.title ?? bars.encoding.x.title).toBe(bars.encoding.x.title)
    })
  })

  it("CHRT-015: ticks acompanham quantos repositórios existem", () => {
    const small: AnySpec = buildParetoSpec(rows(7) as AnySpec, null)
    const smallBars = small.layer.find((l: AnySpec) => l.mark.type === "bar")
    expect(smallBars.encoding.x.axis.values).toEqual([1, 5])
  })

  it("CHRT-015: legenda de agente fica abaixo do gráfico, liberando largura ao plot", () => {
    expect(bars.encoding.color.legend.orient).toBe("bottom")
  })

  it("mantém o eixo duplo (escala direita independente em 0–100%)", () => {
    const line = spec.layer.find((l: AnySpec) => l.mark.type === "line")
    expect(spec.resolve.scale.y).toBe("independent")
    expect(line.encoding.y.axis.orient).toBe("right")
    expect(line.encoding.y.scale.domain).toEqual([0, 1])
  })
})

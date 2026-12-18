import { describe, expect, it } from "bun:test"
import { AGENTS, AGENT_COLORS } from "@/lib/colors"
import {
  REPOSITORIES_LEGEND_ITEMS,
  buildRepositoriesSpec,
} from "@/components/charts/RepositoriesChart"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("RepositoriesChart (V-14)", () => {
  it("drops the Vega legend that overflowed the card to the right", () => {
    const spec: AnySpec = buildRepositoriesSpec([], null)
    expect(spec.encoding.color.legend).toBeNull()
  })

  it("the wrapping HTML legend lists all 6 agents with their brand colors", () => {
    expect(REPOSITORIES_LEGEND_ITEMS.map((i) => i.agent)).toEqual([...AGENTS])
    REPOSITORIES_LEGEND_ITEMS.forEach((i) => expect(i.color).toBe(AGENT_COLORS[i.agent]))
  })
})

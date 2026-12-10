import { describe, expect, it } from "vitest"
import {
  AGENT_COLORS,
  AGENTS,
  CREAM_BG,
  HIGHLIGHT_COLOR,
  NAVY_BG,
  NAVY_SEQUENTIAL_SCALE,
  OUTCOME_COLORS,
  OUTCOME_LABEL_EXPR,
  OUTCOME_NAVY_COLORS,
  OUTCOMES,
  REVIEW_NAVY_COLORS,
  REVIEW_TYPE_COLORS,
  REVIEW_TYPE_LABEL_EXPR,
  REVIEW_TYPES,
  SEQUENTIAL_RANGE,
  agentColorScale,
  reviewTypeColorScale,
} from "@/lib/colors"

const HEX = /^#[0-9A-Fa-f]{6}$/

describe("agents palette", () => {
  it("AGENTS has 6 unique items in canonical brand order", () => {
    expect(AGENTS).toEqual(["Claude Code", "Codex", "Copilot", "Cursor", "Jules", "Devin"])
    expect(new Set(AGENTS).size).toBe(6)
  })

  it("AGENT_COLORS has a valid hex color for each agent", () => {
    for (const a of AGENTS) expect(AGENT_COLORS[a]).toMatch(HEX)
    expect(Object.keys(AGENT_COLORS).sort()).toEqual([...AGENTS].sort())
  })

  it("agent colors are unique", () => {
    expect(new Set(Object.values(AGENT_COLORS)).size).toBe(AGENTS.length)
  })

  it("agentColorScale aligns domain and range", () => {
    expect(agentColorScale.domain).toEqual([...AGENTS])
    expect(agentColorScale.range).toHaveLength(agentColorScale.domain.length)
    agentColorScale.domain.forEach((d, i) => {
      expect(agentColorScale.range[i]).toBe(AGENT_COLORS[d])
    })
  })

  it("DASH-007: AGENT_COLORS follows the approved brand palette on navy", () => {
    expect(AGENT_COLORS).toEqual({
      "Claude Code": "#D97757",
      Codex: "#FFFFFF",
      Copilot: "#964BF0",
      Cursor: "#C14895",
      Jules: "#509AF5",
      Devin: "#31AF94",
    })
  })
})

describe("theme and navy scales", () => {
  it("exports canonical theme colors", () => {
    expect(HIGHLIGHT_COLOR).toBe("#F2C14E")
    expect(NAVY_BG).toBe("#232C45")
    expect(CREAM_BG).toBe("#FBF7EE")
  })

  it("NAVY_SEQUENTIAL_SCALE has 6 ordered hex stops", () => {
    expect(NAVY_SEQUENTIAL_SCALE).toEqual([
      "#2E3A5C",
      "#3E5A85",
      "#4F7FAE",
      "#73A6CF",
      "#A9CDE6",
      "#DCEEF8",
    ])
  })

  it("REVIEW_NAVY_COLORS has 4 hex stops", () => {
    expect(REVIEW_NAVY_COLORS).toEqual(["#5D6C95", "#8F9BBD", "#CBD3E4", "#7C88A6"])
  })

  it("OUTCOME_NAVY_COLORS has entries for merged, closed, and open", () => {
    expect(OUTCOME_NAVY_COLORS.merged).toMatch(HEX)
    expect(OUTCOME_NAVY_COLORS.closed).toMatch(HEX)
    expect(OUTCOME_NAVY_COLORS.open).toMatch(HEX)
  })
})

describe("outcomes", () => {
  it("OUTCOMES and OUTCOME_COLORS have matching length", () => {
    expect(OUTCOME_COLORS).toHaveLength(OUTCOMES.length)
  })

  it("outcome colors are valid hex", () => {
    for (const c of OUTCOME_COLORS) expect(c).toMatch(HEX)
  })

  it("OUTCOME_LABEL_EXPR has an entry for each outcome", () => {
    for (const o of OUTCOMES)
      expect(OUTCOME_LABEL_EXPR).toMatch(new RegExp(`'${o}'\\s*:\\s*'[^']+'`))
    expect(OUTCOME_LABEL_EXPR).toContain("[datum.label]")
  })
})

describe("review types", () => {
  it("REVIEW_TYPE_COLORS has exactly the keys of REVIEW_TYPES", () => {
    expect(Object.keys(REVIEW_TYPE_COLORS).sort()).toEqual([...REVIEW_TYPES].sort())
  })

  it("review colors are valid hex", () => {
    for (const c of Object.values(REVIEW_TYPE_COLORS)) expect(c).toMatch(HEX)
  })

  it("reviewTypeColorScale aligns domain and range", () => {
    expect(reviewTypeColorScale.domain).toEqual([...REVIEW_TYPES])
    expect(reviewTypeColorScale.range).toHaveLength(REVIEW_TYPES.length)
    reviewTypeColorScale.domain.forEach((d, i) => {
      expect(reviewTypeColorScale.range[i]).toBe(REVIEW_TYPE_COLORS[d])
    })
  })

  it("REVIEW_TYPE_LABEL_EXPR has an entry for each type", () => {
    for (const t of REVIEW_TYPES)
      expect(REVIEW_TYPE_LABEL_EXPR).toMatch(new RegExp(`'${t}'\\s*:\\s*'[^']+'`))
    expect(REVIEW_TYPE_LABEL_EXPR).toContain("[datum.label]")
  })
})

describe("sequential scale", () => {
  it("SEQUENTIAL_RANGE has 2 hex colors", () => {
    expect(SEQUENTIAL_RANGE).toHaveLength(2)
    for (const c of SEQUENTIAL_RANGE) expect(c).toMatch(HEX)
  })
})

import { describe, expect, it } from "bun:test"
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

  it("V-20: REVIEW_NAVY_COLORS reuses the review-type palette (none, bot_only, human, human_changes)", () => {
    expect(REVIEW_NAVY_COLORS).toEqual([
      REVIEW_TYPE_COLORS.none,
      REVIEW_TYPE_COLORS.bot_only,
      REVIEW_TYPE_COLORS.human,
      REVIEW_TYPE_COLORS.human_changes,
    ])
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

describe("V-02: outcome palette does not collide with agent palette", () => {
  it("no outcome color reuses an agent color", () => {
    const agentColors = Object.values(AGENT_COLORS).map((c) => c.toUpperCase())
    for (const c of OUTCOME_COLORS) expect(agentColors).not.toContain(c.toUpperCase())
  })

  it("outcome colors are neutrals (low chroma), never agent hues like teal/orange", () => {
    for (const c of OUTCOME_COLORS) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(0x40)
    }
  })

  it("luminance is ordered merged > closed > open", () => {
    const [merged, closed, open] = OUTCOME_COLORS.map(luminance)
    expect(merged).toBeGreaterThan(closed)
    expect(closed).toBeGreaterThan(open)
  })

  it("every outcome segment reaches 3:1 against the navy card", () => {
    for (const c of OUTCOME_COLORS) expect(contrast(c, NAVY_BG)).toBeGreaterThanOrEqual(3)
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

  it("V-20: luminance is ordered none < bot_only < human", () => {
    const [none, bot, human] = ["none", "bot_only", "human"].map((k) =>
      luminance(REVIEW_TYPE_COLORS[k]),
    )
    expect(none).toBeLessThan(bot)
    expect(bot).toBeLessThan(human)
  })

  it("V-20: every review segment reaches 3:1 against the navy card", () => {
    for (const c of Object.values(REVIEW_TYPE_COLORS))
      expect(contrast(c, NAVY_BG)).toBeGreaterThanOrEqual(3)
  })

  it("V-20: adjacent ordered segments are clearly separated (≥ 1,8:1; navy separator gives 3:1)", () => {
    expect(contrast(REVIEW_TYPE_COLORS.none, REVIEW_TYPE_COLORS.bot_only)).toBeGreaterThanOrEqual(
      1.8,
    )
    expect(contrast(REVIEW_TYPE_COLORS.bot_only, REVIEW_TYPE_COLORS.human)).toBeGreaterThanOrEqual(
      1.8,
    )
  })

  it("V-20: 'human_changes' is the yellow highlight and 'unknown' is a neutral gray", () => {
    expect(REVIEW_TYPE_COLORS.human_changes).toBe(HIGHLIGHT_COLOR)
    const chroma = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      return Math.max(r, g, b) - Math.min(r, g, b)
    }
    // "Não classificado" is a pure gray; the ordered review ramp is visibly bluish.
    expect(chroma(REVIEW_TYPE_COLORS.unknown)).toBeLessThanOrEqual(4)
    for (const k of ["none", "bot_only"])
      expect(chroma(REVIEW_TYPE_COLORS[k])).toBeGreaterThanOrEqual(0x28)
  })

  it("V-20: review colors never reuse an agent color", () => {
    const agentColors = Object.values(AGENT_COLORS).map((c) => c.toUpperCase())
    for (const c of Object.values(REVIEW_TYPE_COLORS))
      expect(agentColors).not.toContain(c.toUpperCase())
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

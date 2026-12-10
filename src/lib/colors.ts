/**
 * Central color palette for the application.
 *
 * All visualizations must import agent and theme colors from this module.
 * Never hardcode individual agent colors inside chart components.
 */

// ======================================================
// 1. AGENTS (approved brand palette on navy #232C45)
// ======================================================

export const AGENTS = ["Claude Code", "Codex", "Copilot", "Cursor", "Jules", "Devin"] as const

export type AgentName = (typeof AGENTS)[number]

export const AGENT_COLORS: Record<string, string> = {
  "Claude Code": "#D97757",
  Codex: "#FFFFFF",
  Copilot: "#964BF0",
  Cursor: "#C14895",
  Jules: "#509AF5",
  Devin: "#31AF94",
}

// Official Vega-Lite categorical color scale for agents
export const agentColorScale = {
  domain: [...AGENTS],
  range: AGENTS.map((agent) => AGENT_COLORS[agent]),
}

// Non-agent highlight, dark-navy chart surface, and warm cream page surface
export const HIGHLIGHT_COLOR = "#F2C14E"
export const NAVY_BG = "#232C45"
export const CREAM_BG = "#FBF7EE"

// Sequential scale (dark -> light) on navy cards for heatmaps and matrices
export const NAVY_SEQUENTIAL_SCALE = [
  "#2E3A5C",
  "#3E5A85",
  "#4F7FAE",
  "#73A6CF",
  "#A9CDE6",
  "#DCEEF8",
] as const

// Outcome colors on navy cards (merged, closed, open)
export const OUTCOME_NAVY_COLORS = {
  merged: "#C9D1E2",
  closed: "#7C87A3",
  open: "#AEB8CE",
} as const

// AIDev (Claude Code brand color) vs external GitHub search coverage comparison
export const DETECTION_COLORS = [AGENT_COLORS["Claude Code"], "#7C87A3"]

// ======================================================
// 2. PULL REQUEST OUTCOMES
// ======================================================

export const OUTCOMES = ["merged", "closed", "open"] as const

// Neutral ramp with ordered luminance (merged > closed > open) so outcome colors never
// reuse an agent hue (teal = Devin, orange = Claude Code). Each stop is >= 3:1 on navy.
export const OUTCOME_COLORS = [
  "#E3E8F2", // Merged
  "#9AA5C0", // Closed
  "#6775A0", // Open
]

export const OUTCOME_LABEL_EXPR =
  "{'merged':'Integrado (merge)'," +
  "'closed':'Fechado sem merge'," +
  "'open':'Aberto'}[datum.label]"

// ======================================================
// 3. REVIEW TYPES
// ======================================================

export const REVIEW_TYPES = ["none", "bot_only", "human", "human_changes", "unknown"] as const

// V-20: one review palette for Scene 10 and BI card 7. The ordered ramp nenhuma → só bots →
// humana rises in luminance (each stop >= 3:1 on navy, neighbors >= 1.8:1 plus a navy separator);
// "pedindo mudanças" is the yellow highlight (hatched in Scene 10) and "não classificado" a pure
// gray, so it never reads as part of the bluish ramp. No agent hue is reused.
export const REVIEW_TYPE_COLORS: Record<string, string> = {
  none: "#717FA6",
  bot_only: "#A3B0D1",
  human: "#ECF0F8",
  human_changes: HIGHLIGHT_COLOR,
  unknown: "#8E8E8E",
}

// Review type palette on navy cards (none, bot_only, human, human_changes)
export const REVIEW_NAVY_COLORS = [
  REVIEW_TYPE_COLORS.none,
  REVIEW_TYPE_COLORS.bot_only,
  REVIEW_TYPE_COLORS.human,
  REVIEW_TYPE_COLORS.human_changes,
] as const

export const reviewTypeColorScale = {
  domain: [...REVIEW_TYPES],
  range: REVIEW_TYPES.map((type) => REVIEW_TYPE_COLORS[type]),
}

export const REVIEW_TYPE_LABEL_EXPR =
  "{'none':'Sem revisão'," +
  "'bot_only':'Somente bot'," +
  "'human':'Revisão humana'," +
  "'human_changes':'Revisão com alterações'," +
  "'unknown':'Não classificado'}[datum.label]"

// ======================================================
// 4. QUANTITATIVE SCALES AND NEUTRALS
// ======================================================

// Continuous sequential scale shared by heatmaps
export const SEQUENTIAL_RANGE = ["#2E3A5C", "#DCEEF8"] as const

// Neutral tokens for secondary chart chrome
export const NEUTRAL_COLORS = {
  background: "#232C45",
  grid: "rgba(255, 255, 255, 0.14)",
  text: "#E8ECF4",
  muted: "#AEB8CE",
  selection: "#F2C14E",
}

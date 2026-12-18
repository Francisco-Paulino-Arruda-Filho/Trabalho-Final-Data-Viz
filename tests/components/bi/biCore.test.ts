import { describe, expect, it, vi } from "bun:test"
import { EMPTY_FILTERS, STAR_BUCKET_RANGES, type Filters } from "@/context/FilterContext"
import { AGENTS } from "@/lib/colors"
import { prepareMonthlyRows } from "@/lib/monthlyChartData"
import type { LanguageRow, MergeSummary, ReviewTypeRow } from "@/lib/types"
import { computeIgnoredFilterBadges, type BiFilterDimension } from "@/components/bi/BiCard"
import { buildActiveFilterChips, STAR_BUCKET_LABELS } from "@/components/bi/BiFilterBar"
import { prepareLanguageCells, MIN_RESOLVED_LANGUAGE_PRS } from "@/components/charts/LanguagesChart"
import { MONTHLY_Y_MODES } from "@/components/charts/MonthlyChart"
import { prepareSpeedVsReviewRows } from "@/components/bi/SpeedVsReviewChart"

describe("BiFilterBar — buildActiveFilterChips", () => {
  it("returns empty chips for EMPTY_FILTERS without comparison", () => {
    const chips = buildActiveFilterChips({
      filters: EMPTY_FILTERS,
      compareAgents: [null, null],
      hasComparison: false,
      onToggleAgent: vi.fn(),
      onClearComparisonSlot: vi.fn(),
      onClearRange: vi.fn(),
      onClearLanguage: vi.fn(),
      onClearStars: vi.fn(),
      onClearRepo: vi.fn(),
      onClearDominant: vi.fn(),
    })

    expect(chips).toEqual([])
    expect(STAR_BUCKET_LABELS).toHaveLength(STAR_BUCKET_RANGES.length)
  })

  it("builds removable chips for all active filter dimensions and dims agents during comparison", () => {
    const onClearRepo = vi.fn()
    const onClearDominant = vi.fn()
    const filters: Filters = {
      agents: ["Claude Code"],
      range: ["2025-05-01", "2025-07-31"],
      language: "TypeScript",
      repo: "owner/repo",
      starsRange: [100, 499],
      hideDominant: true,
    }

    const chips = buildActiveFilterChips({
      filters,
      compareAgents: ["Codex", "Copilot"],
      hasComparison: true,
      onToggleAgent: vi.fn(),
      onClearComparisonSlot: vi.fn(),
      onClearRange: vi.fn(),
      onClearLanguage: vi.fn(),
      onClearStars: vi.fn(),
      onClearRepo,
      onClearDominant,
    })

    expect(chips.map((c) => c.key)).toEqual([
      "compare-0",
      "compare-1",
      "agent-Claude Code",
      "range",
      "language",
      "stars",
      "repo",
      "dominant",
    ])
    expect(chips.find((c) => c.key === "agent-Claude Code")?.muted).toBe(true)
    expect(chips.find((c) => c.key === "range")?.label).toBe("01/05/2025 a 31/07/2025")

    chips.find((c) => c.key === "repo")?.onClear()
    expect(onClearRepo).toHaveBeenCalledTimes(1)

    chips.find((c) => c.key === "dominant")?.onClear()
    expect(onClearDominant).toHaveBeenCalledTimes(1)
  })
})

describe("BiCard — computeIgnoredFilterBadges", () => {
  const fullFilters: Filters = {
    agents: ["Codex"],
    range: ["2025-05-01", "2025-06-30"],
    language: "Python",
    repo: "foo/bar",
    starsRange: [1000, 4999],
    hideDominant: true,
  }

  it("returns no badges when all active filters are supported by reactsTo", () => {
    const reactsTo: BiFilterDimension[] = [
      "agent",
      "range",
      "language",
      "stars",
      "repo",
      "dominant",
    ]
    expect(computeIgnoredFilterBadges(fullFilters, reactsTo, false)).toEqual([])
  })

  it("returns explicit 'ignora … (sem dado)' badges for unsupported active filters", () => {
    const badges = computeIgnoredFilterBadges(fullFilters, ["agent"], false)
    expect(badges).toEqual([
      "ignora período (sem dado)",
      "ignora linguagem (sem dado)",
      "ignora estrelas (sem dado)",
      "ignora repositório (sem dado)",
      "ignora dominantes (sem dado)",
    ])
  })

  it("reports ignored agents when comparison or agent filter is active and card does not react to agent", () => {
    const badges = computeIgnoredFilterBadges(EMPTY_FILTERS, [], true)
    expect(badges).toEqual(["ignora agentes (sem dado)"])
  })
})

describe("MonthlyChart — yMode and partial month 2024-12", () => {
  it("supports volume, log, and share modes and marks 2024-12 as partial", () => {
    expect(MONTHLY_Y_MODES.map((m) => m.id)).toEqual(["volume", "log", "share"])

    const prepared = prepareMonthlyRows(
      [
        { month: "2024-12", agent: "Devin", prs: 50 },
        { month: "2024-12", agent: "Copilot", prs: 50 },
        { month: "2025-01", agent: "Devin", prs: 100 },
      ],
      { dateMin: "2024-12-24", dateMax: "2025-01-31" },
    )

    const decDevin = prepared.rows.find((r) => r.month === "2024-12" && r.agent === "Devin")
    const janDevin = prepared.rows.find((r) => r.month === "2025-01" && r.agent === "Devin")

    expect(decDevin?.partial).toBe(true)
    expect(decDevin?.share).toBeCloseTo(0.5)
    expect(janDevin?.partial).toBe(false)
    expect(janDevin?.share).toBeCloseTo(1)
  })
})

describe("LanguagesChart — resolved rate and n < 30 omission", () => {
  it("CHRT-012: omits cells with resolved < 30 and computes merged / (merged + closed)", () => {
    expect(MIN_RESOLVED_LANGUAGE_PRS).toBe(30)

    const raw: LanguageRow[] = [
      // TypeScript / Claude Code: 20 merged + 10 closed = 30 resolved (kept), 5 open (excluded from rate)
      {
        language: "TypeScript",
        agent: "Claude Code",
        outcome: "merged",
        count: 20,
        total: 35,
        percentage: 57.1,
      },
      {
        language: "TypeScript",
        agent: "Claude Code",
        outcome: "closed",
        count: 10,
        total: 35,
        percentage: 28.6,
      },
      {
        language: "TypeScript",
        agent: "Claude Code",
        outcome: "open",
        count: 5,
        total: 35,
        percentage: 14.3,
      },
      // Python / Jules: 15 merged + 14 closed = 29 resolved (< 30, MUST BE OMITTED)
      {
        language: "Python",
        agent: "Jules",
        outcome: "merged",
        count: 15,
        total: 40,
        percentage: 37.5,
      },
      {
        language: "Python",
        agent: "Jules",
        outcome: "closed",
        count: 14,
        total: 40,
        percentage: 35.0,
      },
      {
        language: "Python",
        agent: "Jules",
        outcome: "open",
        count: 11,
        total: 40,
        percentage: 27.5,
      },
    ]

    const { rows } = prepareLanguageCells(raw, EMPTY_FILTERS)
    expect(rows).toHaveLength(1)
    expect(rows[0].language).toBe("TypeScript")
    expect(rows[0].agent).toBe("Claude Code")
    expect(rows[0].resolved).toBe(30)
    expect(rows[0].rate).toBeCloseTo(20 / 30)
  })
})

describe("SpeedVsReviewChart — prepareSpeedVsReviewRows", () => {
  it("combines median merge time and human review share across agents", () => {
    const summary: MergeSummary[] = AGENTS.map((agent, i) => ({
      agent,
      n: 100 + i * 10,
      min: 0.01,
      q1: 0.5,
      median: i + 1,
      q3: 5,
      p90: 10,
      p95: 20,
      max: 100,
    }))

    const reviewTypes: ReviewTypeRow[] = [
      { agent: "Claude Code", review_type: "human", count: 30, total_agent: 100, percentage: 30 },
      {
        agent: "Claude Code",
        review_type: "human_changes",
        count: 10,
        total_agent: 100,
        percentage: 10,
      },
      { agent: "Claude Code", review_type: "none", count: 60, total_agent: 100, percentage: 60 },
      { agent: "Codex", review_type: "human", count: 15, total_agent: 100, percentage: 15 },
      { agent: "Codex", review_type: "none", count: 85, total_agent: 100, percentage: 85 },
    ]

    const rows = prepareSpeedVsReviewRows(summary, reviewTypes)
    expect(rows).toHaveLength(AGENTS.length)

    const claude = rows.find((r) => r.agent === "Claude Code")
    expect(claude?.medianHours).toBe(1)
    expect(claude?.pctHumanReview).toBeCloseTo(0.4)

    const codex = rows.find((r) => r.agent === "Codex")
    expect(codex?.medianHours).toBe(2)
    expect(codex?.pctHumanReview).toBeCloseTo(0.15)
  })
})

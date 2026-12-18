/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { compile } from "vega-lite"
import { describe, expect, it } from "bun:test"

import { EMPTY_FILTERS, FilterProvider, type Filters } from "@/context/FilterContext"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { AGENTS } from "@/lib/colors"

import MoreQuestionsDrawer from "@/components/bi/MoreQuestionsDrawer"
import BiSection from "@/components/bi/BiSection"
import { BI_NAV_GROUPS } from "@/components/bi/biNavigation.ts"
import StoryQuestionsGrid from "@/components/bi/StoryQuestionsGrid"
import QuestionA4Card from "@/components/bi/questions/QuestionA4Card"
import QuestionP4Card from "@/components/bi/questions/QuestionP4Card"
import QuestionP8Card from "@/components/bi/questions/QuestionP8Card"
import QuestionP9Card from "@/components/bi/questions/QuestionP9Card"
import QuestionP10P11Card from "@/components/bi/questions/QuestionP10P11Card"
import {
  DRAWER_TABS,
  buildA4RatioRows,
  buildA4RatioSpec,
  buildA4TotalRows,
  buildA4TotalsSpec,
  buildP1BotsSpec,
  buildP1DistributionSpec,
  buildP1TeamsSpec,
  buildP4MedianSpec,
  buildP4Rows,
  buildP4Under1hSpec,
  buildP5FrictionRows,
  buildP6LorenzData,
  buildP8ReliabilityRows,
  buildP8ReliabilitySpec,
  buildP8StateRows,
  buildP8StatesSpec,
  buildP9WeekdayRows,
  buildP9WeekdaySpec,
  buildP10BotAuditRows,
  buildP10CohortRows,
  buildP10FollowerRows,
  buildP12TestRows,
  buildP13AiEffectRows,
  buildP13ControlRows,
  buildP14IssueRows,
  buildP15StarsWallRows,
  buildP16LanguageRows,
  buildP17AgentRows,
  buildP17ExtensionRows,
  getAgentDimOpacity,
  getIgnoredFiltersMessage,
} from "@/components/bi/questions/questionCardHelpers"

const DATA_DIR = path.resolve(process.cwd(), "public/data")

function loadJson<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), "utf8")) as T
}

const raw: RawDatasets = {
  meta: loadJson("meta"),
  dailyActivityUniverse: loadJson("daily_activity_universe"),
  claudeFilterCoverage: loadJson("claude_filter_coverage"),
  calendar: loadJson("calendar"),
  outcomes: loadJson("outcomes"),
  mergeTimes: loadJson("merge_times"),
  reviewTypes: loadJson("review_types"),
  reviewReliability: loadJson("review_reliability"),
  repoPareto: loadJson("repo_pareto"),
  languages: loadJson("languages"),
  detectionGap: loadJson("detection_gap"),
  developerMigrationProfile: loadJson("developer_migration_profile"),
  starsLanguagesInline: loadJson("stars_languages_inline"),
  correctionsBeforeMerge: loadJson("corrections_before_merge"),
  multiAgentTeams: loadJson("multi_agent_teams"),
  testsBloatAiReviewers: loadJson("tests_bloat_ai_reviewers"),
  issuesResolution: loadJson("issues_resolution"),
  agentRepositoryNetwork: loadJson("agent_repository_network"),
  monthlyAgents: loadJson("monthly_agents"),
  repositories: null,
  hourlyActivity: null,
}

const agg = buildAggregations(raw)

function renderWithProvider(element: React.ReactElement): string {
  return renderToStaticMarkup(React.createElement(FilterProvider, null, element))
}

describe("BI extra shared helpers", () => {
  it("reports ignored active filters in Brazilian Portuguese", () => {
    const filters: Filters = {
      ...EMPTY_FILTERS,
      agents: ["Codex"],
      range: ["2025-03", "2025-09"],
      language: "TypeScript",
      starsRange: [100, 999],
      repo: "mochilang/mochi",
      hideDominant: true,
    }
    expect(getIgnoredFiltersMessage(filters, ["agent"])).toContain("ignora")
    expect(getIgnoredFiltersMessage(filters, ["agent"])).toContain("(sem dado)")
    expect(getIgnoredFiltersMessage(filters, ["agent"])).toContain("período")
    expect(getIgnoredFiltersMessage(filters, ["agent"])).toContain("linguagem")
    expect(getIgnoredFiltersMessage(EMPTY_FILTERS, ["agent"])).toBe("")
  })

  it("dims non-selected and non-hovered agents cleanly", () => {
    expect(getAgentDimOpacity("Codex", [], null)).toBe(1)
    expect(getAgentDimOpacity("Codex", ["Claude Code"], null)).toBeLessThan(0.3)
    expect(getAgentDimOpacity("Claude Code", ["Claude Code"], null)).toBe(1)
    expect(getAgentDimOpacity("Codex", [], "Devin")).toBeLessThan(0.4)
  })
})

describe("Layout das análises complementares", () => {
  it("mantém o cartão maior em linha própria depois dos cartões menores", () => {
    const html = renderWithProvider(React.createElement(StoryQuestionsGrid, { data: agg, raw }))
    expect(html.indexOf('id="question-card-p9"')).toBeLessThan(
      html.indexOf('id="question-card-p10-p11"'),
    )
    expect(html).toContain('class="bi-complementary-wide"')
  })
})

describe("Ordem do índice", () => {
  it("segue a ordem dos cartões renderizados na página", () => {
    const html = renderWithProvider(
      React.createElement(BiSection, {
        data: agg,
        storyQuestionsSlot: React.createElement(StoryQuestionsGrid, { data: agg, raw }),
      }),
    )
    const ids = BI_NAV_GROUPS.flatMap((group) => group.items)
      .filter((item) => !item.tab)
      .map((item) => item.id)
    const positions = ids.map((id) => html.indexOf(`id="${id}"`))
    expect(positions.every((pos) => pos >= 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  })
})

describe("StoryQuestionsGrid and 5 Story Question cards (A4, P4, P8, P10-P11, P9)", () => {
  it("renders all 5 Story Questions cards inside StoryQuestionsGrid", () => {
    const html = renderWithProvider(React.createElement(StoryQuestionsGrid, { data: agg, raw }))
    expect(html).toContain("ANÁLISES COMPLEMENTARES")
    expect(html).not.toContain("PERGUNTAS DO ROTEIRO")
    expect(html).toContain("Claude Code: AIDev × busca no GitHub")
    expect(html).toContain("Velocidade: universo × curado")
    expect(html).toContain("Estados de revisão e merge")
    expect(html).toContain("Migração e perfil dos devs")
    expect(html).toContain("Atividade diária no universo")
  })

  it("A4: builds log ratio lines with 0.8-1.2 band, window totals, and never-sum-with-P18 note", () => {
    const rows = buildA4RatioRows(agg, ["2025-05", "2025-07"])
    // 7 months x 4 series minus 2 pre-debut C1 months (2025-03, 2025-04) with aidev=0
    expect(rows.length).toBe(26)
    const mayRow = rows.find((r) => r.query === "Q2" && r.month === "2025-05")
    const marRow = rows.find((r) => r.query === "Q2" && r.month === "2025-03")
    expect(mayRow?.inRange).toBe(true)
    expect(marRow?.inRange).toBe(false)

    const totals = buildA4TotalRows(agg)
    expect(totals).toHaveLength(4)
    const q2Total = totals.find((t) => t.query === "Q2")!
    expect(q2Total.ratio).toBeCloseTo(10.85, 2)

    const ratioSpec = buildA4RatioSpec(rows)
    const totalsSpec = buildA4TotalsSpec(totals)
    expect(ratioSpec.params).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "focusAgents" })]),
    )
    expect(() => compile(ratioSpec as never)).not.toThrow()
    expect(() => compile(totalsSpec as never)).not.toThrow()

    const html = renderWithProvider(React.createElement(QuestionA4Card, { data: agg }))
    expect(html).toContain("0,8–1,2")
    expect(html.toLowerCase()).toContain("não somar")
    expect(html).toContain("análise de cobertura do Claude Code")
  })

  it("P4: compares universe vs curated medians and % under 1h for all 6 agents", () => {
    const rows = buildP4Rows(agg)
    expect(rows).toHaveLength(6)
    const codex = rows.find((r) => r.agent === "Codex")!
    expect(codex.universeMedianHours).toBeCloseTo(0.011, 3)
    expect(codex.curatedMedianHours).toBeCloseTo(0.067, 3)
    expect(codex.universePctUnder1h).toBeCloseTo(93.79, 2)

    expect(() => compile(buildP4MedianSpec(rows) as never)).not.toThrow()
    expect(() => compile(buildP4Under1hSpec(rows) as never)).not.toThrow()

    const html = renderWithProvider(React.createElement(QuestionP4Card, { data: agg }))
    expect(html).toContain("universo")
    expect(html).toContain("curado")
  })

  it("P8: summarizes human vs bot review states, merge without->with human review, and causal disclaimer", () => {
    const stateRows = buildP8StateRows(agg, [])
    expect(stateRows).toHaveLength(8) // 2 user types * 4 states
    const botCommented = stateRows.find((r) => r.userType === "Bot" && r.state === "COMMENTED")!
    expect(botCommented.sharePct).toBeCloseTo(96.2, 1)

    const relRows = buildP8ReliabilityRows(agg)
    expect(relRows).toHaveLength(6)
    expect(() => compile(buildP8StatesSpec(stateRows) as never)).not.toThrow()
    expect(() => compile(buildP8ReliabilitySpec(relRows) as never)).not.toThrow()

    const html = renderWithProvider(React.createElement(QuestionP8Card, { data: agg }))
    expect(html.toLowerCase()).toContain("associação, não causa")
    expect(html).toContain("APPROVED")
  })

  it("P10-P11: renders 4x4 migration matrix, cohorts, follower merge, bot audit, and Devin/Jules note", () => {
    const cohorts = buildP10CohortRows(agg)
    expect(cohorts).toHaveLength(16) // 4 migration agents * 4 cohorts
    const followers = buildP10FollowerRows(agg)
    expect(followers).toHaveLength(4)
    const botAudit = buildP10BotAuditRows(agg)
    expect(botAudit).toHaveLength(6)

    const html = renderWithProvider(React.createElement(QuestionP10P11Card, { data: agg }))
    expect(html).toContain("Devin")
    expect(html).toContain("Jules")
    expect(html.toLowerCase()).toContain("bot")
    expect(html).toContain("data-migration-matrix")
  })

  it("P9: renders universe daily activity small multiples with peaks and weekday profile", () => {
    const wkRows = buildP9WeekdayRows(agg)
    expect(wkRows).toHaveLength(42) // 6 agents * 7 days
    expect(() => compile(buildP9WeekdaySpec(wkRows) as never)).not.toThrow()

    const html = renderWithProvider(React.createElement(QuestionP9Card, { data: agg }))
    expect(html).toContain("data-p9-small-multiples")
    for (const agent of AGENTS) {
      expect(html).toContain(agent)
    }
  })
})

describe("MoreQuestionsDrawer (P1-P17 single active tab)", () => {
  it("defines all 9 tabs matching FilterContext drawerTab ids", () => {
    expect(DRAWER_TABS.map((t) => t.id)).toEqual([
      "P1",
      "P5",
      "P6",
      "P12",
      "P13",
      "P14",
      "P15",
      "P16",
      "P17",
    ])
  })

  it("mounts ONLY ONE active tab at a time and renders toggle buttons with aria-pressed", () => {
    const defaultHtml = renderWithProvider(React.createElement(MoreQuestionsDrawer, { data: agg }))
    const mountedTabs = defaultHtml.match(/data-drawer-tab="/g) ?? []
    expect(mountedTabs).toHaveLength(1)
    expect(defaultHtml).toContain('data-drawer-tab="P1"')
    expect(defaultHtml).toContain('aria-pressed="true"')
    expect(defaultHtml).toContain('aria-pressed="false"')
  })

  it("can mount each of the 9 tabs cleanly one at a time via initialTab / controlled prop", () => {
    for (const tab of DRAWER_TABS) {
      const html = renderWithProvider(
        React.createElement(MoreQuestionsDrawer, { data: agg, initialTab: tab.id }),
      )
      const mountedTabs = html.match(/data-drawer-tab="/g) ?? []
      expect(mountedTabs).toHaveLength(1)
      expect(html).toContain(`data-drawer-tab="${tab.id}"`)
    }

    const closedHtml = renderWithProvider(
      React.createElement(MoreQuestionsDrawer, { data: agg, initialTab: null }),
    )
    expect(closedHtml.match(/data-drawer-tab="/g) ?? []).toHaveLength(0)
  })

  it("includes causal disclaimers in P13 and P14 drawer tabs", () => {
    const p13Html = renderWithProvider(
      React.createElement(MoreQuestionsDrawer, { data: agg, initialTab: "P13" }),
    )
    const p14Html = renderWithProvider(
      React.createElement(MoreQuestionsDrawer, { data: agg, initialTab: "P14" }),
    )
    expect(p13Html.toLowerCase()).toContain("associação, não causa")
    expect(p14Html.toLowerCase()).toContain("associação, não causa")
  })

  it("P6-7 builds Lorenz curves, Gini coefficients (0.77 for Todos), and top universe repos", () => {
    const lorenz = buildP6LorenzData(agg)
    expect(lorenz.giniTodos).toBeCloseTo(0.7732, 4)
    expect(lorenz.curves.Todos.length).toBeGreaterThan(10)
    expect(lorenz.topRepos.length).toBe(5)

    const p6Html = renderWithProvider(
      React.createElement(MoreQuestionsDrawer, { data: agg, initialTab: "P6" }),
    )
    expect(p6Html).toContain("0,77")
    expect(p6Html).toContain("data-p6-lorenz")
  })

  it("builds valid data rows and Vega-Lite specs for P1-3, P5, P12, P13, P14, P15, P16, P17", () => {
    expect(() => compile(buildP1DistributionSpec(agg) as never)).not.toThrow()
    const teamsFocused = buildP1TeamsSpec(agg, ["Devin"])
    expect(() => compile(teamsFocused as never)).not.toThrow()
    const teamRows = teamsFocused.data.values as Array<{ team: string; inFocus: boolean }>
    expect(teamRows.some((t) => t.team.includes("Devin") && t.inFocus)).toBe(true)
    expect(teamRows.some((t) => !t.team.includes("Devin") && !t.inFocus)).toBe(true)
    expect(() => compile(buildP1BotsSpec(agg) as never)).not.toThrow()

    const p5Rows = buildP5FrictionRows(agg)
    expect(p5Rows).toHaveLength(6)
    expect(p5Rows.find((r) => r.agent === "Copilot")?.pctGt1Commit).toBeCloseTo(97.26, 2)

    const p12Rows = buildP12TestRows(agg)
    expect(p12Rows).toHaveLength(6)
    expect(p12Rows.find((r) => r.agent === "Devin")?.pctDelShare).toBeCloseTo(63.1, 1)

    const p13Rows = buildP13AiEffectRows(agg)
    expect(p13Rows).toHaveLength(6)
    const p13Ctrl = buildP13ControlRows(agg)
    expect(p13Ctrl).toHaveLength(4)

    const p14Rows = buildP14IssueRows(agg)
    expect(p14Rows).toHaveLength(6)
    expect(p14Rows.find((r) => r.agent === "Claude Code")?.pctWithIssue).toBeCloseTo(25.18, 2)

    const p15Rows = buildP15StarsWallRows(agg)
    expect(p15Rows).toHaveLength(36)

    const p16Rows = buildP16LanguageRows(agg)
    expect(p16Rows.length).toBeGreaterThanOrEqual(48)

    const p17Rows = buildP17AgentRows(agg)
    expect(p17Rows).toHaveLength(12)
    expect(
      p17Rows.find((r) => r.agent === "Codex" && r.userType === "User")?.commentsPerReviewedPr,
    ).toBeCloseTo(2.01, 2)
    expect(buildP17ExtensionRows(agg).length).toBeGreaterThan(0)
  })
})

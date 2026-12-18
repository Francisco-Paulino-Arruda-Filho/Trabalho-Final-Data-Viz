/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "bun:test"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { SCENES } from "@/data/storyScript"
import { applyDisabledChips, applySelectionOverride } from "@/context/StoryContext"
import { REVIEW_TYPE_COLORS } from "@/lib/colors"
import {
  MergeTimeStoryChart,
  OutcomesStoryChart,
  ReviewStoryChart,
  StarsWallChart,
  TopReposStoryChart,
  buildMergeTimeModel,
  buildOutcomesModel,
  buildReviewModel,
  buildStarsWallModel,
  buildTopReposModel,
} from "@/components/story-charts/part2"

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

const data = buildAggregations(raw)
const noopSelect = () => {}

function sceneById(id: string) {
  const scene = SCENES.find((s) => s.id === id)
  if (!scene) throw new Error(`Missing scene ${id}`)
  return scene
}

describe("Scene 6 (repos): TopReposStoryChart", () => {
  const scene = sceneById("repos")

  it("shows top 10 curated repos including mochilang/mochi by default and excludes mochi on insight 3", () => {
    const defaultModel = buildTopReposModel(data, scene.insights[0], "adjusted")
    expect(defaultModel.visibleCount).toBe(10)
    expect(defaultModel.rows[0].fullName).toBe("mochilang/mochi")
    expect(defaultModel.rows[0].excluded).toBe(false)
    expect(defaultModel.axisMax).toBeGreaterThanOrEqual(13461)
    expect(defaultModel.callout?.id).toBe("top10")

    // Insight 3 excludes mochilang/mochi -> github/gh-aw becomes #1 and axis adjusts
    const excludedInsight = scene.insights[3]
    const adjustedModel = buildTopReposModel(data, excludedInsight, "adjusted")
    const mochiRow = adjustedModel.rows.find((r) => r.fullName === "mochilang/mochi")!
    expect(mochiRow.excluded).toBe(true)
    expect(adjustedModel.isAdjustedAfterExclusion).toBe(true)
    expect(adjustedModel.visibleRows[0].fullName).toBe("github/gh-aw")
    expect(adjustedModel.axisMax).toBeLessThan(13461)
    expect(adjustedModel.axisMax).toBeGreaterThanOrEqual(8775)

    // Fixed scale preserves mochi's max even when mochi is excluded
    const fixedModel = buildTopReposModel(data, excludedInsight, "fixed")
    expect(fixedModel.isAdjustedAfterExclusion).toBe(false)
    expect(fixedModel.axisMax).toBe(defaultModel.axisMax)

    // Disabling excludeRepo chip restores mochilang/mochi
    const restoredInsight = applyDisabledChips(scene.chartKind, excludedInsight, ["excludeRepo"])
    const restoredModel = buildTopReposModel(data, restoredInsight, "adjusted")
    expect(restoredModel.visibleRows[0].fullName).toBe("mochilang/mochi")
  })

  it("renders Pareto callout (1% = 35,9%, 10% = 72,3%, 20% = 82,7%, Gini 0,77) and repo rows in SVG/DOM", () => {
    const paretoInsight = scene.insights[4]
    const html = renderToStaticMarkup(
      createElement(TopReposStoryChart, {
        scene,
        sceneIndex: 5,
        insight: paretoInsight,
        scaleMode: "adjusted",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toContain("mochilang/mochi")
    expect(html).toContain("github/gh-aw")
    expect(html).toContain("35,9%")
    expect(html).toContain("72,3%")
    expect(html).toContain("82,7%")
    expect(html).toContain("0,77")
    expect(html).toContain("<svg")
  })

  it("V-09: top-10 summary box sits in flow below the axis instead of overlaying row labels", () => {
    const html = renderToStaticMarkup(
      createElement(TopReposStoryChart, {
        scene,
        sceneIndex: 5,
        insight: scene.insights[0],
        scaleMode: "adjusted",
        data,
        onSelect: noopSelect,
      }),
    )
    const asideMatch = html.match(/<aside[^>]*aria-label="Quadro de concentração[^"]*"[^>]*>/)
    expect(asideMatch).not.toBeNull()
    expect(asideMatch![0]).not.toContain("position:absolute")
    expect(html.indexOf("PRs no curado")).toBeLessThan(html.indexOf(asideMatch![0]))
    expect(html).toContain("Curado: 25.402 repositórios")
  })

  it("V-09: summary box is compact — metrics sit side by side in a grid so the box fits under the axis", () => {
    const html = renderToStaticMarkup(
      createElement(TopReposStoryChart, {
        scene,
        sceneIndex: 5,
        insight: scene.insights[0],
        scaleMode: "adjusted",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toMatch(/<aside[^>]*class="repo-callout"/)
    const metrics = html.match(/<div class="repo-callout-metrics"[^>]*>/)
    expect(metrics).not.toBeNull()
    // header stays outside the metrics grid
    expect(html.indexOf("Curado: 25.402 repositórios")).toBeLessThan(html.indexOf(metrics![0]))
  })
})

describe("Scene 7 (desfecho): OutcomesStoryChart", () => {
  const scene = sceneById("desfecho")

  it("computes 100% stacked segments and resolved merge rates per agent", () => {
    const model = buildOutcomesModel(data, scene.insights[1]) // Codex focus + nota2
    expect(model.rows.map((r) => r.agent)).toEqual([
      "Codex",
      "Claude Code",
      "Copilot",
      "Jules",
      "Devin",
      "Cursor",
    ])
    const codex = model.rows[0]
    expect(codex.isFocused).toBe(true)
    expect(codex.mergedPct + codex.closedPct + codex.openPct).toBeCloseTo(100, 5)
    expect(codex.mergedPct).toBeCloseTo(75.22, 2)
    expect(codex.resolvedMergeRate).toBeCloseTo(
      (100 * data.outcomes.Codex.merged) /
        (data.outcomes.Codex.merged + data.outcomes.Codex.closed),
      2,
    )
    expect(codex.secondaryNote).toBe("sem o mochi: 71,6%")
    expect(model.rows[1].isFocused).toBe(false)
  })

  it("renders RobotAvatar, 0-100% axis, and resolved tooltip metadata without duplicating legend/notice (V-29)", () => {
    const html = renderToStaticMarkup(
      createElement(OutcomesStoryChart, {
        scene,
        sceneIndex: 6,
        insight: scene.insights[1],
        scaleMode: "",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toContain("Codex")
    expect(html).toContain("75,2% aceitos")
    expect(html).toContain("sem o mochi: 71,6%")
    expect(html).toContain("100%")
    // V-29: the scale notice lives in the toolbar and the keys in AgentLegend — not repeated here
    expect(html).not.toContain("única honesta")
    expect(html).not.toContain("aceito · cor do agente")
    expect(html).toContain('viewBox="-50 -150 100 150"')
    expect(html).toContain("<pattern")
  })
})

describe("Scene 8 (tempo): MergeTimeStoryChart", () => {
  const scene = sceneById("tempo")

  it("maps log and linear (0-48 h) scales and toggles P4 universe diamond markers", () => {
    // Insight 1: Codex focus + universe diamond for Codex only
    const logCodex = buildMergeTimeModel(data, scene.insights[1], "log")
    expect(logCodex.isLinear).toBe(false)
    expect(logCodex.ticks.map((t) => t.label)).toContain("1 min")
    expect(logCodex.ticks.map((t) => t.label)).toContain("7 dias")
    // V-30: log ticks keep >= 15% of the axis between neighbours so "1 dia"/"7 dias" never crowd
    for (let i = 1; i < logCodex.ticks.length; i++) {
      expect(logCodex.ticks[i].pct - logCodex.ticks[i - 1].pct).toBeGreaterThanOrEqual(15)
    }
    // V-30: on narrow cards only the major ticks remain, >= 25% apart
    const major = logCodex.ticks.filter((t) => !t.minor)
    expect(major.map((t) => t.label)).toEqual(["1 min", "1 h", "1 dia"])
    for (let i = 1; i < major.length; i++) {
      expect(major[i].pct - major[i - 1].pct).toBeGreaterThanOrEqual(25)
    }
    const codexLogRow = logCodex.rows.find((r) => r.agent === "Codex")!
    const copilotLogRow = logCodex.rows.find((r) => r.agent === "Copilot")!
    expect(codexLogRow.showUniverseDiamond).toBe(true)
    expect(codexLogRow.badgeText).toBe("universo: ~40 s")
    expect(copilotLogRow.showUniverseDiamond).toBe(false)
    expect(codexLogRow.medianPct).toBeGreaterThan(20)
    expect(codexLogRow.medianPct).toBeLessThan(copilotLogRow.medianPct)

    // Insight 2: uniAll -> universe diamond for all 6 agents
    const allUni = buildMergeTimeModel(data, scene.insights[2], "log")
    expect(allUni.rows.every((r) => r.showUniverseDiamond)).toBe(true)
    expect(allUni.rows.find((r) => r.agent === "Claude Code")!.badgeText).toContain("univ.")

    // Disabling universe chip hides diamonds
    const noUniInsight = applyDisabledChips(scene.chartKind, scene.insights[2], ["universe"])
    const noUniModel = buildMergeTimeModel(data, noUniInsight, "log")
    expect(noUniModel.rows.every((r) => !r.showUniverseDiamond)).toBe(true)

    // Linear mode: 0–48 h clamps Copilot P90 (141.8 h) at 100% and pushes Codex median near 0
    const linearModel = buildMergeTimeModel(data, scene.insights[3], "linear")
    expect(linearModel.isLinear).toBe(true)
    expect(linearModel.ticks.map((t) => t.label)).toEqual([
      "0",
      "6 h",
      "12 h",
      "24 h",
      "36 h",
      "48 h",
    ])
    const copilotLinear = linearModel.rows.find((r) => r.agent === "Copilot")!
    const codexLinear = linearModel.rows.find((r) => r.agent === "Codex")!
    expect(codexLinear.medianPct).toBeLessThan(1)
    expect(copilotLinear.p90Pct).toBe(100)
    expect(copilotLinear.badgeText).toContain("1 em 4 >")
  })

  it("renders boxplot SVG markers, clock median, and universe diamond badges", () => {
    const html = renderToStaticMarkup(
      createElement(MergeTimeStoryChart, {
        scene,
        sceneIndex: 7,
        insight: scene.insights[2],
        scaleMode: "log",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toContain("Codex")
    expect(html).toContain("Copilot")
    expect(html).toContain("univ.")
    expect(html).toContain("eixo em escala log")
    expect(html).toContain("<svg")
  })
})

describe("Scene 9 (muro): StarsWallChart", () => {
  const scene = sceneById("muro")

  it("computes from30 vs from0 y-scales, bucket highlight bands, and collision-free direct labels", () => {
    const from30 = buildStarsWallModel(data, scene.insights[1], "from30")
    expect(from30.yMin).toBe(30)
    expect(from30.yTicks.map((t) => t.value)).toEqual([30, 50, 70, 90])
    expect(from30.highlightBands).toHaveLength(1)
    expect(from30.highlightBands[0].bucket).toBe("0★")
    expect(from30.calloutLabels.some((l) => l.text.includes("90%"))).toBe(true)

    const from0 = buildStarsWallModel(data, scene.insights[1], "from0")
    expect(from0.yMin).toBe(0)
    expect(from0.yTicks.map((t) => t.value)).toEqual([0, 25, 50, 75, 100])

    // Direct endpoint labels maintain >= 20px vertical spacing
    const sortedEnd = [...from30.endLabels].sort((a, b) => a.y - b.y)
    for (let i = 1; i < sortedEnd.length; i++) {
      expect(sortedEnd[i].y - sortedEnd[i - 1].y).toBeGreaterThanOrEqual(20)
    }

    // V-24: end labels sit outside the last bucket's highlight band and are spaced >= 22px
    const overview = buildStarsWallModel(data, scene.insights[0], "from30")
    const lastBand = overview.highlightBands.find((b) => b.bucket === ">10k★")
    expect(lastBand).toBeDefined()
    const sortedOverview = [...overview.endLabels].sort((a, b) => a.y - b.y)
    for (const lbl of sortedOverview) {
      expect(lbl.x).toBeGreaterThan(lastBand!.x + lastBand!.width)
      // "Claude Code 52%" at 18px bold ≈ 150px must fit inside the 900px viewBox
      expect(lbl.x + 150).toBeLessThanOrEqual(900)
    }
    for (let i = 1; i < sortedOverview.length; i++) {
      expect(sortedOverview[i].y - sortedOverview[i - 1].y).toBeGreaterThanOrEqual(22)
    }

    // Override selection focuses chosen agent and highlights 0★ and >10k★
    const overridden = applySelectionOverride(
      8,
      scene.insights[0],
      { sceneIndex: 8, kind: "agent", value: "Codex" },
      data,
    )
    const ovrModel = buildStarsWallModel(data, overridden.insight, "from30")
    expect(ovrModel.highlightBands.map((b) => b.bucket)).toEqual(["0★", ">10k★"])
    expect(ovrModel.lines.find((l) => l.agent === "Codex")!.isFocused).toBe(true)
  })

  it("renders SVG polylines, circles across all 6 star buckets, and direct labels", () => {
    const html = renderToStaticMarkup(
      createElement(StarsWallChart, {
        scene,
        sceneIndex: 8,
        insight: scene.insights[2],
        scaleMode: "from30",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toContain("0★")
    expect(html).toContain("&gt;10k★")
    expect(html).toContain("Claude Code")
    expect(html).toContain("52%")
    expect(html).toContain("<polyline")
    expect(html).toContain("<circle")
  })
})

describe("Scene 10 (revisao): ReviewStoryChart", () => {
  const scene = sceneById("revisao")

  it("computes 100% review composition, P8 review-states callout (96,2% / 36,4% / 6,1%), and merge overlay", () => {
    const insight0 = buildReviewModel(data, scene.insights[0])
    expect(insight0.rows.map((r) => r.agent)).toEqual([
      "Codex",
      "Jules",
      "Claude Code",
      "Cursor",
      "Devin",
      "Copilot",
    ])
    expect(insight0.rows[0].rightPrimary).toContain("89% sem humano")
    expect(insight0.rows[0].rightPrimary).toContain("4 min")

    // Insight 2: Copilot + Devin merge without -> with review dumbbell
    const insight2 = buildReviewModel(data, scene.insights[2])
    const copilot = insight2.rows.find((r) => r.agent === "Copilot")!
    expect(copilot.showDumbbell).toBe(true)
    expect(copilot.mergeWithoutReview).toBeCloseTo(43.0, 1)
    expect(copilot.mergeWithReview).toBeCloseTo(84.43, 2)
    expect(copilot.rightPrimary).toBe("merge 43% → 84%")

    // Insight 3: P8 review states callout
    const insight3 = buildReviewModel(data, scene.insights[3])
    expect(insight3.statesCallout).not.toBeNull()
    expect(insight3.statesCallout!.rows.map((r) => r.value)).toEqual(
      expect.arrayContaining(["96,2%", "36,4%", "6,1%"]),
    )

    // Insight 4: Codex 11% stamp
    const insight4 = buildReviewModel(data, scene.insights[4])
    expect(insight4.stampText).toBe("11% com revisão humana")
  })

  it("renders RobotAvatar, SVG diagonal hatch pattern, P8 callout, and 0-100% scale notice", () => {
    const html = renderToStaticMarkup(
      createElement(ReviewStoryChart, {
        scene,
        sceneIndex: 9,
        insight: scene.insights[3],
        scaleMode: "",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toContain("96,2%")
    expect(html).toContain('class="review-states-callout"')
    expect(html).toContain('class="review-bars"')
    expect(html).toContain("36,4%")
    expect(html).toContain("6,1%")
    expect(html).toContain("100%")
    expect(html).toContain('viewBox="-50 -150 100 150"')
    expect(html).toContain("<pattern")
  })

  it("V-20: uses the same review palette as BI card 7 (yellow hatch for 'pedindo mudanças')", () => {
    const html = renderToStaticMarkup(
      createElement(ReviewStoryChart, {
        scene,
        sceneIndex: 9,
        insight: scene.insights[0],
        scaleMode: "",
        data,
        onSelect: noopSelect,
      }),
    )
    expect(html).toContain(`fill="${REVIEW_TYPE_COLORS.none}"`)
    expect(html).toContain(`fill="${REVIEW_TYPE_COLORS.bot_only}"`)
    expect(html).toContain(`fill="${REVIEW_TYPE_COLORS.human}"`)
    expect(html).toMatch(
      new RegExp(`class="hatch-fg"[^>]*fill="${REVIEW_TYPE_COLORS.human_changes}"`),
    )
    // The old bot-only stroke around "nenhuma" made both categories look alike.
    expect(html).not.toContain("#8F9BBD")
  })

  it("activates merge without->with human review overlay on agent override", () => {
    const overridden = applySelectionOverride(
      9,
      scene.insights[0],
      { sceneIndex: 9, kind: "agent", value: "Devin" },
      data,
    )
    const model = buildReviewModel(data, overridden.insight)
    const devin = model.rows.find((r) => r.agent === "Devin")!
    expect(devin.showDumbbell).toBe(true)
    expect(devin.rightSecondary).toContain("38%")
    expect(devin.rightSecondary).toContain("88%")
    expect(devin.segments[0].tooltipText).toContain("associação, não causa")
    expect(devin.segments[0].tooltipText).toContain("11.219 PRs (curado)")
  })
})

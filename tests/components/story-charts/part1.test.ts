/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "bun:test"
import { applyDisabledChips } from "@/context/StoryContext"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { SCENES } from "@/data/storyScript"
import { AGENT_COLORS, HIGHLIGHT_COLOR } from "@/lib/colors"
import {
  DetectionGapStoryChart,
  DetectorSignalsChart,
  ExplosionChart,
  MigrationMatrixChart,
  RhythmCalendarChart,
} from "@/components/story-charts/part1"
import { buildExplosionChartModel } from "@/components/story-charts/ExplosionChart"
import {
  SMALL_BASE_THRESHOLD,
  buildDetectionGapModel,
} from "@/components/story-charts/DetectionGapStoryChart"
import { buildDetectorSignalsModel } from "@/components/story-charts/DetectorSignalsChart"
import {
  buildMigrationMatrixModel,
  getBreakdownScrollTop,
} from "@/components/story-charts/MigrationMatrixChart"
import { buildRhythmCalendarModel } from "@/components/story-charts/RhythmCalendarChart"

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

function assertAllSvgTextAtLeast16px(html: string) {
  const matches = [...html.matchAll(/font-size="(\d+(?:\.\d+)?)"/g)]
  expect(matches.length).toBeGreaterThan(0)
  for (const m of matches) {
    expect(Number(m[1])).toBeGreaterThanOrEqual(16)
  }
}

describe("part1 barrel exports", () => {
  it("exports all five Scene 1-5 chart components", () => {
    expect(typeof ExplosionChart).toBe("function")
    expect(typeof DetectionGapStoryChart).toBe("function")
    expect(typeof DetectorSignalsChart).toBe("function")
    expect(typeof MigrationMatrixChart).toBe("function")
    expect(typeof RhythmCalendarChart).toBe("function")
  })
})

describe("Scene 1: ExplosionChart (explosao)", () => {
  const scene = SCENES[0]
  const noop = vi.fn()

  it("computes adjusted, total, and share models accurately including partial dec/2024 and slice ghost", () => {
    const insOverview = scene.insights[0]
    const overviewModel = buildExplosionChartModel(insOverview, "adjusted", data, 820, 420)
    expect(overviewModel.columns).toHaveLength(16)
    expect(overviewModel.columns[0].month).toBe("2024-12")
    expect(overviewModel.columns[0].isPartial).toBe(true)
    expect(overviewModel.columns[0].axisLabel).toBe("dez/24*")
    expect(overviewModel.columns[0].allTotal).toBe(539)
    expect(overviewModel.columns[15].month).toBe("2026-03")
    expect(overviewModel.columns[15].allTotal).toBe(1641676)
    expect(overviewModel.columns[15].calloutLines[0].text).toBe("1,64 mi")
    expect(overviewModel.columns[0].tooltipText).toContain("539 PRs no universo")
    expect(overviewModel.columns[15].tooltipText).toContain("1.641.676 PRs no universo")

    // Insight 1: Devin only with showSliceGhost on 2025-04
    const insDevin = scene.insights[1]
    const devinAdjusted = buildExplosionChartModel(insDevin, "adjusted", data, 820, 420)
    const devinTotal = buildExplosionChartModel(insDevin, "total", data, 820, 420)
    const devinShare = buildExplosionChartModel(insDevin, "share", data, 820, 420)

    expect(devinAdjusted.yTop).toBeLessThan(devinTotal.yTop)
    expect(devinShare.yTop).toBe(100)
    const aprCol = devinAdjusted.columns.find((c) => c.month === "2025-04")!
    expect(aprCol.showGhost).toBe(true)
    expect(aprCol.filteredTotal).toBe(5049)
    expect(aprCol.allTotal).toBe(6304)
    expect(aprCol.opacity).toBe(1)

    // Out-of-period month is dimmed
    const mar26Col = devinAdjusted.columns.find((c) => c.month === "2026-03")!
    expect(mar26Col.opacity).toBeLessThan(0.5)

    // Disabling period chip restores full opacity across months
    const insNoPeriod = applyDisabledChips("columns", insDevin, ["period"])
    const noPeriodModel = buildExplosionChartModel(insNoPeriod, "adjusted", data, 820, 420)
    expect(noPeriodModel.columns.every((c) => c.opacity === 1)).toBe(true)
  })

  it("renders responsive SVG with partial dec/24 note, brand colors, and share ticks", () => {
    const html = renderToStaticMarkup(
      React.createElement(ExplosionChart, {
        scene,
        sceneIndex: 0,
        insight: scene.insights[6],
        scaleMode: "share",
        data,
        onSelect: noop,
      }),
    )
    expect(html).toContain("<svg")
    expect(html).toContain("dez/24*")
    expect(html).toContain("100%")
    expect(html).toContain(AGENT_COLORS["Claude Code"])
    expect(html).toContain(AGENT_COLORS.Codex)
    assertAllSvgTextAtLeast16px(html)
  })
})

describe("Scene 2: DetectionGapStoryChart (pista)", () => {
  const scene = SCENES[1]
  const noop = vi.fn()

  it("computes ratios, yellow control band warnings (<0.8), and common vs adjusted scales", () => {
    const insQ2 = scene.insights[0]
    const insC1 = scene.insights[1]

    const q2Adjusted = buildDetectionGapModel(insQ2, "adjusted", data, 820, 420)
    const q2Common = buildDetectionGapModel(insQ2, "common", data, 820, 420)
    expect(q2Common.yTop).toBeGreaterThan(q2Adjusted.yTop)
    expect(q2Adjusted.summaryNote).toContain("10,85×")
    expect(q2Adjusted.summaryNote).toContain("mar–set/2025")

    const c1Model = buildDetectionGapModel(insC1, "adjusted", data, 820, 420)
    const augBar = c1Model.columns.find((c) => c.month === "2025-08")!
    const sepBar = c1Model.columns.find((c) => c.month === "2025-09")!
    const junBar = c1Model.columns.find((c) => c.month === "2025-06")!
    expect(augBar.ratioText).toBe("0,79×")
    expect(augBar.isOutsideControlBand).toBe(true)
    expect(augBar.ratioColor).toBe(HIGHLIGHT_COLOR)
    expect(sepBar.ratioText).toBe("0,78×")
    expect(sepBar.isOutsideControlBand).toBe(true)
    expect(junBar.isOutsideControlBand).toBe(false)

    // Disabling series chip resets back to Q2
    const resetIns = applyDisabledChips("gap", insC1, ["series"])
    const resetModel = buildDetectionGapModel(resetIns, "adjusted", data, 820, 420)
    expect(resetModel.series).toBe("Q2")
  })

  it("V-23: ratios over a small AIDev base show n and are marked as less reliable", () => {
    const model = buildDetectionGapModel(scene.insights[0], "adjusted", data, 820, 420)
    const apr = model.columns.find((c) => c.month === "2025-04")!
    const aug = model.columns.find((c) => c.month === "2025-08")!
    expect(apr.aidev).toBeLessThan(SMALL_BASE_THRESHOLD)
    expect(apr.smallBase).toBe(true)
    expect(apr.baseLabel).toBe(`n=${apr.aidev}*`)
    expect(apr.ratioText).toBe("32,9×")
    expect(apr.ratioOpacity).toBeLessThan(1)
    expect(apr.tooltipText).toContain("base pequena")
    expect(aug.aidev).toBeGreaterThanOrEqual(SMALL_BASE_THRESHOLD)
    expect(aug.smallBase).toBe(false)
    expect(aug.baseLabel).toBe("")
    expect(aug.ratioOpacity).toBe(1)
    expect(model.smallBaseNote).toContain(`< ${SMALL_BASE_THRESHOLD}`)

    const html = renderToStaticMarkup(
      React.createElement(DetectionGapStoryChart, {
        scene,
        sceneIndex: 1,
        insight: scene.insights[0],
        scaleMode: "adjusted",
        data,
        onSelect: noop,
      }),
    )
    expect(html).toContain(`n=${apr.aidev}`)
    expect(html).toContain(model.smallBaseNote.replace("<", "&lt;"))
    assertAllSvgTextAtLeast16px(html)
  })

  it("renders paired solid + diagonal-hatched SVG bars and ratio labels", () => {
    const html = renderToStaticMarkup(
      React.createElement(DetectionGapStoryChart, {
        scene,
        sceneIndex: 1,
        insight: scene.insights[1],
        scaleMode: "adjusted",
        data,
        onSelect: noop,
      }),
    )
    expect(html).toContain("<pattern")
    expect(html).toContain("0,79×")
    expect(html).toContain("0,78×")
    expect(html).toContain(HIGHLIGHT_COLOR)
    expect(html).toContain("mar–set/2025")
    assertAllSvgTextAtLeast16px(html)
  })
})

describe("Scene 3: DetectorSignalsChart (detector)", () => {
  const scene = SCENES[2]
  const noop = vi.fn()

  it("computes total, zoom/adjusted, and share modes plus dimBackground and chip overrides", () => {
    const insAll = scene.insights[0]
    const insOldOnly = scene.insights[1]
    const insBias = scene.insights[4]

    const totalModel = buildDetectorSignalsModel(insOldOnly, "total", data, 820, 420)
    const zoomModel = buildDetectorSignalsModel(insOldOnly, "zoom", data, 820, 420)
    const adjustedModel = buildDetectorSignalsModel(insOldOnly, "adjusted", data, 820, 420)
    const shareModel = buildDetectorSignalsModel(insOldOnly, "share", data, 820, 420)

    expect(zoomModel.yTop).toBe(adjustedModel.yTop)
    expect(zoomModel.yTop).toBeLessThan(totalModel.yTop)
    expect(shareModel.yTop).toBe(100)
    expect(totalModel.columns[0].showGhost).toBe(true)
    expect(zoomModel.columns[0].showGhost).toBe(false)

    const biasModel = buildDetectorSignalsModel(insBias, "total", data, 820, 420)
    expect(biasModel.columns[0].opacity).toBe(0.25)

    const restoredIns = applyDisabledChips("signals", insOldOnly, ["signal"])
    const restoredModel = buildDetectorSignalsModel(restoredIns, "total", data, 820, 420)
    expect(restoredModel.activeSignals).toHaveLength(4)
    expect(restoredModel.isPartial).toBe(false)

    const fullHtml = renderToStaticMarkup(
      React.createElement(DetectorSignalsChart, {
        scene,
        sceneIndex: 2,
        insight: insAll,
        scaleMode: "total",
        data,
        onSelect: noop,
      }),
    )
    expect(fullHtml).toContain("<pattern")
    expect(fullHtml).toContain("data-signal-seg")
    assertAllSvgTextAtLeast16px(fullHtml)

    const shareHtml = renderToStaticMarkup(
      React.createElement(DetectorSignalsChart, {
        scene,
        sceneIndex: 2,
        insight: insOldOnly,
        scaleMode: "share",
        data,
        onSelect: noop,
      }),
    )
    expect(shareHtml).toContain("100%")
    expect(shareHtml).toContain("<svg")
  })
})

describe("Scene 4: MigrationMatrixChart (migracao)", () => {
  const scene = SCENES[3]
  const noop = vi.fn()

  it("scrolls only as far as needed to reveal the breakdown, keeping its title visible", () => {
    expect(getBreakdownScrollTop(0, 300, 400)).toBe(0)
    expect(getBreakdownScrollTop(30, 310, 280)).toBe(30)
    expect(getBreakdownScrollTop(30, 500, 250)).toBe(30)
  })

  it("keeps the migration plot flexible when the available height is small", () => {
    const html = renderToStaticMarkup(
      React.createElement(MigrationMatrixChart, {
        scene,
        sceneIndex: 3,
        insight: scene.insights[0],
        scaleMode: "sqrt",
        data,
        onSelect: noop,
      }),
    )
    expect(html).not.toContain("flex:1 0 360px")
    expect(html).toContain('preserveAspectRatio="none"')
  })

  it("computes 4x4 transitions, highlights, sqrt vs linear color buckets, and bot breakdown", () => {
    const insRetention = scene.insights[1]
    const insBot = scene.insights[3]

    const sqrtModel = buildMigrationMatrixModel(insRetention, "sqrt", data, 820, 420)
    const linearModel = buildMigrationMatrixModel(insRetention, "linear", data, 820, 420)

    expect(sqrtModel.rows).toHaveLength(4)
    const claudeCell = sqrtModel.rows[0].cells[0]
    expect(claudeCell.pctText).toBe("91,3%")
    expect(claudeCell.isHighlighted).toBe(true)

    // Codex -> Claude (16.96%): sqrt assigns a higher bucket than linear (bucket 0)
    const codexToClaudeSqrt = sqrtModel.rows[1].cells[0]
    const codexToClaudeLinear = linearModel.rows[1].cells[0]
    expect(codexToClaudeSqrt.colorBucket).toBeGreaterThan(codexToClaudeLinear.colorBucket)

    const botModel = buildMigrationMatrixModel(insBot, "sqrt", data, 820, 420)
    expect(botModel.showBotCallout).toBe(true)
    expect(botModel.botRows.find((r) => r.agent === "Devin")?.pctText).toBe("0,00%")
    expect(botModel.botRows.find((r) => r.agent === "Jules")?.pctText).toBe("0,01%")
    expect(botModel.botRows.find((r) => r.agent === "Copilot")?.pctText).toBe("1,3%")
  })

  it("renders fixed red bot-account warning pill and bot breakdown callout when active", () => {
    const html = renderToStaticMarkup(
      React.createElement(MigrationMatrixChart, {
        scene,
        sceneIndex: 3,
        insight: scene.insights[3],
        scaleMode: "sqrt",
        data,
        onSelect: noop,
      }),
    )
    expect(html).toContain("devs humanos: 1 agente")
    expect(html).toContain("% dos PRs (universo) abertos por contas humanas")
    expect(html).toContain('class="migration-bot-breakdown"')
    expect(html).toContain("91,3%")
    assertAllSvgTextAtLeast16px(html)

    // Column highlight mode (insight 2: col = Claude Code)
    const colHlModel = buildMigrationMatrixModel(scene.insights[2], "linear", data, 820, 420)
    expect(colHlModel.isLinear).toBe(true)
    expect(colHlModel.rows.every((r) => r.cells[0].isHighlighted)).toBe(true)
    expect(colHlModel.rows[0].cells[1].isHighlighted).toBe(false)
    expect(colHlModel.rows[0].cells[1].opacity).toBe(0.4)
  })
})

describe("Scene 5: RhythmCalendarChart (ritmo)", () => {
  const scene = SCENES[4]
  const noop = vi.fn()

  it("computes 463 days, own vs common color scales, callout frames, and weekend mode", () => {
    const insPeak = scene.insights[0]
    const insCodex = scene.insights[1]
    const insDevin = scene.insights[4]

    const peakModel = buildRhythmCalendarModel(insPeak, "own", data, 820, 420)
    expect(peakModel.cells).toHaveLength(463)
    expect(peakModel.maxVal).toBe(3888)
    expect(peakModel.highlightFrames).toHaveLength(1)
    expect(peakModel.annotations[0].text).toBe("18/03/2026 · 3.888 PRs")

    const devinOwn = buildRhythmCalendarModel(insDevin, "own", data, 820, 420)
    const devinCommon = buildRhythmCalendarModel(insDevin, "common", data, 820, 420)
    expect(devinOwn.maxVal).toBeLessThan(devinCommon.maxVal)
    expect(devinCommon.maxVal).toBe(3888)
    // Weekend highlight produces 1 frame per band (3 bands)
    expect(devinOwn.highlightFrames).toHaveLength(3)

    const codexModel = buildRhythmCalendarModel(insCodex, "own", data, 820, 420)
    expect(codexModel.highlightFrames.length).toBeGreaterThanOrEqual(2)

    const stripped = applyDisabledChips("calendar", insPeak, ["agent"])
    expect(stripped.filters.agents).toEqual([])
  })

  it("renders 463 day tiles, yellow callout frames, and annotation pill in SVG", () => {
    const html = renderToStaticMarkup(
      React.createElement(RhythmCalendarChart, {
        scene,
        sceneIndex: 4,
        insight: scene.insights[0],
        scaleMode: "own",
        data,
        onSelect: noop,
      }),
    )
    expect(html).toContain("18/03/2026 · 3.888 PRs")
    expect(html).toContain(HIGHLIGHT_COLOR)
    expect(html).toContain("todos os agentes")
    assertAllSvgTextAtLeast16px(html)

    const commonHtml = renderToStaticMarkup(
      React.createElement(RhythmCalendarChart, {
        scene,
        sceneIndex: 4,
        insight: scene.insights[4],
        scaleMode: "common",
        data,
        onSelect: noop,
      }),
    )
    expect(commonHtml).toContain("comum a todos")
  })
})

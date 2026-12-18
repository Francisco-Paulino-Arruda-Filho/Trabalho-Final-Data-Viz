/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "bun:test"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { SCENES } from "@/data/storyScript"
import { StoryProvider, applyDisabledChips } from "@/context/StoryContext"
import { FilterChipsBar, buildFilterChipsViewModel } from "@/components/chrome/FilterChipsBar"
import { ScaleToggle, buildScaleToggleModel } from "@/components/chrome/ScaleToggle"
import { KpiCallout, buildKpiCalloutModel } from "@/components/chrome/KpiCallout"
import { AgentLegend, buildAgentLegendModel } from "@/components/chrome/AgentLegend"
import { SceneShell } from "@/components/chrome/SceneShell"

const DATA_DIR = path.resolve(process.cwd(), "public/data")

function loadJson<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), "utf8")) as T
}

const agg = buildAggregations({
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
} satisfies RawDatasets)

describe("FilterChipsBar", () => {
  it("renders fixed slice chip, toggleable chips with aria-pressed, and disable/restore state", () => {
    const explosao = SCENES[0]
    const ins1 = explosao.insights[1] // Devin + period
    const vmActive = buildFilterChipsViewModel({
      scene: explosao,
      selectedInsight: ins1,
      effectiveInsight: ins1,
      disabledKeys: [],
      scaleMode: "adjusted",
    })
    expect(vmActive.sliceChipLabel).toContain("fixo")
    expect(vmActive.toggleableChips).toHaveLength(2)
    expect(vmActive.toggleableChips.every((c) => !c.isDisabled)).toBe(true)
    expect(vmActive.canDisableAll).toBe(true)

    const disabledInsight = applyDisabledChips(explosao.chartKind, ins1, ["agent", "period"])
    const vmDisabled = buildFilterChipsViewModel({
      scene: explosao,
      selectedInsight: ins1,
      effectiveInsight: disabledInsight,
      disabledKeys: ["agent", "period"],
      scaleMode: "adjusted",
    })
    expect(vmDisabled.toggleableChips.every((c) => c.isDisabled)).toBe(true)
    expect(vmDisabled.canDisableAll).toBe(false)

    const html = renderToStaticMarkup(
      <FilterChipsBar
        scene={explosao}
        selectedInsight={ins1}
        effectiveInsight={ins1}
        disabledKeys={["agent"]}
        scaleMode="adjusted"
        onToggleChip={vi.fn()}
        onDisableAll={vi.fn()}
        onRestore={vi.fn()}
        isModified={true}
      />,
    )
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain("Desligar filtros")
    expect(html).toContain("↺ Restaurar filtros")
    expect(html).toContain('aria-disabled="false"')
  })
})

it("STORY-014: migration owns its bot breakdown instead of duplicating the generic callout", () => {
  expect(buildKpiCalloutModel("migration", "bot", false, agg)).toBeNull()
  expect(buildKpiCalloutModel("repos", "top10", false, agg)).toBeNull()
  expect(buildKpiCalloutModel("repos", "pareto", false, agg)).toBeNull()
  expect(buildKpiCalloutModel("review", "estados", false, agg)).toBeNull()
})

describe("ScaleToggle", () => {
  it("exposes honest warnings and disabled reasons with aria-pressed", () => {
    const muro = SCENES.find((s) => s.id === "muro")!
    const muroModel = buildScaleToggleModel("muro", muro.insights[0], null)
    expect(muroModel.warning).toContain("eixo começa em 30%")
    expect(muroModel.options[0].isSelected).toBe(true)

    const explosao = SCENES[0]
    const expNoAgent = buildScaleToggleModel("explosao", explosao.insights[0], null)
    const adjustedOpt = expNoAgent.options.find((o) => o.value === "adjusted")!
    expect(adjustedOpt.isDisabled).toBe(true)
    expect(adjustedOpt.title).toContain("sem filtro de agente")

    const desfecho = SCENES.find((s) => s.id === "desfecho")!
    const html = renderToStaticMarkup(
      <ScaleToggle
        sceneId="desfecho"
        effectiveInsight={desfecho.insights[0]}
        customScale={null}
        onSelectScale={vi.fn()}
      />,
    )
    expect(html).toContain("0–100%")
  })
})

describe("KpiCallout and AgentLegend", () => {
  it("keeps the merge-time comparison within the plot width", () => {
    const bias = buildKpiCalloutModel("signals", "vies", false, agg)
    expect(bias?.positionStyle.left).toBe(12)
    expect(bias?.positionStyle.width).toBe("min(700px, calc(100% - 24px))")
  })
  it("builds callout rows for bias, pareto, and bot accounts", () => {
    const bias = buildKpiCalloutModel("signals", "vies", false, agg)
    expect(bias).not.toBeNull()
    expect(bias!.rows.some((r) => r.value.includes("3,37 h"))).toBe(true)

    const hiddenByOverride = buildKpiCalloutModel("migration", "bot", true, agg)
    expect(hiddenByOverride).toBeNull()

    const biasHtml = renderToStaticMarkup(
      <KpiCallout chartKind="signals" calloutId="vies" hasSelectionOverride={false} data={agg} />,
    )
    expect(biasHtml).toContain("3,37 h")
    expect(biasHtml).toContain("0,93 h")
  })

  it("renders clickable agent pills and honest scene notes in AgentLegend", () => {
    const pista = SCENES.find((s) => s.id === "pista")!
    const pistaModel = buildAgentLegendModel(pista, pista.insights[0], "adjusted")
    expect(pistaModel.agentButtons).toHaveLength(0)
    expect(pistaModel.sceneNote).toContain("não somar")

    // V-22: série keys are a selector, not encoding keys — only the drawn series is active
    const seriesKeys = pistaModel.keys.filter((k) => k.selectKind === "series")
    expect(seriesKeys.map((k) => k.selectValue)).toEqual(["Q2", "Q1", "C1", "C2"])
    expect(seriesKeys.filter((k) => k.isActive).map((k) => k.selectValue)).toEqual([
      pista.insights[0].filters.series ?? "Q2",
    ])
    const pistaHtml = renderToStaticMarkup(
      <AgentLegend
        scene={pista}
        insight={pista.insights[0]}
        scaleMode="adjusted"
        onSelectAgent={vi.fn()}
        onSelectKey={vi.fn()}
      />,
    )
    expect(pistaHtml).toContain('role="group"')
    expect(pistaHtml).toContain("série:")
    expect(pistaHtml).toContain('aria-pressed="true"')
    expect(pistaHtml.match(/aria-pressed="true"/g)).toHaveLength(1)

    const explosao = SCENES[0]
    const expHtml = renderToStaticMarkup(
      <AgentLegend
        scene={explosao}
        insight={explosao.insights[0]}
        scaleMode="adjusted"
        onSelectAgent={vi.fn()}
      />,
    )
    expect(expHtml).toContain("dez/2024")
    expect(expHtml).toContain("Claude Code")
    expect(expHtml).toContain("Codex")
  })
})

describe("SceneShell", () => {
  it("renders two-column scrollytelling layout with [data-step-index], dashed extra blocks, and sticky chart card", () => {
    const html = renderToStaticMarkup(
      <StoryProvider>
        <SceneShell
          sceneIndex={0}
          data={agg}
          renderChart={({ scene, scaleMode }) => (
            <div data-testid={`chart-${scene.id}-${scaleMode}`}>Mock chart</div>
          )}
        />
      </StoryProvider>,
    )
    expect(html).toContain('class="story-scene"')
    expect(html).toContain('class="story-narrative-col"')
    expect(html).toContain('class="story-sticky-col"')
    expect(html).toContain('class="story-chart-card"')
    expect(html).toContain('data-step-index="1"')
    expect(html).toContain('data-step-index="7"')
    expect(html).toContain("passo 4 de 6 · extra")
    expect(html).toContain("2px dashed #8D99B5")
    expect(html).toContain("Quantos PRs os agentes de IA abrem por mês?")
    expect(html).toContain('data-testid="chart-explosao-adjusted"')
  })
})

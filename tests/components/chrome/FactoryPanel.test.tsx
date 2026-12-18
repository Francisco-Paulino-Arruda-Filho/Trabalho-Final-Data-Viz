/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "bun:test"
import { AGENTS, AGENT_COLORS } from "@/lib/colors"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { SCENES } from "@/data/storyScript"
import { FactoryPanel, computeFactoryPanelState } from "@/components/chrome/FactoryPanel"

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

describe("FactoryPanel state and SVG layers", () => {
  it("activates the exact matching reactive layer for each scene and hides the others", () => {
    const coverState = computeFactoryPanelState({
      scene: null,
      insight: null,
      insightIndex: 0,
      data: agg,
    })
    expect(coverState.layers).toEqual({
      detector: 0,
      lampBoard: 0,
      bins: 0,
      mergePress: 0,
      inspector: 0,
      repoStacks: 0,
      controlPanel: 0,
      externalLens: 0,
      starsWall: 0,
      migrationArrow: 0,
    })
    expect(coverState.workersVisible).toBe(true)

    const expectedLayerBySceneId: Record<string, keyof typeof coverState.layers | null> = {
      explosao: null,
      pista: "externalLens",
      detector: "detector",
      migracao: "migrationArrow",
      ritmo: "lampBoard",
      repos: "repoStacks",
      desfecho: "bins",
      tempo: "mergePress",
      muro: "starsWall",
      revisao: "inspector",
      livre: null,
    }

    for (const scene of SCENES) {
      const state = computeFactoryPanelState({
        scene,
        insight: scene.insights[0],
        insightIndex: 0,
        data: agg,
      })
      const expectedKey = expectedLayerBySceneId[scene.id]
      for (const [key, opacity] of Object.entries(state.layers)) {
        expect(opacity).toBe(key === expectedKey ? 1 : 0)
      }
    }
  })

  it("STORY-013: shows the full conveyor in the free exploration scene even with a BI selection", () => {
    const scene = SCENES.find((s) => s.id === "livre")!
    const state = computeFactoryPanelState({
      scene,
      insight: scene.insights[0],
      insightIndex: 0,
      data: agg,
      biSelectedAgents: ["Codex"],
    })
    const cover = computeFactoryPanelState({
      scene: null,
      insight: null,
      insightIndex: 0,
      data: agg,
    })
    expect(state.bots.map((bot) => bot.transform)).toEqual(cover.bots.map((bot) => bot.transform))
    expect(state.bots.every((bot) => bot.opacity === 1)).toBe(true)
    expect(state.crates.filter((crate) => crate.opacity === 1).length).toBeGreaterThan(0)
    expect(state.layers.inspector).toBe(0)
    expect(state.layers.controlPanel).toBe(0)
    expect(state.caption).toBe("6 robôs na esteira: da abertura ao merge")
  })

  it("shows human workers only on cover, explosao insight 1 (Devin early), and migracao", () => {
    const explosao = SCENES.find((s) => s.id === "explosao")!
    const earlyDevin = computeFactoryPanelState({
      scene: explosao,
      insight: explosao.insights[1],
      insightIndex: 1,
      data: agg,
    })
    expect(earlyDevin.workersVisible).toBe(true)

    const laterCodex = computeFactoryPanelState({
      scene: explosao,
      insight: explosao.insights[2],
      insightIndex: 2,
      data: agg,
    })
    expect(laterCodex.workersVisible).toBe(false)

    const migracao = SCENES.find((s) => s.id === "migracao")!
    const migState = computeFactoryPanelState({
      scene: migracao,
      insight: migracao.insights[0],
      insightIndex: 0,
      data: agg,
    })
    expect(migState.workersVisible).toBe(true)
    const devinBot = migState.bots.find((b) => b.agent === "Devin")!
    const julesBot = migState.bots.find((b) => b.agent === "Jules")!
    expect(devinBot.opacity).toBeCloseTo(0.15)
    expect(julesBot.opacity).toBeCloseTo(0.15)
  })

  it("renders all 6 brand-colored robots and reacts to detector, bins, clock, repos, and stamp", () => {
    const detector = SCENES.find((s) => s.id === "detector")!
    const detOld = computeFactoryPanelState({
      scene: detector,
      insight: detector.insights[1], // only coauth + both (no netGain)
      insightIndex: 1,
      data: agg,
    })
    expect(detOld.detectorColor).toBe("#58678A")
    expect(detOld.crates.filter((c) => c.ghost).length).toBeGreaterThan(0)

    const detNew = computeFactoryPanelState({
      scene: detector,
      insight: detector.insights[2],
      insightIndex: 2,
      data: agg,
    })
    expect(detNew.detectorColor).toBe("#F2C14E")
    expect(detNew.crates.every((c) => !c.ghost)).toBe(true)

    const repos = SCENES.find((s) => s.id === "repos")!
    const noMochi = computeFactoryPanelState({
      scene: repos,
      insight: repos.insights[3],
      insightIndex: 3,
      data: agg,
    })
    expect(noMochi.stacks[0].opacity).toBe(0)

    const revisao = SCENES.find((s) => s.id === "revisao")!
    const stamped = computeFactoryPanelState({
      scene: revisao,
      insight: revisao.insights[4],
      insightIndex: 4,
      data: agg,
    })
    expect(stamped.stampVisible).toBe(true)
    expect(stamped.stampText).toContain("revisado")
  })

  it("falls back to generic scene caption when panelCaption is cleared (filters disabled)", () => {
    const tempo = SCENES.find((s) => s.id === "tempo")!
    const genericCaptionState = computeFactoryPanelState({
      scene: tempo,
      insight: { ...tempo.insights[0], panelCaption: "" },
      insightIndex: 0,
      data: agg,
    })
    expect(genericCaptionState.caption).toContain("relógio (log)")
  })

  it("keeps factory animations running even when autoplay is paused and uses brand colors", () => {
    const explosao = SCENES.find((s) => s.id === "explosao")!
    const html = renderToStaticMarkup(
      <FactoryPanel
        scene={explosao}
        insight={explosao.insights[0]}
        insightIndex={0}
        isPlaying={false}
        data={agg}
      />,
    )
    expect(html).not.toContain("factory-paused")
    expect(html).toContain("factory-conveyor")
    expect(html).toContain("factory-crate-ride")
    expect(html).toContain("factory-bob")
    expect(html).toContain("a esteira acelera com o volume do mês")
    for (const agent of AGENTS) {
      expect(html).toContain(AGENT_COLORS[agent])
    }
  })
})

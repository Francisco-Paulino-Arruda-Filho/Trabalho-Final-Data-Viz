/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "bun:test"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { SCENES, STEPS } from "@/data/storyScript"
import { INITIAL_STORY_STATE, storyReducer } from "@/context/StoryContext"
import App, { AppShell, renderStoryChart, STORY_CHART_KINDS } from "@/app/App"

const DATA_DIR = path.resolve(process.cwd(), "public/data")

function loadJson<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), "utf8")) as T
}

const phaseARaw: RawDatasets = {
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

const phaseAData = buildAggregations(phaseARaw)

describe("App integration", () => {
  it("renders loading status while Phase A data is loading", () => {
    const html = renderToStaticMarkup(
      <AppShell
        data={null}
        isLoading={true}
        isLoadingPhaseB={false}
        error={null}
        phaseBError={null}
        onRetryPhaseB={vi.fn()}
      />,
    )
    expect(html).toContain("Carregando dados...")
  })

  it("renders explicit error fallback (DASH-003) when Phase A fails", () => {
    const html = renderToStaticMarkup(
      <AppShell
        data={null}
        isLoading={false}
        isLoadingPhaseB={false}
        error="Falha ao carregar meta.json (HTTP 500)"
        phaseBError={null}
        onRetryPhaseB={vi.fn()}
      />,
    )
    expect(html).toContain("Erro ao carregar dados:")
    expect(html).toContain("Falha ao carregar meta.json (HTTP 500)")
  })

  it("renders TopBar, HeroCover (step 0), all 10 guided scenes, Scene 11 BI with StoryQuestionsGrid and MoreQuestionsDrawer, and footer once Phase A is ready", () => {
    const html = renderToStaticMarkup(
      <AppShell
        data={phaseAData}
        isLoading={false}
        isLoadingPhaseB={true}
        error={null}
        phaseBError={null}
        onRetryPhaseB={vi.fn()}
      />,
    )

    // TopBar + FactoryPanel
    expect(html).toContain("A fábrica de PRs")
    expect(html).toContain("capa · role para baixo ou ←/→")

    // HeroCover step 0
    expect(html).toContain('data-step-index="0"')

    // All 10 guided scenes + their narrative step indices
    for (let i = 0; i < 10; i++) {
      const scene = SCENES[i]
      expect(html).toContain(`${scene.act} · ${scene.title}`)
    }

    // Scene 11 BI with step index, StoryQuestionsGrid, MoreQuestionsDrawer, and Phase B placeholder
    const biStepIndex = STEPS.length - 1
    expect(html).toContain(`data-step-index="${biStepIndex}"`)
    expect(html).toContain('id="cena-11-bi"')
    expect(html).toContain('data-testid="story-questions-grid"')
    expect(html).toContain('data-testid="more-questions-drawer"')
    expect(html).toContain("Carregando dados detalhados")

    // Source and methodology footer
    expect(html).toContain("AIDev (Li, Zhang e Hassan, 2026)")
    expect(html).toContain("AIDev-pop")
  })

  it("maps every guided ChartKind (10 scenes) to a D3 story chart component", () => {
    expect(STORY_CHART_KINDS).toHaveLength(10)
    for (let i = 0; i < 10; i++) {
      const scene = SCENES[i]
      const element = renderStoryChart({
        scene,
        sceneIndex: i,
        insight: scene.insights[0],
        scaleMode: "adjusted",
        data: phaseAData,
        onSelect: vi.fn(),
      })
      expect(element).not.toBeNull()
    }
  })

  it("renders default App export cleanly in initial loading state", () => {
    const html = renderToStaticMarkup(<App />)
    expect(html).toContain("Carregando dados...")
  })

  it("supports keyboard navigation step transitions across cover, scenes, and BI", () => {
    let state = storyReducer(INITIAL_STORY_STATE, { type: "NEXT_STEP" })
    expect(state.step).toBe(1)

    state = storyReducer(state, { type: "PREV_STEP" })
    expect(state.step).toBe(0)

    state = storyReducer(state, { type: "TOGGLE_PLAYING" })
    expect(state.isPlaying).toBe(true)
    expect(state.step).toBe(1)

    state = storyReducer(state, { type: "SYNC_SCROLL_STEP", step: 4 })
    expect(state.step).toBe(4)
    expect(state.isPlaying).toBe(false)

    state = storyReducer(state, { type: "SET_SCALE", sceneIndex: 0, value: "total" })
    expect(state.scaleMode).toEqual({ sceneIndex: 0, value: "total" })

    state = storyReducer(state, { type: "RESTORE_FILTERS" })
    expect(state.scaleMode).toBeNull()
  })
})

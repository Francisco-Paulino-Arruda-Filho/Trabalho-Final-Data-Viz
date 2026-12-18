/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "bun:test"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { StoryProvider } from "@/context/StoryContext"
import { HeroCover, buildHeroKpis } from "@/components/chrome/HeroCover"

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

describe("HeroCover", () => {
  it("computes verified KPI values matching verificacao_numeros.md from AggregatedData", () => {
    const kpis = buildHeroKpis(agg)
    expect(kpis).toHaveLength(4)
    expect(kpis[0].value).toBe("7,69 mi")
    expect(kpis[0].detail).toContain("957")
    expect(kpis[1].value).toBe("361 mil")
    expect(kpis[1].detail).toContain("25.402")
    expect(kpis[2].value).toBe("53 mil/dia")
    expect(kpis[2].detail).toContain("1,64 mi")
    expect(kpis[3].value).toBe("71%")
  })

  it("renders step 0 cover with thesis, KPIs, and CTAs in Brazilian Portuguese", () => {
    const html = renderToStaticMarkup(
      <StoryProvider>
        <HeroCover data={agg} />
      </StoryProvider>,
    )
    expect(html).toContain('data-step-index="0"')
    expect(html).toContain("A fábrica de PRs")
    expect(html).toContain("De ~67 PRs/dia a ~53 mil/dia em 15 meses")
    expect(html).toContain("7,69 mi")
    expect(html).toContain("361 mil")
    expect(html).toContain("Ligar a esteira")
    expect(html).toContain("Autoplay ▶")
    expect(html).toContain("Ir direto ao painel")
    expect(html).toContain("24/12/2024")
  })

  it("STORY-012: reserves the cover artwork position for the shared factory panel", () => {
    const html = renderToStaticMarkup(
      <StoryProvider>
        <HeroCover data={agg} />
      </StoryProvider>,
    )
    expect(html).toContain('data-factory-cover-slot="true"')
    expect(html).not.toContain('class="story-cover-art"')
  })
})

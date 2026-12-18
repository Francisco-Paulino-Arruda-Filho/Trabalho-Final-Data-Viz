/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "bun:test"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import {
  buildP1BotsSpec,
  buildP1DistributionSpec,
  buildP1TeamsSpec,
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

const data = buildAggregations(raw)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("DrawerP1Teams (V-28)", () => {
  it("distribuição: eixo de % termina em 100 (sem 110%) e há folga para o rótulo", () => {
    const spec: AnySpec = buildP1DistributionSpec(data)
    const bar = spec.layer.find((l: AnySpec) => l.mark.type === "bar")
    expect(bar.encoding.x.scale.domain).toEqual([0, 100])
    expect(bar.encoding.x.scale.nice).toBe(false)
    expect(spec.padding.right).toBeGreaterThanOrEqual(56)
  })

  it("equipes: legenda 'Tamanho' abaixo do gráfico, sem cobrir o rótulo do maior valor", () => {
    const spec: AnySpec = buildP1TeamsSpec(data, [])
    const bar = spec.layer.find((l: AnySpec) => l.mark.type === "bar")
    expect(bar.encoding.color.legend.orient).toBe("bottom")
    expect(spec.padding.right).toBeGreaterThanOrEqual(48)
  })

  it("bots externos: folga à direita para o rótulo do maior valor", () => {
    const spec: AnySpec = buildP1BotsSpec(data)
    expect(spec.padding.right).toBeGreaterThanOrEqual(40)
  })
})

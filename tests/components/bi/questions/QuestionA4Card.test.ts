/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "bun:test"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import {
  buildA4RatioRows,
  buildA4RatioSpec,
  buildA4TotalRows,
  buildA4TotalsSpec,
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

describe("QuestionA4Card (V-16)", () => {
  const ratioRows = buildA4RatioRows(data, null)
  const ratio: AnySpec = buildA4RatioSpec(ratioRows)
  const totals: AnySpec = buildA4TotalsSpec(buildA4TotalRows(data))

  it("eixo X usa só o mês abreviado (ano no título) para não sobrepor rótulos", () => {
    const line = ratio.layer.find((l: AnySpec) => l.mark.type === "line")
    expect(line.encoding.x.axis.labelExpr).toContain("split")
    expect(line.encoding.x.title).toContain("2025")
  })

  it("marca razões com base pequena (AIDev < 500) e mostra o n no tooltip", () => {
    const small = ratioRows.filter((r) => r.smallBase)
    expect(small.length).toBeGreaterThan(0)
    for (const r of ratioRows) expect(r.smallBase).toBe(r.aidev < 500)
    const point = ratio.layer.find((l: AnySpec) => l.mark.type === "point")
    const titles = point.encoding.tooltip.map((t: AnySpec) => t.title)
    expect(titles.some((t: string) => t.startsWith("n "))).toBe(true)
    expect(JSON.stringify(point.encoding)).toContain("datum.smallBase")
  })

  it("total: o rótulo do maior valor (10,85×) cabe — domínio e padding com folga", () => {
    const max = Math.max(...buildA4TotalRows(data).map((r) => r.ratio))
    const rule = totals.layer.find((l: AnySpec) => l.mark.type === "rule")
    expect(rule.encoding.x.scale.domain[1]).toBeGreaterThanOrEqual(max * 1.3)
    // short axis title: the long one was clipped at the card edge
    expect(rule.encoding.x.title.length).toBeLessThanOrEqual(24)
  })

  it("legenda lista só os agentes que aparecem nas séries (Claude Code, Codex, Devin)", () => {
    const line = ratio.layer.find((l: AnySpec) => l.mark.type === "line")
    expect(line.encoding.color.legend.values).toEqual(["Claude Code", "Codex", "Devin"])
  })
})

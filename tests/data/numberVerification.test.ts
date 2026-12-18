/// <reference types="node" />
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "bun:test"
import { AGENTS } from "@/lib/colors"
import { buildAggregations, type RawDatasets } from "@/data/aggregations"
import { SCENES, STEPS } from "@/data/storyScript"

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
  repositories: loadJson("repositories"),
  hourlyActivity: loadJson("hourly_activity"),
}

const agg = buildAggregations(raw)

function sum(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0)
}

function spearmanRho(xs: number[], ys: number[]): number {
  const rank = (arr: number[]) => {
    const order = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v)
    const ranks = new Array<number>(arr.length)
    order.forEach((item, idx) => {
      ranks[item.i] = idx + 1
    })
    return ranks
  }
  const rx = rank(xs)
  const ry = rank(ys)
  const n = xs.length
  const d2 = rx.reduce((acc, r, i) => acc + (r - ry[i]) ** 2, 0)
  return 1 - (6 * d2) / (n * (n * n - 1))
}

describe("story script structure", () => {
  it("contains 11 scenes, 49 insights, and 50 flattened steps including cover", () => {
    expect(SCENES).toHaveLength(11)
    const totalInsights = SCENES.reduce((acc, s) => acc + s.insights.length, 0)
    expect(totalInsights).toBe(49)
    expect(STEPS).toHaveLength(50)
    expect(STEPS[0]).toEqual({ sceneIndex: -1, insightIndex: 0 })
  })
})

describe("number verification against public/data/*.json and aggregations", () => {
  const monthIdx = (m: string) => agg.months.indexOf(m)
  const monthTotal = (m: string) => {
    const idx = monthIdx(m)
    return sum(AGENTS.map((a) => agg.monthlyUniverse[a][idx]))
  }

  it("Scene 1 (Explosão): universe monthly totals, shares, and milestones", () => {
    expect(monthTotal("2024-12")).toBe(539)
    const decDays = new Set(
      raw.dailyActivityUniverse.daily
        .filter((r) => r.date.startsWith("2024-12"))
        .map((r) => r.date),
    ).size
    expect(decDays).toBe(8)
    expect(monthTotal("2024-12") / decDays).toBeCloseTo(67.375, 2)

    expect(monthTotal("2026-03")).toBe(1641676)
    expect(Math.round(monthTotal("2026-03") / 31)).toBe(52957)

    // Devin in Apr/2025
    expect(agg.monthlyUniverse.Devin[monthIdx("2025-04")]).toBe(5049)
    expect(monthTotal("2025-04")).toBe(6304)
    expect((100 * agg.monthlyUniverse.Devin[monthIdx("2025-04")]) / monthTotal("2025-04")).toBeCloseTo(
      80.1,
      1,
    )

    // Codex debuts May/2025, leads Jun/2025
    const firstCodexMonth = agg.months.find((_, i) => agg.monthlyUniverse.Codex[i] > 0)
    expect(firstCodexMonth).toBe("2025-05")
    expect(monthTotal("2025-06")).toBe(458459)
    expect((100 * agg.monthlyUniverse.Codex[monthIdx("2025-06")]) / monthTotal("2025-06")).toBeCloseTo(
      90.4,
      1,
    )

    // Oct -> Nov 2025 shifts
    const codexOct = agg.monthlyUniverse.Codex[monthIdx("2025-10")]
    const codexNov = agg.monthlyUniverse.Codex[monthIdx("2025-11")]
    expect(codexOct).toBe(463035)
    expect(codexNov).toBe(293362)
    expect(100 * (codexNov / codexOct - 1)).toBeCloseTo(-36.6, 1)

    const copOct = agg.monthlyUniverse.Copilot[monthIdx("2025-10")]
    const copNov = agg.monthlyUniverse.Copilot[monthIdx("2025-11")]
    expect(copOct).toBe(131761)
    expect(copNov).toBe(188801)
    expect(100 * (copNov / copOct - 1)).toBeCloseTo(43.3, 1)

    const claudeOct = agg.monthlyUniverse["Claude Code"][monthIdx("2025-10")]
    const claudeNov = agg.monthlyUniverse["Claude Code"][monthIdx("2025-11")]
    expect(claudeOct).toBe(63704)
    expect(claudeNov).toBe(60185)
    expect(100 * (claudeNov / claudeOct - 1)).toBeCloseTo(-5.5, 1)

    // Jules drop Jan -> Feb 2026
    const julesJan = agg.monthlyUniverse.Jules[monthIdx("2026-01")]
    const julesFeb = agg.monthlyUniverse.Jules[monthIdx("2026-02")]
    expect(julesJan).toBe(115167)
    expect(julesFeb).toBe(6428)
    expect(100 * (julesFeb / julesJan - 1)).toBeCloseTo(-94.4, 1)

    // Mar 2026 leader & shares
    const claudeMar = agg.monthlyUniverse["Claude Code"][monthIdx("2026-03")]
    const codexMar = agg.monthlyUniverse.Codex[monthIdx("2026-03")]
    expect(claudeMar).toBe(673792)
    expect(codexMar).toBe(556940)
    expect((100 * claudeMar) / monthTotal("2026-03")).toBeCloseTo(41.0, 1)
    expect((100 * codexMar) / monthTotal("2026-03")).toBeCloseTo(33.9, 1)

    // Total universe PRs
    const totalUniverse = sum(agg.months.map((m) => monthTotal(m)))
    expect(totalUniverse).toBe(7685281)
    expect(raw.meta.universe_total_prs).toBe(7685281)
  })

  it("Scene 2 (Pista externa): detection_gap ratios and controls", () => {
    const queryTotals = (q: "Q2" | "Q1" | "C1" | "C2") => {
      const pairs = agg.detectionGap[q]
      const aidev = sum(pairs.map((p) => p.aidev))
      const search = sum(pairs.map((p) => p.search))
      return { aidev, search, ratio: search / aidev }
    }

    const q2 = queryTotals("Q2")
    expect(q2.search).toBe(127984)
    expect(q2.aidev).toBe(11799)
    expect(q2.ratio).toBeCloseTo(10.847, 3)

    const c1 = queryTotals("C1")
    expect(c1.ratio).toBeCloseTo(0.829, 3)
    const augIdx = agg.detectionGapMonths.indexOf("2025-08")
    const sepIdx = agg.detectionGapMonths.indexOf("2025-09")
    expect(agg.detectionGap.C1[augIdx].search / agg.detectionGap.C1[augIdx].aidev).toBeCloseTo(
      0.786,
      3,
    )
    expect(agg.detectionGap.C1[sepIdx].search / agg.detectionGap.C1[sepIdx].aidev).toBeCloseTo(
      0.781,
      3,
    )

    const c2 = queryTotals("C2")
    expect(c2.ratio).toBeCloseTo(0.857, 3)
    expect(agg.detectionGap.C2[augIdx].search / agg.detectionGap.C2[augIdx].aidev).toBeCloseTo(
      0.777,
      3,
    )

    const q1 = queryTotals("Q1")
    expect(q1.ratio).toBeCloseTo(0.895, 3)
  })

  it("Scene 3 (Detector): Claude Code filter coverage and curated bias", () => {
    const cv = raw.claudeFilterCoverage.coverage_venn[0]
    expect(cv.total_claude).toBe(1567100)
    expect(cv.cob_antigo_pct).toBeCloseTo(4.06, 2)
    expect(cv.filtro_antigo).toBe(63690)
    expect(cv.ganho_liquido).toBe(1494444)
    expect(cv.fator_ganho).toBeCloseTo(24.46, 2)

    const us = raw.claudeFilterCoverage.universe_share
    expect(us.share_antigo_pct).toBeCloseTo(1.03, 2)
    expect(us.share_atual_pct).toBeCloseTo(20.39, 2)
    expect(us.total_universo - us.claude_atual + us.claude_antigo).toBe(6181871)

    const oldBias = raw.claudeFilterCoverage.curated_bias.find(
      (r) => r.grupo === "Sinal antigo (Co-Authored-By)",
    )!
    const newBias = raw.claudeFilterCoverage.curated_bias.find((r) => r.grupo === "Somente ampliado")!
    expect(oldBias.prs).toBe(8767)
    expect(newBias.prs).toBe(163830)
    expect(oldBias.merge_rate_pct).toBeCloseTo(65.68, 2)
    expect(newBias.merge_rate_pct).toBeCloseTo(72.07, 2)
    expect(oldBias.med_merge_h).toBeCloseTo(3.374, 3)
    expect(newBias.med_merge_h).toBeCloseTo(0.928, 3)
    expect(oldBias.med_merge_h / newBias.med_merge_h).toBeCloseTo(3.64, 2)

    // Sum of monthly signals equals total_claude
    const signalSum = sum(agg.claudeSignals.map((s) => s.coAuthOnly + s.both + s.netGain + s.other))
    expect(signalSum).toBe(1567100)
  })

  it("Scene 4 (Migração): loyalty, transitions 2025->2026, and bot audit", () => {
    const totalDevs = sum(agg.migration.loyalty.map((l) => l.users))
    const multiAgentPct = sum(agg.migration.loyalty.slice(1).map((l) => l.pct))
    expect(totalDevs).toBe(399474)
    expect(multiAgentPct).toBeCloseTo(5.2, 2)

    const idx = (a: string) => agg.migration.agents.indexOf(a)
    const claudeStay = agg.migration.transitions[idx("Claude Code")][idx("Claude Code")]
    expect(claudeStay.pctOfFrom).toBeCloseTo(91.26, 2)
    expect(claudeStay.users).toBe(10402)

    const codexToClaude = agg.migration.transitions[idx("Codex")][idx("Claude Code")]
    expect(codexToClaude.pctOfFrom).toBeCloseTo(16.96, 2)
    expect(codexToClaude.users).toBe(3274)

    const cursorToClaude = agg.migration.transitions[idx("Cursor")][idx("Claude Code")]
    expect(cursorToClaude.pctOfFrom).toBeCloseTo(25.86, 2)
    expect(cursorToClaude.users).toBe(1047)

    expect(agg.migration.botAudit.Copilot.pctHumanPrs).toBeCloseTo(1.26, 2)
    expect(agg.migration.botAudit.Devin.pctHumanPrs).toBe(0)
    expect(agg.migration.botAudit.Jules.pctHumanPrs).toBeCloseTo(0.01, 2)
  })

  it("Scene 5 (Ritmo): calendar 463 days, peak, monthly trends, and weekend share", () => {
    expect(raw.calendar).toHaveLength(463)
    const curatedTotal = sum(raw.calendar.map((d) => d.count))
    expect(curatedTotal).toBe(361296)
    expect(raw.meta.total_prs).toBe(361296)
    expect(raw.meta.total_repositories).toBe(25402)

    const peak = raw.calendar.reduce((best, r) => (r.count > best.count ? r : best), raw.calendar[0])
    expect(peak.date).toBe("2026-03-18")
    expect(peak.count).toBe(3888)

    // Monthly sums from calendar
    expect(agg.monthlyCurated.Codex[monthIdx("2025-06")]).toBe(10384)
    expect(agg.monthlyCurated.Codex[monthIdx("2025-07")]).toBe(9972)
    expect(agg.monthlyCurated.Codex[monthIdx("2025-12")]).toBe(1159)
    expect(agg.monthlyCurated.Codex[monthIdx("2026-03")]).toBe(13184)

    // Copilot monotonic from May 2025 to Mar 2026
    const copStart = monthIdx("2025-05")
    const copSeries = agg.monthlyCurated.Copilot.slice(copStart)
    expect(copSeries[0]).toBe(1002)
    expect(copSeries[copSeries.length - 1]).toBe(16755)
    for (let i = 1; i < copSeries.length; i++) {
      expect(copSeries[i]).toBeGreaterThanOrEqual(copSeries[i - 1])
    }

    // Claude Code Mar 2026 curated share
    const marCuratedTotal = sum(AGENTS.map((a) => agg.monthlyCurated[a][monthIdx("2026-03")]))
    const claudeMarCurated = agg.monthlyCurated["Claude Code"][monthIdx("2026-03")]
    expect(claudeMarCurated).toBe(65436)
    expect((100 * claudeMarCurated) / marCuratedTotal).toBeCloseTo(66.0, 1)

    // Weekend share (dow 5 and 6)
    const weekendShare = (agent: string) => {
      let wknd = 0
      let tot = 0
      for (const d of raw.calendar) {
        const v = d.agents?.[agent] ?? 0
        tot += v
        if (d.dow === 5 || d.dow === 6) wknd += v
      }
      return (100 * wknd) / tot
    }
    expect(weekendShare("Devin")).toBeCloseTo(14.3, 1)
    expect(weekendShare("Codex")).toBeCloseTo(26.7, 1)

    // Codex curated vs universe share
    const codexCuratedShare = (100 * sum(agg.calendarByAgent.Codex)) / curatedTotal
    const codexUniverseShare =
      (100 * sum(agg.monthlyUniverse.Codex)) / raw.meta.universe_total_prs!
    expect(codexCuratedShare).toBeCloseTo(17.4, 1)
    expect(codexUniverseShare).toBeCloseTo(50.0, 1)
  })

  it("Scene 6 (Repositórios): top 10 curated, mochi/openclaw/gh-aw, and Pareto checkpoints", () => {
    const top10Prs = sum(agg.topCuratedRepos.slice(0, 10).map((r) => r.totalPrs))
    expect((100 * top10Prs) / 361296).toBeCloseTo(11.97, 2)

    const mochi = agg.topCuratedRepos[0]
    expect(mochi.fullName).toBe("mochilang/mochi")
    expect(mochi.totalPrs).toBe(13461)
    expect(mochi.dominantAgent).toBe("Codex")
    expect(mochi.dominantShare).toBeCloseTo(100.0, 1)
    expect(mochi.stars).toBe(325)

    const ghAw = agg.topCuratedRepos[1]
    expect(ghAw.fullName).toBe("github/gh-aw")
    expect(ghAw.totalPrs).toBe(8775)
    expect(ghAw.dominantAgent).toBe("Copilot")
    expect(ghAw.dominantShare).toBeCloseTo(96.9, 1)

    const openclaw = agg.topCuratedRepos[2]
    expect(openclaw.fullName).toBe("openclaw/openclaw")
    expect(openclaw.totalPrs).toBe(5248)
    expect(openclaw.dominantAgent).toBe("Claude Code")
    expect(openclaw.dominantShare).toBeCloseTo(60.4, 1)
    expect(openclaw.stars).toBe(354247)

    const ck = agg.paretoCheckpoints.Todos
    expect(ck.top1Pct).toBeCloseTo(35.92, 2)
    expect(ck.top10Pct).toBeCloseTo(72.28, 2)
    expect(ck.top20Pct).toBeCloseTo(82.66, 2)
    expect(ck.repos).toBe(957209)
    expect(agg.giniByScope.Todos).toBeCloseTo(0.7732, 4)
  })

  it("Scene 7 (Desfecho): merge rates, closed rates, and Codex without mochi", () => {
    const pctMerged = (a: string) => {
      const o = agg.outcomes[a]
      return (100 * o.merged) / (o.merged + o.closed + o.open)
    }
    const pctClosed = (a: string) => {
      const o = agg.outcomes[a]
      return (100 * o.closed) / (o.merged + o.closed + o.open)
    }
    const rates = AGENTS.map(pctMerged)
    expect(Math.min(...rates)).toBeCloseTo(57.9, 1)
    expect(Math.max(...rates)).toBeCloseTo(75.2, 1)

    expect(pctMerged("Codex")).toBeCloseTo(75.22, 2)
    expect(pctMerged("Copilot")).toBeCloseTo(60.59, 2)
    expect(pctClosed("Copilot")).toBeCloseTo(31.63, 2)
    expect(pctClosed("Devin")).toBeCloseTo(36.17, 2)

    const claudeOut = agg.outcomes["Claude Code"]
    expect(claudeOut.merged + claudeOut.closed + claudeOut.open).toBe(172597)
    expect(pctMerged("Claude Code")).toBeCloseTo(71.75, 2)

    // Codex without mochi
    const mochiRepo = raw.repositories!.find((r) => r.repo === "mochilang/mochi")!
    const codexOut = agg.outcomes.Codex
    const codexTotal = codexOut.merged + codexOut.closed + codexOut.open
    expect((100 * (codexOut.merged - mochiRepo.n_merged)) / (codexTotal - mochiRepo.n_pr)).toBeCloseTo(
      71.63,
      2,
    )
    expect((100 * mochiRepo.n_merged) / codexOut.merged).toBeCloseTo(25.2, 1)
    expect(Math.round(mochiRepo.median_ttm_h! * 3600)).toBe(40)
  })

  it("Scene 8 (Tempo): merge time medians, ratios, and universe vs curated", () => {
    const medians = AGENTS.map((a) => agg.mergeTimesSummary[a].median)
    expect(Math.max(...medians)).toBeCloseTo(2.357, 3)

    expect(agg.mergeTimesSummary.Codex.median * 60).toBeCloseTo(4.02, 2)
    expect(agg.mergeTimeSlices["U|Codex"].medianHours * 3600).toBeCloseTo(39.6, 1)
    expect(agg.mergeTimesSummary.Copilot.median).toBeCloseTo(2.357, 3)
    expect(agg.mergeTimesSummary.Copilot.q3).toBeCloseTo(23.32, 2)
    expect(agg.mergeTimesSummary["Claude Code"].median * 60).toBeCloseTo(58.9, 1)

    expect(agg.mergeTimesSummary.Copilot.median / agg.mergeTimesSummary.Codex.median).toBeCloseTo(
      35.2,
      1,
    )
    expect(
      agg.mergeTimesSummary["Claude Code"].median / agg.mergeTimesSummary.Codex.median,
    ).toBeCloseTo(14.7, 1)
    expect(
      agg.mergeTimesSummary.Copilot.median / agg.mergeTimesSummary["Claude Code"].median,
    ).toBeCloseTo(2.4, 2)

    const ratios = AGENTS.map(
      (a) => agg.mergeTimesSummary[a].median / agg.mergeTimeSlices[`U|${a}`].medianHours,
    )
    expect(Math.min(...ratios)).toBeCloseTo(5.15, 2)
    expect(Math.max(...ratios)).toBeCloseTo(10.74, 2)
    expect(agg.mergeTimeSlices["U|Claude Code"].medianHours * 60).toBeCloseTo(8.2, 1)
    expect(agg.mergeTimeSlices["U|Copilot"].medianHours * 60).toBeCloseTo(27.5, 1)
  })

  it("Scene 9 (Muro das estrelas): star bucket wall across all 6 agents", () => {
    const lastBucketIdx = agg.starBuckets.indexOf(">10k★")
    for (const a of AGENTS) {
      const rates = agg.starsWall[a].map((b) => b.mergeRate)
      const minRate = Math.min(...rates)
      expect(rates[lastBucketIdx]).toBe(minRate)
    }

    const claude0 = agg.starsWall["Claude Code"][0]
    expect(claude0.mergeRate).toBeCloseTo(90.32, 2)
    expect(claude0.medianHours * 60).toBeCloseTo(4.7, 1)
    expect(claude0.prs).toBe(748879)

    const claude10k = agg.starsWall["Claude Code"][lastBucketIdx]
    expect(claude10k.mergeRate).toBeCloseTo(52.27, 2)
    expect(claude10k.medianHours).toBeCloseTo(3.535, 3)
    expect(claude10k.medianHours / claude0.medianHours).toBeCloseTo(45.3, 1)

    const codex0 = agg.starsWall.Codex[0]
    const codex10k = agg.starsWall.Codex[lastBucketIdx]
    expect(codex0.mergeRate).toBeCloseTo(86.63, 2)
    expect(Math.round(codex0.medianHours * 3600)).toBe(32)
    expect(codex10k.mergeRate).toBeCloseTo(40.38, 2)
    expect(codex10k.medianHours).toBeCloseTo(3.689, 3)
  })

  it("Scene 10 (Revisão): review types, reliability, bot vs human states, and Spearman rho", () => {
    const noHumanPct = (a: string) => {
      const r = agg.reviewTypes[a]
      return (100 * (r.none + r.botOnly)) / (r.none + r.botOnly + r.human + r.humanChanges)
    }
    const pcts = AGENTS.map(noHumanPct)
    expect(Math.min(...pcts)).toBeCloseTo(57.5, 1)
    expect(Math.max(...pcts)).toBeCloseTo(89.0, 1)

    expect(noHumanPct("Codex")).toBeCloseTo(89.0, 1)
    expect(agg.reviewReliability.Codex.pctWithHumanReview).toBeCloseTo(11.0, 1)
    expect(agg.reviewReliability.Codex.mergeWithoutReview).toBeCloseTo(74.81, 2)
    expect(agg.reviewReliability.Codex.mergeWithReview).toBeCloseTo(78.51, 2)

    expect(agg.reviewReliability.Copilot.mergeWithoutReview).toBeCloseTo(43.0, 1)
    expect(agg.reviewReliability.Copilot.mergeWithReview).toBeCloseTo(84.43, 2)
    expect(agg.reviewReliability.Devin.mergeWithoutReview).toBeCloseTo(38.47, 2)
    expect(agg.reviewReliability.Devin.mergeWithReview).toBeCloseTo(88.13, 2)

    // Codex without mochi review share
    const mochiRepo = raw.repositories!.find((r) => r.repo === "mochilang/mochi")!
    const rtCodex = agg.reviewTypes.Codex
    const rtCodexTotal = rtCodex.none + rtCodex.botOnly + rtCodex.human + rtCodex.humanChanges
    expect((100 * (rtCodex.none + rtCodex.botOnly - mochiRepo.n_pr)) / (rtCodexTotal - mochiRepo.n_pr)).toBeCloseTo(
      86.0,
      1,
    )
    expect((100 * (rtCodex.human + rtCodex.humanChanges)) / (rtCodexTotal - mochiRepo.n_pr)).toBeCloseTo(
      14.0,
      1,
    )

    // Aggregate human review share across all agents
    const totalReviewsPrs = sum(
      AGENTS.map((a) => {
        const r = agg.reviewTypes[a]
        return r.none + r.botOnly + r.human + r.humanChanges
      }),
    )
    const totalHumanPrs = sum(
      AGENTS.map((a) => agg.reviewTypes[a].human + agg.reviewTypes[a].humanChanges),
    )
    expect((100 * totalHumanPrs) / totalReviewsPrs).toBeCloseTo(28.5, 1)
    expect((100 * (totalReviewsPrs - totalHumanPrs)) / totalReviewsPrs).toBeCloseTo(71.5, 1)

    // Bot vs Human review states
    const botStates = [0, 1, 2, 3].map((j) =>
      sum(AGENTS.map((a) => (agg.reviewStates[`${a}|Bot`] ?? [0, 0, 0, 0])[j])),
    )
    const userStates = [0, 1, 2, 3].map((j) =>
      sum(AGENTS.map((a) => (agg.reviewStates[`${a}|User`] ?? [0, 0, 0, 0])[j])),
    )
    const botTotal = sum(botStates)
    const userTotal = sum(userStates)
    expect(botTotal).toBe(251007)
    expect((100 * botStates[1]) / botTotal).toBeCloseTo(96.2, 1)
    expect((100 * userStates[0]) / userTotal).toBeCloseTo(36.4, 1)
    expect((100 * userStates[2]) / userTotal).toBeCloseTo(6.1, 1)

    // Spearman rho between merge speed rank and no-human-review share rank
    const rho = spearmanRho(
      AGENTS.map((a) => agg.mergeTimesSummary[a].median),
      AGENTS.map((a) => -noHumanPct(a)),
    )
    expect(rho).toBeCloseTo(0.8286, 4)
  })

  it("Scene 11 (BI): languages, hourly activity, top repos, and network matrix", () => {
    const allLangPrs = sum(raw.languages.map((r) => r.count))
    const top8LangPrs = sum(AGENTS.map((a) => sum(agg.languageTotal[a])))
    expect((100 * top8LangPrs) / allLangPrs).toBeCloseTo(79.3, 1)

    // Hourly activity
    expect(agg.hourlyByAgentMonth).not.toBeNull()
    const hourlyGrid = new Array<number>(168).fill(0)
    for (const a of AGENTS) {
      for (const monthArr of agg.hourlyByAgentMonth![a]) {
        for (let i = 0; i < 168; i++) hourlyGrid[i] += monthArr[i]
      }
    }
    expect(sum(hourlyGrid)).toBe(361296)
    const peakVal = Math.max(...hourlyGrid)
    const peakIdx = hourlyGrid.indexOf(peakVal)
    expect(peakVal).toBe(3263)
    expect(Math.floor(peakIdx / 24)).toBe(1)
    expect(peakIdx % 24).toBe(15)

    // Top 20 and top 1000 repos
    expect(agg.topRepositories).not.toBeNull()
    const top20 = sum(agg.topRepositories!.slice(0, 20).map((r) => r.nPr))
    const top1000 = sum(agg.topRepositories!.map((r) => r.nPr))
    expect(top20).toBe(55194)
    expect((100 * top20) / 361296).toBeCloseTo(15.3, 1)
    expect(top1000).toBe(218150)
    expect((100 * top1000) / 361296).toBeCloseTo(60.4, 1)

    // Network matrix
    expect(agg.networkMatrix).toHaveLength(100)
    const sharedCount = agg.networkMatrix.filter(
      (row) => row.agentCounts.filter((c) => c > 0).length > 1,
    ).length
    expect(sharedCount).toBe(71)
  })

  it("Phase A mode: buildAggregations succeeds when repositories and hourlyActivity are null", () => {
    const phaseA = buildAggregations({ ...raw, repositories: null, hourlyActivity: null })
    expect(phaseA.hourlyByAgentMonth).toBeNull()
    expect(phaseA.repoAggregates).toBeNull()
    expect(phaseA.topRepositories).toBeNull()
    expect(phaseA.networkMatrix).toHaveLength(100)
    expect(phaseA.months).toHaveLength(16)
  })
})

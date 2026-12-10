import { AGENTS } from "@/lib/colors"
import type {
  DayData,
  HourlyActivityRow,
  LanguageRow,
  MergeSummary,
  MergeTimesData,
  Meta,
  MonthlyRow,
  NetworkData,
  OutcomeRow,
  Repo,
  ReviewTypeRow,
} from "@/lib/types"
import type { AuditSeriesKey } from "./storyScript"

// ======================================================
// 1. RAW JSON DATASET SHAPES
// ======================================================

export interface DailyActivityUniverseRaw {
  daily: Array<{ date: string; agent: string; prs: number }>
  peaks_by_agent: Array<{ agent: string; rank: number; date: string; prs: number }>
  weekday_profile: Array<{ agent: string; dow: number; share_pct: number; prs: number }>
}

export interface ClaudeFilterCoverageRaw {
  coverage_venn: Array<{
    recorte: string
    total_claude: number
    filtro_antigo: number
    cob_antigo_pct: number
    filtro_generated: number
    cob_generated_pct: number
    uniao: number
    cob_uniao_pct: number
    so_coauth: number
    ambos: number
    ganho_liquido: number
    outros: number
    fator_ganho: number
  }>
  universe_share: {
    total_universo: number
    claude_atual: number
    share_atual_pct: number
    claude_antigo: number
    share_antigo_pct: number
  }
  monthly_signals: Array<{
    month: string
    so_coauth: number
    ambos: number
    ganho_liquido: number
    outros: number
    total: number
  }>
  curated_bias: Array<{
    grupo: string
    prs: number
    merge_rate_pct: number
    med_merge_h: number
  }>
}

export interface DetectionGapRowRaw {
  query: AuditSeriesKey
  month: string
  aidev: number
  search: number
}

export interface DeveloperMigrationProfileRaw {
  bot_audit: Array<{
    agent: string
    total_prs: number
    bot_prs: number
    human_prs: number
    human_users: number
    pct_human_prs: number
  }>
  loyalty: Array<{ bucket: string; users: number; pct: number }>
  transitions_2025_2026: Array<{
    from_agent: string
    to_agent: string
    users: number
    pct_of_from: number
  }>
  account_cohorts: Array<{ agent: string; cohort: string; users: number; pct: number }>
  follower_tiers: Array<{
    agent: string
    tier: string
    prs: number
    share_pct: number
    merge_rate: number
  }>
}

export interface StarsLanguagesInlineRaw {
  stars_wall: Array<{
    agent: string
    star_bucket: string
    prs: number
    merge_rate: number
    median_h: number
  }>
  languages_universe: Array<{
    agent: string
    language: string
    prs: number
    share_pct: number
    merge_rate: number
  }>
  inline_by_agent: Array<{
    agent: string
    user_type: string
    inline_comments: number
    prs_reviewed: number
    comments_per_rev_pr: number
    reply_rate_pct: number
  }>
  inline_top_extensions: Array<{
    ext: string
    human_comments: number
    bot_comments: number
    total_comments: number
  }>
}

export interface CorrectionsBeforeMergeRaw {
  merge_time_slices: Array<{
    slice: string
    agent: string
    merged_prs: number
    p25_h: number
    median_h: number
    p75_h: number
    p90_h: number
    mean_h: number
    pct_lt_1h: number
    pct_lt_24h: number
  }>
  fixes: Array<{
    agent: string
    merged_prs: number
    med_commits: number
    mean_commits: number
    pct_gt1_commit: number
    pct_ge3_commits: number
    pct_ge5_commits: number
    pct_cr_any: number
    pct_cr_human: number
    pct_cr_ge2: number
    pct_fp_ge1: number
    pct_fp_ge2: number
  }>
}

export interface ReviewReliabilityRaw {
  states: Array<{
    agent: string
    user_type: string
    state: string
    reviews: number
    pct: number
  }>
  reliability: Array<{
    agent: string
    prs: number
    merge_rate_all: number
    pct_zero_human_rev: number
    pct_with_human_rev: number
    avg_human_rev: number
    avg_bot_rev: number
    merge_sem_rev: number
    merge_com_rev: number
    pct_cr_entre_revisados: number
    pct_app_entre_revisados: number
  }>
}

export interface RepoParetoRaw {
  audit: { total_prs: number; missing_repo_id: number; unique_repos: number }
  checkpoints: Array<{
    scope: string
    repos: number
    prs: number
    top_0_1_pct: number
    top_1_pct: number
    top_5_pct: number
    top_10_pct: number
    top_20_pct: number
    gini: number
  }>
  curves: Array<{ scope: string; bucket: number; pct_repos: number; pct_prs: number }>
  top_repos_universe: Array<{
    full_name: string
    stars: number
    language: string
    total_prs: number
    n_agents: number
    dominant_agent: string
    dominant_share: number
  }>
  top_repos_curated: Array<{
    full_name: string
    stars: number
    language: string
    total_prs: number
    n_agents: number
    dominant_agent: string
    dominant_share: number
  }>
}

export interface MultiAgentTeamsRaw {
  summary: { total_prs: number; multi_prs: number; multi_pct: number; max_agents: number }
  distribution: Array<{ n_agents: number; prs: number; pct: number }>
  top_teams: Array<{ n_agents: number; team: string; prs: number; pct_multi: number }>
  external_ai_bots: Array<{ bot: string; prs: number; pct_curado: number }>
}

export interface TestsBloatAiReviewersRaw {
  tests_and_balance: Array<{
    agent: string
    prs: number
    pct_with_test: number
    merge_com_teste: number
    merge_sem_teste: number
    pct_add_share: number
    pct_del_share: number
    med_add: number
    med_del: number
    diff_merge_pp: number
  }>
  ai_reviewer_effect: Array<{
    agent: string
    has_ai_review: number
    prs: number
    merge_rate: number
    med_commits_merged: number
    mean_commits_merged: number
    med_hours_merged: number
  }>
  human_x_ai_control: Array<{
    has_human_review: number
    has_ai_review: number
    prs: number
    merge_rate: number
    mean_commits_merged: number
  }>
}

export interface IssuesResolutionRaw {
  by_agent: Array<{
    agent: string
    prs: number
    prs_com_issue: number
    pct_com_issue: number
    merge_com_issue: number
    merge_sem_issue: number
    med_merge_h_com_issue: number
    med_merge_h_sem_issue: number
    i2pr_p25_h: number
    i2pr_med_h: number
    i2pr_p75_h: number
    delta_merge_pp: number
  }>
  by_source: Array<{ source_kind: string; prs: number; pct: number; merge_rate: number }>
}

export interface RawDatasets {
  meta: Meta
  dailyActivityUniverse: DailyActivityUniverseRaw
  claudeFilterCoverage: ClaudeFilterCoverageRaw
  calendar: DayData[]
  outcomes: OutcomeRow[]
  mergeTimes: MergeTimesData
  reviewTypes: ReviewTypeRow[]
  reviewReliability: ReviewReliabilityRaw
  repoPareto: RepoParetoRaw
  languages: LanguageRow[]
  detectionGap: DetectionGapRowRaw[]
  developerMigrationProfile: DeveloperMigrationProfileRaw
  starsLanguagesInline: StarsLanguagesInlineRaw
  correctionsBeforeMerge: CorrectionsBeforeMergeRaw
  multiAgentTeams: MultiAgentTeamsRaw
  testsBloatAiReviewers: TestsBloatAiReviewersRaw
  issuesResolution: IssuesResolutionRaw
  agentRepositoryNetwork: NetworkData
  monthlyAgents: MonthlyRow[]
  repositories: Repo[] | null
  hourlyActivity: HourlyActivityRow[] | null
}

// ======================================================
// 2. AGGREGATED TYPES (clean English domain model)
// ======================================================

export const TOP_LANGUAGES = [
  "TypeScript",
  "Python",
  "Go",
  "Rust",
  "C#",
  "JavaScript",
  "Java",
  "C++",
] as const

export const CURATED_STAR_BINS = [100, 200, 500, 1000, 5000, 20000] as const

export const UNIVERSE_STAR_BUCKETS = [
  "0★",
  "1–9★",
  "10–99★",
  "100–999★",
  "1k–10k★",
  ">10k★",
] as const

export const REVIEW_STATE_ORDER = [
  "APPROVED",
  "COMMENTED",
  "CHANGES_REQUESTED",
  "DISMISSED",
] as const

export const MIGRATION_AGENTS = ["Claude Code", "Codex", "Copilot", "Cursor"] as const

export const ACCOUNT_COHORTS = [
  "<2016 (10+ anos)",
  "2016–2019",
  "2020–2023",
  "2024–2026 (novas)",
] as const

export const FOLLOWER_TIERS = ["0 seg.", "1–9 seg.", "10–99 seg.", "100+ seg."] as const

export interface ClaudeMonthlySignal {
  month: string
  coAuthOnly: number
  both: number
  netGain: number
  other: number
}

export interface AgentOutcomeCounts {
  merged: number
  closed: number
  open: number
}

export interface AgentReviewTypeCounts {
  none: number
  botOnly: number
  human: number
  humanChanges: number
}

export interface AgentReviewReliability {
  mergeWithoutReview: number
  mergeWithReview: number
  pctWithHumanReview: number
}

export interface TopCuratedRepo {
  fullName: string
  stars: number
  totalPrs: number
  dominantAgent: string
  dominantShare: number
}

export interface TopUniverseRepo {
  fullName: string
  totalPrs: number
  dominantAgent: string
  dominantShare: number
}

export interface EcdfSample {
  hours: number
  probability: number
}

export interface RepoAggregateBucket {
  agentIndex: number
  languageIndex: number
  starBinIndex: number
  repoCount: number
  prCount: number
  mergedCount: number
}

export interface TopRepositorySummary {
  repo: string
  agentIndex: number
  languageIndex: number
  stars: number
  nPr: number
  nMerged: number
  nClosed: number
  medianTtmHours: number
  pctHumanReview: number
}

export interface NetworkMatrixRow {
  label: string
  agentCounts: number[]
  languageIndex: number
  starBinIndex: number
}

export interface ParetoCheckpoint {
  top1Pct: number
  top10Pct: number
  top20Pct: number
  repos: number
  prs: number
}

export interface DetectionGapPair {
  aidev: number
  search: number
}

export interface MigrationCell {
  users: number
  pctOfFrom: number
}

export interface MigrationData {
  agents: string[]
  transitions: MigrationCell[][]
  loyalty: Array<{ bucket: string; users: number; pct: number }>
  botAudit: Record<
    string,
    {
      totalPrs: number
      botPrs: number
      humanPrs: number
      humanUsers: number
      pctHumanPrs: number
    }
  >
  cohorts: Record<string, Array<{ users: number; pct: number }>>
  cohortLabels: string[]
  followers: Record<string, Array<{ prs: number; sharePct: number; mergeRate: number }>>
  followerLabels: string[]
}

export interface StarsWallCell {
  mergeRate: number
  medianHours: number
  prs: number
}

export interface UniverseLanguageCell {
  sharePct: number
  prs: number
  mergeRate: number
}

export interface InlineReviewStats {
  inlineComments: number
  prsReviewed: number
  commentsPerReviewedPr: number
  replyRatePct: number
}

export interface MergeTimeSliceStats {
  p25Hours: number
  medianHours: number
  p75Hours: number
  p90Hours: number
  mergedPrs: number
  pctUnder1h: number
  pctUnder24h: number
}

export interface FrictionFixStats {
  mergedPrs: number
  medianCommits: number
  pctGt1Commit: number
  pctHumanChangesRequested: number
  pctForcePushGe1: number
}

export interface MultiAgentSummaryData {
  summary: { multiPrs: number; multiPct: number; totalPrs: number }
  distribution: Array<{ nAgents: number; prs: number; pct: number }>
  topTeams: Array<{ team: string; nAgents: number; prs: number; pctMulti: number }>
  externalBots: Array<{ bot: string; prs: number; pctCurated: number }>
}

export interface TestsBalanceStats {
  prs: number
  pctWithTest: number
  mergeWithTest: number
  mergeWithoutTest: number
  pctAddShare: number
  pctDelShare: number
}

export interface AiReviewerEffectStats {
  prs: number
  mergeRate: number
  meanCommitsMerged: number
  medianHoursMerged: number
}

export interface HumanAiControlRow {
  hasHumanReview: number
  hasAiReview: number
  prs: number
  mergeRate: number
  meanCommitsMerged: number
}

export interface IssueResolutionStats {
  prs: number
  prsWithIssue: number
  pctWithIssue: number
  mergeWithIssue: number
  mergeWithoutIssue: number
  issueToPrMedianHours: number
}

export interface AggregatedData {
  months: string[]
  monthlyUniverse: Record<string, number[]>
  monthlyCurated: Record<string, number[]>
  claudeSignalMonths: string[]
  claudeSignals: ClaudeMonthlySignal[]
  calendarByAgent: Record<string, number[]>
  outcomes: Record<string, AgentOutcomeCounts>
  mergeTimesSummary: Record<string, MergeSummary>
  ecdfByAgent: Record<string, EcdfSample[]>
  reviewTypes: Record<string, AgentReviewTypeCounts>
  reviewReliability: Record<string, AgentReviewReliability>
  topCuratedRepos: TopCuratedRepo[]
  topUniverseRepos: TopUniverseRepo[]
  languages: string[]
  languageTotal: Record<string, number[]>
  languageMerged: Record<string, number[]>
  languageClosed: Record<string, number[]>
  languageOpen: Record<string, number[]>
  hourlyByAgentMonth: Record<string, number[][]> | null
  repoAggregates: RepoAggregateBucket[] | null
  topRepositories: TopRepositorySummary[] | null
  networkMatrix: NetworkMatrixRow[]
  paretoCheckpoints: Record<string, ParetoCheckpoint>
  paretoCurves: Record<string, Array<[number, number]>>
  giniByScope: Record<string, number>
  detectionGapMonths: string[]
  detectionGap: Record<AuditSeriesKey, DetectionGapPair[]>
  migration: MigrationData
  starBuckets: string[]
  starsWall: Record<string, StarsWallCell[]>
  universeLanguages: string[]
  universeLanguageByAgent: Record<string, UniverseLanguageCell[]>
  inlineByAgent: Record<string, InlineReviewStats>
  inlineTopExtensions: Array<{ ext: string; humanComments: number; botComments: number }>
  mergeTimeSlices: Record<string, MergeTimeSliceStats>
  frictionFixes: Record<string, FrictionFixStats>
  reviewStateNames: string[]
  reviewStates: Record<string, [number, number, number, number]>
  universeDailyStart: string
  universeDailyCount: number
  universeDailyByAgent: Record<string, number[]>
  universePeakByAgent: Record<string, { date: string; prs: number }>
  weekdayProfileByAgent: Record<string, Array<{ sharePct: number; prs: number }>>
  multiAgentTeams: MultiAgentSummaryData
  testsBalance: Record<string, TestsBalanceStats>
  aiReviewerEffect: Record<string, AiReviewerEffectStats>
  humanAiControl: HumanAiControlRow[]
  issueResolution: Record<string, IssueResolutionStats>
  raw: RawDatasets
}

// ======================================================
// 3. PURE AGGREGATION BUILDER (ported from data.py)
// ======================================================

function starBinIndex(stars: number): number {
  let idx = 0
  for (let i = 0; i < CURATED_STAR_BINS.length; i++) {
    if (stars >= CURATED_STAR_BINS[i]) idx = i
  }
  return idx
}

function languageIndex(lang: string): number {
  const idx = TOP_LANGUAGES.indexOf(lang as (typeof TOP_LANGUAGES)[number])
  return idx >= 0 ? idx : TOP_LANGUAGES.length
}

function downsampleEcdf(points: Array<[number, number]>, targetCount = 48): EcdfSample[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const n = sorted.length
  if (n === 0) return []
  const indices = new Set<number>([0, n - 1])
  for (let i = 0; i < targetCount; i++) {
    indices.add(Math.round((i * (n - 1)) / (targetCount - 1)))
  }
  return [...indices]
    .sort((a, b) => a - b)
    .map((idx) => ({
      hours: sorted[idx][0],
      probability: Math.round(sorted[idx][1] * 10000) / 10000,
    }))
}

export function buildAggregations(raw: RawDatasets): AggregatedData {
  // 1. Monthly universe PRs from daily_activity_universe
  const monthAgentMap = new Map<string, Record<string, number>>()
  for (const row of raw.dailyActivityUniverse.daily) {
    const month = row.date.slice(0, 7)
    let bucket = monthAgentMap.get(month)
    if (!bucket) {
      bucket = {}
      monthAgentMap.set(month, bucket)
    }
    bucket[row.agent] = (bucket[row.agent] ?? 0) + row.prs
  }
  const months = [...monthAgentMap.keys()].sort()
  const monthToIndex = new Map(months.map((m, i) => [m, i]))

  const monthlyUniverse: Record<string, number[]> = {}
  for (const agent of AGENTS) {
    monthlyUniverse[agent] = months.map((m) => monthAgentMap.get(m)?.[agent] ?? 0)
  }

  // 2. Claude Code monthly signals
  const claudeSignalMonths = raw.claudeFilterCoverage.monthly_signals.map((r) => r.month)
  const claudeSignals: ClaudeMonthlySignal[] = raw.claudeFilterCoverage.monthly_signals.map(
    (r) => ({
      month: r.month,
      coAuthOnly: r.so_coauth,
      both: r.ambos,
      netGain: r.ganho_liquido,
      other: r.outros,
    }),
  )

  // 3. Calendar by agent + monthly curated totals
  const calendarByAgent: Record<string, number[]> = {}
  const monthlyCurated: Record<string, number[]> = {}
  for (const agent of AGENTS) {
    calendarByAgent[agent] = raw.calendar.map((d) => d.agents?.[agent] ?? 0)
    const perMonth = months.map(() => 0)
    raw.calendar.forEach((d) => {
      const mi = monthToIndex.get(d.date.slice(0, 7))
      if (mi !== undefined) perMonth[mi] += d.agents?.[agent] ?? 0
    })
    monthlyCurated[agent] = perMonth
  }

  // 4. Outcomes
  const outcomes: Record<string, AgentOutcomeCounts> = {}
  for (const agent of AGENTS) {
    outcomes[agent] = { merged: 0, closed: 0, open: 0 }
  }
  for (const row of raw.outcomes) {
    if (outcomes[row.agent]) {
      outcomes[row.agent][row.outcome] = row.count
    }
  }

  // 5. Merge times summary + downsampled ECDF
  const mergeTimesSummary: Record<string, MergeSummary> = {}
  for (const row of raw.mergeTimes.summary) {
    mergeTimesSummary[row.agent] = row
  }
  const ecdfRawByAgent: Record<string, Array<[number, number]>> = {}
  for (const agent of AGENTS) ecdfRawByAgent[agent] = []
  for (const pt of raw.mergeTimes.ecdf) {
    if (ecdfRawByAgent[pt.agent]) {
      ecdfRawByAgent[pt.agent].push([pt.ttm_hours, pt.probability])
    }
  }
  const ecdfByAgent: Record<string, EcdfSample[]> = {}
  for (const agent of AGENTS) {
    ecdfByAgent[agent] = downsampleEcdf(ecdfRawByAgent[agent])
  }

  // 6. Review types & reliability
  const reviewTypes: Record<string, AgentReviewTypeCounts> = {}
  for (const agent of AGENTS) {
    reviewTypes[agent] = { none: 0, botOnly: 0, human: 0, humanChanges: 0 }
  }
  for (const row of raw.reviewTypes) {
    const entry = reviewTypes[row.agent]
    if (!entry) continue
    if (row.review_type === "none") entry.none = row.count
    else if (row.review_type === "bot_only") entry.botOnly = row.count
    else if (row.review_type === "human") entry.human = row.count
    else if (row.review_type === "human_changes") entry.humanChanges = row.count
  }

  const reviewReliability: Record<string, AgentReviewReliability> = {}
  for (const row of raw.reviewReliability.reliability) {
    reviewReliability[row.agent] = {
      mergeWithoutReview: row.merge_sem_rev,
      mergeWithReview: row.merge_com_rev,
      pctWithHumanReview: row.pct_with_human_rev,
    }
  }

  // 7. Top curated & universe repos + Pareto checkpoints & curves
  const topCuratedRepos: TopCuratedRepo[] = raw.repoPareto.top_repos_curated
    .slice(0, 11)
    .map((r) => ({
      fullName: r.full_name,
      stars: r.stars,
      totalPrs: r.total_prs,
      dominantAgent: r.dominant_agent,
      dominantShare: r.dominant_share,
    }))

  const topUniverseRepos: TopUniverseRepo[] = raw.repoPareto.top_repos_universe
    .slice(0, 5)
    .map((r) => ({
      fullName: r.full_name,
      totalPrs: r.total_prs,
      dominantAgent: r.dominant_agent,
      dominantShare: r.dominant_share,
    }))

  const paretoCheckpoints: Record<string, ParetoCheckpoint> = {}
  const giniByScope: Record<string, number> = {}
  for (const c of raw.repoPareto.checkpoints) {
    paretoCheckpoints[c.scope] = {
      top1Pct: c.top_1_pct,
      top10Pct: c.top_10_pct,
      top20Pct: c.top_20_pct,
      repos: c.repos,
      prs: c.prs,
    }
    giniByScope[c.scope] = c.gini
  }

  const paretoCurves: Record<string, Array<[number, number]>> = {}
  for (const pt of raw.repoPareto.curves) {
    if (!paretoCurves[pt.scope]) paretoCurves[pt.scope] = []
    paretoCurves[pt.scope].push([pt.pct_repos, pt.pct_prs])
  }
  for (const scope of Object.keys(paretoCurves)) {
    paretoCurves[scope].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  }

  // 8. Languages (top 8)
  const langMap = new Map<string, { merged: number; closed: number; open: number }>()
  for (const row of raw.languages) {
    const key = `${row.language}|${row.agent}`
    let entry = langMap.get(key)
    if (!entry) {
      entry = { merged: 0, closed: 0, open: 0 }
      langMap.set(key, entry)
    }
    entry[row.outcome] += row.count
  }
  const languages = [...TOP_LANGUAGES]
  const languageTotal: Record<string, number[]> = {}
  const languageMerged: Record<string, number[]> = {}
  const languageClosed: Record<string, number[]> = {}
  const languageOpen: Record<string, number[]> = {}
  for (const agent of AGENTS) {
    languageTotal[agent] = languages.map((l) => {
      const e = langMap.get(`${l}|${agent}`)
      return e ? e.merged + e.closed + e.open : 0
    })
    languageMerged[agent] = languages.map((l) => langMap.get(`${l}|${agent}`)?.merged ?? 0)
    languageClosed[agent] = languages.map((l) => langMap.get(`${l}|${agent}`)?.closed ?? 0)
    languageOpen[agent] = languages.map((l) => langMap.get(`${l}|${agent}`)?.open ?? 0)
  }

  // 9. Hourly activity (Phase B — nullable)
  let hourlyByAgentMonth: Record<string, number[][]> | null = null
  if (raw.hourlyActivity) {
    hourlyByAgentMonth = {}
    for (const agent of AGENTS) {
      hourlyByAgentMonth[agent] = months.map(() => new Array<number>(168).fill(0))
    }
    for (const row of raw.hourlyActivity) {
      const mi = monthToIndex.get(row.date.slice(0, 7))
      if (mi !== undefined && hourlyByAgentMonth[row.agent]) {
        hourlyByAgentMonth[row.agent][mi][row.dow * 24 + row.hour] += row.count
      }
    }
  }

  // 10. Repositories aggregates + top 1000 (Phase B — nullable)
  let repoAggregates: RepoAggregateBucket[] | null = null
  let topRepositories: TopRepositorySummary[] | null = null
  const repoById = new Map<number, Repo>()

  if (raw.repositories) {
    const aggMap = new Map<string, RepoAggregateBucket>()
    for (const r of raw.repositories) {
      repoById.set(r.repo_id, r)
      const ai = AGENTS.indexOf(r.main_agent as (typeof AGENTS)[number])
      if (ai < 0) continue
      const li = languageIndex(r.language)
      const bi = starBinIndex(r.stars)
      const key = `${ai}|${li}|${bi}`
      let entry = aggMap.get(key)
      if (!entry) {
        entry = {
          agentIndex: ai,
          languageIndex: li,
          starBinIndex: bi,
          repoCount: 0,
          prCount: 0,
          mergedCount: 0,
        }
        aggMap.set(key, entry)
      }
      entry.repoCount += 1
      entry.prCount += r.n_pr
      entry.mergedCount += r.n_merged
    }
    repoAggregates = [...aggMap.values()].sort(
      (a, b) =>
        a.agentIndex - b.agentIndex ||
        a.languageIndex - b.languageIndex ||
        a.starBinIndex - b.starBinIndex,
    )

    topRepositories = [...raw.repositories]
      .sort((a, b) => b.n_pr - a.n_pr || a.repo.localeCompare(b.repo))
      .slice(0, 1000)
      .map((r) => ({
        repo: r.repo,
        agentIndex: AGENTS.indexOf(r.main_agent as (typeof AGENTS)[number]),
        languageIndex: languageIndex(r.language),
        stars: r.stars,
        nPr: r.n_pr,
        nMerged: r.n_merged,
        nClosed: r.n_closed,
        medianTtmHours: r.median_ttm_h !== null ? Math.round(r.median_ttm_h * 1000) / 1000 : -1,
        pctHumanReview:
          r.pct_human_review !== null ? Math.round(r.pct_human_review * 1000) / 10 : -1,
      }))
  }

  // 11. Agent-repository network matrix (top 100)
  const edgesByTarget = new Map<string, Record<string, number>>()
  for (const edge of raw.agentRepositoryNetwork.edges) {
    let targetMap = edgesByTarget.get(edge.target)
    if (!targetMap) {
      targetMap = {}
      edgesByTarget.set(edge.target, targetMap)
    }
    targetMap[edge.source.slice(6)] = edge.prs
  }
  const networkMatrix: NetworkMatrixRow[] = raw.agentRepositoryNetwork.nodes
    .filter((n) => n.type !== "agent")
    .map((node) => {
      const rr = node.repo_id !== undefined ? repoById.get(node.repo_id) : undefined
      const edgeMap = edgesByTarget.get(node.id) ?? {}
      return {
        label: node.label,
        agentCounts: AGENTS.map((a) => edgeMap[a] ?? 0),
        languageIndex: rr ? languageIndex(rr.language) : TOP_LANGUAGES.length,
        starBinIndex: rr ? starBinIndex(rr.stars) : 0,
      }
    })
    .sort((a, b) => {
      const degA = a.agentCounts.filter((v) => v > 0).length
      const degB = b.agentCounts.filter((v) => v > 0).length
      const sharedDiff = Number(degB > 1) - Number(degA > 1)
      if (sharedDiff !== 0) return sharedDiff
      if (degB !== degA) return degB - degA
      const sumA = a.agentCounts.reduce((acc, v) => acc + v, 0)
      const sumB = b.agentCounts.reduce((acc, v) => acc + v, 0)
      if (sumB !== sumA) return sumB - sumA
      return a.label.localeCompare(b.label)
    })

  // 12. Detection gap (A4)
  const detectionGapMonths = [...new Set(raw.detectionGap.map((r) => r.month))].sort()
  const dgIndex = new Map(raw.detectionGap.map((r) => [`${r.query}|${r.month}`, r]))
  const detectionGap: Record<AuditSeriesKey, DetectionGapPair[]> = {
    Q2: [],
    Q1: [],
    C1: [],
    C2: [],
  }
  for (const q of ["Q2", "Q1", "C1", "C2"] as const) {
    detectionGap[q] = detectionGapMonths.map((m) => {
      const r = dgIndex.get(`${q}|${m}`)
      return { aidev: r?.aidev ?? 0, search: r?.search ?? 0 }
    })
  }

  // 13. Developer migration profile (P10-P11)
  const mg = raw.developerMigrationProfile
  const trMap = new Map(
    mg.transitions_2025_2026.map((t) => [`${t.from_agent}|${t.to_agent}`, t]),
  )
  const transitions: MigrationCell[][] = MIGRATION_AGENTS.map((fromA) =>
    MIGRATION_AGENTS.map((toA) => {
      const entry = trMap.get(`${fromA}|${toA}`)
      return { users: entry?.users ?? 0, pctOfFrom: entry?.pct_of_from ?? 0 }
    }),
  )
  const botAudit: MigrationData["botAudit"] = {}
  for (const b of mg.bot_audit) {
    botAudit[b.agent] = {
      totalPrs: b.total_prs,
      botPrs: b.bot_prs,
      humanPrs: b.human_prs,
      humanUsers: b.human_users,
      pctHumanPrs: b.pct_human_prs,
    }
  }
  const cohortsRaw = new Map<string, Map<string, { users: number; pct: number }>>()
  for (const r of mg.account_cohorts) {
    let m = cohortsRaw.get(r.agent)
    if (!m) {
      m = new Map()
      cohortsRaw.set(r.agent, m)
    }
    m.set(r.cohort, { users: r.users, pct: r.pct })
  }
  const cohorts: MigrationData["cohorts"] = {}
  for (const [agent, map] of cohortsRaw.entries()) {
    cohorts[agent] = ACCOUNT_COHORTS.map((c) => map.get(c) ?? { users: 0, pct: 0 })
  }
  const followersRaw = new Map<
    string,
    Map<string, { prs: number; sharePct: number; mergeRate: number }>
  >()
  for (const r of mg.follower_tiers) {
    let m = followersRaw.get(r.agent)
    if (!m) {
      m = new Map()
      followersRaw.set(r.agent, m)
    }
    m.set(r.tier, { prs: r.prs, sharePct: r.share_pct, mergeRate: r.merge_rate })
  }
  const followers: MigrationData["followers"] = {}
  for (const [agent, map] of followersRaw.entries()) {
    followers[agent] = FOLLOWER_TIERS.map(
      (t) => map.get(t) ?? { prs: 0, sharePct: 0, mergeRate: 0 },
    )
  }
  const migration: MigrationData = {
    agents: [...MIGRATION_AGENTS],
    transitions,
    loyalty: mg.loyalty.map((r) => ({ bucket: r.bucket, users: r.users, pct: r.pct })),
    botAudit,
    cohorts,
    cohortLabels: [...ACCOUNT_COHORTS],
    followers,
    followerLabels: [...FOLLOWER_TIERS],
  }

  // 14. Stars wall, universe languages, inline comments (P15-P17)
  const swMap = new Map(
    raw.starsLanguagesInline.stars_wall.map((r) => [
      `${r.agent}|${r.star_bucket}`,
      { mergeRate: r.merge_rate, medianHours: r.median_h, prs: r.prs },
    ]),
  )
  const starsWall: Record<string, StarsWallCell[]> = {}
  for (const agent of AGENTS) {
    starsWall[agent] = UNIVERSE_STAR_BUCKETS.map(
      (b) => swMap.get(`${agent}|${b}`) ?? { mergeRate: 0, medianHours: 0, prs: 0 },
    )
  }

  const universeLanguages: string[] = []
  for (const r of raw.starsLanguagesInline.languages_universe) {
    if (!universeLanguages.includes(r.language)) universeLanguages.push(r.language)
  }
  const luMap = new Map(
    raw.starsLanguagesInline.languages_universe.map((r) => [
      `${r.agent}|${r.language}`,
      { sharePct: r.share_pct, prs: r.prs, mergeRate: r.merge_rate },
    ]),
  )
  const universeLanguageByAgent: Record<string, UniverseLanguageCell[]> = {}
  for (const agent of AGENTS) {
    universeLanguageByAgent[agent] = universeLanguages.map(
      (l) => luMap.get(`${agent}|${l}`) ?? { sharePct: 0, prs: 0, mergeRate: 0 },
    )
  }

  const inlineByAgent: Record<string, InlineReviewStats> = {}
  for (const r of raw.starsLanguagesInline.inline_by_agent) {
    inlineByAgent[`${r.agent}|${r.user_type}`] = {
      inlineComments: r.inline_comments,
      prsReviewed: r.prs_reviewed,
      commentsPerReviewedPr: r.comments_per_rev_pr,
      replyRatePct: r.reply_rate_pct,
    }
  }
  const inlineTopExtensions = raw.starsLanguagesInline.inline_top_extensions.map((r) => ({
    ext: r.ext,
    humanComments: r.human_comments,
    botComments: r.bot_comments,
  }))

  // 15. Merge time slices (P4) & friction fixes (P5)
  const mergeTimeSlices: Record<string, MergeTimeSliceStats> = {}
  for (const r of raw.correctionsBeforeMerge.merge_time_slices) {
    const prefix = r.slice.startsWith("Univ") ? "U" : "C"
    mergeTimeSlices[`${prefix}|${r.agent}`] = {
      p25Hours: r.p25_h,
      medianHours: r.median_h,
      p75Hours: r.p75_h,
      p90Hours: r.p90_h,
      mergedPrs: r.merged_prs,
      pctUnder1h: r.pct_lt_1h,
      pctUnder24h: r.pct_lt_24h,
    }
  }
  const frictionFixes: Record<string, FrictionFixStats> = {}
  for (const r of raw.correctionsBeforeMerge.fixes) {
    frictionFixes[r.agent] = {
      mergedPrs: r.merged_prs,
      medianCommits: r.med_commits,
      pctGt1Commit: r.pct_gt1_commit,
      pctHumanChangesRequested: r.pct_cr_human,
      pctForcePushGe1: r.pct_fp_ge1,
    }
  }

  // 16. Review states (P8)
  const reviewStates: Record<string, [number, number, number, number]> = {}
  for (const r of raw.reviewReliability.states) {
    const key = `${r.agent}|${r.user_type}`
    if (!reviewStates[key]) reviewStates[key] = [0, 0, 0, 0]
    const stIdx = REVIEW_STATE_ORDER.indexOf(r.state as (typeof REVIEW_STATE_ORDER)[number])
    if (stIdx >= 0) reviewStates[key][stIdx] += r.reviews
  }

  // 17. Universe daily activity, peaks, and weekday profile (P9)
  const dailyDates = [...new Set(raw.dailyActivityUniverse.daily.map((r) => r.date))].sort()
  const dateToIndex = new Map(dailyDates.map((d, i) => [d, i]))
  const universeDailyByAgent: Record<string, number[]> = {}
  for (const agent of AGENTS) {
    universeDailyByAgent[agent] = new Array<number>(dailyDates.length).fill(0)
  }
  for (const r of raw.dailyActivityUniverse.daily) {
    const idx = dateToIndex.get(r.date)
    if (idx !== undefined && universeDailyByAgent[r.agent]) {
      universeDailyByAgent[r.agent][idx] += r.prs
    }
  }
  const universePeakByAgent: Record<string, { date: string; prs: number }> = {}
  for (const r of raw.dailyActivityUniverse.peaks_by_agent) {
    if (r.rank === 1) universePeakByAgent[r.agent] = { date: r.date, prs: r.prs }
  }
  const wkMap = new Map(
    raw.dailyActivityUniverse.weekday_profile.map((r) => [
      `${r.agent}|${r.dow}`,
      { sharePct: r.share_pct, prs: r.prs },
    ]),
  )
  const weekdayProfileByAgent: Record<string, Array<{ sharePct: number; prs: number }>> = {}
  for (const agent of AGENTS) {
    weekdayProfileByAgent[agent] = [0, 1, 2, 3, 4, 5, 6].map(
      (d) => wkMap.get(`${agent}|${d}`) ?? { sharePct: 0, prs: 0 },
    )
  }

  // 18. Multi-agent teams (P1-P3)
  const mt = raw.multiAgentTeams
  const multiAgentTeams: MultiAgentSummaryData = {
    summary: {
      multiPrs: mt.summary.multi_prs,
      multiPct: mt.summary.multi_pct,
      totalPrs: mt.summary.total_prs,
    },
    distribution: mt.distribution.map((r) => ({ nAgents: r.n_agents, prs: r.prs, pct: r.pct })),
    topTeams: mt.top_teams.slice(0, 10).map((r) => ({
      team: r.team,
      nAgents: r.n_agents,
      prs: r.prs,
      pctMulti: r.pct_multi,
    })),
    externalBots: mt.external_ai_bots.map((r) => ({
      bot: r.bot,
      prs: r.prs,
      pctCurated: r.pct_curado,
    })),
  }

  // 19. Tests, balance & AI reviewers (P12-P13)
  const testsBalance: Record<string, TestsBalanceStats> = {}
  for (const r of raw.testsBloatAiReviewers.tests_and_balance) {
    testsBalance[r.agent] = {
      prs: r.prs,
      pctWithTest: r.pct_with_test,
      mergeWithTest: r.merge_com_teste,
      mergeWithoutTest: r.merge_sem_teste,
      pctAddShare: r.pct_add_share,
      pctDelShare: r.pct_del_share,
    }
  }
  const aiReviewerEffect: Record<string, AiReviewerEffectStats> = {}
  for (const r of raw.testsBloatAiReviewers.ai_reviewer_effect) {
    aiReviewerEffect[`${r.agent}|${r.has_ai_review}`] = {
      prs: r.prs,
      mergeRate: r.merge_rate,
      meanCommitsMerged: r.mean_commits_merged,
      medianHoursMerged: r.med_hours_merged,
    }
  }
  const humanAiControl: HumanAiControlRow[] = raw.testsBloatAiReviewers.human_x_ai_control.map(
    (r) => ({
      hasHumanReview: r.has_human_review,
      hasAiReview: r.has_ai_review,
      prs: r.prs,
      mergeRate: r.merge_rate,
      meanCommitsMerged: r.mean_commits_merged,
    }),
  )

  // 20. Issues resolution (P14)
  const issueResolution: Record<string, IssueResolutionStats> = {}
  for (const r of raw.issuesResolution.by_agent) {
    issueResolution[r.agent] = {
      prs: r.prs,
      prsWithIssue: r.prs_com_issue,
      pctWithIssue: r.pct_com_issue,
      mergeWithIssue: r.merge_com_issue,
      mergeWithoutIssue: r.merge_sem_issue,
      issueToPrMedianHours: r.i2pr_med_h,
    }
  }

  return {
    months,
    monthlyUniverse,
    monthlyCurated,
    claudeSignalMonths,
    claudeSignals,
    calendarByAgent,
    outcomes,
    mergeTimesSummary,
    ecdfByAgent,
    reviewTypes,
    reviewReliability,
    topCuratedRepos,
    topUniverseRepos,
    languages,
    languageTotal,
    languageMerged,
    languageClosed,
    languageOpen,
    hourlyByAgentMonth,
    repoAggregates,
    topRepositories,
    networkMatrix,
    paretoCheckpoints,
    paretoCurves,
    giniByScope,
    detectionGapMonths,
    detectionGap,
    migration,
    starBuckets: [...UNIVERSE_STAR_BUCKETS],
    starsWall,
    universeLanguages,
    universeLanguageByAgent,
    inlineByAgent,
    inlineTopExtensions,
    mergeTimeSlices,
    frictionFixes,
    reviewStateNames: [...REVIEW_STATE_ORDER],
    reviewStates,
    universeDailyStart: dailyDates[0] ?? "2024-12-24",
    universeDailyCount: dailyDates.length,
    universeDailyByAgent,
    universePeakByAgent,
    weekdayProfileByAgent,
    multiAgentTeams,
    testsBalance,
    aiReviewerEffect,
    humanAiControl,
    issueResolution,
    raw,
  }
}

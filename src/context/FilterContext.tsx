import { createContext, useCallback, useContext, useMemo, useState } from "react"

import type { ReactNode } from "react"
import type { Repo } from "@/lib/types"
import { setHoveredAgent } from "@/context/hoverStore"

// ======================================================
// 1. CONFIGURATION
// ======================================================

/**
 * Repositories with at least this many PRs are classified as dominant
 * (e.g. mochi, AGI-Alpha-Agent, gh-aw).
 */
export const DOMINANT_MIN_PRS = 1000

/**
 * Discrete star ranges for curated repositories (>=100 stars).
 */
export const STAR_BUCKET_RANGES: ReadonlyArray<readonly [number, number]> = [
  [100, 199],
  [200, 499],
  [500, 999],
  [1000, 4999],
  [5000, 19999],
  [20000, Number.POSITIVE_INFINITY],
] as const

export function starBucketToRange(bucket: number | null): [number, number] | null {
  if (bucket === null || bucket < 0 || bucket >= STAR_BUCKET_RANGES.length) return null
  const [min, max] = STAR_BUCKET_RANGES[bucket]
  return [min, max]
}

// ======================================================
// 2. GLOBAL FILTERS & BI DISPLAY MODES
// ======================================================

export type MonthlyYMode = "volume" | "log" | "share"

export interface Filters {
  agents: string[]
  range: [string, string] | null
  language: string | null
  repo: string | null
  starsRange: [number, number] | null
  hideDominant: boolean
}

export const EMPTY_FILTERS: Filters = {
  agents: [],
  range: null,
  language: null,
  repo: null,
  starsRange: null,
  hideDominant: false,
}

// ======================================================
// 3. AGENT COMPARISON
// ======================================================

export type CompareAgents = [string | null, string | null]

// ======================================================
// 4. CONTEXT INTERFACE
// ======================================================

interface FilterApi {
  // Global filters
  filters: Filters
  resetToken: number
  isFiltered: boolean

  /** Agents currently guiding highlight and filtering (comparison takes precedence). */
  focusAgents: string[]

  /** Copy of `filters` with `agents` set to `focusAgents`. */
  focusFilters: Filters

  // Filter actions
  toggleAgent: (agent: string) => void
  clearAgents: () => void
  setRange: (range: [string, string] | null) => void
  toggleLanguage: (language: string) => void
  toggleRepo: (repo: string) => void
  setStarsRange: (range: [number, number] | null) => void
  clearStarsRange: () => void
  setHideDominant: (value: boolean) => void
  reset: () => void

  // Agent comparison
  compareAgents: CompareAgents
  setCompareAgents: (agents: CompareAgents) => void
  clearComparison: () => void
  hasComparison: boolean

  // Scene 11 BI extensions
  yMode: MonthlyYMode
  setYMode: (mode: MonthlyYMode) => void
  drawerTab: string | null
  setDrawerTab: (tab: string | null) => void
  starBucket: number | null
  setStarBucket: (bucket: number | null) => void
}

// ======================================================
// 5. CONTEXT CREATION & HELPERS
// ======================================================

const Ctx = createContext<FilterApi | null>(null)

function sameTuple<T>(a: [T, T] | null, b: [T, T] | null): boolean {
  return a === b || (!!a && !!b && a[0] === b[0] && a[1] === b[1])
}

// ======================================================
// 6. PROVIDER
// ======================================================

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS })
  const [resetToken, setResetToken] = useState(0)
  const [compareAgents, setCompareAgentsState] = useState<CompareAgents>([null, null])
  const [yMode, setYMode] = useState<MonthlyYMode>("volume")
  const [drawerTab, setDrawerTab] = useState<string | null>("P1")
  const [starBucket, setStarBucketState] = useState<number | null>(null)

  const setCompareAgents = useCallback((agents: CompareAgents) => {
    const [first, second] = agents
    setCompareAgentsState([first ?? null, second && second !== first ? second : null])
  }, [])

  const clearComparison = useCallback(() => {
    setCompareAgentsState([null, null])
  }, [])

  const compared = useMemo(
    () => compareAgents.filter((agent): agent is string => Boolean(agent)),
    [compareAgents],
  )

  const hasComparison = compared.length > 0

  const focusAgents = useMemo(
    () => (hasComparison ? compared : filters.agents),
    [hasComparison, compared, filters.agents],
  )

  const focusFilters = useMemo<Filters>(
    () => (focusAgents === filters.agents ? filters : { ...filters, agents: focusAgents }),
    [filters, focusAgents],
  )

  const toggleAgent = useCallback((agent: string) => {
    setFilters((f) => ({
      ...f,
      agents: f.agents.includes(agent) ? f.agents.filter((x) => x !== agent) : [...f.agents, agent],
    }))
  }, [])

  const clearAgents = useCallback(() => {
    setFilters((f) => ({ ...f, agents: [] }))
  }, [])

  const setRange = useCallback((range: [string, string] | null) => {
    setFilters((f) => (sameTuple(f.range, range) ? f : { ...f, range }))
  }, [])

  const toggleLanguage = useCallback((language: string) => {
    setFilters((f) => ({
      ...f,
      language: f.language === language ? null : language,
    }))
  }, [])

  const toggleRepo = useCallback((repo: string) => {
    setFilters((f) => ({
      ...f,
      repo: f.repo === repo ? null : repo,
    }))
  }, [])

  const setStarsRange = useCallback((range: [number, number] | null) => {
    setFilters((f) => (sameTuple(f.starsRange, range) ? f : { ...f, starsRange: range }))
  }, [])

  const setStarBucket = useCallback((bucket: number | null) => {
    setStarBucketState(bucket)
    const range = starBucketToRange(bucket)
    setFilters((f) => (sameTuple(f.starsRange, range) ? f : { ...f, starsRange: range }))
  }, [])

  const clearStarsRange = useCallback(() => {
    setStarBucketState(null)
    setFilters((f) => ({ ...f, starsRange: null }))
    setResetToken((t) => t + 1)
  }, [])

  const setHideDominant = useCallback((value: boolean) => {
    setFilters((f) => ({ ...f, hideDominant: value }))
  }, [])

  const isFiltered =
    filters.agents.length > 0 ||
    filters.range !== null ||
    filters.language !== null ||
    filters.repo !== null ||
    filters.starsRange !== null ||
    filters.hideDominant ||
    starBucket !== null ||
    hasComparison

  const reset = useCallback(() => {
    setFilters({ ...EMPTY_FILTERS, agents: [] })
    setStarBucketState(null)
    setHoveredAgent(null)
    setCompareAgentsState([null, null])
    setResetToken((t) => t + 1)
  }, [])

  const api = useMemo<FilterApi>(
    () => ({
      filters,
      resetToken,
      isFiltered,
      focusAgents,
      focusFilters,
      toggleAgent,
      clearAgents,
      setRange,
      toggleLanguage,
      toggleRepo,
      setStarsRange,
      clearStarsRange,
      setHideDominant,
      reset,
      compareAgents,
      setCompareAgents,
      clearComparison,
      hasComparison,
      yMode,
      setYMode,
      drawerTab,
      setDrawerTab,
      starBucket,
      setStarBucket,
    }),
    [
      filters,
      resetToken,
      isFiltered,
      focusAgents,
      focusFilters,
      toggleAgent,
      clearAgents,
      setRange,
      toggleLanguage,
      toggleRepo,
      setStarsRange,
      clearStarsRange,
      setHideDominant,
      reset,
      compareAgents,
      setCompareAgents,
      clearComparison,
      hasComparison,
      yMode,
      drawerTab,
      starBucket,
      setStarBucket,
    ],
  )

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

// ======================================================
// 7. HOOK & REPOSITORY MATCHER
// ======================================================

export function useFilters(): FilterApi {
  const value = useContext(Ctx)

  if (!value) {
    throw new Error("useFilters must be used inside FilterProvider")
  }

  return value
}

export function matchRepo(
  r: Repo,
  f: Filters,
  opts: {
    ignoreStars?: boolean
    ignoreAgents?: boolean
  } = {},
): boolean {
  if (!opts.ignoreAgents && f.agents.length > 0 && !f.agents.includes(r.main_agent)) {
    return false
  }

  if (f.language && r.language !== f.language) {
    return false
  }

  if (f.hideDominant && r.n_pr >= DOMINANT_MIN_PRS) {
    return false
  }

  if (
    !opts.ignoreStars &&
    f.starsRange &&
    (r.stars < f.starsRange[0] || r.stars > f.starsRange[1])
  ) {
    return false
  }

  return true
}

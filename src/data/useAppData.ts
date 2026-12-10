import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { HourlyActivityRow, Repo } from "@/lib/types"
import { buildAggregations, type AggregatedData, type RawDatasets } from "./aggregations"

async function fetchJson<T>(fileName: string, signal?: AbortSignal): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${fileName}`
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`Falha ao carregar ${fileName} (HTTP ${response.status})`)
  }
  return (await response.json()) as T
}

export interface UseAppDataResult {
  data: AggregatedData | null
  isLoading: boolean
  isLoadingPhaseB: boolean
  isPhaseBReady: boolean
  error: string | null
  phaseBError: string | null
  loadPhaseB: () => void
}

/**
 * Two-phase dataset loader:
 * - Phase A fetches all lightweight JSONs required for Scenes 1-10 immediately.
 * - Phase B lazy-loads repositories.json (5.2 MB) and hourly_activity.json (2.3 MB)
 *   in the background or on demand for Scene 11 BI.
 */
export function useAppData(): UseAppDataResult {
  const [rawPhaseA, setRawPhaseA] = useState<Omit<
    RawDatasets,
    "repositories" | "hourlyActivity"
  > | null>(null)
  const [repositories, setRepositories] = useState<Repo[] | null>(null)
  const [hourlyActivity, setHourlyActivity] = useState<HourlyActivityRow[] | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingPhaseB, setIsLoadingPhaseB] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [phaseBError, setPhaseBError] = useState<string | null>(null)

  const phaseBStartedRef = useRef(false)
  const phaseBControllerRef = useRef<AbortController | null>(null)

  const loadPhaseB = useCallback(() => {
    if (phaseBStartedRef.current) return
    phaseBStartedRef.current = true
    setIsLoadingPhaseB(true)
    setPhaseBError(null)

    const controller = new AbortController()
    phaseBControllerRef.current = controller

    Promise.all([
      fetchJson<Repo[]>("repositories.json", controller.signal),
      fetchJson<HourlyActivityRow[]>("hourly_activity.json", controller.signal),
    ])
      .then(([repos, hourly]) => {
        if (controller.signal.aborted) return
        setRepositories(repos)
        setHourlyActivity(hourly)
        setIsLoadingPhaseB(false)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        phaseBStartedRef.current = false
        setIsLoadingPhaseB(false)
        setPhaseBError(err instanceof Error ? err.message : String(err))
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let idleHandle: number | null = null

    Promise.all([
      fetchJson<RawDatasets["meta"]>("meta.json", controller.signal),
      fetchJson<RawDatasets["dailyActivityUniverse"]>(
        "daily_activity_universe.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["claudeFilterCoverage"]>(
        "claude_filter_coverage.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["calendar"]>("calendar.json", controller.signal),
      fetchJson<RawDatasets["outcomes"]>("outcomes.json", controller.signal),
      fetchJson<RawDatasets["mergeTimes"]>("merge_times.json", controller.signal),
      fetchJson<RawDatasets["reviewTypes"]>("review_types.json", controller.signal),
      fetchJson<RawDatasets["reviewReliability"]>("review_reliability.json", controller.signal),
      fetchJson<RawDatasets["repoPareto"]>("repo_pareto.json", controller.signal),
      fetchJson<RawDatasets["languages"]>("languages.json", controller.signal),
      fetchJson<RawDatasets["detectionGap"]>("detection_gap.json", controller.signal),
      fetchJson<RawDatasets["developerMigrationProfile"]>(
        "developer_migration_profile.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["starsLanguagesInline"]>(
        "stars_languages_inline.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["correctionsBeforeMerge"]>(
        "corrections_before_merge.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["multiAgentTeams"]>("multi_agent_teams.json", controller.signal),
      fetchJson<RawDatasets["testsBloatAiReviewers"]>(
        "tests_bloat_ai_reviewers.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["issuesResolution"]>("issues_resolution.json", controller.signal),
      fetchJson<RawDatasets["agentRepositoryNetwork"]>(
        "agent_repository_network.json",
        controller.signal,
      ),
      fetchJson<RawDatasets["monthlyAgents"]>("monthly_agents.json", controller.signal),
    ])
      .then(
        ([
          meta,
          dailyActivityUniverse,
          claudeFilterCoverage,
          calendar,
          outcomes,
          mergeTimes,
          reviewTypes,
          reviewReliability,
          repoPareto,
          languages,
          detectionGap,
          developerMigrationProfile,
          starsLanguagesInline,
          correctionsBeforeMerge,
          multiAgentTeams,
          testsBloatAiReviewers,
          issuesResolution,
          agentRepositoryNetwork,
          monthlyAgents,
        ]) => {
          if (controller.signal.aborted) return
          setRawPhaseA({
            meta,
            dailyActivityUniverse,
            claudeFilterCoverage,
            calendar,
            outcomes,
            mergeTimes,
            reviewTypes,
            reviewReliability,
            repoPareto,
            languages,
            detectionGap,
            developerMigrationProfile,
            starsLanguagesInline,
            correctionsBeforeMerge,
            multiAgentTeams,
            testsBloatAiReviewers,
            issuesResolution,
            agentRepositoryNetwork,
            monthlyAgents,
          })
          setIsLoading(false)

          // Kick off Phase B in the background once Phase A is ready
          idleHandle = window.setTimeout(() => {
            loadPhaseB()
          }, 120)
        },
      )
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : String(err))
        setIsLoading(false)
      })

    return () => {
      controller.abort()
      phaseBControllerRef.current?.abort()
      if (idleHandle !== null) window.clearTimeout(idleHandle)
    }
  }, [loadPhaseB])

  const data = useMemo<AggregatedData | null>(() => {
    if (!rawPhaseA) return null
    return buildAggregations({
      ...rawPhaseA,
      repositories,
      hourlyActivity,
    })
  }, [rawPhaseA, repositories, hourlyActivity])

  return {
    data,
    isLoading,
    isLoadingPhaseB,
    isPhaseBReady: repositories !== null && hourlyActivity !== null,
    error,
    phaseBError,
    loadPhaseB,
  }
}

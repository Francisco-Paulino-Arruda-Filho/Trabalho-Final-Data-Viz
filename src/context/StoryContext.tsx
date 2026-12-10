import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react"
import { AGENT_COLORS, AGENTS } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import {
  SCENES,
  SCALE_OPTIONS_BY_SCENE,
  STEPS,
  type AuditSeriesKey,
  type ChartKind,
  type ClaudeSignalKey,
  type FilterChipKey,
  type InsightDefinition,
  type ScaleMode,
  type SceneId,
} from "@/data/storyScript"
import { formatDateBR, formatInt, formatMonthLabel } from "@/components/story-charts/d3Helpers"

// ======================================================
// 1. STATE TYPES
// ======================================================

export interface StoryOverride {
  sceneIndex: number
  kind: string
  value: string
}

export interface DisabledChipsState {
  sceneIndex: number
  keys: FilterChipKey[]
}

export interface CustomScaleState {
  sceneIndex: number
  value: ScaleMode
}

export interface StoryState {
  step: number
  isPlaying: boolean
  override: StoryOverride | null
  disabledChips: DisabledChipsState | null
  scaleMode: CustomScaleState | null
}

export const INITIAL_STORY_STATE: StoryState = {
  step: 0,
  isPlaying: false,
  override: null,
  disabledChips: null,
  scaleMode: null,
}

export type StoryAction =
  | { type: "GO_TO_STEP"; step: number }
  | { type: "NEXT_STEP" }
  | { type: "PREV_STEP" }
  | { type: "SYNC_SCROLL_STEP"; step: number }
  | { type: "SET_PLAYING"; isPlaying: boolean }
  | { type: "TOGGLE_PLAYING" }
  | { type: "SET_OVERRIDE"; override: StoryOverride | null }
  | { type: "TOGGLE_CHIP"; sceneIndex: number; key: FilterChipKey }
  | { type: "DISABLE_ALL_CHIPS"; sceneIndex: number; keys: FilterChipKey[] }
  | { type: "SET_SCALE"; sceneIndex: number; value: ScaleMode }
  | { type: "RESTORE_FILTERS" }

// ======================================================
// 2. PURE REDUCER AND RESOLVERS
// ======================================================

function clampStep(step: number): number {
  return Math.max(0, Math.min(STEPS.length - 1, step))
}

export function storyReducer(state: StoryState, action: StoryAction): StoryState {
  switch (action.type) {
    case "GO_TO_STEP":
      return {
        ...state,
        step: clampStep(action.step),
        override: null,
        disabledChips: null,
        scaleMode: null,
      }
    case "NEXT_STEP":
      return {
        ...state,
        step: clampStep(state.step + 1),
        override: null,
        disabledChips: null,
        scaleMode: null,
      }
    case "PREV_STEP":
      return {
        ...state,
        step: clampStep(state.step - 1),
        override: null,
        disabledChips: null,
        scaleMode: null,
      }
    case "SYNC_SCROLL_STEP": {
      const nextStep = clampStep(action.step)
      if (nextStep === state.step) return state
      return {
        ...state,
        step: nextStep,
        isPlaying: false,
        override: null,
        disabledChips: null,
        scaleMode: null,
      }
    }
    case "SET_PLAYING":
      return { ...state, isPlaying: action.isPlaying }
    case "TOGGLE_PLAYING":
      if (state.step === 0 && !state.isPlaying) {
        return {
          ...state,
          step: 1,
          isPlaying: true,
          override: null,
          disabledChips: null,
          scaleMode: null,
        }
      }
      return { ...state, isPlaying: !state.isPlaying }
    case "SET_OVERRIDE":
      return {
        ...state,
        override: action.override,
        isPlaying: false,
      }
    case "TOGGLE_CHIP": {
      const currentKeys =
        state.disabledChips && state.disabledChips.sceneIndex === action.sceneIndex
          ? state.disabledChips.keys
          : []
      const nextKeys = currentKeys.includes(action.key)
        ? currentKeys.filter((k) => k !== action.key)
        : [...currentKeys, action.key]
      return {
        ...state,
        isPlaying: false,
        disabledChips: { sceneIndex: action.sceneIndex, keys: nextKeys },
      }
    }
    case "DISABLE_ALL_CHIPS":
      return {
        ...state,
        isPlaying: false,
        override: null,
        disabledChips: { sceneIndex: action.sceneIndex, keys: [...action.keys] },
      }
    case "SET_SCALE":
      return {
        ...state,
        isPlaying: false,
        scaleMode: { sceneIndex: action.sceneIndex, value: action.value },
      }
    case "RESTORE_FILTERS":
      return {
        ...state,
        override: null,
        disabledChips: null,
        scaleMode: null,
      }
    default:
      return state
  }
}

export function computeStepDurationSec(step: number, baseSec = 7): number {
  const entry = STEPS[clampStep(step)]
  if (!entry || entry.sceneIndex < 0) {
    return Math.max(3, Math.round(baseSec * (5 / 7)))
  }
  const insight = SCENES[entry.sceneIndex]?.insights[entry.insightIndex]
  if (!insight) return baseSec
  if (insight.durationSec && insight.durationSec > 0) return insight.durationSec
  const len = insight.message.length
  const factor = len > 100 ? 9 / 7 : len < 70 ? 5 / 7 : 1
  return Math.max(3, Math.round(baseSec * factor))
}

export interface ToggleableChip {
  key: FilterChipKey
  label: string
  dotColor?: string
  isWarning?: boolean
}

const CALLOUT_LABELS: Record<string, string> = {
  antigo: "filtro antigo",
  fatia: "fatia no universo",
  vies: "viés: tempo até o merge",
  top10: "10 maiores",
  pareto: "Pareto do universo",
  bot: "contas humanas",
  estados: "estados das revisões",
  rev: "merge sem → com revisão",
}

const AUDIT_SERIES_LABELS: Record<AuditSeriesKey, string> = {
  Q2: "Claude Code · “Generated with”",
  Q1: "Claude Code · réplica",
  C1: "Codex (controle)",
  C2: "Devin (controle)",
}

export function getFilterChips(chartKind: ChartKind, insight: InsightDefinition): ToggleableChip[] {
  const f = insight.filters
  const list: Array<ToggleableChip & { isDefaultRaw?: boolean }> = []

  if (chartKind === "gap" && f.series) {
    list.push({
      key: "series",
      label: `série: ${AUDIT_SERIES_LABELS[f.series]}`,
      dotColor: AGENT_COLORS[f.agents[0]],
      isDefaultRaw: f.series === "Q2",
    })
  } else if (f.agents.length > 0) {
    list.push({
      key: "agent",
      label: `${f.agents.length === 1 ? "agente: " : "agentes: "}${f.agents.join(" + ")}`,
      dotColor: AGENT_COLORS[f.agents[0]],
    })
  }

  if (f.period) {
    list.push({
      key: "period",
      label: `período: ${formatMonthLabel(f.period[0])}–${formatMonthLabel(f.period[1])}`,
    })
  }

  if (chartKind === "signals" && f.signals && f.signals.length < 4) {
    const signalText =
      f.signals.length === 1
        ? "um sinal"
        : f.signals.includes("ganho")
          ? "antigo + novo"
          : "só o antigo"
    list.push({ key: "signal", label: `sinal: ${signalText}` })
  }

  if (f.excludeRepos && f.excludeRepos.length > 0) {
    list.push({
      key: "excludeRepo",
      label: `excluído: ${f.excludeRepos.join(", ")}`,
      isWarning: true,
    })
  }

  if (insight.calloutId || f.calloutLabel) {
    const name =
      f.calloutLabel ?? (insight.calloutId ? CALLOUT_LABELS[insight.calloutId] : "") ?? ""
    list.push({ key: "callout", label: `quadro: ${name}` })
  }

  if (insight.showAllUniverseDiamonds || f.extraSlice === "universo") {
    list.push({ key: "universe", label: "losango: mediana no universo" })
  }

  return list
    .filter((item) => !item.isDefaultRaw)
    .map(({ key, label, dotColor, isWarning }) => ({ key, label, dotColor, isWarning }))
}

export function applyDisabledChips(
  chartKind: ChartKind,
  insight: InsightDefinition,
  disabledKeys: FilterChipKey[],
): InsightDefinition {
  if (disabledKeys.length === 0) return insight
  const next: InsightDefinition = {
    ...insight,
    filters: {
      ...insight.filters,
      agents: [...insight.filters.agents],
      signals: insight.filters.signals ? [...insight.filters.signals] : undefined,
      excludeRepos: insight.filters.excludeRepos ? [...insight.filters.excludeRepos] : undefined,
    },
    panelCaption: "",
  }
  const has = (k: FilterChipKey) => disabledKeys.includes(k)

  if (has("agent")) {
    next.filters.agents = []
    next.showSliceGhost = false
    next.showMergeOverlay = false
    next.showQ3Callout = false
    next.secondaryNote = null
    next.showStamp = false
    if (chartKind === "calendar" || chartKind === "migration") {
      next.highlight = {}
      next.annotations = []
    }
    if (next.calloutId === "rev") next.calloutId = null
  }
  if (has("series")) {
    next.filters.series = "Q2"
    next.filters.agents = ["Claude Code"]
    next.highlight = []
  }
  if (has("period")) {
    next.filters.period = null
  }
  if (has("signal")) {
    next.filters.signals = ["so", "ambos", "ganho", "outros"]
  }
  if (has("excludeRepo")) {
    next.filters.excludeRepos = []
  }
  if (has("callout")) {
    next.calloutId = null
    next.filters.calloutLabel = undefined
    next.dimBackground = null
  }
  if (has("universe")) {
    next.showAllUniverseDiamonds = false
    next.filters.extraSlice = null
  }

  return next
}

const CALENDAR_START_UTC = Date.UTC(2024, 11, 24)

function calendarDateFromIndex(index: number): string {
  return new Date(CALENDAR_START_UTC + index * 86400000).toISOString().slice(0, 10)
}

export function applySelectionOverride(
  sceneIndex: number,
  insight: InsightDefinition,
  override: StoryOverride | null,
  data: AggregatedData | null,
): { insight: InsightDefinition; selectionLabel: string } {
  if (!override || override.sceneIndex !== sceneIndex || !data) {
    return { insight, selectionLabel: "" }
  }
  const scene = SCENES[sceneIndex]
  if (!scene) return { insight, selectionLabel: "" }

  const base: InsightDefinition = {
    bigNumber: insight.bigNumber,
    message: insight.message,
    panelCaption: "",
    filters: { ...insight.filters },
    highlight: [],
  }

  switch (scene.chartKind) {
    case "columns": {
      if (override.kind === "agent") {
        const series = data.monthlyUniverse[override.value] ?? []
        const peakIdx = series.indexOf(Math.max(...series))
        return {
          selectionLabel: override.value,
          insight: {
            ...base,
            filters: { agents: [override.value], period: null, slice: "universe" },
            highlight: peakIdx >= 0 ? [data.months[peakIdx]] : [],
          },
        }
      }
      return {
        selectionLabel: formatMonthLabel(override.value),
        insight: {
          ...base,
          filters: { ...insight.filters, period: null },
          highlight: [override.value],
          showSliceGhost: insight.filters.agents.length === 1,
        },
      }
    }
    case "signals": {
      const names: Record<string, string> = {
        so: "só Co-Authored-By",
        ambos: "ambos",
        ganho: "só “Generated with”",
        outros: "outros",
      }
      const sig = override.value as ClaudeSignalKey
      return {
        selectionLabel: `sinal ${names[sig] ?? sig}`,
        insight: {
          ...base,
          filters: { agents: ["Claude Code"], signals: [sig], slice: "universe" },
          highlight: [sig],
        },
      }
    }
    case "calendar": {
      if (override.kind === "agent") {
        const series = data.calendarByAgent[override.value] ?? []
        let maxIdx = 0
        series.forEach((v, idx) => {
          if (v > (series[maxIdx] ?? 0)) maxIdx = idx
        })
        const dateIso = calendarDateFromIndex(maxIdx)
        return {
          selectionLabel: override.value,
          insight: {
            ...base,
            filters: { agents: [override.value], slice: "curated" },
            highlight: { day: dateIso },
            annotations: [
              {
                day: dateIso,
                text: `pico: ${formatDateBR(dateIso)} · ${formatInt(series[maxIdx] ?? 0)}`,
              },
            ],
          },
        }
      }
      const ags = insight.filters.agents.length > 0 ? insight.filters.agents : [...AGENTS]
      const dayIdx = Math.round((Date.parse(override.value) - CALENDAR_START_UTC) / 86400000)
      const dayTotal = ags.reduce((acc, a) => acc + (data.calendarByAgent[a]?.[dayIdx] ?? 0), 0)
      return {
        selectionLabel: formatDateBR(override.value),
        insight: {
          ...base,
          filters: insight.filters,
          highlight: { day: override.value },
          annotations: [
            {
              day: override.value,
              text: `${formatDateBR(override.value)} · ${formatInt(dayTotal)} PRs`,
            },
          ],
        },
      }
    }
    case "repos": {
      if (override.kind === "agent") {
        return {
          selectionLabel: `repos com maioria ${override.value}`,
          insight: {
            ...base,
            filters: { agents: [], slice: "curated" },
            highlight: data.topCuratedRepos
              .filter((r) => r.dominantAgent === override.value)
              .map((r) => r.fullName),
          },
        }
      }
      return {
        selectionLabel: override.value,
        insight: {
          ...base,
          filters: { agents: [], slice: "curated" },
          highlight: [override.value],
        },
      }
    }
    case "gap": {
      if (override.kind === "series") {
        const seriesAgent: Record<AuditSeriesKey, string> = {
          Q2: "Claude Code",
          Q1: "Claude Code",
          C1: "Codex",
          C2: "Devin",
        }
        const s = override.value as AuditSeriesKey
        return {
          selectionLabel: `série ${s}`,
          insight: {
            ...base,
            filters: { agents: [seriesAgent[s]], series: s, slice: "audit" },
            highlight: [],
          },
        }
      }
      return {
        selectionLabel: formatMonthLabel(override.value),
        insight: {
          ...base,
          filters: insight.filters,
          highlight: [override.value],
        },
      }
    }
    case "migration":
      return {
        selectionLabel: `linha ${override.value}`,
        insight: {
          ...base,
          filters: { agents: [override.value], slice: "humans" },
          highlight: { row: override.value },
        },
      }
    case "wall":
      return {
        selectionLabel: override.value,
        insight: {
          ...base,
          filters: { agents: [override.value], slice: "universe" },
          highlight: ["0★", ">10k★"],
        },
      }
    case "outcome":
      return {
        selectionLabel: override.value,
        insight: {
          ...base,
          filters: { agents: [override.value], slice: "curated" },
          highlight: ["merged", "closed"],
        },
      }
    case "time":
      return {
        selectionLabel: override.value,
        insight: {
          ...base,
          filters: { agents: [override.value], slice: "curated" },
          highlight: [override.value],
          showQ3Callout: true,
        },
      }
    case "review":
      return {
        selectionLabel: override.value,
        insight: {
          ...base,
          filters: { agents: [override.value], slice: "curated" },
          highlight: ["human", "changes"],
          showMergeOverlay: true,
        },
      }
    default:
      return { insight, selectionLabel: "" }
  }
}

export function resolveEffectiveScale(
  sceneId: SceneId,
  insight: InsightDefinition,
  customScale: ScaleMode | null,
): { scaleMode: ScaleMode; defaultScale: ScaleMode; isModified: boolean; warning: string } {
  const cfg = SCALE_OPTIONS_BY_SCENE[sceneId]
  const defaultScale = cfg.defaultScale(insight)
  const scaleMode = customScale ?? defaultScale
  const isModified = scaleMode !== defaultScale

  if (cfg.fixedNotice) {
    return { scaleMode, defaultScale, isModified: false, warning: cfg.fixedNotice }
  }

  const opt = cfg.options.find((o) => o.value === scaleMode)
  const shouldWarn = (isModified || Boolean(cfg.alwaysWarn)) && Boolean(opt?.warning)
  return {
    scaleMode,
    defaultScale,
    isModified,
    warning: shouldWarn && opt?.warning ? `⚠ ${opt.warning}` : "",
  }
}

// ======================================================
// 3. CONTEXT AND PROVIDER
// ======================================================

export interface StoryContextApi {
  state: StoryState
  step: number
  isPlaying: boolean
  override: StoryOverride | null
  disabledChips: DisabledChipsState | null
  scaleMode: CustomScaleState | null
  goToStep: (step: number) => void
  nextStep: () => void
  prevStep: () => void
  syncScrollStep: (step: number) => void
  setPlaying: (isPlaying: boolean) => void
  togglePlaying: () => void
  setOverride: (override: StoryOverride | null) => void
  toggleChip: (sceneIndex: number, key: FilterChipKey) => void
  disableAllChips: (sceneIndex: number, keys: FilterChipKey[]) => void
  setScaleMode: (sceneIndex: number, value: ScaleMode) => void
  restoreFilters: () => void
  handleKeyDown: (event: KeyboardEvent | React.KeyboardEvent) => void
}

const StoryCtx = createContext<StoryContextApi | null>(null)

export function StoryProvider({
  children,
  baseAutoplaySec = 7,
  onNavigateStep,
}: {
  children: ReactNode
  baseAutoplaySec?: number
  onNavigateStep?: (step: number) => void
}) {
  const [state, dispatch] = useReducer(storyReducer, INITIAL_STORY_STATE)
  const tickRef = useRef(0)
  const onNavigateRef = useRef(onNavigateStep)
  useEffect(() => {
    onNavigateRef.current = onNavigateStep
  }, [onNavigateStep])

  const goToStep = useCallback((step: number) => {
    tickRef.current = 0
    const target = clampStep(step)
    dispatch({ type: "GO_TO_STEP", step: target })
    onNavigateRef.current?.(target)
  }, [])

  const nextStep = useCallback(() => {
    tickRef.current = 0
    const target = clampStep(state.step + 1)
    dispatch({ type: "GO_TO_STEP", step: target })
    onNavigateRef.current?.(target)
  }, [state.step])

  const prevStep = useCallback(() => {
    tickRef.current = 0
    const target = clampStep(state.step - 1)
    dispatch({ type: "GO_TO_STEP", step: target })
    onNavigateRef.current?.(target)
  }, [state.step])

  const syncScrollStep = useCallback((step: number) => {
    tickRef.current = 0
    dispatch({ type: "SYNC_SCROLL_STEP", step })
  }, [])

  const setPlaying = useCallback((isPlaying: boolean) => {
    tickRef.current = 0
    dispatch({ type: "SET_PLAYING", isPlaying })
  }, [])

  const togglePlaying = useCallback(() => {
    tickRef.current = 0
    if (state.step === 0 && !state.isPlaying) {
      dispatch({ type: "TOGGLE_PLAYING" })
      onNavigateRef.current?.(1)
    } else {
      dispatch({ type: "TOGGLE_PLAYING" })
    }
  }, [state.step, state.isPlaying])

  const setOverride = useCallback((override: StoryOverride | null) => {
    dispatch({ type: "SET_OVERRIDE", override })
  }, [])

  const toggleChip = useCallback((sceneIndex: number, key: FilterChipKey) => {
    dispatch({ type: "TOGGLE_CHIP", sceneIndex, key })
  }, [])

  const disableAllChips = useCallback((sceneIndex: number, keys: FilterChipKey[]) => {
    dispatch({ type: "DISABLE_ALL_CHIPS", sceneIndex, keys })
  }, [])

  const setScaleMode = useCallback((sceneIndex: number, value: ScaleMode) => {
    dispatch({ type: "SET_SCALE", sceneIndex, value })
  }, [])

  const restoreFilters = useCallback(() => {
    dispatch({ type: "RESTORE_FILTERS" })
  }, [])

  // Autoplay 1s interval timer
  useEffect(() => {
    if (!state.isPlaying) return
    const timer = window.setInterval(() => {
      tickRef.current += 1
      const targetSec = computeStepDurationSec(state.step, baseAutoplaySec)
      if (tickRef.current < targetSec) return
      tickRef.current = 0
      if (state.step >= STEPS.length - 1) {
        dispatch({ type: "SET_PLAYING", isPlaying: false })
      } else {
        const next = state.step + 1
        dispatch({ type: "GO_TO_STEP", step: next })
        onNavigateRef.current?.(next)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [state.isPlaying, state.step, baseAutoplaySec])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent | React.KeyboardEvent) => {
      const key = event.key
      const target = event.target as HTMLElement | null
      const onButton =
        target !== null &&
        (target.tagName === "BUTTON" ||
          target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.getAttribute?.("role") === "button")
      const atEnd = state.step >= STEPS.length - 1

      if (key === "ArrowRight" || (key === "ArrowDown" && !atEnd)) {
        event.preventDefault()
        nextStep()
      } else if (key === "ArrowLeft" || (key === "ArrowUp" && !atEnd)) {
        event.preventDefault()
        prevStep()
      } else if ((key === " " || key === "Spacebar") && !onButton) {
        event.preventDefault()
        togglePlaying()
      } else if (key === "Escape") {
        restoreFilters()
      }
    },
    [state.step, nextStep, prevStep, togglePlaying, restoreFilters],
  )

  const api = useMemo<StoryContextApi>(
    () => ({
      state,
      step: state.step,
      isPlaying: state.isPlaying,
      override: state.override,
      disabledChips: state.disabledChips,
      scaleMode: state.scaleMode,
      goToStep,
      nextStep,
      prevStep,
      syncScrollStep,
      setPlaying,
      togglePlaying,
      setOverride,
      toggleChip,
      disableAllChips,
      setScaleMode,
      restoreFilters,
      handleKeyDown,
    }),
    [
      state,
      goToStep,
      nextStep,
      prevStep,
      syncScrollStep,
      setPlaying,
      togglePlaying,
      setOverride,
      toggleChip,
      disableAllChips,
      setScaleMode,
      restoreFilters,
      handleKeyDown,
    ],
  )

  return <StoryCtx.Provider value={api}>{children}</StoryCtx.Provider>
}

export function useStory(): StoryContextApi {
  const ctx = useContext(StoryCtx)
  if (!ctx) {
    throw new Error("useStory must be used inside StoryProvider")
  }
  return ctx
}

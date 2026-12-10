import { useCallback, useEffect, useRef, type ReactNode } from "react"
import { FilterProvider, useFilters } from "@/context/FilterContext"
import { StoryProvider, useStory } from "@/context/StoryContext"
import type { AggregatedData } from "@/data/aggregations"
import { SCENES, STEPS, type ChartKind, type StoryChartProps } from "@/data/storyScript"
import { useAppData } from "@/data/useAppData"
import { HeroCover, SceneShell, TopBar } from "@/components/chrome"
import {
  DetectionGapStoryChart,
  DetectorSignalsChart,
  ExplosionChart,
  MigrationMatrixChart,
  RhythmCalendarChart,
} from "@/components/story-charts/part1"
import {
  MergeTimeStoryChart,
  OutcomesStoryChart,
  ReviewStoryChart,
  StarsWallChart,
  TopReposStoryChart,
} from "@/components/story-charts/part2"
import BiSection from "@/components/bi/BiSection"
import MoreQuestionsDrawer from "@/components/bi/MoreQuestionsDrawer"
import StoryQuestionsGrid from "@/components/bi/StoryQuestionsGrid"
import { fmtDate } from "@/lib/vegaHelpers"

export const STORY_CHART_KINDS: readonly Exclude<ChartKind, "bi">[] = [
  "columns",
  "gap",
  "signals",
  "migration",
  "calendar",
  "repos",
  "outcome",
  "time",
  "wall",
  "review",
] as const

const GUIDED_SCENES = SCENES.filter((scene) => scene.chartKind !== "bi")
const BI_STEP_INDEX = Math.max(
  0,
  STEPS.findIndex((entry) => SCENES[entry.sceneIndex]?.chartKind === "bi"),
)

const TOP_CHROME_OFFSET_PX = 166
const PROGRAMMATIC_SCROLL_LOCK_MS = 750

function getTopChromeOffset(): number {
  const header = document.querySelector<HTMLElement>(".story-header")
  return header ? header.getBoundingClientRect().height : TOP_CHROME_OFFSET_PX
}

/**
 * Maps each guided scene's chart kind to its reactive D3 storytelling chart component.
 */
export function renderStoryChart(props: StoryChartProps): ReactNode {
  switch (props.scene.chartKind) {
    case "columns":
      return <ExplosionChart {...props} />
    case "gap":
      return <DetectionGapStoryChart {...props} />
    case "signals":
      return <DetectorSignalsChart {...props} />
    case "migration":
      return <MigrationMatrixChart {...props} />
    case "calendar":
      return <RhythmCalendarChart {...props} />
    case "repos":
      return <TopReposStoryChart {...props} />
    case "outcome":
      return <OutcomesStoryChart {...props} />
    case "time":
      return <MergeTimeStoryChart {...props} />
    case "wall":
      return <StarsWallChart {...props} />
    case "review":
      return <ReviewStoryChart {...props} />
    default:
      return null
  }
}

export interface AppShellProps {
  data: AggregatedData | null
  isLoading: boolean
  isLoadingPhaseB: boolean
  error: string | null
  phaseBError: string | null
  onRetryPhaseB: () => void
}

interface StoryExperienceProps {
  data: AggregatedData
  isLoadingPhaseB: boolean
  phaseBError: string | null
  onRetryPhaseB: () => void
  programmaticScrollUntilRef: React.RefObject<number>
}

function StoryExperience({
  data,
  isLoadingPhaseB,
  phaseBError,
  onRetryPhaseB,
  programmaticScrollUntilRef,
}: StoryExperienceProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const { syncScrollStep, handleKeyDown } = useStory()
  const { focusAgents } = useFilters()

  // Bind global keyboard shortcuts (ArrowLeft/Right/Up/Down, Space, Escape)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      handleKeyDown(event)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [handleKeyDown])

  // Release programmatic scroll lock on manual wheel/touch input so scrolling pauses autoplay
  useEffect(() => {
    const unlockManualScroll = () => {
      programmaticScrollUntilRef.current = 0
    }
    window.addEventListener("wheel", unlockManualScroll, { passive: true })
    window.addEventListener("touchmove", unlockManualScroll, { passive: true })
    return () => {
      window.removeEventListener("wheel", unlockManualScroll)
      window.removeEventListener("touchmove", unlockManualScroll)
    }
  }, [programmaticScrollUntilRef])

  // Sync active step with scrolled [data-step-index] blocks
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return
    const root = rootRef.current
    if (!root) return

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-step-index]"))
    if (targets.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < programmaticScrollUntilRef.current) return

        const biTarget = root.querySelector<HTMLElement>(`[data-step-index="${BI_STEP_INDEX}"]`)
        const biRect = biTarget?.getBoundingClientRect()
        if (biRect && biRect.top <= window.innerHeight * 0.55 && biRect.bottom > 180) {
          syncScrollStep(BI_STEP_INDEX)
          return
        }

        let bestStep: number | null = null
        let bestRatio = 0

        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const rawStep = (entry.target as HTMLElement).dataset.stepIndex
          const parsedStep = rawStep !== undefined ? Number.parseInt(rawStep, 10) : Number.NaN
          if (Number.isNaN(parsedStep)) continue
          if (entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio
            bestStep = parsedStep
          }
        }

        if (bestStep !== null) {
          syncScrollStep(bestStep)
        }
      },
      {
        rootMargin: "-180px 0px -45% 0px",
        threshold: [0, 0.1, 0.35, 0.6],
      },
    )

    for (const target of targets) {
      observer.observe(target)
    }

    return () => {
      observer.disconnect()
    }
  }, [syncScrollStep, programmaticScrollUntilRef])

  return (
    <div ref={rootRef} className="story-root">
      <TopBar data={data} biSelectedAgents={focusAgents} />

      <main>
        <HeroCover data={data} />

        {GUIDED_SCENES.map((scene, sceneIndex) => (
          <SceneShell
            key={scene.id}
            sceneIndex={sceneIndex}
            data={data}
            renderChart={renderStoryChart}
          />
        ))}

        <div data-step-index={BI_STEP_INDEX}>
          <BiSection
            data={data}
            isLoadingPhaseB={isLoadingPhaseB}
            phaseBError={phaseBError}
            onRetryPhaseB={onRetryPhaseB}
            storyQuestionsSlot={<StoryQuestionsGrid data={data} raw={data.raw} />}
            drawerSlot={<MoreQuestionsDrawer data={data} raw={data.raw} />}
          />
        </div>

        <footer
          style={{
            maxWidth: "1440px",
            margin: "0 auto",
            padding: "24px 32px 64px",
            borderTop: "1px solid var(--color-cream-border, #E0D9C8)",
            color: "var(--color-ink-muted, #465370)",
            fontSize: "16px",
            lineHeight: 1.55,
          }}
        >
          Fonte: AIDev (Li, Zhang e Hassan, 2026), universo completo (7,69 mi de PRs em 957 mil
          repositórios) e recorte curado AIDev-pop (repositórios ≥ 100 estrelas). Dados de{" "}
          {fmtDate(data.raw.meta.date_min)} a {fmtDate(data.raw.meta.date_max)}; dez/2024 é mês
          parcial (8 dias) e está assinalado nas séries mensais.
          <br />
          As visualizações de atividade temporal reagem ao filtro de período. Os agregados por
          repositório cobrem o intervalo completo e não são recalculados por período. A auditoria de
          cobertura do Claude Code (Cena 2) refere-se ao recorte histórico do AIDev v4
          (mar–set/2025), separado deste snapshot.
        </footer>
      </main>
    </div>
  )
}

/**
 * Pure shell accepting data/loading/error state so integration tests can verify all states.
 */
export function AppShell({
  data,
  isLoading,
  isLoadingPhaseB,
  error,
  phaseBError,
  onRetryPhaseB,
}: AppShellProps) {
  const programmaticScrollUntilRef = useRef(0)

  const handleNavigateStep = useCallback((targetStep: number) => {
    if (typeof window === "undefined" || typeof document === "undefined") return
    const prefersReducedMotion = Boolean(
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    )
    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth"
    programmaticScrollUntilRef.current =
      Date.now() + (prefersReducedMotion ? 120 : PROGRAMMATIC_SCROLL_LOCK_MS)

    if (targetStep === 0) {
      window.scrollTo({ top: 0, behavior })
      return
    }

    const targetEl = document.querySelector<HTMLElement>(`[data-step-index="${targetStep}"]`)
    if (!targetEl) return

    const stepEntry = STEPS[targetStep]
    const chromeOffset = getTopChromeOffset()
    if (targetStep === BI_STEP_INDEX) {
      const top = targetEl.getBoundingClientRect().top + window.scrollY - chromeOffset
      window.scrollTo({ top: Math.max(0, top), behavior })
      return
    }

    if (stepEntry && stepEntry.insightIndex === 0) {
      const sceneSection = targetEl.closest<HTMLElement>(".story-scene") ?? targetEl
      const top = sceneSection.getBoundingClientRect().top + window.scrollY - chromeOffset
      window.scrollTo({ top: Math.max(0, top), behavior })
      return
    }

    targetEl.scrollIntoView({ behavior, block: "center" })
  }, [])

  if (error) {
    return (
      <div
        role="alert"
        className="story-root"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 24px",
          textAlign: "center",
          fontSize: "18px",
        }}
      >
        <p>Erro ao carregar dados: {error}</p>
      </div>
    )
  }

  if (isLoading || !data) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="story-root"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 24px",
          textAlign: "center",
          fontSize: "18px",
          color: "var(--color-ink-muted, #465370)",
        }}
      >
        <p>Carregando dados...</p>
      </div>
    )
  }

  return (
    <FilterProvider>
      <StoryProvider onNavigateStep={handleNavigateStep}>
        <StoryExperience
          data={data}
          isLoadingPhaseB={isLoadingPhaseB}
          phaseBError={phaseBError}
          onRetryPhaseB={onRetryPhaseB}
          programmaticScrollUntilRef={programmaticScrollUntilRef}
        />
      </StoryProvider>
    </FilterProvider>
  )
}

export default function App() {
  const { data, isLoading, isLoadingPhaseB, error, phaseBError, loadPhaseB } = useAppData()

  return (
    <AppShell
      data={data}
      isLoading={isLoading}
      isLoadingPhaseB={isLoadingPhaseB}
      error={error}
      phaseBError={phaseBError}
      onRetryPhaseB={loadPhaseB}
    />
  )
}

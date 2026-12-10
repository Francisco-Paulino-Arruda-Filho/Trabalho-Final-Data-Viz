import { SCENES, STEPS } from "@/data/storyScript"
import type { AggregatedData } from "@/data/aggregations"
import { applyDisabledChips, applySelectionOverride, useStory } from "@/context/StoryContext"
import { FactoryPanel } from "./FactoryPanel"
import { useLayoutEffect, useRef } from "react"

export interface StationPillModel {
  sceneIndex: number
  stepIndex: number
  numberLabel: string
  stationLabel: string
  isActive: boolean
  isCompleted: boolean
  ariaLabel: string
  title: string
}

export interface TopBarProps {
  data: AggregatedData | null
  biSelectedAgents?: string[]
}

/**
 * Builds the 11 compact station pills; inactive stations display only their number,
 * while the active station expands to show number + station name.
 */
export function buildStationPills(activeSceneIndex: number): StationPillModel[] {
  return SCENES.map((scene, sceneIndex) => {
    const isActive = sceneIndex === activeSceneIndex
    const isCompleted = activeSceneIndex >= 0 && sceneIndex < activeSceneIndex
    const stepIndex = STEPS.findIndex((s) => s.sceneIndex === sceneIndex)
    return {
      sceneIndex,
      stepIndex: stepIndex >= 0 ? stepIndex : 0,
      numberLabel: String(sceneIndex + 1),
      stationLabel: isActive ? scene.station : "",
      isActive,
      isCompleted,
      ariaLabel: `Cena ${sceneIndex + 1}: ${scene.title} (${scene.act})`,
      title: `${scene.station} · ${scene.act}`,
    }
  })
}

/**
 * Formats the "cena X/11 · insight Y/N" status counter for the current flattened step.
 */
export function formatStatusCounter(step: number): string {
  const entry = STEPS[Math.max(0, Math.min(STEPS.length - 1, step))]
  if (!entry || entry.sceneIndex < 0) {
    return "capa · role para baixo ou ←/→"
  }
  const scene = SCENES[entry.sceneIndex]
  if (!scene) return "capa · role para baixo ou ←/→"
  if (scene.chartKind === "bi") {
    return `cena ${entry.sceneIndex + 1}/${SCENES.length} · painel livre`
  }
  return `cena ${entry.sceneIndex + 1}/${SCENES.length} · insight ${entry.insightIndex}/${scene.insights.length - 1}`
}

/**
 * Fixed 166px header containing brand title, progress bar, 11 station pills,
 * transport controls, insight dots, and the reactive FactoryPanel.
 */
export function TopBar({ data, biSelectedAgents }: TopBarProps) {
  const { step, isPlaying, override, disabledChips, goToStep, prevStep, nextStep, togglePlaying } =
    useStory()

  const factoryRef = useRef<HTMLDivElement>(null)
  const factorySlotRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const panel = factoryRef.current
    const headerSlot = factorySlotRef.current
    const coverSlot = document.querySelector<HTMLElement>("[data-factory-cover-slot]")
    if (!panel || !headerSlot || !coverSlot) return

    const updatePosition = () => {
      const target = (step === 0 ? coverSlot : headerSlot).getBoundingClientRect()
      const baseWidth = headerSlot.getBoundingClientRect().width
      if (!baseWidth) return
      panel.style.transform = `translate(${target.left}px, ${target.top}px) scale(${target.width / baseWidth})`
      panel.style.visibility = "visible"
    }
    updatePosition()
    const observer = new ResizeObserver(updatePosition)
    observer.observe(headerSlot)
    observer.observe(coverSlot)
    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition)
    }
  }, [step])

  const clampedStep = Math.max(0, Math.min(STEPS.length - 1, step))
  const entry = STEPS[clampedStep]
  const activeSceneIndex = entry.sceneIndex
  const activeScene = activeSceneIndex >= 0 ? SCENES[activeSceneIndex] : null
  const rawInsight = activeScene ? activeScene.insights[entry.insightIndex] : null

  let effectiveInsight = rawInsight
  if (activeScene && rawInsight) {
    const { insight: selectedInsight } = applySelectionOverride(
      activeSceneIndex,
      rawInsight,
      override,
      data,
    )
    const offKeys =
      disabledChips && disabledChips.sceneIndex === activeSceneIndex ? disabledChips.keys : []
    effectiveInsight = applyDisabledChips(activeScene.chartKind, selectedInsight, offKeys)
  }

  const pills = buildStationPills(activeSceneIndex)
  const totalSteps = Math.max(1, STEPS.length - 1)
  const progressPct = `${(clampedStep / totalSteps) * 100}%`

  return (
    <header className="story-header">
      <div className="story-header-controls">
        <div className="story-status-row">
          <span className="story-brand">A fábrica de PRs</span>
          <span className="story-status-label">{formatStatusCounter(clampedStep)}</span>
          <span className="story-progress-track" aria-hidden="true">
            <span
              className="story-progress-fill story-bar-transition"
              style={{ width: progressPct }}
            />
          </span>
        </div>

        <nav aria-label="Estações da fábrica (cenas)" className="story-stations">
          {pills.map((pill) => {
            const bg = pill.isActive ? "#232C45" : pill.isCompleted ? "#E3E7EC" : "transparent"
            const color = pill.isActive ? "#FFFFFF" : pill.isCompleted ? "#232C45" : "#36425F"
            const boxShadow =
              !pill.isActive && !pill.isCompleted ? "inset 0 0 0 2px #B4BDC8" : undefined

            return (
              <button
                key={pill.sceneIndex}
                type="button"
                className="story-station-btn"
                onClick={() => goToStep(pill.stepIndex)}
                aria-label={pill.ariaLabel}
                aria-current={pill.isActive ? "step" : undefined}
                title={pill.title}
                style={{
                  minHeight: 44,
                  minWidth: pill.isActive ? "auto" : 44,
                  padding: pill.isActive ? "0 12px" : "0 4px",
                  border: 0,
                  borderRadius: 999,
                  fontSize: 16,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  background: bg,
                  color,
                  boxShadow,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-display)",
                    marginRight: pill.isActive ? 6 : 0,
                  }}
                >
                  {pill.numberLabel}
                </span>
                {pill.stationLabel}
              </button>
            )
          })}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 10, overflowX: "auto" }}>
          <button
            type="button"
            className="story-nav-btn"
            onClick={prevStep}
            aria-label="Insight anterior"
            style={{
              width: 44,
              height: 44,
              minHeight: 44,
              border: "2px solid #36425F",
              borderRadius: "50%",
              background: "transparent",
              color: "#36425F",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>

          <button
            type="button"
            className="story-nav-btn"
            onClick={togglePlaying}
            aria-pressed={isPlaying}
            aria-label={
              isPlaying ? "Pausar apresentação automática" : "Iniciar apresentação automática"
            }
            style={{
              height: 44,
              minHeight: 44,
              minWidth: 100,
              padding: "0 18px",
              border: 0,
              borderRadius: 999,
              background: "#232C45",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: 16,
            }}
          >
            {isPlaying ? "Pausar" : "Auto ▶"}
          </button>

          <button
            type="button"
            className="story-nav-btn"
            onClick={nextStep}
            aria-label="Próximo insight"
            style={{
              width: 44,
              height: 44,
              minHeight: 44,
              border: 0,
              borderRadius: "50%",
              background: "#232C45",
              color: "#FFFFFF",
              boxShadow: "inset 0 0 0 2px #F2C14E",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {activeScene && activeScene.insights.length > 1 && (
            <div
              role="group"
              aria-label="Insights da cena"
              style={{ display: "flex", gap: 6, marginLeft: 8 }}
            >
              {activeScene.insights.map((ins, idx) => {
                const isCurrent = idx === entry.insightIndex
                const isVisited = idx < entry.insightIndex
                const targetStep = STEPS.findIndex(
                  (s) => s.sceneIndex === activeSceneIndex && s.insightIndex === idx,
                )
                const isDashedExtra = Boolean(ins.isExtra) && !isCurrent
                return (
                  <button
                    key={idx}
                    type="button"
                    className="story-insight-dot"
                    onClick={() => goToStep(targetStep)}
                    aria-label={`Insight ${idx}${idx === 0 ? " (visão geral)" : ""}${ins.isExtra ? " (extra, pode pular)" : ""}`}
                    aria-current={isCurrent ? "step" : undefined}
                    style={{
                      width: 44,
                      height: 44,
                      minWidth: 44,
                      minHeight: 44,
                      border: isDashedExtra ? "2px dashed #8D99B5" : 0,
                      borderRadius: 8,
                      fontFamily: "var(--font-display)",
                      fontWeight: 700,
                      fontSize: 16,
                      background: isCurrent ? "#232C45" : isVisited ? "#E3E7EC" : "#FFFFFF",
                      color: isCurrent ? "#FFFFFF" : isVisited ? "#232C45" : "#36425F",
                      boxShadow: isCurrent
                        ? "inset 0 0 0 3px #F2C14E"
                        : isDashedExtra || isVisited
                          ? "none"
                          : "inset 0 0 0 2px #B4BDC8",
                    }}
                  >
                    {idx}
                  </button>
                )
              })}
            </div>
          )}

          <span style={{ flex: 1 }} />
          <span
            className="story-header-hint"
            style={{ fontSize: 16, color: "#4A5677", whiteSpace: "nowrap" }}
          >
            role ↓ · ← → ↑ ↓ · espaço = auto
          </span>
        </div>
      </div>

      <div className="story-header-factory-slot" ref={factorySlotRef} aria-hidden="true" />
      <div className="story-floating-factory" ref={factoryRef}>
        <FactoryPanel
          scene={activeScene}
          insight={effectiveInsight}
          insightIndex={entry.insightIndex}
          isPlaying={isPlaying}
          data={data}
          biSelectedAgents={biSelectedAgents}
        />
      </div>
    </header>
  )
}

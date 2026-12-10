import { useCallback, useRef, useState, type ReactNode } from "react"
import { HIGHLIGHT_COLOR } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import { SCENES, STEPS, type StoryChartProps } from "@/data/storyScript"
import {
  applyDisabledChips,
  applySelectionOverride,
  getFilterChips,
  resolveEffectiveScale,
  useStory,
} from "@/context/StoryContext"
import { StoryTooltip } from "@/components/story-charts/StoryTooltip"
import { useChartSize } from "@/components/story-charts/d3Helpers"
import { AgentLegend } from "./AgentLegend"
import { FilterChipsBar } from "./FilterChipsBar"
import { KpiCallout } from "./KpiCallout"
import { ScaleToggle } from "./ScaleToggle"

export interface SceneShellProps {
  sceneIndex: number
  data: AggregatedData | null
  renderChart: (props: StoryChartProps) => ReactNode
}

function formatNarrativeText(message: string): string {
  return message.replace(/(\d) (s|min|h|mil|mi|PRs)(?![\wà-ú])/g, "$1\u00A0$2")
}

/**
 * Two-column scrollytelling container for guided scenes (1–10): narrative insight blocks
 * on the left, sticky navy chart card with chips, scale toggle, KPI callout, and legend on the right.
 */
export function SceneShell({ sceneIndex, data, renderChart }: SceneShellProps) {
  const scene = SCENES[sceneIndex]
  const {
    step,
    override,
    disabledChips,
    scaleMode: customScaleState,
    goToStep,
    setOverride,
    toggleChip,
    disableAllChips,
    setScaleMode,
    restoreFilters,
  } = useStory()

  const plotRef = useRef<HTMLDivElement>(null)
  const plotSize = useChartSize(plotRef, { width: 820, height: 420 })
  const [tooltip, setTooltip] = useState<{
    step: number
    sceneIndex: number
    text: string | null
    x: number
    y: number
  }>({
    step,
    sceneIndex,
    text: null,
    x: 0,
    y: 0,
  })

  const activeTooltip =
    tooltip.step === step && tooltip.sceneIndex === sceneIndex
      ? tooltip
      : { step, sceneIndex, text: null, x: 0, y: 0 }

  const handleHoverTooltip = useCallback(
    (text: string | null, x = 0, y = 0) => {
      setTooltip({ step, sceneIndex, text, x, y })
    },
    [step, sceneIndex],
  )

  if (!scene) return null

  const activeEntry = STEPS[Math.max(0, Math.min(STEPS.length - 1, step))]
  const isCurrentScene = activeEntry.sceneIndex === sceneIndex
  const activeInsightIndex = isCurrentScene
    ? activeEntry.insightIndex
    : activeEntry.sceneIndex > sceneIndex
      ? scene.insights.length - 1
      : 0

  const baseInsight = scene.insights[activeInsightIndex]
  const { insight: selectedInsight, selectionLabel } = applySelectionOverride(
    sceneIndex,
    baseInsight,
    override,
    data,
  )

  const disabledKeys =
    disabledChips && disabledChips.sceneIndex === sceneIndex ? disabledChips.keys : []
  const effectiveInsight = applyDisabledChips(scene.chartKind, selectedInsight, disabledKeys)

  const customScale =
    customScaleState && customScaleState.sceneIndex === sceneIndex ? customScaleState.value : null
  const scaleInfo = resolveEffectiveScale(scene.id, effectiveInsight, customScale)

  const hasSelectionOverride = Boolean(override && override.sceneIndex === sceneIndex)
  const isModified = hasSelectionOverride || disabledKeys.length > 0 || scaleInfo.isModified

  const handleSelect = (kind: string, value: string) => {
    setTooltip({ step, sceneIndex, text: null, x: 0, y: 0 })
    setOverride({ sceneIndex, kind, value })
  }

  return (
    <section aria-label={`${scene.act} · ${scene.title}`} className="story-scene">
      {/* Left column: scrollable narrative insight blocks */}
      <div className="story-narrative-col">
        {scene.insights.map((ins, idx) => {
          const blockStep = STEPS.findIndex(
            (s) => s.sceneIndex === sceneIndex && s.insightIndex === idx,
          )
          const isActive = blockStep === step
          const isLast = idx === scene.insights.length - 1
          const stepLabel =
            idx === 0
              ? "visão geral"
              : `passo ${idx} de ${scene.insights.length - 1}${ins.isExtra ? " · extra" : ""}`

          return (
            <article
              key={idx}
              className="story-block"
              data-step-index={blockStep}
              tabIndex={0}
              role="button"
              aria-current={isActive ? "step" : undefined}
              aria-label={`Ir para: ${ins.bigNumber}`}
              onClick={() => goToStep(blockStep)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  goToStep(blockStep)
                }
              }}
              style={{
                marginBottom: isLast ? "calc(100vh - 330px)" : "46vh",
                opacity: isActive ? 1 : 0.5,
                background: isActive ? "#FFFFFF" : "#F6F1E4",
                border: ins.isExtra
                  ? isActive
                    ? `2px dashed ${HIGHLIGHT_COLOR}`
                    : "2px dashed #8D99B5"
                  : "none",
                boxShadow: isActive
                  ? `inset 6px 0 0 ${HIGHLIGHT_COLOR}, 0 8px 24px rgba(35,44,69,0.12)`
                  : "inset 6px 0 0 #D5DAE3",
              }}
            >
              {idx === 0 && (
                <>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 16,
                      fontWeight: 600,
                      letterSpacing: "0.04em",
                      color: "#36425F",
                    }}
                  >
                    {scene.act.toUpperCase()} · CENA {sceneIndex + 1} · {scene.title.toUpperCase()}
                  </div>
                  <h2
                    style={{
                      margin: "4px 0 12px",
                      fontSize: "clamp(20px, 1.8vw, 26px)",
                      lineHeight: 1.25,
                      fontWeight: 700,
                      color: "#1B2340",
                    }}
                  >
                    {scene.question}
                  </h2>
                </>
              )}

              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 16,
                  color: "#4A5677",
                }}
              >
                {stepLabel}
              </div>

              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: ins.bigFontSize
                    ? `clamp(30px, 3.2vw, ${ins.bigFontSize})`
                    : "clamp(38px, 4vw, 60px)",
                  lineHeight: 1,
                  letterSpacing: /^11/.test(ins.bigNumber) ? "0em" : "-0.03em",
                  color: "#232C45",
                  margin: "6px 0 10px",
                  whiteSpace: "nowrap",
                }}
              >
                {ins.bigNumber}
              </div>

              <div
                style={{
                  fontSize: "clamp(16px, 1.35vw, 20px)",
                  lineHeight: 1.45,
                  color: "#2A3558",
                }}
              >
                {formatNarrativeText(ins.message)}
              </div>

              {ins.recap && (
                <div style={{ marginTop: 8, fontSize: 16, color: "#4A5677" }}>{ins.recap}</div>
              )}
            </article>
          )
        })}
      </div>

      {/* Right column: sticky navy chart card */}
      <div className="story-sticky-col">
        <div className="story-chart-card">
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: "none" }}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: "4px 12px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 16,
                  color: "#AEB8CE",
                  whiteSpace: "nowrap",
                }}
              >
                {scene.act} · cena {sceneIndex + 1}
              </span>
              <span
                style={{
                  fontSize: "clamp(17px, 1.4vw, 20px)",
                  fontWeight: 700,
                  color: "#FFFFFF",
                }}
              >
                {scene.question}
              </span>
            </div>

            <div style={{ fontSize: 16, fontWeight: 500, lineHeight: 1.25, color: "#C9D1E2" }}>
              {scene.chartTitle}
            </div>

            <FilterChipsBar
              scene={scene}
              selectedInsight={selectedInsight}
              effectiveInsight={effectiveInsight}
              disabledKeys={disabledKeys}
              scaleMode={scaleInfo.scaleMode}
              selectionLabel={selectionLabel}
              onToggleChip={(key) => toggleChip(sceneIndex, key)}
              onDisableAll={(keys) => {
                const allKeys =
                  keys.length > 0
                    ? keys
                    : getFilterChips(scene.chartKind, selectedInsight).map((c) => c.key)
                disableAllChips(sceneIndex, allKeys)
              }}
              onRestore={restoreFilters}
              isModified={isModified}
              scaleSlot={
                <ScaleToggle
                  sceneId={scene.id}
                  effectiveInsight={effectiveInsight}
                  customScale={customScale}
                  onSelectScale={(value) => setScaleMode(sceneIndex, value)}
                />
              }
            />
          </div>

          <div
            ref={plotRef}
            className="story-plot-area"
            data-plot={`scene-${sceneIndex}`}
            onMouseLeave={() => setTooltip({ step, sceneIndex, text: null, x: 0, y: 0 })}
          >
            {data ? (
              renderChart({
                scene,
                sceneIndex,
                insight: effectiveInsight,
                scaleMode: scaleInfo.scaleMode,
                data,
                onSelect: handleSelect,
                onHoverTooltip: handleHoverTooltip,
              })
            ) : (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  color: "#AEB8CE",
                }}
              >
                Carregando visualização…
              </div>
            )}

            <KpiCallout
              chartKind={scene.chartKind}
              calloutId={effectiveInsight.calloutId}
              hasSelectionOverride={hasSelectionOverride}
              data={data}
            />

            <StoryTooltip
              text={activeTooltip.text}
              x={activeTooltip.x}
              y={activeTooltip.y}
              containerWidth={plotSize.width}
            />
          </div>

          <AgentLegend
            scene={scene}
            insight={effectiveInsight}
            scaleMode={scaleInfo.scaleMode}
            onSelectAgent={(agent) => handleSelect("agent", agent)}
            onSelectKey={handleSelect}
          />
        </div>
      </div>
    </section>
  )
}

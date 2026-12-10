import { HIGHLIGHT_COLOR } from "@/lib/colors"
import {
  SCALE_OPTIONS_BY_SCENE,
  type InsightDefinition,
  type ScaleMode,
  type SceneId,
} from "@/data/storyScript"
import { resolveEffectiveScale } from "@/context/StoryContext"

export interface ScaleOptionView {
  value: ScaleMode
  label: string
  isSelected: boolean
  isDisabled: boolean
  title: string
}

export interface ScaleToggleModel {
  scaleMode: ScaleMode
  options: ScaleOptionView[]
  warning: string
}

export interface ScaleToggleProps {
  sceneId: SceneId
  effectiveInsight: InsightDefinition
  customScale: ScaleMode | null
  onSelectScale: (value: ScaleMode) => void
}

/**
 * Resolves segmented scale options, disabled states, and honest scale warnings for a scene.
 */
export function buildScaleToggleModel(
  sceneId: SceneId,
  effectiveInsight: InsightDefinition,
  customScale: ScaleMode | null,
): ScaleToggleModel {
  const cfg = SCALE_OPTIONS_BY_SCENE[sceneId]
  const resolved = resolveEffectiveScale(sceneId, effectiveInsight, customScale)
  const options: ScaleOptionView[] = cfg.options.map((opt) => {
    const disabledReason = opt.disabledWhen?.(effectiveInsight) || false
    const isDisabled = Boolean(disabledReason)
    return {
      value: opt.value,
      label: opt.label,
      isSelected: opt.value === resolved.scaleMode,
      isDisabled,
      title: isDisabled ? String(disabledReason) : `escala: ${opt.label}`,
    }
  })

  return {
    scaleMode: resolved.scaleMode,
    options,
    warning: resolved.warning,
  }
}

/**
 * Segmented scale switcher with aria-pressed buttons, disabled tooltips, and honest warnings.
 */
export function ScaleToggle({
  sceneId,
  effectiveInsight,
  customScale,
  onSelectScale,
}: ScaleToggleProps) {
  const model = buildScaleToggleModel(sceneId, effectiveInsight, customScale)

  return (
    <>
      {model.options.length > 0 && (
        <>
          <span style={{ marginLeft: 8, color: "#C9D1E2", fontWeight: 600 }}>escala</span>
          <span
            role="group"
            aria-label="Escala do gráfico"
            style={{ display: "inline-flex", gap: 4 }}
          >
            {model.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="story-scale-btn story-transition"
                aria-pressed={opt.isSelected}
                aria-disabled={opt.isDisabled}
                title={opt.title}
                onClick={() => {
                  if (!opt.isDisabled) onSelectScale(opt.value)
                }}
                style={{
                  minHeight: 44,
                  padding: "0 12px",
                  border: 0,
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  background: opt.isDisabled
                    ? "transparent"
                    : opt.isSelected
                      ? HIGHLIGHT_COLOR
                      : "transparent",
                  color: opt.isDisabled ? "#7C87A3" : opt.isSelected ? "#232C45" : "#E8ECF4",
                  boxShadow: opt.isDisabled
                    ? "inset 0 0 0 2px #36425F"
                    : opt.isSelected
                      ? "none"
                      : "inset 0 0 0 2px #58678A",
                  cursor: opt.isDisabled ? "not-allowed" : "pointer",
                }}
              >
                {opt.label}
              </button>
            ))}
          </span>
        </>
      )}

      {model.warning && (
        <span
          role="status"
          className="story-enter"
          style={{ color: HIGHLIGHT_COLOR, fontWeight: 600, fontSize: 16 }}
        >
          {model.warning}
        </span>
      )}
    </>
  )
}

import type { ReactNode } from "react"
import { HIGHLIGHT_COLOR } from "@/lib/colors"
import {
  SLICE_LABELS,
  type FilterChipKey,
  type InsightDefinition,
  type ScaleMode,
  type SceneDefinition,
} from "@/data/storyScript"
import { getFilterChips } from "@/context/StoryContext"

export interface ToggleableChipView {
  key: FilterChipKey
  label: string
  dotColor?: string
  isWarning?: boolean
  isDisabled: boolean
  ariaLabel: string
}

export interface InfoChipView {
  label: string
  highlighted: boolean
  isWarning?: boolean
}

export interface FilterChipsViewModel {
  sliceChipLabel: string
  toggleableChips: ToggleableChipView[]
  infoChips: InfoChipView[]
  selectionLabel: string
  canDisableAll: boolean
}

export interface FilterChipsBarProps {
  scene: SceneDefinition
  selectedInsight: InsightDefinition
  effectiveInsight: InsightDefinition
  disabledKeys: FilterChipKey[]
  scaleMode: ScaleMode
  selectionLabel?: string
  onToggleChip: (key: FilterChipKey) => void
  onDisableAll: (keys: FilterChipKey[]) => void
  onRestore: () => void
  isModified: boolean
  scaleSlot?: ReactNode
}

function isAdjustedScaleActive(
  scene: SceneDefinition,
  effectiveInsight: InsightDefinition,
  scaleMode: ScaleMode,
): boolean {
  if (scene.chartKind === "columns") {
    return effectiveInsight.filters.agents.length > 0 && scaleMode === "adjusted"
  }
  if (scene.chartKind === "signals") {
    return (effectiveInsight.filters.signals?.length ?? 4) < 4 && scaleMode === "adjusted"
  }
  if (scene.chartKind === "gap") {
    return scaleMode === "adjusted" && effectiveInsight.filters.series !== "C1"
  }
  if (scene.chartKind === "repos") {
    return (effectiveInsight.filters.excludeRepos?.length ?? 0) > 0 && scaleMode === "adjusted"
  }
  return false
}

/**
 * Pure view-model builder for FilterChipsBar (fixed slice chip, clickable filter chips,
 * informative scale/scope chips, and disable/restore actions).
 */
export function buildFilterChipsViewModel({
  scene,
  selectedInsight,
  effectiveInsight,
  disabledKeys,
  scaleMode,
  selectionLabel = "",
}: Pick<
  FilterChipsBarProps,
  "scene" | "selectedInsight" | "effectiveInsight" | "disabledKeys" | "scaleMode" | "selectionLabel"
>): FilterChipsViewModel {
  const rawChips = getFilterChips(scene.chartKind, selectedInsight)
  const toggleableChips: ToggleableChipView[] = rawChips.map((chip) => {
    const isDisabled = disabledKeys.includes(chip.key)
    return {
      ...chip,
      isDisabled,
      ariaLabel: `${isDisabled ? "Ligar filtro" : "Desligar filtro"}: ${chip.label}`,
    }
  })

  const infoChips: InfoChipView[] = []
  const hasActiveAgentChip = toggleableChips.some((c) => c.key === "agent" && !c.isDisabled)
  if (!hasActiveAgentChip && scene.chartKind !== "gap") {
    infoChips.push({ label: "agentes: todos", highlighted: false })
  }
  if (scene.chartKind === "time") {
    infoChips.push({
      label: scaleMode === "log" ? "escala log" : "escala linear",
      highlighted: true,
    })
  }
  if (scene.chartKind === "columns" && scaleMode === "share") {
    infoChips.push({ label: "codificação: participação % do mês", highlighted: true })
  }
  if (scene.chartKind === "migration") {
    infoChips.push({
      label: "Devin e Jules: só contas bot · fora da matriz",
      highlighted: false,
      isWarning: true,
    })
  }
  if (scene.chartKind === "wall") {
    infoChips.push({
      label: scaleMode === "from30" ? "eixo y desde 30%" : "eixo y desde 0%",
      highlighted: true,
    })
  }
  if (scene.chartKind === "calendar") {
    const scopeName =
      effectiveInsight.filters.agents.length === 1
        ? effectiveInsight.filters.agents[0]
        : "todos os agentes"
    infoChips.push({
      label: `cor: escala ${scaleMode === "common" ? "comum a todos" : `de ${scopeName}`}`,
      highlighted: false,
    })
  }
  if (scene.chartKind === "signals" && scaleMode === "share") {
    infoChips.push({ label: "participação %", highlighted: true })
  }
  if (scene.chartKind === "gap" && scaleMode === "common") {
    infoChips.push({ label: "escala comum", highlighted: true })
  }
  if (isAdjustedScaleActive(scene, effectiveInsight, scaleMode)) {
    infoChips.push({ label: "escala ajustada", highlighted: true })
  }

  return {
    sliceChipLabel: `${SLICE_LABELS[effectiveInsight.filters.slice]} · fixo`,
    toggleableChips,
    infoChips,
    selectionLabel,
    canDisableAll: toggleableChips.length > 0 && disabledKeys.length < toggleableChips.length,
  }
}

/**
 * Clickable insight filter chips + fixed slice badge + disable/restore buttons.
 */
export function FilterChipsBar({
  scene,
  selectedInsight,
  effectiveInsight,
  disabledKeys,
  scaleMode,
  selectionLabel = "",
  onToggleChip,
  onDisableAll,
  onRestore,
  isModified,
  scaleSlot,
}: FilterChipsBarProps) {
  const vm = buildFilterChipsViewModel({
    scene,
    selectedInsight,
    effectiveInsight,
    disabledKeys,
    scaleMode,
    selectionLabel,
  })

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          alignItems: "center",
          fontFamily: "var(--font-mono)",
          fontSize: 16,
        }}
      >
        <span
          className="story-enter"
          style={{
            display: "inline-flex",
            alignItems: "center",
            minHeight: 32,
            padding: "0 12px",
            borderRadius: 8,
            background: "#E8ECF4",
            color: "#232C45",
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          {vm.sliceChipLabel}
        </span>

        {vm.toggleableChips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="story-chip-btn story-transition"
            onClick={() => onToggleChip(chip.key)}
            aria-pressed={!chip.isDisabled}
            aria-label={chip.ariaLabel}
            title={chip.ariaLabel}
            style={{
              minHeight: 44,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "0 12px",
              border: chip.isDisabled ? "2px dashed #58678A" : 0,
              borderRadius: 8,
              fontFamily: "var(--font-mono)",
              fontSize: 16,
              whiteSpace: "nowrap",
              background: chip.isDisabled
                ? "transparent"
                : chip.isWarning
                  ? "#FBE3DC"
                  : "rgba(255,255,255,0.12)",
              color: chip.isDisabled ? "#AEB8CE" : chip.isWarning ? "#7A2A14" : "#FFFFFF",
              textDecoration: chip.isDisabled ? "line-through" : "none",
              boxShadow: chip.isDisabled
                ? "inset 0 0 0 2px #58678A"
                : `inset 0 0 0 2px ${HIGHLIGHT_COLOR}`,
            }}
          >
            {chip.dotColor && !chip.isDisabled && (
              <span
                aria-hidden="true"
                style={{
                  display: "inline-block",
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: chip.dotColor,
                }}
              />
            )}
            <span>{chip.label}</span>
            <b style={{ fontFamily: "var(--font-sans)" }}>{chip.isDisabled ? "+" : "✕"}</b>
          </button>
        ))}

        {vm.infoChips.map((chip) => (
          <span
            key={chip.label}
            className="story-enter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 32,
              padding: "0 12px",
              borderRadius: 8,
              whiteSpace: "nowrap",
              background: chip.highlighted
                ? HIGHLIGHT_COLOR
                : chip.isWarning
                  ? "#FBE3DC"
                  : "rgba(255,255,255,0.10)",
              color: chip.highlighted ? "#232C45" : chip.isWarning ? "#7A2A14" : "#E8ECF4",
              fontWeight: chip.highlighted || chip.isWarning ? 600 : 400,
            }}
          >
            {chip.label}
          </span>
        ))}

        {vm.selectionLabel && (
          <span
            className="story-enter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 32,
              padding: "0 12px",
              borderRadius: 8,
              background: HIGHLIGHT_COLOR,
              color: "#232C45",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            sua seleção: {vm.selectionLabel}
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          alignItems: "center",
          fontSize: 16,
        }}
      >
        <button
          type="button"
          className="story-action-btn"
          onClick={() => vm.canDisableAll && onDisableAll(vm.toggleableChips.map((c) => c.key))}
          aria-disabled={!vm.canDisableAll}
          style={{
            minHeight: 44,
            padding: "0 14px",
            border: 0,
            borderRadius: 999,
            fontSize: 16,
            fontWeight: 600,
            background: "transparent",
            color: vm.canDisableAll ? "#FFFFFF" : "#58678A",
            boxShadow: vm.canDisableAll ? "inset 0 0 0 2px #AEB8CE" : "inset 0 0 0 2px #36425F",
            cursor: vm.canDisableAll ? "pointer" : "not-allowed",
          }}
        >
          Desligar filtros
        </button>

        <button
          type="button"
          className="story-action-btn"
          onClick={() => isModified && onRestore()}
          aria-disabled={!isModified}
          style={{
            minHeight: 44,
            padding: "0 14px",
            border: 0,
            borderRadius: 999,
            fontSize: 16,
            fontWeight: 700,
            background: isModified ? "#FFFFFF" : "transparent",
            color: isModified ? "#232C45" : "#58678A",
            boxShadow: isModified ? "none" : "inset 0 0 0 2px #36425F",
            cursor: isModified ? "pointer" : "not-allowed",
          }}
        >
          ↺ Restaurar filtros
        </button>

        {scaleSlot}
      </div>
    </div>
  )
}

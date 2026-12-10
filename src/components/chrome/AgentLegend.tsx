import {
  AGENT_COLORS,
  AGENTS,
  NAVY_BG,
  NAVY_SEQUENTIAL_SCALE,
  REVIEW_NAVY_COLORS,
} from "@/lib/colors"
import { MIGRATION_AGENTS } from "@/data/aggregations"
import type { InsightDefinition, ScaleMode, SceneDefinition } from "@/data/storyScript"

export interface AgentLegendButton {
  agent: string
  color: string
  enabled: boolean
  isFocused: boolean
}

export interface LegendKeyItem {
  label: string
  background: string
  boxShadow?: string
  selectKind?: string
  selectValue?: string
  /** For selector keys (e.g. audit series): true when this option is the one drawn. */
  isActive?: boolean
  /** Full description shown as a native tooltip when the label is abbreviated. */
  title?: string
}

export interface AgentLegendModel {
  agentButtons: AgentLegendButton[]
  keys: LegendKeyItem[]
  hintText: string
  sceneNote: string
}

export interface AgentLegendProps {
  scene: SceneDefinition
  insight: InsightDefinition
  scaleMode: ScaleMode
  onSelectAgent: (agent: string) => void
  onSelectKey?: (kind: string, value: string) => void
}

const HATCH_CLAUDE = "repeating-linear-gradient(135deg,#D97757 0 7px,#B05A3D 7px 10px)"
const HATCH_SLATE = "repeating-linear-gradient(135deg,#7C87A3 0 6px,#5F6A88 6px 10px)"
// Same yellow-on-navy hatch as the "pedindo mudanças" segment in Scene 10 (V-20).
const HATCH_HUMAN_CHANGES = `repeating-linear-gradient(135deg,${REVIEW_NAVY_COLORS[3]} 0 6px,${NAVY_BG} 6px 10px)`
const STRIPES_HORIZONTAL =
  "repeating-linear-gradient(90deg,rgba(35,44,69,0.14) 0 1px,transparent 1px 22px)"

/**
 * Pure model builder for the interactive agent legend, encoding keys, interaction hint,
 * and methodological scene disclaimers.
 */
export function buildAgentLegendModel(
  scene: SceneDefinition,
  insight: InsightDefinition,
  scaleMode: ScaleMode,
): AgentLegendModel {
  const g = scene.chartKind
  const focused = insight.filters.agents
  const enabledAgents: readonly string[] =
    g === "signals" ? ["Claude Code"] : g === "migration" ? MIGRATION_AGENTS : AGENTS

  const agentButtons: AgentLegendButton[] =
    g === "gap" || g === "signals"
      ? []
      : AGENTS.map((agent) => ({
          agent,
          color: AGENT_COLORS[agent],
          enabled: enabledAgents.includes(agent),
          isFocused: focused.includes(agent),
        }))

  const keys: LegendKeyItem[] = []
  if (g === "signals") {
    keys.push(
      {
        label: "só Co-Authored-By",
        background: "#F4B49A",
        selectKind: "signal",
        selectValue: "so",
      },
      { label: "ambos", background: "#D97757", selectKind: "signal", selectValue: "ambos" },
      {
        label: "só “Generated with”",
        background: HATCH_CLAUDE,
        selectKind: "signal",
        selectValue: "ganho",
      },
      { label: "outros", background: "#7C87A3", selectKind: "signal", selectValue: "outros" },
    )
  } else if (g === "outcome") {
    keys.push(
      {
        label: "aceito · cor do agente",
        background: "linear-gradient(90deg,#D97757 0 33%,#FFFFFF 33% 66%,#964BF0 66%)",
      },
      { label: "descartado", background: HATCH_SLATE },
      {
        label: "na fila",
        background: "transparent",
        boxShadow: "inset 0 0 0 2px #AEB8CE",
      },
    )
  } else if (g === "review") {
    keys.push(
      { label: "nenhuma", background: REVIEW_NAVY_COLORS[0] },
      { label: "só bots", background: REVIEW_NAVY_COLORS[1] },
      { label: "humana", background: REVIEW_NAVY_COLORS[2] },
      { label: "pedindo mudanças", background: HATCH_HUMAN_CHANGES },
    )
    if (insight.showMergeOverlay || insight.calloutId === "rev") {
      keys.push({
        label: "merge sem → com revisão",
        background:
          "radial-gradient(circle at 5px 7px,#7C87A3 0 4.5px,transparent 5px),radial-gradient(circle at 17px 7px,#F2C14E 0 4.5px,transparent 5px),linear-gradient(90deg,transparent 5px,#F2C14E 5px 17px,transparent 17px) 0 6px/22px 2px no-repeat",
      })
    }
  } else if (g === "repos") {
    keys.push({
      label: "demais agentes",
      background: "transparent",
      boxShadow: "inset 0 0 0 2px #7C87A3",
    })
  } else if (g === "gap") {
    keys.push(
      { label: "AIDev original", background: `${STRIPES_HORIZONTAL},#AEB8CE` },
      {
        label: "busca no GitHub",
        background: "repeating-linear-gradient(135deg,#AEB8CE 0 5px,#232C45 5px 9px)",
      },
      ...(
        [
          ["Q2", "Q2 · Claude", "Q2 · Claude Code, assinatura “Generated with”", "Claude Code"],
          ["Q1", "Q1 · réplica", "Q1 · réplica da consulta do AIDev (Claude Code)", "Claude Code"],
          ["C1", "C1 · Codex", "C1 · controle: Codex", "Codex"],
          ["C2", "C2 · Devin", "C2 · controle: Devin", "Devin"],
        ] as const
      ).map(([value, label, title, agent]) => ({
        label,
        title,
        background: AGENT_COLORS[agent],
        selectKind: "series",
        selectValue: value,
        isActive: (insight.filters.series ?? "Q2") === value,
      })),
    )
  } else if (g === "migration") {
    keys.push({
      label: `% dos devs da linha (escala ${scaleMode === "linear" ? "linear" : "raiz"})`,
      background: `linear-gradient(90deg,${NAVY_SEQUENTIAL_SCALE[1]},${NAVY_SEQUENTIAL_SCALE[3]},${NAVY_SEQUENTIAL_SCALE[5]})`,
    })
  }

  let hintText = "passe o mouse para ver os valores · clique num agente para focar"
  if (g === "gap") hintText = "passe o mouse num mês · clique numa série (legenda) ou num mês"
  else if (g === "migration")
    hintText = "passe o mouse numa célula · clique num agente (linha) para destacar"
  else if (g === "signals")
    hintText = "passe o mouse para ver os valores · clique numa cor para isolar o sinal"
  else if (g === "repos")
    hintText = "passe o mouse para ver os valores · clique num repositório ou agente para destacar"
  else if (g === "calendar")
    hintText = "passe o mouse num dia · clique num dia ou agente para destacar"

  let sceneNote = ""
  if (g === "columns") {
    sceneNote =
      scaleMode === "share"
        ? "* dez/2024: só de 24 a 31/12 · cada coluna = 100% dos PRs do mês"
        : `* dez/2024: só de 24 a 31/12 (início da coleta)${insight.showSliceGhost ? " · contorno = total do mês" : ""}`
  } else if (g === "gap") {
    sceneNote =
      "auditoria histórica: janela e fonte diferentes da P18 (não somar) · controles abaixo de 0,8 em ago–set/25 (0,78–0,79)"
  } else if (g === "signals") {
    const partial = (insight.filters.signals?.length ?? 4) < 4
    sceneNote = partial
      ? "contorno = todos os PRs do Claude Code no mês · “outros” = detectado por outros meios"
      : "Universo · Claude Code = 1.567.100 PRs; “outros” = detectado por outros meios"
  } else if (g === "migration") {
    sceneNote = "Devin e Jules: só contas bot, fora da matriz"
  } else if (g === "repos") {
    sceneNote = "mochilang/mochi (325★) concentra 13.461 PRs do Codex no curado"
  } else if (g === "review") {
    sceneNote = "associação, não causa"
  }

  if (insight.secondaryNote) {
    sceneNote = sceneNote ? `${sceneNote} · ${insight.secondaryNote}` : insight.secondaryNote
  }

  return { agentButtons, keys, hintText, sceneNote }
}

/**
 * Clickable agent pills + scene keys + methodological disclaimers.
 */
export function AgentLegend({
  scene,
  insight,
  scaleMode,
  onSelectAgent,
  onSelectKey,
}: AgentLegendProps) {
  const model = buildAgentLegendModel(scene, insight, scaleMode)

  return (
    <div style={{ flex: "none", display: "flex", flexDirection: "column", gap: 4 }}>
      <div
        className="story-legend-row"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 12,
          rowGap: 4,
          borderTop: "1px solid #36425F",
          paddingTop: 8,
          fontSize: 16,
        }}
      >
        {model.agentButtons.map((btn) => (
          <button
            key={btn.agent}
            type="button"
            className="story-legend-btn story-transition"
            onClick={() => {
              if (btn.enabled) onSelectAgent(btn.agent)
            }}
            aria-disabled={!btn.enabled}
            aria-label={`Focar agente: ${btn.agent}`}
            style={{
              minHeight: 44,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "2px 8px",
              border: 0,
              borderRadius: 8,
              background: btn.isFocused ? "rgba(255,255,255,0.1)" : "transparent",
              color: "#E8ECF4",
              fontSize: 16,
              opacity: btn.enabled ? 1 : 0.35,
              cursor: btn.enabled ? "pointer" : "default",
            }}
          >
            <svg width={20} height={20} viewBox="0 0 44 44" aria-hidden="true">
              <rect x="4" y="8" width="36" height="32" rx="11" fill={btn.color} />
              <rect x="10" y="14" width="24" height="17" rx="7" fill="#232C45" />
              <rect x="14" y="19" width="5" height="8" rx="2.5" fill="#E8ECF4" />
              <rect x="25" y="19" width="5" height="8" rx="2.5" fill="#E8ECF4" />
            </svg>
            <span>{btn.agent}</span>
          </button>
        ))}

        <span style={{ flex: 1 }} />

        {model.keys
          .filter((k) => k.selectKind !== "series")
          .map((k) => {
            const swatch = (
              <span
                aria-hidden="true"
                style={{
                  width: 22,
                  height: 14,
                  borderRadius: 4,
                  background: k.background,
                  boxShadow: k.boxShadow,
                }}
              />
            )
            const clickable = Boolean(k.selectKind && k.selectValue && onSelectKey)
            return clickable ? (
              <button
                key={k.label}
                type="button"
                onClick={() => onSelectKey?.(k.selectKind!, k.selectValue!)}
                style={{
                  minHeight: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "0 6px",
                  border: 0,
                  borderRadius: 6,
                  background: "transparent",
                  color: "#C9D1E2",
                  fontSize: 16,
                }}
              >
                {swatch}
                <span>{k.label}</span>
              </button>
            ) : (
              <span
                key={k.label}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#C9D1E2",
                  fontSize: 16,
                }}
              >
                {swatch}
                <span>{k.label}</span>
              </span>
            )
          })}

        {model.keys.some((k) => k.selectKind === "series") && (
          <span
            role="group"
            aria-label="Escolher a série exibida"
            style={{
              display: "inline-flex",
              alignItems: "center",
              flexWrap: "nowrap",
              gap: 4,
              color: "#AEB8CE",
              fontSize: 16,
            }}
          >
            <span style={{ marginRight: 4 }}>série:</span>
            {model.keys
              .filter((k) => k.selectKind === "series")
              .map((k) => (
                <button
                  key={k.label}
                  type="button"
                  title={k.title}
                  aria-pressed={Boolean(k.isActive)}
                  disabled={!onSelectKey}
                  onClick={() => onSelectKey?.(k.selectKind!, k.selectValue!)}
                  style={{
                    minHeight: 44,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "0 8px",
                    border: 0,
                    borderRadius: 8,
                    whiteSpace: "nowrap",
                    background: k.isActive ? "rgba(255,255,255,0.12)" : "transparent",
                    boxShadow: k.isActive ? "inset 0 0 0 1px #AEB8CE" : "none",
                    color: k.isActive ? "#E8ECF4" : "#AEB8CE",
                    fontWeight: k.isActive ? 700 : 400,
                    fontSize: 16,
                    cursor: onSelectKey ? "pointer" : "default",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: k.background,
                      opacity: k.isActive ? 1 : 0.55,
                    }}
                  />
                  <span>{k.label}</span>
                </button>
              ))}
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 12,
          fontSize: 16,
          color: "#8F9BBD",
        }}
      >
        <span>{model.hintText}</span>
        {model.sceneNote && <span style={{ color: "#AEB8CE" }}>{model.sceneNote}</span>}
      </div>
    </div>
  )
}

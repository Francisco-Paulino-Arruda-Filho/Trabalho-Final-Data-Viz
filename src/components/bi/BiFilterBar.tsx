import {
  DOMINANT_MIN_PRS,
  STAR_BUCKET_RANGES,
  useFilters,
  type CompareAgents,
  type Filters,
} from "@/context/FilterContext"
import { TOP_LANGUAGES } from "@/data/aggregations"
import { AGENTS, AGENT_COLORS } from "@/lib/colors"
import { fmtDate, fmtInt } from "@/lib/vegaHelpers"

export const STAR_BUCKET_LABELS = [
  "100–199★",
  "200–499★",
  "500–999★",
  "1k–4,9k★",
  "5k–19,9k★",
  "20k+★",
] as const

export interface ActiveFilterChip {
  key: string
  label: string
  color?: string
  muted?: boolean
  title?: string
  onClear: () => void
}

export interface BuildActiveChipsArgs {
  filters: Filters
  compareAgents: CompareAgents
  hasComparison: boolean
  onToggleAgent: (agent: string) => void
  onClearComparisonSlot: (slot: 0 | 1) => void
  onClearRange: () => void
  onClearLanguage: () => void
  onClearStars: () => void
  onClearRepo: () => void
  onClearDominant: () => void
}

const SLOT_LABELS = ["A", "B"] as const

/**
 * Pure helper that builds removable active filter chips for BiFilterBar.
 */
export function buildActiveFilterChips({
  filters,
  compareAgents,
  hasComparison,
  onToggleAgent,
  onClearComparisonSlot,
  onClearRange,
  onClearLanguage,
  onClearStars,
  onClearRepo,
  onClearDominant,
}: BuildActiveChipsArgs): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = []

  compareAgents.forEach((agent, idx) => {
    if (!agent) return
    const slot = idx as 0 | 1
    chips.push({
      key: `compare-${slot}`,
      label: `Comparação ${SLOT_LABELS[slot]}: ${agent}`,
      color: AGENT_COLORS[agent],
      onClear: () => onClearComparisonSlot(slot),
    })
  })

  filters.agents.forEach((agent) => {
    chips.push({
      key: `agent-${agent}`,
      label: agent,
      color: AGENT_COLORS[agent],
      muted: hasComparison,
      title: hasComparison
        ? "Em segundo plano: a comparação tem prioridade. Clique para remover."
        : undefined,
      onClear: () => onToggleAgent(agent),
    })
  })

  if (filters.range) {
    chips.push({
      key: "range",
      label: `${fmtDate(filters.range[0])} a ${fmtDate(filters.range[1])}`,
      onClear: onClearRange,
    })
  }

  if (filters.language) {
    chips.push({
      key: "language",
      label: `Linguagem: ${filters.language}`,
      onClear: onClearLanguage,
    })
  }

  if (filters.starsRange) {
    const [min, max] = filters.starsRange
    const rangeLabel = Number.isFinite(max)
      ? `${fmtInt(min)} a ${fmtInt(max)}★`
      : `≥ ${fmtInt(min)}★`
    chips.push({
      key: "stars",
      label: `Estrelas: ${rangeLabel}`,
      onClear: onClearStars,
    })
  }

  if (filters.repo) {
    chips.push({
      key: "repo",
      label: `Repo: ${filters.repo}`,
      onClear: onClearRepo,
    })
  }

  if (filters.hideDominant) {
    chips.push({
      key: "dominant",
      label: `Sem dominantes (≥ ${fmtInt(DOMINANT_MIN_PRS)} PRs)`,
      onClear: onClearDominant,
    })
  }

  return chips
}

const controlPillStyle = (active: boolean) => ({
  minHeight: "44px",
  padding: "0 14px",
  borderRadius: "999px",
  border: active ? "1.5px solid #F2C14E" : "1px solid rgba(255, 255, 255, 0.18)",
  background: active ? "rgba(242, 193, 78, 0.16)" : "rgba(255, 255, 255, 0.06)",
  color: active ? "#FFFFFF" : "#C9D1E2",
  fontSize: "14px",
  fontWeight: 600,
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  cursor: "pointer",
})

export default function BiFilterBar() {
  const f = useFilters()
  const { filters, focusAgents } = f

  const chips = buildActiveFilterChips({
    filters,
    compareAgents: f.compareAgents,
    hasComparison: f.hasComparison,
    onToggleAgent: f.toggleAgent,
    onClearComparisonSlot: (slot) => {
      const next: CompareAgents = [...f.compareAgents]
      next[slot] = null
      f.setCompareAgents(next)
    },
    onClearRange: () => f.setRange(null),
    onClearLanguage: () => {
      if (filters.language) f.toggleLanguage(filters.language)
    },
    onClearStars: f.clearStarsRange,
    onClearRepo: () => {
      if (filters.repo) f.toggleRepo(filters.repo)
    },
    onClearDominant: () => f.setHideDominant(false),
  })

  const languageOptions =
    filters.language && !TOP_LANGUAGES.includes(filters.language as (typeof TOP_LANGUAGES)[number])
      ? [filters.language, ...TOP_LANGUAGES]
      : [...TOP_LANGUAGES]

  return (
    <div
      role="region"
      aria-label="Barra de filtros do painel coordenado"
      style={{
        position: "sticky",
        top: "var(--top-chrome-height, 166px)",
        zIndex: 20,
        background: "var(--color-ink-strong, #1B2340)",
        color: "#E8ECF4",
        borderRadius: "var(--block-radius, 16px)",
        padding: "12px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        boxShadow: "0 10px 24px rgba(15, 21, 38, 0.28)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
      }}
    >
      {/* Row 1: Agent pills + Dominant toggle */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <span style={{ fontSize: "14px", fontWeight: 600, color: "#AEB8CE", marginRight: "4px" }}>
          Agentes
        </span>
        {AGENTS.map((agent) => {
          const isSelected = focusAgents.includes(agent)
          return (
            <button
              key={agent}
              type="button"
              aria-pressed={isSelected}
              onClick={() => f.toggleAgent(agent)}
              style={controlPillStyle(isSelected)}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "4px",
                  background: AGENT_COLORS[agent],
                  border: agent === "Codex" ? "1px solid #AEB8CE" : undefined,
                  flexShrink: 0,
                }}
              />
              {agent}
            </button>
          )
        })}

        <span style={{ flex: 1 }} />

        <button
          type="button"
          aria-pressed={filters.hideDominant}
          onClick={() => f.setHideDominant(!filters.hideDominant)}
          style={controlPillStyle(filters.hideDominant)}
        >
          Ocultar dominantes (≥ {fmtInt(DOMINANT_MIN_PRS)} PRs)
        </button>
      </div>

      {/* Row 2: Period, Language, Star Bucket, Repo */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ fontSize: "14px", fontWeight: 600, color: "#AEB8CE" }}>Período</span>
          <span
            style={{
              minHeight: "44px",
              padding: "0 12px",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              display: "inline-flex",
              alignItems: "center",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "13px",
              color: filters.range ? "#FFFFFF" : "#AEB8CE",
            }}
          >
            {filters.range
              ? `${fmtDate(filters.range[0])} – ${fmtDate(filters.range[1])}`
              : "Todo o período"}
          </span>
          {filters.range && (
            <button
              type="button"
              onClick={() => f.setRange(null)}
              aria-label="Limpar período selecionado"
              style={controlPillStyle(true)}
            >
              Resetar período
            </button>
          )}
        </div>

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "14px",
            fontWeight: 600,
            color: "#AEB8CE",
          }}
        >
          Linguagem
          <select
            aria-label="Filtrar por linguagem"
            value={filters.language ?? ""}
            onChange={(e) => {
              const next = e.target.value
              if (!next) {
                if (filters.language) f.toggleLanguage(filters.language)
              } else if (next !== filters.language) {
                f.toggleLanguage(next)
              }
            }}
            style={{
              minHeight: "44px",
              padding: "0 12px",
              borderRadius: "10px",
              border: "1px solid rgba(255, 255, 255, 0.18)",
              background: "#232C45",
              color: "#FFFFFF",
              fontSize: "14px",
            }}
          >
            <option value="">Todas</option>
            {languageOptions.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <div
          role="group"
          aria-label="Faixa de estrelas do repositório"
          style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}
        >
          <span style={{ fontSize: "14px", fontWeight: 600, color: "#AEB8CE" }}>Estrelas</span>
          {STAR_BUCKET_RANGES.map((_, idx) => {
            const active = f.starBucket === idx
            return (
              <button
                key={STAR_BUCKET_LABELS[idx]}
                type="button"
                aria-pressed={active}
                onClick={() => f.setStarBucket(active ? null : idx)}
                style={{
                  minHeight: "44px",
                  padding: "0 10px",
                  borderRadius: "10px",
                  border: active ? "1.5px solid #F2C14E" : "1px solid rgba(255, 255, 255, 0.16)",
                  background: active ? "rgba(242, 193, 78, 0.16)" : "rgba(255, 255, 255, 0.05)",
                  color: active ? "#FFFFFF" : "#C9D1E2",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {STAR_BUCKET_LABELS[idx]}
              </button>
            )
          })}
        </div>

        {filters.repo && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "14px", fontWeight: 600, color: "#AEB8CE" }}>Repo</span>
            <button
              type="button"
              onClick={() => f.toggleRepo(filters.repo!)}
              aria-label={`Remover filtro de repositório ${filters.repo}`}
              style={controlPillStyle(true)}
            >
              {filters.repo} ×
            </button>
          </div>
        )}
      </div>

      {/* Row 3: Active filter chips + Clear all */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px",
          minHeight: "44px",
        }}
      >
        <span style={{ fontSize: "14px", fontWeight: 600, color: "#AEB8CE" }}>Filtros ativos</span>

        {chips.length === 0 ? (
          <span style={{ fontSize: "14px", color: "#AEB8CE" }}>
            Nenhum filtro ativo — clique em barras, pontos, legendas ou arraste nos gráficos.
          </span>
        ) : (
          chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              title={chip.title ?? `Remover filtro: ${chip.label}`}
              aria-label={`Remover filtro ${chip.label}`}
              style={{
                minHeight: "44px",
                padding: "0 12px",
                borderRadius: "10px",
                border: "1px solid rgba(242, 193, 78, 0.45)",
                background: "rgba(242, 193, 78, 0.12)",
                color: "#FFFFFF",
                fontFamily: "var(--font-mono, monospace)",
                fontSize: "13px",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                opacity: chip.muted ? 0.55 : 1,
                cursor: "pointer",
              }}
            >
              {chip.color && (
                <span
                  aria-hidden="true"
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    background: chip.color,
                  }}
                />
              )}
              {chip.label}
              <span aria-hidden="true">×</span>
            </button>
          ))
        )}

        <span style={{ flex: 1 }} />

        {f.isFiltered && (
          <button
            type="button"
            onClick={f.reset}
            style={{
              minHeight: "44px",
              padding: "0 18px",
              borderRadius: "999px",
              border: 0,
              background: "#FFFFFF",
              color: "#232C45",
              fontSize: "14px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Limpar tudo
          </button>
        )}
      </div>
    </div>
  )
}

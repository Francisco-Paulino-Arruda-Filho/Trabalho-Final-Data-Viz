import type { ReactNode } from "react"
import { useFilters, type Filters } from "@/context/FilterContext"

export type BiFilterDimension = "agent" | "range" | "language" | "stars" | "repo" | "dominant"

export type BiSliceKind = "curado" | "universo" | "auditoria" | "humanos"

const SLICE_LABELS: Record<BiSliceKind, string> = {
  curado: "recorte: curado ≥100★",
  universo: "recorte: universo (7,69 mi)",
  auditoria: "recorte: auditoria",
  humanos: "recorte: humanos",
}

const DIMENSION_LABELS: Record<BiFilterDimension, string> = {
  agent: "agentes",
  range: "período",
  language: "linguagem",
  stars: "estrelas",
  repo: "repositório",
  dominant: "dominantes",
}

/**
 * Computes explicit "ignora … (sem dado)" badges when active global filters
 * do not apply to a card's dataset.
 */
export function computeIgnoredFilterBadges(
  filters: Filters,
  reactsTo: readonly BiFilterDimension[],
  hasComparison: boolean,
): string[] {
  const badges: string[] = []
  const supported = new Set(reactsTo)

  if ((filters.agents.length > 0 || hasComparison) && !supported.has("agent")) {
    badges.push("ignora agentes (sem dado)")
  }
  if (filters.range !== null && !supported.has("range")) {
    badges.push("ignora período (sem dado)")
  }
  if (filters.language !== null && !supported.has("language")) {
    badges.push("ignora linguagem (sem dado)")
  }
  if (filters.starsRange !== null && !supported.has("stars")) {
    badges.push("ignora estrelas (sem dado)")
  }
  if (filters.repo !== null && !supported.has("repo")) {
    badges.push("ignora repositório (sem dado)")
  }
  if (filters.hideDominant && !supported.has("dominant")) {
    badges.push("ignora dominantes (sem dado)")
  }

  return badges
}

export interface BiCardProps {
  id?: string
  title: string
  question: string
  slice: BiSliceKind
  base: string
  reactsTo: readonly BiFilterDimension[]
  defines?: string
  wide?: boolean
  headerActions?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export default function BiCard({
  id,
  title,
  question,
  slice,
  base,
  reactsTo,
  defines,
  wide = false,
  headerActions,
  footer,
  children,
}: BiCardProps) {
  const { filters, hasComparison } = useFilters()
  const ignoredBadges = computeIgnoredFilterBadges(filters, reactsTo, hasComparison)

  const reactsSummary =
    reactsTo.length > 0
      ? `Reage a: ${reactsTo.map((d) => DIMENSION_LABELS[d]).join(", ")}${defines ? ` · define ${defines}` : ""}`
      : defines
        ? `Define: ${defines}`
        : "Agregado fixo (não reage a filtros)"

  return (
    <section
      id={id}
      tabIndex={-1}
      style={{
        background: "var(--color-navy-bg, #232C45)",
        borderRadius: "var(--block-radius, 16px)",
        padding: "18px 20px",
        color: "var(--color-ink-on-navy-soft, #E8ECF4)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        minWidth: 0,
        gridColumn: wide ? "1 / -1" : undefined,
        border: "1px solid rgba(255, 255, 255, 0.08)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: "8px 12px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          <h3
            style={{
              margin: 0,
              fontFamily: "var(--font-display, 'Space Grotesk', sans-serif)",
              fontSize: "20px",
              fontWeight: 700,
              color: "#FFFFFF",
              lineHeight: 1.25,
            }}
          >
            {title}
          </h3>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 10px",
              borderRadius: "999px",
              background: "rgba(255, 255, 255, 0.1)",
              color: "#C9D1E2",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            {SLICE_LABELS[slice]}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "13px", color: "#AEB8CE" }}>{reactsSummary}</span>
          {headerActions}
        </div>
      </header>

      <p
        style={{
          margin: 0,
          fontSize: "15px",
          lineHeight: 1.45,
          color: "#C9D1E2",
        }}
      >
        {question}
      </p>

      {ignoredBadges.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            alignItems: "center",
          }}
        >
          {ignoredBadges.map((badge) => (
            <span
              key={badge}
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "2px 10px",
                borderRadius: "999px",
                background: "rgba(242, 193, 78, 0.14)",
                border: "1px solid rgba(242, 193, 78, 0.45)",
                color: "#F2C14E",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              {badge}
            </span>
          ))}
        </div>
      )}

      <div style={{ minWidth: 0 }}>{children}</div>

      <footer
        style={{
          marginTop: "4px",
          paddingTop: "8px",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          fontSize: "13px",
          color: "#AEB8CE",
        }}
      >
        <span>{base}</span>
        {footer}
      </footer>
    </section>
  )
}

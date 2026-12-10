import type { CSSProperties, ReactNode } from "react"
import { HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"

export interface LegendKey {
  label: string
  color: string
  outline?: boolean
}

export interface QuestionCardShellProps {
  numberLabel: string
  title: string
  question: string
  sliceLabel: string
  reactsToLabels: string[]
  ignoredMessage?: string
  legendKeys?: LegendKey[]
  note?: string
  testId?: string
  dataAttributes?: Record<string, string>
  children: ReactNode
}

const cardStyle: CSSProperties = {
  background: NAVY_BG,
  borderRadius: 16,
  padding: 18,
  color: "#E8ECF4",
  display: "flex",
  flexDirection: "column",
  gap: 8,
  minWidth: 0,
}

const headerRowStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  flexWrap: "wrap",
  gap: 10,
}

const titleStyle: CSSProperties = {
  margin: 0,
  fontSize: 20,
  fontWeight: 700,
  fontFamily: "var(--font-display, 'Space Grotesk', sans-serif)",
  color: "#FFFFFF",
}

const metaRightStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 8,
  fontSize: 16,
  color: "#AEB8CE",
}

const sliceBadgeStyle: CSSProperties = {
  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
  fontSize: 13,
  padding: "2px 8px",
  borderRadius: 999,
  background: "rgba(255, 255, 255, 0.08)",
  color: "#C9D1E2",
}

const questionStyle: CSSProperties = {
  margin: 0,
  fontSize: 16,
  lineHeight: 1.4,
  color: "#C9D1E2",
}

const warningStyle: CSSProperties = {
  margin: 0,
  minHeight: 20,
  fontSize: 16,
  fontWeight: 600,
  color: HIGHLIGHT_COLOR,
}

const legendRowStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 12,
  fontSize: 16,
  color: "#C9D1E2",
  marginTop: 4,
}

const legendItemStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
}

const noteStyle: CSSProperties = {
  margin: 0,
  fontSize: 16,
  lineHeight: 1.4,
  color: "#AEB8CE",
}

export function QuestionCardShell({
  numberLabel,
  title,
  question,
  sliceLabel,
  reactsToLabels,
  ignoredMessage = "",
  legendKeys = [],
  note = "",
  testId,
  dataAttributes,
  children,
}: QuestionCardShellProps) {
  return (
    <article
      className="bi-question-card"
      style={cardStyle}
      data-testid={testId}
      {...dataAttributes}
    >
      <header style={headerRowStyle}>
        <h3 style={titleStyle}>
          {numberLabel} · {title}
        </h3>
        <div style={metaRightStyle}>
          <span style={sliceBadgeStyle}>recorte: {sliceLabel}</span>
          <span>reage a: {reactsToLabels.join(", ")}</span>
        </div>
      </header>

      <p style={questionStyle}>{question}</p>

      {ignoredMessage ? (
        <p style={warningStyle} role="status">
          {ignoredMessage}
        </p>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
        {children}
      </div>

      {legendKeys.length > 0 ? (
        <div style={legendRowStyle}>
          {legendKeys.map((key) => (
            <span key={key.label} style={legendItemStyle}>
              <span
                style={{
                  width: 18,
                  height: 12,
                  borderRadius: 4,
                  background: key.color,
                  boxShadow: key.outline ? "inset 0 0 0 2px #AEB8CE" : "none",
                  display: "inline-block",
                }}
              />
              {key.label}
            </span>
          ))}
        </div>
      ) : null}

      {note ? <p style={noteStyle}>{note}</p> : null}
    </article>
  )
}

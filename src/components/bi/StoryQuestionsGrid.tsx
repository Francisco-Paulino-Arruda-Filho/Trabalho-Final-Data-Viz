import type { CSSProperties } from "react"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import QuestionA4Card from "./questions/QuestionA4Card"
import QuestionP4Card from "./questions/QuestionP4Card"
import QuestionP8Card from "./questions/QuestionP8Card"
import QuestionP9Card from "./questions/QuestionP9Card"
import QuestionP10P11Card from "./questions/QuestionP10P11Card"

interface Props {
  data: AggregatedData
  raw?: RawDatasets
}

const sectionStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
  marginTop: 20,
}

const kickerStyle: CSSProperties = {
  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
  fontSize: 16,
  fontWeight: 600,
  letterSpacing: "0.04em",
  color: "#36425F",
}

const gridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(440px, 100%), 1fr))",
  gap: 16,
  alignItems: "start",
}

export default function StoryQuestionsGrid({ data, raw }: Props) {
  return (
    <section
      style={sectionStyle}
      aria-label="Análises complementares"
      data-testid="story-questions-grid"
    >
      <div style={kickerStyle}>
        ANÁLISES COMPLEMENTARES · AUDITORIA, VELOCIDADE, REVISÃO, MIGRAÇÃO, RITMO
      </div>
      <div style={gridStyle}>
        <QuestionA4Card data={data} raw={raw} />
        <QuestionP4Card data={data} raw={raw} />
        <QuestionP8Card data={data} raw={raw} />
        <QuestionP9Card data={data} raw={raw} />
        <div className="bi-complementary-wide">
          <QuestionP10P11Card data={data} raw={raw} />
        </div>
      </div>
    </section>
  )
}

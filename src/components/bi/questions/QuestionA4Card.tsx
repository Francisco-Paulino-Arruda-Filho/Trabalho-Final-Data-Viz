import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import { agentFromClick } from "@/lib/vegaHelpers"
import { QuestionCardShell } from "./QuestionCardShell"
import {
  buildA4RatioRows,
  buildA4RatioSpec,
  buildA4TotalRows,
  buildA4TotalsSpec,
  getIgnoredFiltersMessage,
} from "./questionCardHelpers"

interface Props {
  data: AggregatedData
  raw?: RawDatasets
}

const subHeadingStyle = {
  margin: "4px 0 0",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function QuestionA4Card({ data }: Props) {
  const { focusFilters, toggleAgent } = useFilters()

  const ratioRows = useMemo(
    () => buildA4RatioRows(data, focusFilters.range),
    [data, focusFilters.range],
  )
  const totalRows = useMemo(() => buildA4TotalRows(data), [data])

  const ratioSpec = useMemo(() => buildA4RatioSpec(ratioRows), [ratioRows])
  const totalsSpec = useMemo(() => buildA4TotalsSpec(totalRows), [totalRows])

  const ignoredMessage = useMemo(
    () => getIgnoredFiltersMessage(focusFilters, ["agent", "period"]),
    [focusFilters],
  )

  const handleClick = useCallback(
    (datum: unknown, item: unknown) => {
      const agent = agentFromClick(datum, item)
      if (agent) toggleAgent(agent)
    },
    [toggleAgent],
  )

  const handleHover = useCallback((datum: unknown, item: unknown) => {
    setHoveredAgent(agentFromClick(datum, item))
  }, [])

  const signalValues = useMemo(() => ({ focusAgents: focusFilters.agents }), [focusFilters.agents])

  return (
    <QuestionCardShell
      numberLabel="4a"
      title="Claude Code: AIDev × busca no GitHub"
      question="Quanto do Claude Code ficava fora do AIDev original? Auditoria histórica, mar–set/2025."
      sliceLabel="auditoria mar–set/2025"
      reactsToLabels={["agente (série)", "período (mar–set/25)"]}
      ignoredMessage={ignoredMessage}
      note="Janela e fonte diferentes da análise de cobertura do Claude Code: não somar os resultados. Controles ficam abaixo de 0,8 em ago–set/25 (0,78–0,79)."
      testId="question-card-a4"
    >
      <p style={subHeadingStyle}>
        Razão busca ÷ AIDev por mês (log) · faixa amarela = 0,8–1,2 (controles) · ponto claro = base
        &lt; 500 PRs no AIDev (razão instável)
      </p>
      <VegaChart
        spec={ratioSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>
        Total mar–set/25 · ○ = 1× (busca igual ao AIDev), ● = razão observada
      </p>
      <VegaChart
        spec={totalsSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </QuestionCardShell>
  )
}

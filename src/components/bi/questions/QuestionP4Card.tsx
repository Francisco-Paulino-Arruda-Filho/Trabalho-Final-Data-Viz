import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import { agentFromClick } from "@/lib/vegaHelpers"
import { QuestionCardShell } from "./QuestionCardShell"
import {
  buildP4MedianSpec,
  buildP4Rows,
  buildP4Under1hSpec,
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

export default function QuestionP4Card({ data }: Props) {
  const { focusFilters, toggleAgent } = useFilters()

  const rows = useMemo(() => buildP4Rows(data), [data])
  const medianSpec = useMemo(() => buildP4MedianSpec(rows), [rows])
  const under1hSpec = useMemo(() => buildP4Under1hSpec(rows), [rows])

  const ignoredMessage = useMemo(
    () => getIgnoredFiltersMessage(focusFilters, ["agent"]),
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
      numberLabel="P4"
      title="Velocidade: universo × curado"
      question="O curado (≥100★) é mais lento que o universo? ○ universo · ● curado."
      sliceLabel="universo × curado ≥100★"
      reactsToLabels={["agente"]}
      ignoredMessage={ignoredMessage}
      note="A mediana do curado é 5× a 11× maior que no universo em todos os seis agentes (PRs com merge)."
      testId="question-card-p4"
    >
      <p style={subHeadingStyle}>Mediana até o merge (log)</p>
      <VegaChart
        spec={medianSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />

      <p style={subHeadingStyle}>% dos merges em menos de 1 h</p>
      <VegaChart
        spec={under1hSpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </QuestionCardShell>
  )
}

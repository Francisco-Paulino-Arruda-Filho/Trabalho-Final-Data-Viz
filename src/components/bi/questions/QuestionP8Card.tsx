import { useCallback, useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { useFilters } from "@/context/FilterContext"
import { setHoveredAgent } from "@/context/hoverStore"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import { agentFromClick } from "@/lib/vegaHelpers"
import { QuestionCardShell } from "./QuestionCardShell"
import {
  buildP8ReliabilityRows,
  buildP8ReliabilitySpec,
  buildP8StateRows,
  buildP8StatesSpec,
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

export default function QuestionP8Card({ data }: Props) {
  const { focusFilters, toggleAgent } = useFilters()

  const stateRows = useMemo(
    () => buildP8StateRows(data, focusFilters.agents),
    [data, focusFilters.agents],
  )
  const reliabilityRows = useMemo(() => buildP8ReliabilityRows(data), [data])

  const statesSpec = useMemo(() => buildP8StatesSpec(stateRows), [stateRows])
  const reliabilitySpec = useMemo(() => buildP8ReliabilitySpec(reliabilityRows), [reliabilityRows])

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

  const selectionLabel =
    focusFilters.agents.length > 0 ? focusFilters.agents.join(" + ") : "todos os agentes"

  return (
    <QuestionCardShell
      numberLabel="P8"
      title="Estados de revisão e merge"
      question="Quem só comenta e quem aprova? E o merge muda com revisão humana?"
      sliceLabel="curado ≥100★"
      reactsToLabels={["agente"]}
      ignoredMessage={ignoredMessage}
      note="Atenção: associação, não causa. Menos revisões humanas não significa maior confiabilidade da ferramenta (ex.: uso solo vs fluxo com gate de revisão)."
      testId="question-card-p8"
    >
      <p style={subHeadingStyle}>
        Estado das revisões ({selectionLabel}) · APPROVED, COMMENTED, CHANGES_REQUESTED, DISMISSED
      </p>
      <VegaChart spec={statesSpec} />

      <p style={subHeadingStyle}>Merge sem → com revisão humana (% dos PRs)</p>
      <VegaChart
        spec={reliabilitySpec}
        signalValues={signalValues}
        hoverSignal="hoverAgent"
        onClick={handleClick}
        onHover={handleHover}
      />
    </QuestionCardShell>
  )
}

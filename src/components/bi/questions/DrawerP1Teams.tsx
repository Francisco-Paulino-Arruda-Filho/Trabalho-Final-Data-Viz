import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import { formatInt, formatPercent } from "@/components/story-charts/d3Helpers"
import { useFilters } from "@/context/FilterContext"
import type { AggregatedData } from "@/data/aggregations"
import { buildP1BotsSpec, buildP1DistributionSpec, buildP1TeamsSpec } from "./questionCardHelpers"

const subHeadingStyle = {
  margin: "6px 0 2px",
  fontSize: 16,
  fontWeight: 600,
  color: "#E8ECF4",
} as const

export default function DrawerP1Teams({ data }: { data: AggregatedData }) {
  const { focusFilters } = useFilters()

  const distSpec = useMemo(() => buildP1DistributionSpec(data), [data])
  const teamsSpec = useMemo(
    () => buildP1TeamsSpec(data, focusFilters.agents),
    [data, focusFilters.agents],
  )
  const botsSpec = useMemo(() => buildP1BotsSpec(data), [data])

  return (
    <>
      <p style={{ margin: 0, fontSize: 16, color: "#C9D1E2" }}>
        <strong>{formatInt(data.multiAgentTeams.summary.multiPrs)}</strong> de{" "}
        {formatInt(data.multiAgentTeams.summary.totalPrs)} PRs (
        <strong>{formatPercent(data.multiAgentTeams.summary.multiPct, 2)}</strong>) envolvem 2 a 4
        agentes do AIDev.
      </p>

      <p style={subHeadingStyle}>
        PRs por nº de agentes distintos (autor, revisão, comentário, commit)
      </p>
      <VegaChart spec={distSpec} />

      <p style={subHeadingStyle}>
        Equipes mais comuns (cinza = dupla, claro = trio, amarelo = quarteto)
      </p>
      <VegaChart spec={teamsSpec} />

      <p style={subHeadingStyle}>Bots de revisão externos (% do curado)</p>
      <VegaChart spec={botsSpec} />
    </>
  )
}

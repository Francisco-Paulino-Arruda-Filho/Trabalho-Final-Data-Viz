import { useMemo } from "react"
import VegaChart from "@/components/VegaChart"
import type { Repo } from "@/lib/types"
import { AGENTS, AGENT_COLORS, agentColorScale } from "@/lib/colors"
import { agentFromClick, legendValue, mergeRate } from "@/lib/vegaHelpers"
import { matchRepo, useFilters } from "@/context/FilterContext"

const TOP_N = 15

/**
 * Legenda HTML de agente principal: quebra linha dentro do cartão, ao contrário da legenda
 * Vega na base, que começava após os rótulos longos dos repositórios e era cortada (V-14).
 */
export const REPOSITORIES_LEGEND_ITEMS = AGENTS.map((agent) => ({
  agent,
  color: AGENT_COLORS[agent],
}))

/** Pure Vega-Lite spec for the top repositories bars (testable without React). */
export function buildRepositoriesSpec(top: Array<{ repo: string }>, repo: string | null) {
  const opacity = repo
    ? {
        condition: {
          test: `datum.repo === ${JSON.stringify(repo)}`,
          value: 1,
        },
        value: 0.35,
      }
    : { value: 1 }
  return {
    width: "container",
    height: { step: 22 },
    autosize: { type: "fit-x", contains: "padding" }, // (1) conta rótulos e legenda dentro da largura
    padding: { right: 44, left: 5, top: 5, bottom: 5 }, // (2) folga para o rótulo "13,481"
    data: { values: top },
    encoding: {
      y: {
        field: "repo",
        type: "nominal",
        sort: top.map((r) => r.repo),
        title: null,
        axis: { labelLimit: 260 },
      },
      x: {
        field: "n_pr",
        type: "quantitative",
        title: "Pull requests",
        axis: { labels: false, ticks: false, grid: false, domain: false }, // (3) tira 0k/5k/10k
      },
      color: {
        field: "main_agent",
        type: "nominal",
        title: "Agente principal",
        scale: agentColorScale,
        legend: null, // (4) legenda HTML abaixo do gráfico (REPOSITORIES_LEGEND_ITEMS)
      },
      opacity,
    },
    layer: [
      {
        mark: { type: "bar", cursor: "pointer" },
        encoding: {
          tooltip: [
            { field: "repo", title: "Repositório" },
            { field: "n_pr", title: "PRs", format: "," },
            { field: "main_agent", title: "Agente principal" },
            {
              field: "rate",
              title: "Taxa de merge (entre resolvidos)",
              format: ".1%",
            },
            { field: "stars", title: "Estrelas", format: "," },
            { field: "language", title: "Linguagem" },
            {
              field: "pct_human_review",
              title: "Com review humano",
              format: ".0%",
            },
          ],
        },
      },
      {
        mark: { type: "text", align: "left", dx: 4, fontSize: 12 },
        encoding: {
          text: { field: "n_pr", type: "quantitative", format: "," },
          color: { value: "#E8ECF4" },
        },
      },
    ],
  }
}

export default function RepositoriesChart({ data }: { data: Repo[] }) {
  const { focusFilters, toggleRepo, toggleAgent } = useFilters()
  const { agents, language, starsRange, hideDominant, repo } = focusFilters

  const { top, matches } = useMemo(() => {
    const ok = data.filter((r) => matchRepo(r, focusFilters))
    const top = [...ok]
      .sort((a, b) => b.n_pr - a.n_pr)
      .slice(0, TOP_N)
      .map((r) => ({ ...r, rate: mergeRate(r) }))
    return { top, matches: ok.length }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, agents, language, starsRange, hideDominant])

  const spec = useMemo(() => buildRepositoriesSpec(top, repo), [top, repo])

  return (
    <div>
      {top.length === 0 ? (
        <p style={{ padding: "24px 0", textAlign: "center", color: "#AEB8CE" }}>
          Nenhum repositório atende aos filtros atuais.
        </p>
      ) : (
        <VegaChart
          spec={spec}
          onClick={(d, item) => {
            if (legendValue(d, item)) {
              const a = agentFromClick(d, item)
              if (a) toggleAgent(a)
            } else if (d?.repo) toggleRepo(d.repo)
          }}
        />
      )}
      <div
        role="group"
        aria-label="Agente principal"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "4px 12px",
          marginTop: "8px",
          fontSize: "13px",
          color: "#E8ECF4",
        }}
      >
        <span style={{ fontWeight: 700, color: "#FFFFFF" }}>Agente principal</span>
        {REPOSITORIES_LEGEND_ITEMS.map(({ agent, color }) => (
          <button
            key={agent}
            type="button"
            aria-pressed={agents.includes(agent)}
            onClick={() => toggleAgent(agent)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              minHeight: "28px",
              padding: "2px 4px",
              border: 0,
              background: "transparent",
              color: "inherit",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "50%",
                background: color,
                flex: "none",
              }}
            />
            {agent}
          </button>
        ))}
      </div>
      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#AEB8CE" }}>
        Top {Math.min(TOP_N, top.length)} de {matches.toLocaleString("pt-BR")} repositórios que
        atendem aos filtros. Clique numa barra para destacar o repositório nas outras visões.
      </p>
    </div>
  )
}

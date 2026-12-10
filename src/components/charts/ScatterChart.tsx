import { useEffect, useMemo, useRef, useState } from "react"
import VegaChart from "@/components/VegaChart"
import type { Repo } from "@/lib/types"
import { agentColorScale, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import { agentFromClick, legendValue, mergeRate } from "@/lib/vegaHelpers"
import { matchRepo, useFilters } from "@/context/FilterContext"

export interface ScatterPoint {
  repo: string
  stars: number
  n_pr: number
  language: string
  main_agent: string
  resolved: number
  rate: number | null
  pct_human_review: number
}

/** Pure Vega-Lite spec for the stars × merge-rate scatter (testable without React). */
export function buildScatterSpec(
  points: ScatterPoint[],
  selected: ScatterPoint | undefined,
  starsRange: [number, number] | null,
) {
  const x = {
    field: "stars",
    type: "quantitative",
    scale: { type: "log" },
    title: "Estrelas do repositório (escala log)",
    axis: { format: "~s" },
  }
  const y = {
    field: "rate",
    type: "quantitative",
    title: "Taxa de merge (entre PRs resolvidos)",
    scale: { domain: [0, 1] },
    axis: { format: "%" },
  }
  const brush = {
    name: "brush",
    select: { type: "interval", encodings: ["x"] },
  }

  const starBounds =
    starsRange && Number.isFinite(starsRange[0])
      ? [
          {
            a: Math.max(100, starsRange[0]),
            b: Number.isFinite(starsRange[1]) ? starsRange[1] : 500000,
          },
        ]
      : []

  return {
    width: "container",
    height: 360,
    data: { values: points },
    layer: [
      ...(starBounds.length > 0
        ? [
            {
              data: { values: starBounds },
              mark: {
                type: "rect",
                color: HIGHLIGHT_COLOR,
                opacity: 0.14,
                stroke: HIGHLIGHT_COLOR,
                strokeWidth: 1.5,
              },
              encoding: {
                x: { field: "a", type: "quantitative", scale: { type: "log" } },
                x2: { field: "b" },
              },
            },
          ]
        : []),
      {
        params: [brush],
        mark: {
          type: "circle",
          cursor: "pointer",
          stroke: NAVY_BG,
          strokeWidth: 0.8,
        },
        encoding: {
          x,
          y,
          size: {
            field: "n_pr",
            type: "quantitative",
            scale: { type: "sqrt", range: [20, 820] },
            title: "PRs no repositório",
            // 3 referências claras e contornadas: legíveis no navy e sem cortar (V-08).
            legend: {
              values: [100, 1000, 10000],
              labelExpr: "replace(format(datum.value, ','), ',', '.')",
              symbolFillColor: "#C9D1E2",
              symbolStrokeColor: "#E8ECF4",
              symbolStrokeWidth: 1,
              symbolOpacity: 0.55,
            },
          },
          color: {
            field: "main_agent",
            type: "nominal",
            title: "Agente principal",
            scale: agentColorScale,
          },
          opacity: { value: 0.72 },
          tooltip: [
            { field: "repo", title: "Repositório" },
            { field: "main_agent", title: "Agente principal" },
            { field: "stars", title: "Estrelas", format: "," },
            { field: "n_pr", title: "PRs", format: "," },
            { field: "rate", title: "Taxa de merge", format: ".1%" },
            { field: "language", title: "Linguagem" },
            {
              field: "pct_human_review",
              title: "Com review humano",
              format: ".0%",
            },
          ],
        },
      },
      ...(selected
        ? [
            {
              data: { values: [selected] },
              mark: {
                type: "point",
                filled: false,
                size: 420,
                stroke: HIGHLIGHT_COLOR,
                strokeWidth: 2.5,
              },
              encoding: { x, y },
            },
          ]
        : []),
    ],
  }
}

export default function ScatterChart({ data }: { data: Repo[] }) {
  const { focusFilters, toggleRepo, toggleAgent, setStarsRange, resetToken } = useFilters()
  const { agents, language, hideDominant, repo, starsRange } = focusFilters
  const [minResolved, setMinResolved] = useState(10)

  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Stars are excluded from the filter here: the brush defines the star range.
  const points = useMemo(
    () =>
      data
        .filter((r) => matchRepo(r, focusFilters, { ignoreStars: true }))
        .map((r) => ({
          repo: r.repo,
          stars: r.stars,
          n_pr: r.n_pr,
          language: r.language,
          main_agent: r.main_agent,
          resolved: r.n_merged + r.n_closed,
          rate: mergeRate(r),
          pct_human_review: r.pct_human_review,
        }))
        .filter((p) => p.rate !== null && p.resolved >= minResolved),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, agents, language, hideDominant, minResolved],
  )

  const selected = repo ? points.find((p) => p.repo === repo) : undefined

  const spec = useMemo(
    () => buildScatterSpec(points, selected, starsRange),
    [points, selected, starsRange],
  )

  // Debounce: arrastar o brush dispara dezenas de eventos por segundo.
  const onBrush = (value: any) => {
    const ext = value && typeof value === "object" ? (value.stars ?? Object.values(value)[0]) : null
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setStarsRange(
        Array.isArray(ext) && ext.length === 2 ? [Math.round(ext[0]), Math.round(ext[1])] : null,
      )
    }, 180)
  }

  return (
    <div>
      <div className="chart-toolbar">
        <label>
          Mínimo de PRs resolvidos por repositório{" "}
          <select value={minResolved} onChange={(e) => setMinResolved(Number(e.target.value))}>
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={30}>30</option>
          </select>
        </label>
        <span>{points.length.toLocaleString("pt-BR")} repositórios</span>
      </div>
      <VegaChart
        key={resetToken}
        spec={spec}
        renderer="canvas"
        signals={{ brush: onBrush }}
        onClick={(d, item) => {
          if (legendValue(d, item)) {
            const a = agentFromClick(d, item)
            if (a) toggleAgent(a)
          } else if (d?.repo) toggleRepo(d.repo)
        }}
      />
      <p className="note">
        Arraste na horizontal para selecionar uma faixa de estrelas: as barras e a rede passam a
        considerar só esses repositórios. Repositórios com poucos PRs resolvidos são omitidos porque
        a taxa fica instável.
      </p>
    </div>
  )
}

import { AGENT_COLORS, AGENTS, HIGHLIGHT_COLOR, REVIEW_NAVY_COLORS } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { ChartKind } from "@/data/storyScript"
import { formatInt, formatPercent } from "@/components/story-charts/d3Helpers"

export interface CalloutRow {
  label: string
  value: string
  widthPct: number
  color: string
  isHeader: boolean
}

export interface KpiCalloutModel {
  rows: CalloutRow[]
  isLargeBiasBox: boolean
  positionStyle: {
    left?: number | string
    right?: number | string
    top?: number | string
    bottom?: number | string
    width: number | string
    padding?: string
  }
}

export interface KpiCalloutProps {
  chartKind: ChartKind
  calloutId: string | null | undefined
  hasSelectionOverride: boolean
  data: AggregatedData | null
}

/**
 * Builds the floating KPI callout box rows and placement inside the plot container.
 */
export function buildKpiCalloutModel(
  chartKind: ChartKind,
  calloutId: string | null | undefined,
  hasSelectionOverride: boolean,
  data: AggregatedData | null,
): KpiCalloutModel | null {
  if (
    hasSelectionOverride ||
    !calloutId ||
    (chartKind === "migration" && calloutId === "bot") ||
    (chartKind === "repos" && (calloutId === "top10" || calloutId === "pareto")) ||
    (chartKind === "review" && calloutId === "estados")
  )
    return null

  const rows: CalloutRow[] = []

  if (calloutId === "antigo") {
    const cov = data?.raw.claudeFilterCoverage.coverage_venn.find((r) => r.recorte === "Universo")
    const total = cov?.total_claude ?? 1_567_100
    const oldCount = cov?.filtro_antigo ?? 63_690
    const oldPct = cov?.cob_antigo_pct ?? 4.06
    rows.push(
      {
        label: "PRs do Claude Code no universo",
        value: "",
        widthPct: 0,
        color: "transparent",
        isHeader: true,
      },
      {
        label: "todos os sinais",
        value: formatInt(total),
        widthPct: 100,
        color: "#D97757",
        isHeader: false,
      },
      {
        label: "filtro antigo (Co-Authored-By)",
        value: `${formatInt(oldCount)} · ${formatPercent(oldPct, 2)}`,
        widthPct: oldPct,
        color: "#F4B49A",
        isHeader: false,
      },
    )
  } else if (calloutId === "fatia") {
    const share = data?.raw.claudeFilterCoverage.universe_share
    const oldShare = share?.share_antigo_pct ?? 1.03
    const newShare = share?.share_atual_pct ?? 20.39
    rows.push(
      {
        label: "Fatia do Claude Code no universo que cada filtro vê",
        value: "",
        widthPct: 0,
        color: "transparent",
        isHeader: true,
      },
      {
        label: "filtro antigo (de 6,18 mi PRs)",
        value: formatPercent(oldShare, 2),
        widthPct: oldShare,
        color: "#F4B49A",
        isHeader: false,
      },
      {
        label: "filtro ampliado (de 7,69 mi PRs)",
        value: formatPercent(newShare, 2),
        widthPct: newShare,
        color: "#D97757",
        isHeader: false,
      },
    )
  } else if (calloutId === "vies") {
    const oldBias = data?.raw.claudeFilterCoverage.curated_bias.find((b) =>
      b.grupo.toLowerCase().includes("com"),
    )
    const newBias = data?.raw.claudeFilterCoverage.curated_bias.find((b) =>
      b.grupo.toLowerCase().includes("sem"),
    )
    const oldMed = oldBias?.med_merge_h ?? 3.374
    const newMed = newBias?.med_merge_h ?? 0.928
    const oldPrs = oldBias?.prs ?? 8767
    const newPrs = newBias?.prs ?? 163830
    const oldMerge = oldBias?.merge_rate_pct ?? 65.7
    const newMerge = newBias?.merge_rate_pct ?? 72.1
    rows.push(
      {
        label: "Mediana até o merge · curado ≥100★",
        value: "",
        widthPct: 0,
        color: "transparent",
        isHeader: true,
      },
      {
        label: `com o sinal antigo (${formatInt(oldPrs)} PRs; merge ${formatPercent(oldMerge, 1)})`,
        value: "3,37 h",
        widthPct: 100,
        color: "#F4B49A",
        isHeader: false,
      },
      {
        label: `sem o sinal antigo (${formatInt(newPrs)} PRs; merge ${formatPercent(newMerge, 1)})`,
        value: "0,93 h",
        widthPct: (newMed / Math.max(0.01, oldMed)) * 100,
        color: "#D97757",
        isHeader: false,
      },
    )
  } else if (calloutId === "top10") {
    const totalPrs = data?.raw.meta.total_prs ?? 361_296
    const totalRepos = data?.raw.meta.total_repositories ?? 25_402
    const top10Prs =
      data?.topCuratedRepos.slice(0, 10).reduce((sum, r) => sum + r.totalPrs, 0) ?? 43_244
    rows.push(
      {
        label: `Curado: ${formatInt(totalRepos)} repositórios · ${formatInt(totalPrs)} PRs`,
        value: "",
        widthPct: 0,
        color: "transparent",
        isHeader: true,
      },
      {
        label: "10 maiores = % dos repositórios",
        value: formatPercent((10 / totalRepos) * 100, 2),
        widthPct: (10 / totalRepos) * 100,
        color: "#C9D1E2",
        isHeader: false,
      },
      {
        label: `10 maiores = % dos PRs (${formatInt(top10Prs)})`,
        value: formatPercent((top10Prs / totalPrs) * 100, 1),
        widthPct: (top10Prs / totalPrs) * 100,
        color: HIGHLIGHT_COLOR,
        isHeader: false,
      },
    )
  } else if (calloutId === "bot") {
    const order = ["Codex", "Claude Code", "Cursor", "Copilot", "Jules", "Devin"]
    rows.push({
      label: "% dos PRs (universo) abertos por contas humanas",
      value: "",
      widthPct: 0,
      color: "transparent",
      isHeader: true,
    })
    for (const agent of order) {
      const b = data?.migration.botAudit[agent]
      const pct = b?.pctHumanPrs ?? 0
      const users = b?.humanUsers ?? 0
      rows.push({
        label: `${agent} · ${formatInt(users)} devs`,
        value: formatPercent(pct, pct < 1 ? 2 : 1),
        widthPct: pct,
        color: AGENT_COLORS[agent] ?? "#C9D1E2",
        isHeader: false,
      })
    }
  } else if (calloutId === "estados") {
    const sumUserType = (userType: "User" | "Bot") =>
      [0, 1, 2, 3].map((idx) =>
        AGENTS.reduce((acc, a) => acc + (data?.reviewStates[`${a}|${userType}`]?.[idx] ?? 0), 0),
      )
    const u = sumUserType("User")
    const b = sumUserType("Bot")
    const tu = Math.max(
      1,
      u.reduce((s, x) => s + x, 0),
    )
    const tb = Math.max(
      1,
      b.reduce((s, x) => s + x, 0),
    )
    rows.push(
      {
        label: `Estado das revisões · curado (${formatInt(tu + tb)})`,
        value: "",
        widthPct: 0,
        color: "transparent",
        isHeader: true,
      },
      {
        label: "bots: só comentam",
        value: formatPercent((b[1] / tb) * 100, 1),
        widthPct: (b[1] / tb) * 100,
        color: REVIEW_NAVY_COLORS[1],
        isHeader: false,
      },
      {
        label: "bots: aprovam",
        value: formatPercent((b[0] / tb) * 100, 1),
        widthPct: (b[0] / tb) * 100,
        color: REVIEW_NAVY_COLORS[1],
        isHeader: false,
      },
      {
        label: "humanos: comentam",
        value: formatPercent((u[1] / tu) * 100, 1),
        widthPct: (u[1] / tu) * 100,
        color: REVIEW_NAVY_COLORS[2],
        isHeader: false,
      },
      {
        label: "humanos: aprovam",
        value: formatPercent((u[0] / tu) * 100, 1),
        widthPct: (u[0] / tu) * 100,
        color: REVIEW_NAVY_COLORS[2],
        isHeader: false,
      },
      {
        label: "humanos: pedem mudanças",
        value: formatPercent((u[2] / tu) * 100, 1),
        widthPct: (u[2] / tu) * 100,
        color: REVIEW_NAVY_COLORS[2],
        isHeader: false,
      },
    )
  } else if (calloutId === "pareto") {
    const ck = data?.paretoCheckpoints.Todos
    const top1 = ck?.top1Pct ?? 35.92
    const top10 = ck?.top10Pct ?? 72.28
    const top20 = ck?.top20Pct ?? 82.66
    rows.push(
      {
        label: "Universo (957 mil repos): % dos PRs nos maiores",
        value: "",
        widthPct: 0,
        color: "transparent",
        isHeader: true,
      },
      {
        label: "1% dos repositórios",
        value: formatPercent(top1, 1),
        widthPct: top1,
        color: HIGHLIGHT_COLOR,
        isHeader: false,
      },
      {
        label: "10% dos repositórios",
        value: formatPercent(top10, 1),
        widthPct: top10,
        color: "#C9D1E2",
        isHeader: false,
      },
      {
        label: "20% dos repositórios",
        value: formatPercent(top20, 1),
        widthPct: top20,
        color: "#C9D1E2",
        isHeader: false,
      },
    )
  }

  if (rows.length === 0) return null

  const isLargeBiasBox = calloutId === "vies"
  const positionStyle =
    chartKind === "repos"
      ? { right: 12, bottom: 44, width: "min(440px, 56%)" }
      : chartKind === "migration"
        ? { right: 0, bottom: 0, width: "min(400px, 54%)" }
        : chartKind === "review"
          ? { right: 0, top: 0, width: "min(420px, 56%)" }
          : isLargeBiasBox
            ? {
                left: 12,
                top: 20,
                width: "min(700px, calc(100% - 24px))",
                padding: "14px 20px",
              }
            : {
                left: 12,
                top: 16,
                width: "min(440px, calc(100% - 24px))",
              }

  return { rows, isLargeBiasBox, positionStyle }
}

/**
 * Floating KPI callout overlay rendered inside the chart plot container.
 */
export function KpiCallout({ chartKind, calloutId, hasSelectionOverride, data }: KpiCalloutProps) {
  const model = buildKpiCalloutModel(chartKind, calloutId, hasSelectionOverride, data)
  if (!model) return null

  return (
    <div
      className="story-enter"
      style={{
        position: "absolute",
        boxSizing: "border-box",
        padding: model.positionStyle.padding ?? "12px 16px",
        left: model.positionStyle.left,
        right: model.positionStyle.right,
        top: model.positionStyle.top,
        bottom: model.positionStyle.bottom,
        width: model.positionStyle.width,
        maxWidth: "calc(100% - 16px)",
        borderRadius: 16,
        background: "#11182B",
        boxShadow: `0 0 0 2px ${HIGHLIGHT_COLOR}`,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {model.rows.map((row) => (
        <div key={row.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 10,
              fontSize:
                model.isLargeBiasBox && row.isHeader
                  ? "clamp(15px, 1.25vw, 18px)"
                  : "clamp(13px, 1.1vw, 16px)",
              color: "#E8ECF4",
            }}
          >
            <span>{row.label}</span>
            <b
              style={{
                whiteSpace: "nowrap",
                fontSize: model.isLargeBiasBox && !row.isHeader ? 24 : 16,
                color: model.isLargeBiasBox && !row.isHeader ? HIGHLIGHT_COLOR : "#E8ECF4",
              }}
            >
              {row.value}
            </b>
          </div>
          {!row.isHeader && (
            <div
              style={{
                height: model.isLargeBiasBox ? 14 : 8,
                borderRadius: 4,
                background: "#36425F",
              }}
            >
              <div
                className="story-bar-transition"
                style={{
                  height: "100%",
                  width: `${Math.max(0, Math.min(100, row.widthPct))}%`,
                  borderRadius: 4,
                  background: row.color,
                }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

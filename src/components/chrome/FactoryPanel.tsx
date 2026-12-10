import type { CSSProperties } from "react"
import { AGENTS, AGENT_COLORS, HIGHLIGHT_COLOR } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import type { ChartKind, InsightDefinition, SceneDefinition } from "@/data/storyScript"
import { formatDecimal, formatPercent } from "@/components/story-charts/d3Helpers"
import { HumanWorkerAvatar, RobotAvatar } from "@/components/story-charts/RobotAvatar"

export interface FactoryPanelProps {
  scene: SceneDefinition | null
  insight: InsightDefinition | null
  insightIndex: number
  isPlaying: boolean
  data: AggregatedData | null
  biSelectedAgents?: string[]
}

export interface FactoryBotState {
  agent: string
  color: string
  transform: string
  opacity: number
  delay: string
  glow: boolean
}

export interface FactoryHumanState {
  transform: string
  opacity: number
}

export interface FactoryCrateState {
  opacity: number
  duration: string
  delay: string
  background: string
  border: string
  tapeColor: string
  ghost: boolean
}

export interface FactoryLampState {
  x: number
  y: number
  color: string
  opacity: number
}

export interface FactoryBinState {
  label: string
  heightPx: number
  pctText: string
  background: string
  boxShadow: string
}

export interface FactoryStackState {
  fullName: string
  x: number
  heightPx: number
  background: string
  opacity: number
  transform: string
  boxShadow: string
}

export interface FactoryLayerOpacities {
  detector: number
  lampBoard: number
  bins: number
  mergePress: number
  inspector: number
  repoStacks: number
  controlPanel: number
  externalLens: number
  starsWall: number
  migrationArrow: number
}

export interface FactoryPanelState {
  chartKind: ChartKind | "cover"
  layers: FactoryLayerOpacities
  bots: FactoryBotState[]
  humans: FactoryHumanState[]
  workersVisible: boolean
  crates: FactoryCrateState[]
  treadDuration: string
  detectorColor: string
  lamps: FactoryLampState[]
  agentLamps: Array<{ agent: string; color: string; opacity: number; x: number }>
  bins: FactoryBinState[]
  clockHandTransform: string
  stampDuration: string
  inspectorOpacity: number
  inspectorTransform: string
  inspectorMagnifierOpacity: number
  stacks: FactoryStackState[]
  stampVisible: boolean
  stampText: string
  caption: string
}

const MUTED_SLATE = "#7C87A3"

function computeVolumeSpeed(
  chartKind: ChartKind | "cover",
  period: [string, string] | null | undefined,
  data: AggregatedData | null,
): number {
  if (chartKind === "columns" && data) {
    const [startM, endM] = period ?? ["2024-12", "2026-03"]
    const indices = data.months
      .map((m, idx) => (m >= startM && m <= endM ? idx : -1))
      .filter((i) => i >= 0)
    const maxTotal =
      indices.length > 0
        ? Math.max(
            ...indices.map((k) =>
              AGENTS.reduce((sum, a) => sum + (data.monthlyUniverse[a]?.[k] ?? 0), 0),
            ),
          )
        : 1000
    return Math.max(0.1, Math.min(1, (Math.log10(Math.max(1, maxTotal)) - 2.5) / 3.8))
  }
  if (
    chartKind === "signals" ||
    chartKind === "calendar" ||
    chartKind === "outcome" ||
    chartKind === "time" ||
    chartKind === "review" ||
    chartKind === "gap" ||
    chartKind === "migration" ||
    chartKind === "wall"
  ) {
    return 0.6
  }
  return 0.5
}

/**
 * Computes the complete reactive state of all 11 FactoryPanel illustration layers.
 */
export function computeFactoryPanelState({
  scene,
  insight,
  insightIndex,
  data,
  biSelectedAgents,
}: Omit<FactoryPanelProps, "isPlaying">): FactoryPanelState {
  const chartKind: ChartKind | "cover" = scene ? scene.chartKind : "cover"
  const filters = insight?.filters ?? { agents: [], slice: "curated" as const }
  const focusedAgents =
    chartKind === "bi"
      ? biSelectedAgents && biSelectedAgents.length > 0
        ? biSelectedAgents
        : [...AGENTS]
      : (filters.agents ?? [])

  const baseY = 228
  const place = (x: number, y: number) => `translate(${x - 40}px,${y - 120}px)`

  let presentAgents: readonly string[] = AGENTS
  if (chartKind === "columns" && data) {
    const [startM, endM] = filters.period ?? ["2024-12", "2026-03"]
    presentAgents = AGENTS.filter(
      (agent) =>
        data.months.some(
          (m, idx) => m >= startM && m <= endM && (data.monthlyUniverse[agent]?.[idx] ?? 0) > 0,
        ) &&
        (filters.agents.length === 0 || filters.agents.includes(agent) || insightIndex === 0),
    )
  }

  const spreadLayout = chartKind === "columns" || chartKind === "cover"
  const bots: FactoryBotState[] = AGENTS.map((agent, i) => {
    const isLit = focusedAgents.includes(agent)
    const isVisible = presentAgents.includes(agent)
    const x = spreadLayout ? 70 + i * 128 : 50 + i * 62
    const focusedSubset = focusedAgents.length > 0 && focusedAgents.length < AGENTS.length
    const y = isLit && focusedSubset ? baseY - 12 : baseY
    const botOnlyInMigration = chartKind === "migration" && (agent === "Devin" || agent === "Jules")
    const scale = isLit && focusedSubset ? "scale(1.1)" : "scale(1)"
    const opacity = botOnlyInMigration ? 0.15 : isVisible ? (focusedSubset && !isLit ? 0.3 : 1) : 0

    return {
      agent,
      color: AGENT_COLORS[agent],
      transform: `${place(x, isVisible ? y : baseY - 140)} ${scale}`,
      opacity,
      delay: `${(-i * 0.37).toFixed(2)}s`,
      glow: isLit && focusedSubset,
    }
  })

  const workersVisible =
    (chartKind === "columns" && insightIndex === 1) ||
    chartKind === "cover" ||
    chartKind === "migration"
  const workerXs = chartKind === "migration" && insightIndex >= 1 ? [90, 150] : [180, 330]
  const humans: FactoryHumanState[] = workerXs.map((x) => ({
    transform: place(x, workersVisible ? baseY : baseY - 140),
    opacity: workersVisible ? 1 : 0,
  }))

  const vol = computeVolumeSpeed(chartKind, filters.period, data)
  const crateCount = Math.round(2 + vol * 6)
  const crateDuration = 9 - vol * 6.5
  const seenCrates = chartKind === "signals" ? (filters.signals?.includes("ganho") ? 8 : 0) : 8
  const gapColor =
    chartKind === "gap"
      ? (AGENT_COLORS[focusedAgents[0] || "Claude Code"] ?? AGENT_COLORS["Claude Code"])
      : null

  const crates: FactoryCrateState[] = Array.from({ length: 8 }, (_, i) => {
    const ghost = chartKind === "signals" && i >= seenCrates && i !== 0
    return {
      opacity: i < crateCount ? 1 : 0,
      duration: `${crateDuration.toFixed(2)}s`,
      delay: `${(-(i * crateDuration) / 8).toFixed(2)}s`,
      background:
        gapColor ?? (chartKind === "signals" ? (ghost ? "transparent" : "#D97757") : "#C9A57B"),
      border: ghost ? "2px dashed #AEB8CE" : "0px solid transparent",
      tapeColor: ghost
        ? "transparent"
        : chartKind === "signals" || gapColor
          ? "rgba(35,44,69,0.45)"
          : "#A9845A",
      ghost,
    }
  })

  // Layer 3: lamp board (last 12 weeks = 84 days of calendarByAgent)
  const calAgents =
    chartKind === "calendar" && filters.agents.length > 0 ? filters.agents : [...AGENTS]
  const calLen = data?.calendarByAgent[AGENTS[0]]?.length ?? 463
  const calStart = Math.max(0, calLen - 84)
  const lampValues: number[] = []
  for (let i = calStart; i < calStart + 84; i++) {
    const sum = data
      ? calAgents.reduce((acc, a) => acc + (data.calendarByAgent[a]?.[i] ?? 0), 0)
      : 0
    lampValues.push(sum)
  }
  const lampMax = Math.max(1, ...lampValues)
  const lampColor = calAgents.length === 1 ? AGENT_COLORS[calAgents[0]] : "#C9D1E2"
  const lamps: FactoryLampState[] = lampValues.map((val, k) => ({
    x: 470 + Math.floor(k / 7) * 24,
    y: 40 + (k % 7) * 17,
    color: lampColor,
    opacity: val > 0 ? Number((0.2 + (0.8 * val) / lampMax).toFixed(2)) : 0.08,
  }))

  // Layer 4: outcome bins
  const outcomeAgent =
    chartKind === "outcome" && filters.agents.length > 0 ? filters.agents[0] : null
  const binCounts: [number, number, number] = data
    ? outcomeAgent && data.outcomes[outcomeAgent]
      ? [
          data.outcomes[outcomeAgent].merged,
          data.outcomes[outcomeAgent].closed,
          data.outcomes[outcomeAgent].open,
        ]
      : [
          AGENTS.reduce((s, a) => s + (data.outcomes[a]?.merged ?? 0), 0),
          AGENTS.reduce((s, a) => s + (data.outcomes[a]?.closed ?? 0), 0),
          AGENTS.reduce((s, a) => s + (data.outcomes[a]?.open ?? 0), 0),
        ]
    : [240000, 90000, 31000]
  const binTotal = Math.max(1, binCounts[0] + binCounts[1] + binCounts[2])
  const binNames = ["aceito", "descartado", "na fila"] as const
  const bins: FactoryBinState[] = binNames.map((label, j) => ({
    label,
    heightPx: Math.round((binCounts[j] / binTotal) * 96),
    pctText: formatPercent((binCounts[j] / binTotal) * 100, 0),
    background:
      j === 0
        ? outcomeAgent
          ? AGENT_COLORS[outcomeAgent]
          : "#C9D1E2"
        : j === 1
          ? MUTED_SLATE
          : "transparent",
    boxShadow: j === 2 ? "inset 0 0 0 2px #AEB8CE" : "none",
  }))

  // Layer 5: merge clock + press
  const timeAgent = chartKind === "time" && filters.agents.length > 0 ? filters.agents[0] : null
  const medianHours =
    timeAgent && data?.mergeTimesSummary[timeAgent]
      ? data.mergeTimesSummary[timeAgent].median
      : 0.982
  const logLow = Math.log10(0.0025)
  const logHigh = Math.log10(48)
  const clampedNorm = Math.max(
    0,
    Math.min(1, (Math.log10(Math.max(0.0025, medianHours)) - logLow) / (logHigh - logLow)),
  )
  const handAngle = Math.round(clampedNorm * 330)
  const stampDuration = `${(0.6 + clampedNorm * 3.4).toFixed(2)}s`

  // Layer 6: review inspector
  const reviewAgent = chartKind === "review" && filters.agents.length > 0 ? filters.agents[0] : null
  let pctHuman = 28.5
  if (data) {
    if (reviewAgent && data.reviewReliability[reviewAgent]) {
      pctHuman = data.reviewReliability[reviewAgent].pctWithHumanReview
    } else {
      const totalRev = AGENTS.reduce((acc, a) => {
        const r = data.reviewTypes[a]
        return acc + (r ? r.none + r.botOnly + r.human + r.humanChanges : 0)
      }, 0)
      const humanRev = AGENTS.reduce((acc, a) => {
        const r = data.reviewTypes[a]
        return acc + (r ? r.human + r.humanChanges : 0)
      }, 0)
      pctHuman = totalRev > 0 ? (humanRev / totalRev) * 100 : 28.5
    }
  }
  const inspectorOpacity =
    chartKind !== "review"
      ? 0
      : reviewAgent
        ? Number(((pctHuman / 100) * 1.6 + 0.1).toFixed(2))
        : 0.55
  const inspectorTransform = reviewAgent && pctHuman < 20 ? "translateY(30px)" : "none"
  const inspectorMagnifierOpacity = reviewAgent && pctHuman < 20 ? 0.3 : 1

  // Layer 7: top 6 repo stacks
  const excludedRepos = filters.excludeRepos ?? []
  const isPareto = insight?.calloutId === "pareto"
  const highlightList = Array.isArray(insight?.highlight) ? insight.highlight : []
  const stacks: FactoryStackState[] = (data?.topCuratedRepos.slice(0, 6) ?? []).map((repo, i) => {
    const isExcluded = excludedRepos.includes(repo.fullName)
    const isHighlighted = highlightList.includes(repo.fullName)
    const isDimmed = highlightList.length > 0 && !isHighlighted
    const heightPx = isPareto ? (i === 0 ? 150 : 12) : Math.round((repo.totalPrs / 13461) * 150)
    const baseColor = isPareto
      ? i === 0
        ? HIGHLIGHT_COLOR
        : MUTED_SLATE
      : (AGENT_COLORS[repo.dominantAgent] ?? "#C9D1E2")
    return {
      fullName: repo.fullName,
      x: 440 + i * 58,
      heightPx,
      background: `repeating-linear-gradient(0deg,rgba(35,44,69,0.35) 0 3px,transparent 3px 16px), ${baseColor}`,
      opacity: isExcluded ? 0 : isDimmed ? 0.3 : 1,
      transform: isExcluded ? "translateY(-120px)" : "none",
      boxShadow: isHighlighted ? `inset 0 0 0 3px ${HIGHLIGHT_COLOR}` : "none",
    }
  })

  // Layer 8: BI control panel agent lamps
  const agentLamps = AGENTS.map((agent, i) => ({
    agent,
    color: AGENT_COLORS[agent],
    opacity: focusedAgents.includes(agent) ? 1 : 0.2,
    x: 470 + i * 50,
  }))

  // Generic reactive caption when insight.panelCaption is empty
  let caption = ""
  if (chartKind === "columns") {
    caption =
      insightIndex === 1
        ? "operários + Devin: a fábrica ainda é artesanal"
        : insightIndex === 0
          ? "a esteira acelera com o volume do mês"
          : "robô aceso = agente em foco"
  } else if (chartKind === "signals") {
    caption = filters.signals?.includes("ganho")
      ? "detector novo: vê ~99 de cada 100 caixas"
      : "detector antigo: vê só 4 de cada 100 caixas"
  } else if (chartKind === "calendar") {
    caption = `painel de lâmpadas: últimas 12 semanas de ${filters.agents[0] ?? "todos"}`
  } else if (chartKind === "outcome") {
    caption = `${outcomeAgent ?? "todos"}: ${bins[0].pctText} aceito · ${bins[1].pctText} descartado · ${bins[2].pctText} na fila`
  } else if (chartKind === "time") {
    const medText =
      medianHours < 1 ? `${Math.round(medianHours * 60)} min` : `${formatDecimal(medianHours, 1)} h`
    caption = `relógio (log): mediana ${timeAgent ?? "Claude Code"} = ${medText}`
  } else if (chartKind === "review") {
    caption = `posto do inspetor: ${reviewAgent ?? "média"} com revisão humana em ${formatPercent(pctHuman, 0)}`
  } else if (chartKind === "repos") {
    caption =
      excludedRepos.length > 0 ? "guindaste tira o mochi da pilha" : "as 6 maiores pilhas de PRs"
  } else if (chartKind === "bi") {
    caption = `painel de controle: ${focusedAgents.length} de 6 agentes ligados`
  } else if (chartKind === "gap") {
    caption = "lupa externa: busca no GitHub × AIDev"
  } else if (chartKind === "migration") {
    caption = "operários (devs humanos) trocando de robô"
  } else if (chartKind === "wall") {
    caption = "o muro das estrelas"
  } else {
    caption = "6 robôs na esteira: da abertura ao merge"
  }

  if (insight?.panelCaption) {
    caption = insight.panelCaption
  }

  const layers: FactoryLayerOpacities = {
    detector: chartKind === "signals" ? 1 : 0,
    lampBoard: chartKind === "calendar" ? 1 : 0,
    bins: chartKind === "outcome" ? 1 : 0,
    mergePress: chartKind === "time" ? 1 : 0,
    inspector: chartKind === "review" ? 1 : 0,
    repoStacks: chartKind === "repos" ? 1 : 0,
    controlPanel: chartKind === "bi" ? 1 : 0,
    externalLens: chartKind === "gap" ? 1 : 0,
    starsWall: chartKind === "wall" ? 1 : 0,
    migrationArrow: chartKind === "migration" ? 1 : 0,
  }

  return {
    chartKind,
    layers,
    bots,
    humans,
    workersVisible,
    crates,
    treadDuration: `${(crateDuration / 9).toFixed(2)}s`,
    detectorColor:
      chartKind === "signals" && filters.signals?.includes("ganho") ? HIGHLIGHT_COLOR : "#58678A",
    lamps,
    agentLamps,
    bins,
    clockHandTransform: `rotate(${handAngle}deg)`,
    stampDuration,
    inspectorOpacity,
    inspectorTransform,
    inspectorMagnifierOpacity,
    stacks,
    stampVisible: chartKind === "review" && Boolean(insight?.showStamp),
    stampText: `${formatPercent(pctHuman, 0)} revisado`,
    caption,
  }
}

/**
 * 11-layer reactive SVG factory panel mounted inside the fixed 166px header.
 */
export function FactoryPanel({
  scene,
  insight,
  insightIndex,
  isPlaying,
  data,
  biSelectedAgents,
}: FactoryPanelProps) {
  const state = computeFactoryPanelState({
    scene,
    insight,
    insightIndex,
    data,
    biSelectedAgents,
  })
  const pausedClass = isPlaying ? "" : " factory-paused"

  const stageStyle: CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: 800,
    height: 300,
    transform: "scale(0.5)",
    transformOrigin: "0 0",
  }

  const fullSvgStyle: CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
  }

  return (
    <div
      style={{
        width: 400,
        height: 150,
        flex: "none",
        position: "relative",
        overflow: "hidden",
        borderRadius: 16,
        background: "#1A2238",
      }}
    >
      <div aria-hidden="true" style={stageStyle}>
        {/* Layer 1: factory room walls, windows, and floor */}
        <svg viewBox="0 0 800 300" width={800} height={300} style={fullSvgStyle}>
          <rect width="800" height="300" fill="#1A2238" />
          <rect y="10" width="800" height="10" fill="#2B3654" />
          <rect x="30" y="38" width="110" height="64" rx="10" fill="#2B3654" />
          <rect x="38" y="46" width="94" height="48" rx="6" fill="#3D4C73" />
          <rect x="83" y="46" width="4" height="48" fill="#2B3654" />
          <rect x="170" y="38" width="110" height="64" rx="10" fill="#2B3654" />
          <rect x="178" y="46" width="94" height="48" rx="6" fill="#3D4C73" />
          <rect x="223" y="46" width="4" height="48" fill="#2B3654" />
          <rect x="310" y="38" width="110" height="64" rx="10" fill="#2B3654" />
          <rect x="318" y="46" width="94" height="48" rx="6" fill="#3D4C73" />
          <rect x="363" y="46" width="4" height="48" fill="#2B3654" />
          <rect y="254" width="800" height="46" fill="#2B3654" />
        </svg>

        {/* Layer 2: detector */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.detector }}
        >
          <rect x="520" y="70" width="16" height="160" fill="#58678A" />
          <rect x="640" y="70" width="16" height="160" fill="#58678A" />
          <rect x="510" y="56" width="156" height="22" rx="8" fill="#58678A" />
          <circle
            cx="588"
            cy="44"
            r="12"
            className="story-transition"
            style={{ fill: state.detectorColor }}
          />
          <rect
            x="536"
            y="78"
            width="104"
            height="150"
            className={`factory-scan${pausedClass}`}
            style={{ fill: state.detectorColor }}
          />
        </svg>

        {/* Layer 3: calendar lamp board */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.lampBoard }}
        >
          <rect x="456" y="28" width="300" height="140" rx="12" fill="#11182B" />
        </svg>
        <div
          className="story-transition"
          style={{ position: "absolute", inset: 0, opacity: state.layers.lampBoard }}
        >
          {state.lamps.map((lamp, idx) => (
            <div
              key={idx}
              className="story-lamp"
              style={{
                position: "absolute",
                left: lamp.x,
                top: lamp.y,
                width: 18,
                height: 12,
                borderRadius: 4,
                backgroundColor: lamp.color,
                opacity: lamp.opacity,
              }}
            />
          ))}
        </div>

        {/* Layer 4: accepted / discarded / queued bins */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.bins }}
        >
          <path
            d="M548,56l10,10 18,-20"
            fill="none"
            stroke="#E8ECF4"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M640,46l20,20M660,46l-20,20"
            fill="none"
            stroke="#E8ECF4"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="740" cy="56" r="13" fill="none" stroke="#E8ECF4" strokeWidth="5" />
          <path
            d="M740,49v8l5,4"
            fill="none"
            stroke="#E8ECF4"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
        <div
          className="story-transition"
          style={{
            position: "absolute",
            left: 520,
            top: 80,
            width: 270,
            height: 110,
            display: "flex",
            gap: 14,
            alignItems: "flex-end",
            opacity: state.layers.bins,
          }}
        >
          {state.bins.map((bin) => (
            <div
              key={bin.label}
              style={{
                width: 80,
                height: 100,
                border: "4px solid #58678A",
                borderTop: 0,
                borderRadius: "0 0 10px 10px",
                display: "flex",
                alignItems: "flex-end",
                boxSizing: "border-box",
                padding: 3,
              }}
            >
              <div
                className="story-bar-transition"
                style={{
                  width: "100%",
                  height: bin.heightPx,
                  borderRadius: 4,
                  background: bin.background,
                  boxShadow: bin.boxShadow,
                }}
              />
            </div>
          ))}
        </div>

        {/* Layer 5: clock + merge press */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.mergePress }}
        >
          <circle cx="680" cy="110" r="66" fill="#FBF7EE" stroke="#58678A" strokeWidth="10" />
          <path
            d="M680,52V64M680,156V168M622,110H634M726,110H738"
            stroke="#232C45"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <g
            className="story-clock-hand"
            style={{ transformOrigin: "680px 110px", transform: state.clockHandTransform }}
          >
            <path d="M680,110V58" stroke="#232C45" strokeWidth="7" strokeLinecap="round" />
          </g>
          <circle cx="680" cy="110" r="7" fill="#232C45" />
          <rect x="470" y="86" width="130" height="16" rx="8" fill="#58678A" />
          <rect x="476" y="86" width="12" height="142" fill="#3D4C73" />
          <rect x="582" y="86" width="12" height="142" fill="#3D4C73" />
          <g
            className={`factory-stamp${pausedClass}`}
            style={{ animationDuration: state.stampDuration }}
          >
            <rect x="525" y="102" width="20" height="30" fill="#AEB8CE" />
            <rect x="503" y="132" width="64" height="18" rx="7" fill="#E8ECF4" />
          </g>
        </svg>

        {/* Layer 6: inspector post */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.inspector }}
        >
          <rect x="540" y="40" width="200" height="190" rx="12" fill="#2B3654" />
          <rect x="556" y="56" width="168" height="96" rx="8" fill="#3D4C73" />
          <rect x="530" y="150" width="220" height="16" rx="6" fill="#58678A" />
        </svg>
        <div
          className="story-transition"
          style={{
            position: "absolute",
            left: 600,
            top: 40,
            width: 80,
            height: 112,
            opacity: state.inspectorOpacity,
            transform: state.inspectorTransform,
          }}
        >
          <HumanWorkerAvatar variant="inspector" bob={isPlaying} />
        </div>
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.inspector }}
        >
          <g className="story-transition" style={{ opacity: state.inspectorMagnifierOpacity }}>
            <circle cx="700" cy="100" r="24" fill="none" stroke="#E8ECF4" strokeWidth="7" />
            <path d="M717,117L736,136" stroke="#E8ECF4" strokeWidth="9" strokeLinecap="round" />
          </g>
        </svg>

        {/* Layer 7: repository stacks */}
        <div
          className="story-transition"
          style={{ position: "absolute", inset: 0, opacity: state.layers.repoStacks }}
        >
          {state.stacks.map((stack) => (
            <div
              key={stack.fullName}
              className="story-bar-transition"
              style={{
                position: "absolute",
                left: stack.x,
                bottom: 72,
                width: 46,
                height: stack.heightPx,
                borderRadius: 4,
                background: stack.background,
                opacity: stack.opacity,
                transform: stack.transform,
                boxShadow: stack.boxShadow,
              }}
            />
          ))}
        </div>

        {/* Layer 8: BI control panel */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.controlPanel }}
        >
          <rect x="450" y="70" width="320" height="100" rx="16" fill="#2B3654" />
        </svg>
        <div
          className="story-transition"
          style={{ position: "absolute", inset: 0, opacity: state.layers.controlPanel }}
        >
          {state.agentLamps.map((lamp) => (
            <div
              key={lamp.agent}
              className="story-lamp"
              style={{
                position: "absolute",
                left: lamp.x,
                top: 100,
                width: 36,
                height: 36,
                borderRadius: "50%",
                backgroundColor: lamp.color,
                opacity: lamp.opacity,
              }}
            />
          ))}
        </div>

        {/* Layer 9: external magnifying glass (pista) */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.externalLens }}
        >
          <circle
            cx="640"
            cy="150"
            r="74"
            fill="rgba(242,193,78,0.12)"
            stroke="#F2C14E"
            strokeWidth="12"
          />
          <path d="M694,204L752,262" stroke="#F2C14E" strokeWidth="18" strokeLinecap="round" />
          <rect x="590" y="120" width="44" height="30" rx="5" fill="#D97757" />
          <rect x="644" y="120" width="44" height="30" rx="5" fill="#D97757" />
          <rect x="617" y="154" width="44" height="30" rx="5" fill="#D97757" />
        </svg>

        {/* Layer 10: brick star wall (muro) */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.starsWall }}
        >
          <rect x="600" y="60" width="160" height="168" fill="#7C5A4A" />
          <path
            d="M600,88H760M600,116H760M600,144H760M600,172H760M600,200H760M640,60V88M700,60V88M620,88V116M680,88V116M740,88V116M640,116V144M700,116V144M620,144V172M680,144V172M740,144V172M640,172V200M700,172V200M620,200V228M680,200V228M740,200V228"
            stroke="#5A4034"
            strokeWidth="4"
          />
          <path d="M640,22l7,14 15,2-11,11 3,15-14-7-14,7 3-15-11-11 15-2z" fill="#F2C14E" />
          <path d="M700,30l6,12 13,2-9,9 2,13-12-6-12,6 2-13-9-9 13-2z" fill="#F2C14E" />
        </svg>

        {/* Layer 11: migration arrow (migracao) */}
        <svg
          viewBox="0 0 800 300"
          width={800}
          height={300}
          className="story-transition"
          style={{ ...fullSvgStyle, opacity: state.layers.migrationArrow }}
        >
          <path
            d="M330,60C420,20 520,20 600,60"
            fill="none"
            stroke="#F2C14E"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="4 14"
          />
          <path d="M590,44L612,64 584,72z" fill="#F2C14E" />
        </svg>

        {/* Human workers (disappear when robots take over) */}
        {state.humans.map((human, idx) => (
          <div
            key={idx}
            className="story-transition"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 80,
              height: 112,
              opacity: human.opacity,
              transform: human.transform,
            }}
          >
            <HumanWorkerAvatar variant="worker" bob={isPlaying} />
          </div>
        ))}

        {/* 6 brand-colored robots */}
        {state.bots.map((bot) => (
          <div
            key={bot.agent}
            className="story-transition"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 80,
              height: 120,
              opacity: bot.opacity,
              transform: bot.transform,
            }}
          >
            <RobotAvatar
              agent={bot.agent}
              color={bot.color}
              width={80}
              height={120}
              bob={isPlaying}
              animationDelay={bot.delay}
              glow={bot.glow}
            />
          </div>
        ))}

        {/* Foreground conveyor belt */}
        <svg viewBox="0 0 800 300" width={800} height={300} style={fullSvgStyle}>
          <defs>
            <pattern id="fcTread" width="24" height="12" patternUnits="userSpaceOnUse">
              <rect width="8" height="12" fill="#3D4C73" />
            </pattern>
          </defs>
          <rect x="60" y="254" width="12" height="16" fill="#3D4C73" />
          <rect x="260" y="254" width="12" height="16" fill="#3D4C73" />
          <rect x="460" y="254" width="12" height="16" fill="#3D4C73" />
          <rect x="660" y="254" width="12" height="16" fill="#3D4C73" />
          <rect y="228" width="800" height="26" fill="#58678A" />
          <rect y="228" width="800" height="5" fill="#AEB8CE" />
          <rect
            className={`factory-conveyor${pausedClass}`}
            x="-24"
            y="236"
            width="848"
            height="12"
            fill="url(#fcTread)"
            style={{ animationDuration: state.treadDuration }}
          />
        </svg>

        {/* PR boxes riding the conveyor */}
        {state.crates.map((crate, idx) => (
          <div
            key={idx}
            className="story-highlight"
            style={{
              position: "absolute",
              left: 0,
              top: 196,
              width: 46,
              height: 32,
              opacity: crate.opacity,
            }}
          >
            <div
              className={`factory-crate-ride${pausedClass}`}
              style={{
                width: 46,
                height: 32,
                boxSizing: "border-box",
                borderRadius: 5,
                background: crate.background,
                border: crate.border,
                position: "relative",
                animationDuration: crate.duration,
                animationDelay: crate.delay,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 17,
                  top: 0,
                  bottom: 0,
                  width: 9,
                  background: crate.tapeColor,
                }}
              />
            </div>
          </div>
        ))}

        {/* Optional review stamp badge */}
        {state.stampVisible && (
          <div
            style={{
              position: "absolute",
              left: 572,
              top: 150,
              transform: "rotate(-8deg) scale(0.7)",
              transformOrigin: "left top",
            }}
          >
            <div
              className="story-enter"
              style={{
                padding: "6px 16px",
                borderRadius: 10,
                background: HIGHLIGHT_COLOR,
                color: "#232C45",
                boxShadow: "0 0 0 4px #1A2238, 0 0 0 7px #F2C14E",
                fontFamily: "var(--font-display)",
                fontSize: 30,
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {state.stampText}
            </div>
          </div>
        )}
      </div>

      {/* Reactive caption bar */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          padding: "4px 12px",
          background: "rgba(17,24,43,0.86)",
          color: "#E8ECF4",
          fontSize: 16,
          lineHeight: 1.25,
        }}
      >
        {state.caption}
      </div>
    </div>
  )
}

import rawScript from "./storyScriptRaw.json"
import type { AggregatedData } from "./aggregations"

export type SceneId =
  | "explosao"
  | "pista"
  | "detector"
  | "migracao"
  | "ritmo"
  | "repos"
  | "desfecho"
  | "tempo"
  | "muro"
  | "revisao"
  | "livre"

export type ChartKind =
  | "columns"
  | "gap"
  | "signals"
  | "migration"
  | "calendar"
  | "repos"
  | "outcome"
  | "time"
  | "wall"
  | "review"
  | "bi"

export type SliceKey = "universe" | "curated" | "audit" | "humans"

export type ScaleMode =
  | "total"
  | "adjusted"
  | "share"
  | "common"
  | "own"
  | "fixed"
  | "log"
  | "linear"
  | "from30"
  | "from0"
  | "sqrt"
  | ""

export type FilterChipKey =
  | "agent"
  | "series"
  | "period"
  | "signal"
  | "excludeRepo"
  | "callout"
  | "universe"

export type ClaudeSignalKey = "so" | "ambos" | "ganho" | "outros"

export type AuditSeriesKey = "Q2" | "Q1" | "C1" | "C2"

export interface CalendarAnnotation {
  day?: string
  months?: string[]
  text: string
}

export interface MigrationHighlight {
  row?: string
  col?: string
  bot?: boolean
}

export interface CalendarHighlight {
  day?: string
  months?: string[]
  monthsSecondary?: string[]
  weekend?: boolean
}

export type InsightHighlight = string[] | MigrationHighlight | CalendarHighlight

export interface InsightFilters {
  agents: string[]
  period?: [string, string] | null
  slice: SliceKey
  series?: AuditSeriesKey
  signals?: ClaudeSignalKey[]
  excludeRepos?: string[]
  calloutLabel?: string
  extraSlice?: string | null
}

export interface InsightDefinition {
  bigNumber: string
  bigFontSize?: string
  message: string
  recap?: string
  filters: InsightFilters
  highlight: InsightHighlight
  panelCaption?: string
  durationSec?: number
  isExtra?: boolean
  showSliceGhost?: boolean
  defaultShare?: boolean
  calloutId?: string | null
  dimBackground?: number | null
  annotations?: CalendarAnnotation[]
  secondaryNote?: string | null
  showAllUniverseDiamonds?: boolean
  showQ3Callout?: boolean
  showMedianLabels?: boolean
  showMergeOverlay?: boolean
  showStamp?: boolean
  isColumnLayout?: boolean
}

export interface SceneDefinition {
  id: SceneId
  act: string
  station: string
  title: string
  chartKind: ChartKind
  question: string
  chartTitle: string
  insights: InsightDefinition[]
}

export interface StoryStep {
  sceneIndex: number // -1 = cover
  insightIndex: number
}

export interface ScaleOption {
  value: ScaleMode
  label: string
  warning?: string
  disabledWhen?: (insight: InsightDefinition) => string | false
}

export interface SceneScaleConfig {
  defaultScale: (insight: InsightDefinition) => ScaleMode
  options: ScaleOption[]
  fixedNotice?: string
  alwaysWarn?: boolean
}

export interface StoryChartProps {
  scene: SceneDefinition
  sceneIndex: number
  insight: InsightDefinition
  scaleMode: ScaleMode
  data: AggregatedData
  onSelect: (kind: string, value: string) => void
  onHoverTooltip?: (text: string | null, x?: number, y?: number) => void
}

const SLICE_MAP: Record<string, SliceKey> = {
  universo: "universe",
  curado: "curated",
  auditoria: "audit",
  humanos: "humans",
}

const CHART_KIND_MAP: Record<string, ChartKind> = {
  colunas: "columns",
  gap: "gap",
  sinais: "signals",
  migra: "migration",
  calendario: "calendar",
  repos: "repos",
  desfecho: "outcome",
  tempo: "time",
  muro: "wall",
  revisao: "review",
  livre: "bi",
}

export const SLICE_LABELS: Record<SliceKey, string> = {
  universe: rawScript.recortes.universo,
  curated: rawScript.recortes.curado,
  audit: rawScript.recortes.auditoria,
  humans: rawScript.recortes.humanos,
}

interface RawInsight {
  big: string
  bfs?: string
  col?: boolean
  msg: string
  rc?: string
  filtros: {
    agentes?: string[]
    periodo?: string[] | null
    recorte: string
    serie?: string
    sinais?: string[]
    excluir?: string[]
    quadro?: string
    extra?: string
  }
  destaque?:
    | string[]
    | {
        lin?: string
        col?: string
        bot?: boolean
        dia?: string
        meses?: string[]
        meses2?: string[]
        fds?: boolean
      }
  pleg?: string
  dur?: number
  extra?: boolean
  fatia?: boolean
  pct?: boolean
  quadro?: string
  fundo?: number
  anots?: Array<{ dia?: string; meses?: string[]; t: string }>
  nota2?: string
  uniAll?: boolean
  q3?: boolean
  medRot?: boolean
  merge?: boolean
  selo?: boolean
}

function mapHighlight(raw: RawInsight["destaque"]): InsightHighlight {
  if (!raw) return []
  if (Array.isArray(raw)) return [...raw]
  if ("lin" in raw || "col" in raw || "bot" in raw) {
    return {
      row: raw.lin,
      col: raw.col,
      bot: raw.bot,
    }
  }
  return {
    day: raw.dia,
    months: raw.meses ? [...raw.meses] : undefined,
    monthsSecondary: raw.meses2 ? [...raw.meses2] : undefined,
    weekend: raw.fds,
  }
}

function mapInsight(raw: RawInsight): InsightDefinition {
  const period =
    raw.filtros.periodo && raw.filtros.periodo.length === 2
      ? ([raw.filtros.periodo[0], raw.filtros.periodo[1]] as [string, string])
      : null

  return {
    bigNumber: raw.big,
    bigFontSize: raw.bfs,
    isColumnLayout: raw.col,
    message: raw.msg,
    recap: raw.rc,
    filters: {
      agents: raw.filtros.agentes ? [...raw.filtros.agentes] : [],
      period,
      slice: SLICE_MAP[raw.filtros.recorte] ?? "curated",
      series: raw.filtros.serie as AuditSeriesKey | undefined,
      signals: raw.filtros.sinais as ClaudeSignalKey[] | undefined,
      excludeRepos: raw.filtros.excluir ? [...raw.filtros.excluir] : undefined,
      calloutLabel: raw.filtros.quadro,
      extraSlice: raw.filtros.extra ?? null,
    },
    highlight: mapHighlight(raw.destaque),
    panelCaption: raw.pleg,
    durationSec: raw.dur,
    isExtra: raw.extra,
    showSliceGhost: raw.fatia,
    defaultShare: raw.pct,
    calloutId: raw.quadro ?? null,
    dimBackground: raw.fundo ?? null,
    annotations: raw.anots?.map((a) => ({
      day: a.dia,
      months: a.meses ? [...a.meses] : undefined,
      text: a.t,
    })),
    secondaryNote: raw.nota2 ?? null,
    showAllUniverseDiamonds: raw.uniAll,
    showQ3Callout: raw.q3,
    showMedianLabels: raw.medRot,
    showMergeOverlay: raw.merge,
    showStamp: raw.selo,
  }
}

export const SCENES: SceneDefinition[] = rawScript.cenas.map((rawScene) => ({
  id: rawScene.id as SceneId,
  act: rawScene.ato,
  station: rawScene.estacao,
  title: rawScene.titulo,
  chartKind: CHART_KIND_MAP[rawScene.grafico] ?? "columns",
  question: rawScene.pergunta,
  chartTitle: rawScene.tituloGrafico,
  insights: (rawScene.insights as RawInsight[]).map(mapInsight),
}))

export const STEPS: StoryStep[] = [{ sceneIndex: -1, insightIndex: 0 }].concat(
  ...SCENES.map((scene, sceneIndex) =>
    scene.insights.map((_, insightIndex) => ({ sceneIndex, insightIndex })),
  ),
)

export const SCALE_OPTIONS_BY_SCENE: Record<SceneId, SceneScaleConfig> = {
  explosao: {
    defaultScale: (ins) => (ins.defaultShare ? "share" : "adjusted"),
    options: [
      {
        value: "total",
        label: "zero · total do mês",
        warning: "escala do total: o filtro fica baixo, mas comparável ao volume do mês",
      },
      {
        value: "adjusted",
        label: "ajustada ao filtro",
        warning: "escala ajustada: alturas não comparáveis às de outros insights",
        disabledWhen: (ins) =>
          ins.filters.agents.length === 0 ? "sem filtro de agente, igual à do total" : false,
      },
      {
        value: "share",
        label: "participação %",
        warning: "participação %: esconde o volume (100% de dez/24 = 539 PRs)",
      },
    ],
  },
  pista: {
    defaultScale: () => "adjusted",
    options: [
      { value: "adjusted", label: "ajustada à série" },
      {
        value: "common",
        label: "comum às 4 séries",
        warning: "escala comum: Claude Code e Devin viram traços perto do Codex",
      },
    ],
  },
  detector: {
    defaultScale: () => "total",
    options: [
      { value: "total", label: "zero · total do mês" },
      {
        value: "adjusted",
        label: "zoom no que está filtrado",
        warning: "zoom: os 4% do filtro antigo parecem grandes",
        disabledWhen: (ins) =>
          (ins.filters.signals?.length ?? 4) === 4 ? "sem filtro de sinal, igual à do total" : false,
      },
      {
        value: "share",
        label: "participação %",
        warning: "participação %: esconde a explosão de volume",
      },
    ],
  },
  migracao: {
    defaultScale: () => "sqrt",
    options: [
      { value: "sqrt", label: "cor: raiz" },
      {
        value: "linear",
        label: "cor: linear",
        warning: "cor linear: valores de 0–25% ficam quase iguais",
      },
    ],
  },
  ritmo: {
    defaultScale: () => "own",
    options: [
      { value: "own", label: "cor: escala própria" },
      {
        value: "common",
        label: "cor: escala comum",
        warning: "escala comum de cor: agentes pequenos quase somem",
        disabledWhen: (ins) =>
          ins.filters.agents.length === 0 ? "sem filtro de agente, as duas coincidem" : false,
      },
    ],
  },
  repos: {
    defaultScale: () => "adjusted",
    options: [
      { value: "adjusted", label: "ajustada ao que aparece" },
      {
        value: "fixed",
        label: "fixa no maior (mochi)",
        warning: "escala fixa no mochi: os demais ficam comprimidos",
        disabledWhen: (ins) =>
          (ins.filters.excludeRepos?.length ?? 0) === 0
            ? "sem exclusão, as duas coincidem"
            : false,
      },
    ],
  },
  desfecho: {
    defaultScale: () => "",
    options: [],
    fixedNotice: "escala: 0–100% (barras 100% · única honesta para partes de um todo)",
  },
  tempo: {
    defaultScale: () => "log",
    options: [
      { value: "log", label: "log" },
      {
        value: "linear",
        label: "linear (0–2 dias)",
        warning: "linear: as medianas de minutos colam no zero e a cauda domina",
      },
    ],
  },
  muro: {
    defaultScale: () => "from30",
    alwaysWarn: true,
    options: [
      {
        value: "from30",
        label: "eixo desde 30%",
        warning: "eixo começa em 30%: a queda parece maior",
      },
      {
        value: "from0",
        label: "eixo desde 0%",
        warning: "eixo desde 0%: a queda continua, mais achatada",
      },
    ],
  },
  revisao: {
    defaultScale: () => "",
    options: [],
    fixedNotice: "escala: 0–100% (barras 100% · única honesta para partes de um todo)",
  },
  livre: {
    defaultScale: () => "",
    options: [],
  },
}

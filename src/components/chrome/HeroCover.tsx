import { AGENTS, AGENT_COLORS } from "@/lib/colors"
import type { AggregatedData } from "@/data/aggregations"
import { STEPS } from "@/data/storyScript"
import { useStory } from "@/context/StoryContext"
import { formatCompact, formatInt, formatPercent } from "@/components/story-charts/d3Helpers"

export interface HeroKpi {
  label: string
  value: string
  detail: string
}

export interface HeroCoverProps {
  data: AggregatedData | null
  onStart?: () => void
  onStartAutoplay?: () => void
  onGoToDashboard?: () => void
}

/**
 * Derives the 4 cover KPIs dynamically from AggregatedData (with verified fallbacks).
 */
export function buildHeroKpis(data: AggregatedData | null): HeroKpi[] {
  const universePrs = data?.raw.meta.universe_total_prs ?? 7_685_281
  const universeRepos = data?.paretoCheckpoints.Todos?.repos ?? 957_209
  const curatedPrs = data?.raw.meta.total_prs ?? 361_296
  const curatedRepos = data?.raw.meta.total_repositories ?? 25_402

  let mar26Total = 1_641_676
  let dec24Total = 539
  if (data) {
    const marIdx = data.months.indexOf("2026-03")
    if (marIdx >= 0) {
      mar26Total = AGENTS.reduce((sum, a) => sum + (data.monthlyUniverse[a]?.[marIdx] ?? 0), 0)
    }
    const decIdx = data.months.indexOf("2024-12")
    if (decIdx >= 0) {
      dec24Total = AGENTS.reduce((sum, a) => sum + (data.monthlyUniverse[a]?.[decIdx] ?? 0), 0)
    }
  }
  const mar26Daily = Math.round(mar26Total / 31)
  const dec24Daily = Math.round(dec24Total / 8)

  let noHumanPct = 71.5
  if (data) {
    const totalRev = AGENTS.reduce((acc, a) => {
      const r = data.reviewTypes[a]
      return acc + (r ? r.none + r.botOnly + r.human + r.humanChanges : 0)
    }, 0)
    const noHuman = AGENTS.reduce((acc, a) => {
      const r = data.reviewTypes[a]
      return acc + (r ? r.none + r.botOnly : 0)
    }, 0)
    if (totalRev > 0) noHumanPct = (noHuman / totalRev) * 100
  }

  return [
    {
      label: "Universo observado",
      value: formatCompact(universePrs),
      detail: `${formatCompact(universeRepos)} repositórios`,
    },
    {
      label: "Recorte curado (≥100★)",
      value: formatCompact(curatedPrs),
      detail: `${formatInt(curatedRepos)} repositórios`,
    },
    {
      label: "Ritmo em mar/2026",
      value: `${formatCompact(mar26Daily).replace(" mil", " mil")}/dia`,
      detail: `${formatCompact(mar26Total)} no mês (era ${dec24Daily}/dia em dez/24*)`,
    },
    {
      label: "Sem revisão humana",
      value: formatPercent(noHumanPct, 0),
      detail: "58–89% conforme o agente (curado)",
    },
  ]
}

/**
 * Step 0 cover presenting the thesis, key verified KPIs, and navigation CTAs.
 */
export function HeroCover({ data, onStart, onStartAutoplay, onGoToDashboard }: HeroCoverProps) {
  const { goToStep, togglePlaying, isPlaying, step } = useStory()
  const kpis = buildHeroKpis(data)
  const lastStep = STEPS.length - 1

  const handleStart = () => {
    if (onStart) onStart()
    else goToStep(1)
  }

  const handleAutoplay = () => {
    if (onStartAutoplay) {
      onStartAutoplay()
    } else if (step === 0 && !isPlaying) {
      togglePlaying()
    } else {
      goToStep(1)
    }
  }

  const handleDashboard = () => {
    if (onGoToDashboard) onGoToDashboard()
    else goToStep(lastStep)
  }

  return (
    <section
      data-step-index="0"
      aria-label="Capa: A fábrica de PRs"
      className="story-cover"
      style={{ paddingBottom: 64 }}
    >
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: "0.06em",
            color: "#36425F",
          }}
        >
          AIDEV · AGENTES DE IA ABRINDO PULL REQUESTS NO GITHUB
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: "var(--font-display)",
            fontSize: 72,
            lineHeight: 1.02,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            color: "#1B2340",
          }}
        >
          A fábrica de PRs
        </h1>

        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 28,
            lineHeight: 1.25,
            fontWeight: 700,
            color: "#232C45",
          }}
        >
          De ~67 PRs/dia a ~53 mil/dia em 15 meses
        </div>

        <p
          style={{
            margin: 0,
            fontSize: 20,
            lineHeight: 1.45,
            color: "#36425F",
            maxWidth: 700,
          }}
        >
          De 67 PRs por dia no fim de dez/2024* a 53 mil por dia em mar/2026 (1,64 milhão no mês).
          No universo de PRs, o Codex liderou a explosão de 2025; o Claude Code, quase invisível
          para o método antigo de coleta, virou o maior em março de 2026. Mas aceitar rápido não é
          revisar.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 12,
            maxWidth: 740,
          }}
        >
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              style={{
                background: "#F6F1E4",
                border: "1px solid #E0D9C8",
                borderRadius: 12,
                padding: "12px 14px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 16,
                  color: "#4A5677",
                }}
              >
                {kpi.label}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 28,
                  fontWeight: 700,
                  color: "#232C45",
                  marginTop: 4,
                }}
              >
                {kpi.value}
              </div>
              <div style={{ fontSize: 16, color: "#36425F", marginTop: 2 }}>{kpi.detail}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleStart}
            style={{
              minHeight: 56,
              padding: "0 28px",
              border: 0,
              borderRadius: 999,
              background: "#F2C14E",
              color: "#232C45",
              fontSize: 18,
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            Ligar a esteira
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleAutoplay}
            style={{
              minHeight: 56,
              padding: "0 24px",
              border: 0,
              borderRadius: 999,
              background: "#232C45",
              color: "#FFFFFF",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Autoplay ▶
          </button>

          <button
            type="button"
            onClick={handleDashboard}
            style={{
              minHeight: 56,
              padding: "0 24px",
              border: "2px solid #232C45",
              borderRadius: 999,
              background: "transparent",
              color: "#232C45",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Ir direto ao painel
          </button>

          <span style={{ fontSize: 16, color: "#4A5677" }}>
            10 cenas guiadas + painel coordenado
          </span>
        </div>
      </div>

      {/* Hero factory illustration */}
      <svg
        viewBox="0 0 520 420"
        width={460}
        height={372}
        aria-hidden="true"
        style={{ flex: "none" }}
      >
        <rect x="0" y="0" width="520" height="420" rx="28" fill="#232C45" />
        <rect x="20" y="300" width="480" height="30" rx="15" fill="#58678A" />
        <rect x="40" y="306" width="440" height="8" rx="4" fill="#AEB8CE" />
        <rect x="70" y="330" width="14" height="50" fill="#3D4C73" />
        <rect x="436" y="330" width="14" height="50" fill="#3D4C73" />
        <g opacity="0.45">
          <rect x="52" y="190" width="50" height="110" rx="16" fill="#C9A57B" />
          <circle cx="77" cy="166" r="20" fill="#E8C4A8" />
          <path d="M55,162a22,22 0 0 1 44,0z" fill="#AEB8CE" />
        </g>
        <g>
          <rect x="140" y="196" width="44" height="104" rx="14" fill={AGENT_COLORS.Devin} />
          <rect x="136" y="146" width="52" height="44" rx="14" fill={AGENT_COLORS.Devin} />
          <rect x="144" y="154" width="36" height="26" rx="9" fill="#232C45" />
        </g>
        <g>
          <rect x="214" y="176" width="48" height="124" rx="15" fill={AGENT_COLORS.Codex} />
          <rect x="209" y="120" width="58" height="50" rx="15" fill={AGENT_COLORS.Codex} />
          <rect x="218" y="129" width="40" height="30" rx="10" fill="#232C45" />
        </g>
        <g>
          <rect x="292" y="186" width="46" height="114" rx="15" fill={AGENT_COLORS.Copilot} />
          <rect x="287" y="134" width="56" height="46" rx="15" fill={AGENT_COLORS.Copilot} />
          <rect x="296" y="142" width="38" height="28" rx="9" fill="#232C45" />
        </g>
        <g>
          <rect
            x="370"
            y="160"
            width="54"
            height="140"
            rx="16"
            fill={AGENT_COLORS["Claude Code"]}
          />
          <rect x="364" y="98" width="66" height="56" rx="16" fill={AGENT_COLORS["Claude Code"]} />
          <rect x="374" y="108" width="46" height="34" rx="11" fill="#232C45" />
        </g>
        <rect x="190" y="268" width="56" height="32" rx="5" fill="#C9A57B" />
        <rect x="212" y="268" width="12" height="32" fill="#A9845A" />
        <rect x="420" y="268" width="56" height="32" rx="5" fill="#C9A57B" />
        <rect x="442" y="268" width="12" height="32" fill="#A9845A" />
        <rect x="430" y="236" width="40" height="32" rx="5" fill="#C9A57B" />
        <rect x="445" y="236" width="10" height="32" fill="#A9845A" />
      </svg>

      <div
        style={{
          position: "absolute",
          left: "6%",
          right: "6%",
          bottom: 16,
          fontSize: 16,
          color: "#4A5677",
        }}
      >
        Fonte: AIDev (Hugging Face), 24/12/2024–31/03/2026 · universo 7,69 mi PRs · curado (repos
        ≥100★) 361 mil PRs · * coleta começa em 24/12/2024 · análise da dupla
      </div>
    </section>
  )
}

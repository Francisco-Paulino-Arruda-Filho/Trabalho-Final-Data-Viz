import BiNavigation from "./BiNavigation"
import type { ReactNode } from "react"
import type { AggregatedData } from "@/data/aggregations"
import { fmtInt } from "@/lib/vegaHelpers"
import BiCard from "./BiCard"
import BiFilterBar from "./BiFilterBar"
import ClaudeCoverageBiChart from "./ClaudeCoverageBiChart"
import SpeedVsReviewChart from "./SpeedVsReviewChart"
import CalendarChart from "@/components/charts/CalendarChart"
import HourlyActivityChart from "@/components/charts/HourlyActivityChart"
import LanguagesChart from "@/components/charts/LanguagesChart"
import MergeBoxplotChart from "@/components/charts/MergeBoxplotChart"
import MergeTimesChart from "@/components/charts/MergeTimesChart"
import MonthlyChart from "@/components/charts/MonthlyChart"
import NetworkChart from "@/components/charts/NetworkChart"
import OutcomesChart from "@/components/charts/OutcomesChart"
import ParetoChart from "@/components/charts/ParetoChart"
import RepositoriesChart from "@/components/charts/RepositoriesChart"
import ReviewTypesChart from "@/components/charts/ReviewTypesChart"
import ScatterChart from "@/components/charts/ScatterChart"

export interface BiSectionProps {
  data: AggregatedData
  isLoadingPhaseB?: boolean
  phaseBError?: string | null
  onRetryPhaseB?: () => void
  storyQuestionsSlot?: ReactNode
  drawerSlot?: ReactNode
}

function PhaseBPlaceholder({
  label,
  isLoading,
  error,
  onRetry,
}: {
  label: string
  isLoading?: boolean
  error?: string | null
  onRetry?: () => void
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "220px",
        borderRadius: "12px",
        border: "1px dashed rgba(255, 255, 255, 0.22)",
        background: "rgba(255, 255, 255, 0.04)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        padding: "24px",
        textAlign: "center",
        color: "#C9D1E2",
        fontSize: "14px",
      }}
    >
      {error ? (
        <>
          <span style={{ color: "#F2C14E", fontWeight: 600 }}>
            Erro ao carregar {label}: {error}
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              style={{
                minHeight: "44px",
                padding: "0 16px",
                borderRadius: "999px",
                border: "1px solid #F2C14E",
                background: "rgba(242, 193, 78, 0.14)",
                color: "#FFFFFF",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Tentar novamente
            </button>
          )}
        </>
      ) : (
        <span>
          {isLoading
            ? `Carregando dados detalhados (${label}) em segundo plano…`
            : `Aguardando dados detalhados (${label})…`}
        </span>
      )}
    </div>
  )
}

export default function BiSection({
  data,
  isLoadingPhaseB = false,
  phaseBError = null,
  onRetryPhaseB,
  storyQuestionsSlot,
  drawerSlot,
}: BiSectionProps) {
  const { raw } = data
  const repositories = raw.repositories
  const hourlyActivity = raw.hourlyActivity

  return (
    <section
      id="cena-11-bi"
      aria-label="Cena 11: Sua vez, painel coordenado"
      style={{
        borderTop: "1px solid var(--color-cream-border, #E0D9C8)",
        padding: "40px 32px 80px",
        maxWidth: "1440px",
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px 32px",
          alignItems: "flex-end",
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "14px",
              fontWeight: 600,
              letterSpacing: "0.05em",
              color: "var(--color-ink-secondary, #36425F)",
            }}
          >
            CENA 11 · SUA VEZ · PAINEL COORDENADO
          </div>
          <h2
            style={{
              margin: "4px 0 0",
              fontFamily: "var(--font-display, 'Space Grotesk', sans-serif)",
              fontWeight: 700,
              fontSize: "clamp(36px, 4vw, 56px)",
              lineHeight: 1.05,
              color: "var(--color-navy-bg, #232C45)",
            }}
          >
            Sua vez
          </h2>
        </div>

        <p
          style={{
            margin: 0,
            flex: "1 1 360px",
            fontSize: "16px",
            lineHeight: 1.5,
            color: "var(--color-ink-body, #2A3558)",
          }}
        >
          {fmtInt(raw.meta.total_prs)} PRs no recorte curado (≥100★) em{" "}
          {fmtInt(raw.meta.total_repositories)} repositórios. Selecione agentes e outros filtros
          para explorar; cada cartão informa a quais filtros reage.
        </p>
      </header>

      <BiFilterBar />

      <div className="bi-content-layout">
        <BiNavigation />
        <div className="bi-content-main">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(440px, 100%), 1fr))",
              gap: "16px",
              alignItems: "start",
            }}
          >
            <BiCard
              id="bi-card-calendar"
              wide
              title="Atividade diária"
              question="Em que dias cada agente esteve mais ativo? Arraste na horizontal para selecionar um período."
              slice="curado"
              base="Base: todos os PRs do recorte curado agrupados por dia."
              reactsTo={["agent", "range"]}
              defines="período"
            >
              <CalendarChart data={raw.calendar} />
            </BiCard>

            <BiCard
              id="bi-card-monthly"
              title="Volume mensal por agente"
              question="Como a adoção de cada agente evolui ao longo do tempo? Arraste no gráfico para filtrar o período."
              slice="curado"
              base="Base: todos os PRs do recorte curado (24/12/2024 a 31/03/2026); 2024-12 é mês parcial (8 dias)."
              reactsTo={["agent", "range"]}
              defines="período"
            >
              <MonthlyChart
                data={raw.monthlyAgents}
                dateMin={raw.meta.date_min}
                dateMax={raw.meta.date_max}
              />
            </BiCard>

            <BiCard
              id="bi-card-hourly"
              title="Atividade por dia e horário"
              question="Em quais dias da semana e horários os PRs são mais frequentes?"
              slice="curado"
              base="Base: contagem de PRs por dia da semana e hora conforme campos do pipeline."
              reactsTo={["agent", "range"]}
            >
              {hourlyActivity ? (
                <HourlyActivityChart data={hourlyActivity} />
              ) : (
                <PhaseBPlaceholder
                  label="horários"
                  isLoading={isLoadingPhaseB}
                  error={phaseBError}
                  onRetry={onRetryPhaseB}
                />
              )}
            </BiCard>

            <BiCard
              id="bi-card-claude-coverage"
              title="Cobertura do Claude Code"
              question="Quanto do Claude Code o filtro antigo deixava de fora? PRs por mês e sinal no universo."
              slice="universo"
              base="Base: 7,69 mi PRs do universo completo; compara assinatura Co-Authored-By e novo filtro."
              reactsTo={["agent", "range"]}
            >
              <ClaudeCoverageBiChart data={raw.claudeFilterCoverage} />
            </BiCard>

            <BiCard
              id="bi-card-outcomes"
              title="Desfecho dos PRs"
              question="Quais agentes têm mais PRs integrados e quais têm mais fechados sem merge?"
              slice="curado"
              base="Base: todos os PRs, com abertos. Taxa de merge no tooltip = integrados ÷ (integrados + fechados)."
              reactsTo={["agent"]}
              defines="agente"
            >
              <OutcomesChart data={raw.outcomes} />
            </BiCard>

            <BiCard
              id="bi-card-ecdf"
              title="Tempo até o merge (ECDF)"
              question="Que fração dos PRs integrados entra até cada tempo? Distribuição acumulada em escala log."
              slice="curado"
              base="Base: apenas PRs integrados (com merge)."
              reactsTo={["agent"]}
              defines="agente"
            >
              <MergeTimesChart data={raw.mergeTimes} />
            </BiCard>

            <BiCard
              id="bi-card-boxplot"
              title="Distribuição do tempo até o merge"
              question="Além da mediana, quão dispersos são os tempos até o merge?"
              slice="curado"
              base="Base: apenas PRs integrados (quantis agregados: Q1, mediana, Q3 e P90; mínimo e máximo no tooltip)."
              reactsTo={["agent"]}
              defines="agente"
            >
              <MergeBoxplotChart data={raw.mergeTimes} />
            </BiCard>

            <BiCard
              id="bi-card-review-types"
              title="Tipos de revisão por agente"
              question="Como a participação humana e de bots varia entre os agentes?"
              slice="curado"
              base="Base: todos os PRs do agente no recorte curado."
              reactsTo={["agent"]}
              defines="agente"
            >
              <ReviewTypesChart data={raw.reviewTypes} />
            </BiCard>

            <BiCard
              id="bi-card-speed-review"
              title="Rapidez × revisão humana"
              question="Agentes mais rápidos até o merge recebem menos revisão humana?"
              slice="curado"
              base="Base: mediana até o merge (PRs integrados) vs % com revisão humana (todos os PRs do agente)."
              reactsTo={["agent"]}
              defines="agente"
            >
              <SpeedVsReviewChart summary={raw.mergeTimes.summary} reviewTypes={raw.reviewTypes} />
            </BiCard>

            <BiCard
              id="bi-card-languages"
              title="Aceitação por linguagem"
              question="A taxa de merge muda com a linguagem? Células com n < 30 resolvidos são omitidas."
              slice="curado"
              base="Base: taxa entre resolvidos (integrados ÷ integrados + fechados sem merge)."
              reactsTo={["agent", "language"]}
              defines="linguagem"
            >
              <LanguagesChart data={raw.languages} />
            </BiCard>

            <BiCard
              id="bi-card-repositories"
              title="Repositórios com mais PRs"
              question="A atividade está concentrada em poucos repositórios? Cor = agente principal."
              slice="curado"
              base="Base: repositórios do recorte curado (≥100★); agregado de todo o período."
              reactsTo={["agent", "language", "stars", "dominant", "repo"]}
              defines="repositório"
            >
              {repositories ? (
                <RepositoriesChart data={repositories} />
              ) : (
                <PhaseBPlaceholder
                  label="repositórios"
                  isLoading={isLoadingPhaseB}
                  error={phaseBError}
                  onRetry={onRetryPhaseB}
                />
              )}
            </BiCard>

            <BiCard
              id="bi-card-scatter"
              title="Popularidade × aceitação"
              question="A taxa de merge muda com as estrelas do repositório? Arraste para filtrar estrelas."
              slice="curado"
              base="Base: taxa entre resolvidos por repositório (mínimo configurável de PRs resolvidos)."
              reactsTo={["agent", "language", "dominant", "repo"]}
              defines="estrelas"
            >
              {repositories ? (
                <ScatterChart data={repositories} />
              ) : (
                <PhaseBPlaceholder
                  label="repositórios"
                  isLoading={isLoadingPhaseB}
                  error={phaseBError}
                  onRetry={onRetryPhaseB}
                />
              )}
            </BiCard>

            <BiCard
              id="bi-card-pareto"
              title="Concentração (Pareto)"
              question="Qual parcela dos PRs está nos repositórios mais ativos?"
              slice="curado"
              base="Base: top 25 repositórios filtrados e participação acumulada sobre o total filtrado."
              reactsTo={["agent", "language", "stars", "dominant", "repo"]}
            >
              {repositories ? (
                <ParetoChart data={repositories} />
              ) : (
                <PhaseBPlaceholder
                  label="repositórios"
                  isLoading={isLoadingPhaseB}
                  error={phaseBError}
                  onRetry={onRetryPhaseB}
                />
              )}
            </BiCard>

            <BiCard
              id="bi-card-network"
              wide
              title="Matriz agente–repositório"
              question="Quais repositórios os agentes compartilham e quais são exclusivos?"
              slice="curado"
              base="Base: top 100 repositórios mais ativos da rede agente–repositório (escala raiz quadrada)."
              reactsTo={["agent", "language", "stars", "dominant", "repo"]}
              defines="agente, repositório"
            >
              {repositories ? (
                <NetworkChart data={raw.agentRepositoryNetwork} repos={repositories} />
              ) : (
                <PhaseBPlaceholder
                  label="repositórios"
                  isLoading={isLoadingPhaseB}
                  error={phaseBError}
                  onRetry={onRetryPhaseB}
                />
              )}
            </BiCard>
          </div>

          {storyQuestionsSlot}
          {drawerSlot}
        </div>
      </div>
    </section>
  )
}

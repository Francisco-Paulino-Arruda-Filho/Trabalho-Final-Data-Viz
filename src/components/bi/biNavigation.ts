export interface BiNavigationItem {
  id: string
  label: string
  tab?: string
}

export const BI_NAV_GROUPS: ReadonlyArray<{ label: string; items: readonly BiNavigationItem[] }> = [
  {
    label: "Atividade",
    items: [
      { id: "bi-card-calendar", label: "Calendário diário" },
      { id: "bi-card-monthly", label: "Volume mensal" },
      { id: "bi-card-hourly", label: "Dias e horários" },
      { id: "bi-card-claude-coverage", label: "Cobertura do Claude Code" },
    ],
  },
  {
    label: "Resultados e revisão",
    items: [
      { id: "bi-card-outcomes", label: "Desfecho dos PRs" },
      { id: "bi-card-ecdf", label: "Tempo até o merge" },
      { id: "bi-card-boxplot", label: "Distribuição do tempo" },
      { id: "bi-card-review-types", label: "Tipos de revisão" },
      { id: "bi-card-speed-review", label: "Rapidez e revisão" },
    ],
  },
  {
    label: "Ecossistema",
    items: [
      { id: "bi-card-languages", label: "Aceitação por linguagem" },
      { id: "bi-card-repositories", label: "Repositórios mais ativos" },
      { id: "bi-card-scatter", label: "Popularidade e aceitação" },
      { id: "bi-card-pareto", label: "Concentração de PRs" },
      { id: "bi-card-network", label: "Agentes e repositórios" },
    ],
  },
  {
    label: "Análises complementares",
    items: [
      { id: "question-card-a4", label: "Auditoria do Claude Code" },
      { id: "question-card-p4", label: "Velocidade por recorte" },
      { id: "question-card-p8", label: "Estados de revisão" },
      { id: "question-card-p9", label: "Ritmo de atividade" },
      { id: "question-card-p10-p11", label: "Migração e perfil" },
    ],
  },
  {
    label: "Mais análises",
    items: [
      { id: "drawer-panel-P1", label: "Equipes de agentes", tab: "P1" },
      { id: "drawer-panel-P5", label: "Atrito antes do merge", tab: "P5" },
      { id: "drawer-panel-P6", label: "Concentração no universo", tab: "P6" },
      { id: "drawer-panel-P12", label: "Testes e código", tab: "P12" },
      { id: "drawer-panel-P13", label: "Revisão por IA", tab: "P13" },
      { id: "drawer-panel-P14", label: "PRs ligados a issues", tab: "P14" },
      { id: "drawer-panel-P15", label: "Merge e estrelas", tab: "P15" },
      { id: "drawer-panel-P16", label: "Linguagens no universo", tab: "P16" },
      { id: "drawer-panel-P17", label: "Comentários no código", tab: "P17" },
    ],
  },
]

export function findBiNavigationItem(id: string): BiNavigationItem | undefined {
  return BI_NAV_GROUPS.flatMap((group) => group.items).find((item) => item.id === id)
}

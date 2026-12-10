# dashboard spec

## Purpose

Aplicação web estática de storytelling guiado + BI coordenado ("A Fábrica de PRs — Agentes de IA no GitHub"), trabalho final da disciplina de visualização de dados do mestrado (UFC/MDCC).
Conduz o leitor por 10 cenas guiadas sobre como seis agentes de código de IA abrem pull requests no GitHub (24/12/2024 a 31/03/2026) e abre na cena 11 um painel de BI completo com visões coordenadas.
Sucesso: comunicar a tese com clareza, honestidade de escala/recorte e justificar cada codificação visual.

## Requirements

- DASH-001 (must): A aplicação inicia na capa narrativa com título "A fábrica de PRs", resumo da tese, atalhos ("Ligar a esteira" e "Ir direto ao painel") e faixa fixa superior (`166px`) com progresso, estações 1–11 e `FactoryPanel` (ver `storytelling.md`). No BI (cena 11), os totais de PRs e repositórios são lidos dinamicamente de `meta.json`. Verification: manual (`bun run dev`) + `bun run test`.
- DASH-002 (must): Todos os dados são carregados por fetch de JSONs estáticos em `public/data/`, relativos a `import.meta.env.BASE_URL`, em duas fases (`useAppData`: Fase A para cenas 1–10; Fase B em segundo plano para `repositories.json` e `hourly_activity.json`); não há backend. Verification: manual read-through de `src/data/useAppData.ts`.
- DASH-003 (must): Se qualquer JSON da Fase A falhar, a página mostra uma mensagem de erro em vez do conteúdo; enquanto houver arquivo essencial pendente, mostra estado de carregamento. Na cena 11, os cartões que dependem da Fase B exibem indicador de carregamento até a chegada dos arquivos grandes. Verification: manual + `bun run test`.
- DASH-004 (must): As cenas 1–10 seguem o contrato de `specs/storytelling.md` (um gráfico fixo por cena, 49 insights). A cena 11 ("Sua vez") agrupa os cartões temáticos do BI, cada um declarando pergunta, recorte, filtros a que reage e filtros que ignora ("ignora … (sem dado)"). Os textos são contrato do trabalho e só mudam com atualização de spec. Verification: manual read-through.
- DASH-005 (must): Na cena 11 (BI), uma barra fixa de filtros globais coordena todas as visões (agentes, período, linguagem, faixa de estrelas, repositório, ocultar dominantes ≥1.000 PRs, modo de escala mensal e gaveta "Mais perguntas"; ver `filters-comparison.md`). Verification: manual + `bun run test`.
- DASH-006 (must): O build é publicado no GitHub Pages pelo workflow `.github/workflows/deploy.yml`, com `base` `/Trabalho-Final-Data-Viz/`. Verification: `bun run build` sai com 0; workflow verde no GitHub.
- DASH-007 (must): Os agentes são exatamente Claude Code, Codex, Copilot, Cursor, Jules e Devin, cada um com cor fixa de marca definida em `src/lib/colors.ts` sobre fundo navy `#232C45` (decisão documentada em substituição à paleta Okabe-Ito por contraste no navy e associação imediata de marca):
  - `Claude Code`: `#D97757`
  - `Codex`: `#FFFFFF`
  - `Copilot`: `#964BF0`
  - `Cursor`: `#C14895`
  - `Jules`: `#509AF5`
  - `Devin`: `#31AF94`
    Destaques que não são agente usam `#F2C14E` (`HIGHLIGHT_COLOR`). Verification: `bun run test` (`tests/lib/colors.test.ts`).
- DASH-008 (should): O código legado `src/hooks/useDashboardData.ts`, `src/context/vegaHelpers.ts` e `src/components/charts/MonthlyAgentsChart.tsx`, que não é importado, deve ser removido. Verification: `grep` sem referências e `bun run build` sai com 0.

## Contract

- Entrada: `index.html` (`lang="pt-BR"`, fontes Space Grotesk, Inter, JetBrains Mono) → `src/main.tsx` → `src/app/App.tsx`.
- Design system: fundo creme `#FBF7EE`, cartões gráficos navy `#232C45`, destaque `#F2C14E`, definido em `src/styles/tokens.css` e `src/styles/story.css`.
- Fora do escopo: autenticação, backend, atualização de dados em tempo real, edição de dados.
- Specs relacionados: `storytelling.md`, `filters-comparison.md`, `cross-chart-highlight.md`, `charts.md`, `data-pipeline.md`, `tooling-quality.md`, `visual-inspection.md`.

## Verification

- `bun run format:check`, `bun run lint`, `bun run test`, `bun run build` e inspeção visual, conforme a Definition of Done em `AGENTS.md`.

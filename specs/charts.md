# charts spec

## Purpose

Inventário das visualizações da aplicação: 10 cenas guiadas (D3 v7) e painel de BI na cena 11 (Vega-Lite 6 via `VegaChart` em tema navy + D3 v7). Cada visualização responde a uma pergunta explícita, declara seu recorte (`universo`, `curado`, `auditoria` ou `humanos`), usa a paleta de marca de `src/lib/colors.ts` e explicita os filtros a que reage e os que ignora.

## Guided Scenes Inventory (Scenes 1–10, D3 v7)

| Cena | ID         | Gráfico                       | Dados                                                | Recorte   | Escalas disponíveis                                |
| ---- | ---------- | ----------------------------- | ---------------------------------------------------- | --------- | -------------------------------------------------- |
| 1    | `explosao` | Colunas empilhadas mensais    | `daily_activity_universe.json`                       | universo  | total do mês · ajustada ao filtro · participação % |
| 2    | `pista`    | Barras pareadas AIDev × busca | `detection_gap.json`                                 | auditoria | ajustada à série · comum às 4 séries               |
| 3    | `detector` | Colunas por sinal Claude Code | `claude_filter_coverage.json`                        | universo  | total do mês · zoom no filtrado · participação %   |
| 4    | `migracao` | Matriz de transição 2025→2026 | `developer_migration_profile.json`                   | humanos   | cor: raiz · cor: linear                            |
| 5    | `ritmo`    | Calendário diário (463 dias)  | `calendar.json`                                      | curado    | cor: escala própria · cor: escala comum            |
| 6    | `repos`    | Top repositórios + Pareto     | `repo_pareto.json`                                   | curado    | ajustada ao que aparece · fixa no maior (`mochi`)  |
| 7    | `desfecho` | Barras 100% de desfecho       | `outcomes.json`                                      | curado    | fixa 0–100%                                        |
| 8    | `tempo`    | Boxplot tempo até merge       | `merge_times.json` + `corrections_before_merge.json` | curado    | log · linear (0–2 dias)                            |
| 9    | `muro`     | Linhas % merge × estrelas     | `stars_languages_inline.json`                        | universo  | eixo desde 30% · eixo desde 0%                     |
| 10   | `revisao`  | Barras 100% revisão + estados | `review_types.json` + `review_reliability.json`      | curado    | fixa 0–100%                                        |

## Scene 11 BI Inventory (Vega-Lite 6 + D3 v7)

| Grupo                   | Cartão / Aba  | Visualização                         | Dados                                                 | Reage a                                              | Define              |
| ----------------------- | ------------- | ------------------------------------ | ----------------------------------------------------- | ---------------------------------------------------- | ------------------- |
| Painel principal        | 1 (`A1`)      | `CalendarChart`                      | `calendar.json`                                       | agente                                               | período             |
|                         | 2 (`A2`)      | `MonthlyChart` (vol / log / %)       | `calendar.json` / `monthly_agents.json`               | agente, período, `yMode`                             | período             |
|                         | 3 (`A3`)      | `HourlyActivityChart`                | `hourly_activity.json`                                | agente, período                                      | —                   |
|                         | 4 (`P18`)     | Cobertura de filtro Claude Code      | `claude_filter_coverage.json`                         | agente                                               | —                   |
|                         | 5 (`A5`)      | `OutcomesChart`                      | `outcomes.json`                                       | agente                                               | —                   |
|                         | 6 (`A6`)      | `MergeTimesChart` (ECDF)             | `merge_times.json`                                    | agente                                               | —                   |
|                         | 7 (`A7`)      | `ReviewTypesChart`                   | `review_types.json`                                   | agente                                               | —                   |
|                         | 8 (`A8`)      | `MergeBoxplotChart`                  | `merge_times.json`                                    | agente                                               | —                   |
|                         | 9 (`A9`)      | `LanguagesChart`                     | `languages.json`                                      | agente                                               | linguagem           |
|                         | 10 (`A10`)    | `RepositoriesChart`                  | `repositories.json`                                   | agente, linguagem, estrelas, dominantes              | repositório         |
|                         | 11 (`A11`)    | `ScatterChart`                       | `repositories.json`                                   | agente, linguagem, dominantes, repositório           | estrelas            |
|                         | 12 (`A12`)    | `ParetoChart`                        | `repositories.json` + `repo_pareto.json`              | agente, linguagem, estrelas, dominantes, repositório | —                   |
|                         | 13 (`A13`)    | `NetworkChart`                       | `agent_repository_network.json` + `repositories.json` | agente, linguagem, estrelas, dominantes              | agente, repositório |
|                         | `+`           | Dispersão rapidez × revisão (ρ=0,83) | `merge_times.json` + `review_types.json`              | agente                                               | agente              |
| Perguntas do roteiro    | `4a` (`A4`)   | Auditoria externa AIDev × busca      | `detection_gap.json`                                  | agente, período (mar–set/25)                         | agente              |
|                         | `P4`          | Velocidade universo × curado         | `corrections_before_merge.json`                       | agente                                               | agente              |
|                         | `P8`          | Estados de revisão e merge           | `review_reliability.json`                             | agente                                               | agente              |
|                         | `P9`          | Diário universo + perfil semanal     | `daily_activity_universe.json`                        | agente, período                                      | agente              |
|                         | `P10–11`      | Migração e perfil dos devs           | `developer_migration_profile.json`                    | agente                                               | agente              |
| Gaveta "Mais perguntas" | `P1–3`..`P17` | 9 abas (P1–3, P5, P6–7, P12–P17)     | JSONs temáticos de `public/data/`                     | agente                                               | agente              |

## Requirements

- CHRT-001 (must): O aplicativo implementa as 10 cenas guiadas em D3 v7 e o painel BI da cena 11 cobrindo 100% da matriz de rastreabilidade (A1–A13, dispersão rapidez × revisão, A4, P4, P8, P9, P10–11 e gaveta P1–P17).
- CHRT-002 (must): Cada cartão do BI declara explicitamente a que filtros reage e mostra aviso "ignora … (sem dado)" quando um filtro ativo não se aplica ao recorte do cartão.
- CHRT-003 (must): Os gráficos do BI reagem a `focusFilters` / `focusAgents` do `FilterContext` e participam do hover coordenado via `hoverStore`.
- CHRT-004 (must): Os gráficos por repositório filtram com `matchRepo`; os agregados por repositório cobrem todo o intervalo dos dados e não são recalculados por período.
- CHRT-005 (must): Todo gráfico Vega-Lite é renderizado via `VegaChart` com suporte a `theme="navy"` (padrão, com eixos `#C9D1E2` ≥ 12 px, títulos `#FFFFFF`, grade `rgba(255,255,255,0.14)`, fundo transparente) ou `theme="light"`, usando `src/lib/colors.ts`.
- CHRT-006 (must): O rodapé cita a fonte (AIDev, 24/12/2024 a 31/03/2026), declara o recorte universo (7,69 mi PRs) × curado ≥100★ (361 mil PRs), marca meses parciais (`2024-12`, 8 dias) e distingue a auditoria histórica (`detection_gap.json`, mar–set/2025) da análise interna P18 (`claude_filter_coverage.json`), nunca somando as duas.
- CHRT-007 (should): Gráficos com brush interno remontam quando `resetToken` muda.
- CHRT-008 (must): Agregações de dados são funções puras exportadas em `src/data/aggregations.ts` e testadas em Vitest (`tests/data/numberVerification.test.ts`).
- CHRT-009 (must): `MonthlyChart` identifica visualmente como parcial o mês de borda incompleto (`2024-12`) sem extrapolar contagens. `HourlyActivityChart` informa que dia e hora são apresentados conforme os campos recebidos no pipeline (proveniência do fuso não confirmada).
- CHRT-010 (must): `OutcomesChart` explicita que o percentual de cada barra usa todos os PRs do agente (`total_agent`, incluindo abertos); o tooltip exibe separadamente a taxa entre resolvidos (`merged / (merged + closed)`).
- CHRT-011 (must): `NetworkChart` exibe matriz de agentes × repositórios (top 100 da rede) com escala raiz quadrada sequencial sobre navy (`NAVY_SEQUENTIAL_SCALE`), agrupando compartilhados (grau ≥ 2) e exclusivos (grau 1).
- CHRT-012 (must): Em `LanguagesChart` (A9), a taxa de merge usa resolvidos (`merged / (merged + closed)`) e omite células com `n < 30`, declarando a base na legenda.

## Verification

- `bun run test`, `bun run build`, `bun run lint` e inspeção visual em `1440×900`.

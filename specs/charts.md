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
- CHRT-013 (must): Cores de desfecho (`OUTCOME_COLORS`) nunca reutilizam matizes de agente: são neutros com luminância ordenada (integrado > fechado sem merge > aberto), cada um com contraste ≥ 3:1 sobre `#232C45`. Em `OutcomesChart` (A5) os rótulos de % só aparecem em segmentos ≥ 10% (o valor segue no tooltip), com texto ≥ 4,5:1 sobre o segmento, e a legenda fica abaixo das barras.
- CHRT-014 (must): Nenhum texto de gráfico do BI é cortado ou sobreposto em 1024×768, 1280×720 e 1440×900: `LanguagesChart` põe a legenda de gradiente abaixo da grade e quebra nomes de agente com espaço em duas linhas; `ClaudeCoverageBiChart` (P18) usa título de eixo Y curto ("PRs por mês") e `labelLimit` que comporta o rótulo de sinal mais longo; `ScatterChart` (A11) mostra 3 referências de tamanho (100 · 1.000 · 10.000) com símbolos claros contornados; `RepositoriesChart` (A10) usa legenda HTML de agente principal que quebra linha e lista os 6 agentes (clique alterna o agente).

## Verification

- `bun run test`, `bun run build`, `bun run lint` e inspeção visual em `1440×900`.

## Rodada 2 — rótulos (Scene 11 BI)

- CHRT-015 (must): Rótulos dos cartões A12, A13, `+` e P4/P8/P10–11 não são cortados nem sobrepostos em 1280×720 e 1440×900: `ParetoChart` (A12) mostra no eixo X só as posições 1 · 5 · 10 · 15 · 20 · 25 com título curto ("Posição no ranking de PRs") e legenda de agente abaixo do gráfico, mantendo o eixo duplo; `NetworkChart` (A13) trunca nomes de repositório em 18 caracteres com reticências (nome completo no `<title>`), reserva altura para que o rótulo rotacionado mais longo não alcance os títulos de grupo e margem à direita para a última coluna; `SpeedVsReviewChart` (`+`) posiciona o rótulo de cada agente por lado fixo (Devin e Jules à esquerda, Claude Code acima, Cursor abaixo) para separar os pares próximos; os dumbbells de P4, P8 e P10–11 reservam `padding` à direita para os rótulos de valor, usam títulos de eixo curtos, o eixo log de P4 tem um tick por década, o rótulo de P10 (seguidores) começa após o ponto mais à direita e a legenda de estados de P8 fica abaixo, sem `labelLimit`.

## Rodada 3 — coerência entre gráficos

- CHRT-016 (must): Todos os números de gráficos (Vega-Lite e D3) usam o formato pt-BR (milhar "." e decimal ","; ex.: 14.000 · 0,5). O locale vem de um único ponto, `src/lib/locale.ts`: `VegaChart` injeta `PT_BR_VEGA_LOCALE` em `config.locale` de todo spec (eixos, legendas, textos e tooltips) e os formatadores D3 (`formatInt`, `formatDecimal`) usam o mesmo `d3.formatLocale`.
- CHRT-017 (must): `MergeBoxplotChart` (A8) segue a cena 8: caixa = 25% a 75% (Q1–Q3), traço amarelo = mediana e linha fina até o P90; mínimo e máximo aparecem só no tooltip, e o texto do cartão usa o mesmo vocabulário da cena 8.
- CHRT-018 (must): Tipos de revisão usam uma única paleta (`REVIEW_TYPE_COLORS`, da qual deriva `REVIEW_NAVY_COLORS`) no cartão A7 e na cena 10: nenhuma → só bots → humana com luminância crescente (cada uma ≥ 3:1 sobre `#232C45`, vizinhas ≥ 1,8:1 e separadas por traço navy), "pedindo mudanças" em amarelo (hachurado na cena 10) e "não classificado" em cinza neutro; nenhuma cor de agente é reutilizada.
- CHRT-019 (must): `ClaudeCoverageBiChart` (P18) rotula os meses como no restante do app ("fev/25", `PT_BR_MONTH_LABEL_EXPR`), sem rotação, omitindo rótulos alternados quando não cabem; o tooltip usa o mesmo rótulo.
- CHRT-020 (must): Na gaveta P6, as barras de Gini são ordenadas do maior para o menor, com eixo de 5 ticks (0,00 · 0,25 · 0,50 · 0,75 · 1,00); o esmaecimento depende apenas de foco/hover, e sair de um ponto da curva de Lorenz limpa o hover e o tooltip.

## Rodada final — rótulos restantes e helpers

- CHRT-021 (must): Os ajustes de layout dos cartões P4, P8 e P10–11 (padding à direita, ticks por década no log de P4, títulos curtos, legenda de P8 abaixo e rótulo de P10 após o ponto mais à direita) vivem nos builders de `questionCardHelpers.ts`; os componentes de cartão não reescrevem specs.
- CHRT-022 (must): No cartão A4, o eixo X mostra só o mês abreviado ("mar") com o ano no título ("2025"); a legenda lista apenas os agentes auditados (Claude Code, Codex, Devin); pontos com base AIDev < 500 PRs (`SMALL_BASE_THRESHOLD`, mesma regra da cena 2) ficam mais claros e o tooltip mostra o n ("n (PRs no AIDev)"); o gráfico de total tem domínio até 15× e título curto, para que "10,85×" caiba.
- CHRT-023 (must): Na gaveta P1–3, o eixo de % da distribuição vai de 0 a 100 (sem tick 110) com folga à direita para o rótulo; a legenda "Tamanho" das equipes fica abaixo do gráfico; equipes e bots externos reservam padding à direita para os rótulos de valor.
- CHRT-024 (must): `MonthlyChart` rotula meses como "dez/24", no mesmo formato das cenas e dos demais cartões.

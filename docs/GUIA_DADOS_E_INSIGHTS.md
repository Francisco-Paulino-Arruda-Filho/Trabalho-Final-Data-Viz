# Guia de Dados, Perguntas e Roteiro Unificado para o Front-end (`public/`)

Este guia conecta cada visualização/pergunta do projeto ao arquivo JSON correspondente em `./data/`, detalha **como consumir as chaves**, resume o **insight principal** observado, documenta as **13 visualizações já existentes no dashboard** (Bloco A) junto às **18 perguntas analíticas** (P1–P18, Bloco B e Seção 3) e organiza tudo em um **roteiro de apresentação guiada em 6 atos** para unificar os protótipos sem deixar nenhuma visão de fora.

---

## 1. Visão geral e como consumir (`./data/`)

- **Caminho relativo no front-end:** todos os arquivos ficam em `./data/<nome>.json` (a partir da raiz `public/`).
- **Período coberto (snapshot 2026):** `2024-12-24` → `2026-03-31` (UTC).
- **Dois recortes distintos (sempre declarar no subtítulo do gráfico):**
  - **Curado (`≥100★`):** `361.296` PRs em `25.402` repositórios com ≥ 100 estrelas (tem revisões, comentários, commits, diffs e issues).
  - **Universo (`all_*`):** `7.685.281` PRs em `957.209` repositórios únicos (metadados de criação, merge, repositório e usuário; sem histórico de revisões/diffs).
- **Arquivo complementar exclusivo do repositório principal:** `./data/detection_gap.json` sustenta a auditoria externa histórica de cobertura do Claude Code na janela `mar–set/2025` (comparação AIDev × busca no GitHub com controles `Codex` e `Devin`). Esse arquivo não é gerado pelo exportador do snapshot 2026 e deve ser preservado como evidência histórica separada (sem misturar suas contagens com o snapshot 2026).
- **Mudança de top 12 linguagens no snapshot 2026:** em `meta.json` e `languages.json`, o top 12 do snapshot 2026 substituiu `Kotlin` e `Ruby` por `Shell` e `Swift` (além de `Outras` e `Desconhecida`).
- **Atenção ao fuso horário em `hourly_activity.json`:** o snapshot 2026 descreve as horas como UTC, enquanto o contrato atual do dashboard (`CHRT-009` em `specs/charts.md`) exige confirmar a proveniência antes de rotular o eixo como UTC, horário local ou outro fuso. Caso ainda não esteja validado no pipeline ativo, manter a nota de fuso não confirmado.
- **Nomes padronizados dos agentes:** `Codex`, `Copilot`, `Claude Code`, `Cursor`, `Jules`, `Devin`.
- **Paleta oficial unificada (Okabe-Ito, sincronizada com `src/lib/colors.ts`):**
  - `Codex`: `#0072B2`
  - `Copilot`: `#D55E00`
  - `Claude Code`: `#8C6D00`
  - `Cursor`: `#009E73`
  - `Jules`: `#CC79A7`
  - `Devin`: `#6B5B95`
- **Padrão de consumo em JS/React:**
  ```js
  const res = await fetch("./data/claude_filter_coverage.json")
  const data = await res.json()
  ```
  > **Atenção de performance:** `./data/repositories.json` (~5,0 MB, 25.402 itens) e `./data/hourly_activity.json` (~2,3 MB, 34.403 itens) são maiores e estão compactados; carregue-os sob demanda (lazy load) apenas quando o usuário abrir esses atos/gráficos.
- **Como regenerar os JSONs a partir dos parquets (`data/`):**
  ```bash
  uv run python scripts/export_frontend_data.py
  ```

---

## 2. Tabela-índice rápida

| Bloco / Pergunta                                     | Arquivo em `./data/`                      | Chave principal                                                                      | Recorte                                                        | Visualização atual no dashboard                                                      |
| ---------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Metadados globais e catálogo                         | `./data/meta.json`                        | objeto raiz                                                                          | Curado + Universo                                              | Cabeçalho e filtros globais (`App.tsx`)                                              |
| Auditoria histórica de detecção (Claude Code)        | `./data/detection_gap.json`               | array raiz (`query`, `month`, `aidev`, `search`)                                     | Universo histórico (`mar–set/2025`, arquivo exclusivo do repo) | `DetectionGapChart` (+ auxiliar `DetectionRatioChart`)                               |
| Volume mensal (curado)                               | `./data/monthly_agents.json`              | array raiz                                                                           | Curado (≥100★)                                                 | `MonthlyChart`                                                                       |
| Desfechos (`merged`/`closed`/`open`)                 | `./data/outcomes.json`                    | array raiz                                                                           | Curado (≥100★)                                                 | `OutcomesChart`                                                                      |
| Tempo até merge e ECDF                               | `./data/merge_times.json`                 | `summary`, `ecdf`                                                                    | Curado (≥100★)                                                 | `MergeTimesChart` (ECDF) e `MergeBoxplotChart` (quartis)                             |
| Calendário diário contínuo                           | `./data/calendar.json`                    | array raiz                                                                           | Curado (≥100★)                                                 | `CalendarChart`                                                                      |
| Linguagens × agente × desfecho                       | `./data/languages.json`                   | array raiz                                                                           | Curado (≥100★)                                                 | `LanguagesChart`                                                                     |
| Tabela/métricas de repositórios                      | `./data/repositories.json`                | array raiz                                                                           | Curado (≥100★)                                                 | `RepositoriesChart`, `ScatterChart`, `ParetoChart` e `NetworkChart`                  |
| Matriz/rede agente–repositório (Top 100)             | `./data/agent_repository_network.json`    | `nodes`, `edges`                                                                     | Curado (≥100★)                                                 | `NetworkChart`                                                                       |
| Tipo de revisão por PR                               | `./data/review_types.json`                | array raiz                                                                           | Curado (≥100★)                                                 | `ReviewTypesChart`                                                                   |
| Heatmap dia × hora                                   | `./data/hourly_activity.json`             | array raiz                                                                           | Curado (≥100★)                                                 | `HourlyActivityChart`                                                                |
| **P1–P3:** Múltiplos agentes e equipes               | `./data/multi_agent_teams.json`           | `summary`, `distribution`, `top_teams`, `external_ai_bots`                           | Curado (≥100★)                                                 | Nova visão do roteiro (Ato 5)                                                        |
| **P4–P5:** Velocidade até merge e correções          | `./data/corrections_before_merge.json`    | `merge_time_slices`, `fixes`                                                         | Universo + Curado                                              | Nova visão do roteiro (Ato 3; P4 dialoga com `MergeBoxplotChart`)                    |
| **P6–P7:** Pareto/Gini e top repositórios            | `./data/repo_pareto.json`                 | `audit`, `checkpoints`, `curves`, `top_repos_*`                                      | Universo + Curado                                              | Nova visão do roteiro (Ato 5; complementa `ParetoChart` e `RepositoriesChart`)       |
| **P8:** Estados de revisão e confiabilidade          | `./data/review_reliability.json`          | `states`, `reliability`                                                              | Curado (≥100★)                                                 | Nova visão do roteiro (Ato 4; complementa `ReviewTypesChart`)                        |
| **P9:** Atividade diária, picos e dia da semana      | `./data/daily_activity_universe.json`     | `daily`, `peaks_by_agent`, `peaks_overall`, `weekday_profile`                        | Universo (`all_*`)                                             | Nova visão do roteiro (Ato 2; complementa `CalendarChart` e `HourlyActivityChart`)   |
| **P10–P11:** Migração 2025→2026 e perfil             | `./data/developer_migration_profile.json` | `bot_audit`, `loyalty`, `transitions_2025_2026`, `account_cohorts`, `follower_tiers` | Universo (humanos)                                             | Nova visão do roteiro (Ato 6)                                                        |
| **P12–P13:** Testes, adições/deleções e revisor IA   | `./data/tests_bloat_ai_reviewers.json`    | `tests_and_balance`, `ai_reviewer_effect`, `human_x_ai_control`                      | Curado (≥100★)                                                 | Nova visão do roteiro (Ato 3 e Ato 4)                                                |
| **P14:** PRs ligados a Issues                        | `./data/issues_resolution.json`           | `by_agent`, `by_source`                                                              | Curado (≥100★)                                                 | Nova visão do roteiro (Ato 3)                                                        |
| **P15–P17:** Muro das estrelas, linguagens e inline  | `./data/stars_languages_inline.json`      | `stars_wall`, `languages_universe`, `inline_by_agent`, `inline_top_extensions`       | Universo + Curado                                              | Nova visão do roteiro (Ato 4 e Ato 5; complementa `ScatterChart` e `LanguagesChart`) |
| **P18:** Subrepresentação e cobertura do Claude Code | `./data/claude_filter_coverage.json`      | `coverage_venn`, `universe_share`, `monthly_signals`, `curated_bias`                 | Universo + Curado                                              | Nova visão do roteiro (Ato 1; continua `DetectionGapChart`)                          |

---

## 3. Destaque Metodológico — Auditoria Histórica (`detection_gap.json`) + P18 (`claude_filter_coverage.json`)

### Parte 1 · Descoberta do sub-registro via busca externa (`./data/detection_gap.json` — exclusivo do repositório principal)

- **Componentes atuais:** `DetectionGapChart` (principal) e `DetectionRatioChart` (auxiliar de razão `Busca ÷ AIDev`).
- **O que mostra:** compara mês a mês (`2025-03` a `2025-09`) a contagem original do AIDev no universo completo com a busca pela assinatura `"Generated with [Claude Code]"` na descrição do PR (`Q2`), usando `Codex` (`C1`) e `Devin` (`C2`) como controles de calibração e `Q1` como réplica da consulta original do AIDev.
- **Papel no roteiro:** abre o **Ato 1** explicando _como_ o viés de detecção foi descoberto externamente e por que não se pode interpretar o volume do Claude Code em snapshots antigos sem correção (com alerta automático caso algum controle saia da faixa `0,8–1,2×` na maioria dos meses).
- **Regra de separação:** nunca misturar os números de `detection_gap.json` com `claude_filter_coverage.json`; são janelas e fontes distintas (auditoria externa histórica vs auditoria interna do snapshot 2026).

### Parte 2 · Mitigação confirmada e salto de cobertura no snapshot 2026 (`./data/claude_filter_coverage.json` — P18)

#### O problema original e o que foi resolvido

1. **Por que o Claude Code aparecia subrepresentado nos artigos/snapshots antigos (AIDev v4):** ao contrário de `Codex`, `Copilot`, `Devin` e `Jules` (que usam prefixos fixos de branch ou contas bot dedicadas), o Claude Code abre PRs na conta do próprio desenvolvedor. A coleta original buscava apenas `"Co-Authored-By: Claude"` — deixando de fora a maioria dos PRs que traziam `"Generated with [Claude Code]"` na descrição.
2. **Verificação da mitigação via filtro melhorado + atualização oficial dos autores:** auditamos o ganho desse filtro ampliado e confirmamos que o snapshot atualizado em `data/` **já incorpora essa coleta ampliada** (`1.567.100` PRs de `Claude Code` no universo total, atingindo `673.792` PRs só em março/2026 — **1º lugar mensal** à frente do `Codex` com `556.940`). Todos os demais JSONs desta pasta já saem desse snapshot atualizado e completo.

#### Como usar no front-end (`./data/claude_filter_coverage.json`)

- `coverage_venn`: 3 recortes (`Universo total (all_*)`, `Universo mar–set/2025`, `Curado (≥100★)`) para montar barras 100% empilhadas (`so_coauth`, `ambos`, `ganho_liquido`, `outros`) e cartões KPI (`cob_antigo_pct`, `cob_uniao_pct`, `fator_ganho`).
- `universe_share`: comparação direta de participação no universo (`share_antigo_pct` vs `share_atual_pct`).
- `monthly_signals`: série mensal (`month`, `so_coauth`, `ambos`, `ganho_liquido`, `outros`, `total`) para barras empilhadas mostrando a explosão capturada pelo filtro ampliado.
- `curated_bias`: 2 linhas (`Sinal antigo (Co-Authored-By)` vs `Somente ampliado`) com `prs`, `merge_rate_pct` e `med_merge_h`.

#### Insights verificados

- **Salto de cobertura:**
  - **Universo total (`all_*`):** filtro antigo capturava apenas **4,06%** (`63.690`); com a união (`Co-Authored-By` OU `Generated with...`), sobe para **99,43%** (`1.558.134`, ganho líquido de **+1.494.444** PRs, fator **24,46×**).
  - **Janela `mar–set/2025` (spec de auditoria):** sobe de **7,33%** (`9.985`) para **99,55%** (`135.702`, fator **13,59×**).
  - **Curado (`≥100★`):** sobe de **5,08%** (`8.767`) para **99,57%** (`171.858`, fator **19,60×**).
- **Mudança no peso do universo:** sem o filtro ampliado, o `Claude Code` pareceria ter apenas **1,03%** dos PRs; com os dados atualizados, representa **20,39%** de todo o dataset (`7.685.281` PRs).
- **Viés comportamental do filtro antigo:** no curado, o subconjunto capturado apenas pelo sinal antigo tinha menor taxa de merge (**65,68%** vs **72,07%**) e levava **3,6× mais tempo** até o merge (mediana **3,374h** vs **0,928h**).

---

## 4. Catálogo Completo de Visões, Perguntas e Insights

### Bloco A — As 13 Visualizações Existentes no Dashboard (Curado ≥100★ + Auditoria)

Este bloco detalha os componentes já implementados em `src/components/charts/` (e especificados em `specs/charts.md`), seus modos interativos e sua relação com as perguntas P1–P18 para que o protótipo guiado não perca nenhuma visão exclusiva deste repositório.

#### A1 · Atividade diária (`CalendarChart` · `./data/calendar.json`)

- **Pergunta:** Em que dias cada agente esteve mais ativo?
- **Codificação e escala:** calendário em grade (`semana × dia da semana`), `463` dias contínuos (`2024-12-24` a `2026-03-31`) no snapshot 2026; cor sequencial em escala **symlog** (evita que picos do Codex apaguem os demais dias).
- **Interações:** reage a `agente` (assume a cor do agente quando 1 está selecionado) e **define `período`** por brush/arraste.
- **Relação com P1–P18:** **exclusiva do dashboard** no recorte Curado; complementa os _small multiples_ diários no Universo de **P9**.

#### A2 · Volume mensal por agente (`MonthlyChart` · `./data/monthly_agents.json`)

- **Pergunta:** Como a adoção de cada agente evolui e quando passa a ter volume relevante?
- **Codificação e modos:** linhas temporais por agente com **3 modos alternáveis**: `Volume`, `Volume (log)` e `Participação (%)`. Marca os meses de borda parciais com **círculos vazados** (`CHRT-009`), sem extrapolar dias fora da cobertura.
- **Interações:** reage a `agente` e `período`; clique seleciona agente, hover emite destaque global e arraste na série define `período`.
- **Relação com P1–P18:** **exclusiva do dashboard** — nenhuma pergunta P1–P18 traz a evolução mensal comparada dos 6 agentes no mesmo gráfico.

#### A3 · Atividade por dia e horário (`HourlyActivityChart` · `./data/hourly_activity.json`)

- **Pergunta:** Em quais dias da semana e horários os PRs são mais frequentes?
- **Codificação:** mapa de calor **7×24** (`dia da semana × hora 0..23`) em escala sequencial `tealblues`.
- **Interações e nota metodológica:** reage a `agente` e `período`. Seguir `CHRT-009` quanto ao fuso horário (confirmar proveniência antes de rotular como UTC).
- **Relação com P1–P18:** **exclusiva do dashboard** — **P9** traz apenas dia da semana (`weekday_profile`), sem o detalhamento horário de 24h.

#### A4 · Claude Code: AIDev × busca no GitHub (`DetectionGapChart` + auxiliar `DetectionRatioChart` · `./data/detection_gap.json`)

- **Pergunta:** Quanto do Claude Code fica fora do dataset por causa do método de detecção?
- **Codificação:** barras mensais lado a lado (`AIDev` vs `Busca`) na mesma escala linear, com KPI de razão em destaque e aviso de calibração caso os controles `Codex` (`C1`) ou `Devin` (`C2`) saiam da faixa `0,8–1,2×`. `DetectionRatioChart` complementa com linhas da razão `Busca ÷ AIDev`. Não reage a filtros globais.
- **Relação com P1–P18:** **exclusiva do repositório principal**; forma o par narrativo com **P18** (`claude_filter_coverage.json`).

#### A5 · Desfecho dos PRs (`OutcomesChart` · `./data/outcomes.json`)

- **Pergunta:** Quais agentes têm mais PRs aceitos e quais têm mais fechados sem merge?
- **Codificação e modos:** barras empilhadas por agente (`merged`, `closed`, `open`) com alternância **Proporção / Quantidade**. Explicita (`CHRT-010`) que as fatias usam **todos os PRs do agente (`total_agent`, incluindo abertos)** como denominador, enquanto o tooltip mostra separadamente a taxa de merge sobre **PRs resolvidos (`merged / (merged + closed)`)**.
- **Interações:** reage a `agente`, clique alterna agente e emite hover coordenado.
- **Relação com P1–P18:** **exclusiva do dashboard** como visão completa dos 3 estados (`merged`/`closed`/`open`).

#### A6 · Tempo até o merge (`MergeTimesChart` · `./data/merge_times.json`, chave `ecdf`)

- **Pergunta:** Quanto tempo leva para um PR ser aceito e isso varia entre agentes?
- **Codificação:** curva **ECDF contínua** em eixo horizontal logarítmico (`ttm_hours`) com até 300 pontos por agente, mostrando toda a cauda da distribuição sem escolha arbitrária de bins.
- **Interações:** reage a `agente`, clique alterna agente e emite hover coordenado.
- **Relação com P1–P18:** **exclusiva do dashboard** (P4 mostra quartis comparando Universo vs Curado, sem curva ECDF).

#### A7 · Tipos de revisão por agente (`ReviewTypesChart` · `./data/review_types.json`)

- **Pergunta:** Como a participação humana e de bots varia entre os agentes?
- **Codificação e modos:** barras empilhadas (`none`, `bot_only`, `human`, `human_changes`) com alternância **Proporção / Quantidade**, excluindo auto-contas de bot do próprio agente.
- **Interações:** reage a `agente`, clique alterna agente e emite hover coordenado.
- **Relação com P1–P18:** complementa **P8** (`review_reliability.json`): A7 mostra _quem revisa_ no nível do PR; P8 detalha os _estados das revisões_ e a relação com taxa de merge.

#### A8 · Distribuição do tempo até merge (`MergeBoxplotChart` · `./data/merge_times.json`, chave `summary`)

- **Pergunta:** Além da mediana, quão dispersos são os tempos de integração?
- **Codificação:** resumo tipo boxplot em escala logarítmica (`min`–`max`, caixa `q1`–`q3`, traço `median`), sem pontos individuais de outliers.
- **Interações:** reage a `agente`; clique na caixa alterna agente.
- **Relação com P1–P18:** maior sobreposição temática com **P4** (`corrections_before_merge.json`). Na apresentação guiada, pode ser **substituído/evoluído pelo dumbbell IQR de P4 (Universo vs Curado)** mantendo `MergeTimesChart` (ECDF) como visão de distribuição completa, ou preservado no modo exploratório.

#### A9 · Aceitação por linguagem (`LanguagesChart` · `./data/languages.json`)

- **Pergunta:** A taxa de aceitação muda conforme a linguagem?
- **Codificação:** mapa de calor `linguagem × agente` (Top 12 linguagens + `Outras` + `Desconhecida`) mostrando a **taxa de merge entre resolvidos** e rótulo numérico na célula (com indicação quando `resolved < 30`).
- **Interações:** reage a `agente` e **define `linguagem`** ao clicar.
- **Relação com P1–P18:** complementa **P16** (`languages_universe`): P16 mostra _em quais linguagens cada agente atua_ no Universo; A9 mostra _qual é a taxa de aceitação_ em cada linguagem no Curado.

#### A10 · Repositórios com mais PRs (`RepositoriesChart` · `./data/repositories.json`)

- **Pergunta:** A atividade está distribuída entre muitos repositórios ou concentrada em poucos?
- **Codificação:** ranking horizontal dos Top 15 repositórios filtrados, colorido por `main_agent`, com valor exato e tooltip com taxa de merge, estrelas, linguagem e `% review humano`.
- **Interações:** reage a `agente`, `linguagem`, `estrelas` e **`ocultar dominantes` (`n_pr ≥ 1.000`)**; **define `repositório`**.
- **Relação com P1–P18:** complementa **P7** (`repo_pareto.json`): P7 traz rankings fixos Universo vs Curado; A10 permite exploração filtrada e remoção de dominantes.

#### A11 · Popularidade × aceitação (`ScatterChart` · `./data/repositories.json`)

- **Pergunta:** A taxa de aceitação muda conforme a popularidade (estrelas) do repositório?
- **Codificação:** dispersão por repositório (`x = estrelas` em log, `y = taxa de merge`, `tamanho = PRs`, `cor = main_agent`), filtrando ruído por `mínimo de PRs resolvidos` (padrão `10`).
- **Interações:** reage a `agente`, `linguagem`, `ocultar dominantes` e `repositório`; **define `estrelas`** via brush horizontal.
- **Relação com P1–P18:** complementa **P15** (_Muro das estrelas_): P15 mostra a queda agregada no Universo de `0★` a `>10k★`; A11 revela a dispersão real e os outliers entre repositórios `≥100★`.

#### A12 · Concentração de PRs por repositório — Pareto (`ParetoChart` · `./data/repositories.json`)

- **Pergunta:** Qual parcela dos PRs está concentrada nos repositórios mais ativos?
- **Codificação:** barras dos Top 25 repositórios ordenados por PRs + linha de **participação acumulada (%)** recalculada dinamicamente sobre o subconjunto filtrado.
- **Interações:** reage a `agente`, `linguagem`, `estrelas`, `ocultar dominantes` e `repositório`.
- **Relação com P1–P18:** complementa **P6** (`repo_pareto.json`): P6 entrega curva de Lorenz completa, Gini e checkpoints (Top 1%/10%/20%) em Universo e Curado; A12 mostra o Pareto reativo aos filtros globais.

#### A13 · Matriz agente–repositório (`NetworkChart` · `./data/agent_repository_network.json` + `./data/repositories.json`)

- **Pergunta:** Quais repositórios os agentes compartilham e quais são exclusivos de um agente?
- **Codificação (D3/SVG):** **matriz `agentes × repositórios`** (Top 100 repositórios) com rolagem horizontal — **não** usar grafo force-directed ou Sankey para este dado, pois a matriz (`CHRT-011`–`012`) elimina oclusão e separa explicitamente colunas **Compartilhados (`C`, grau ≥ 2)** e **Exclusivos (`E`, grau 1)**. Célula vazia significa ausência de relação; cor sequencial em escala raiz quadrada codifica a quantidade de PRs.
- **Interações:** reage a `agente`, `linguagem`, `estrelas` e `ocultar dominantes`; **define `agente` e `repositório`** e emite/consome hover coordenado.
- **Relação com P1–P18:** **exclusiva do dashboard** no nível de **repositório**; complementa **P1–P3**, que medem colaboração multiagente no nível de **PR**.

#### Camada de Interatividade Coordenada (para o modo exploratório / controles das cenas)

- **`FilterBar` (`src/components/FilterBar.tsx`):** filtros globais compartilhados (`agentes`, `período`, `linguagem`, `repositório`, `faixa de estrelas`, `ocultar dominantes ≥ 1.000 PRs`) + chips removíveis e botão de reset (`resetToken`).
- **`ComparisonBar` (`src/components/ComparisonBar.tsx`):** seleção rápida 1v1 (`Agente A` × `Agente B`) com prioridade sobre o filtro de agentes (`focusAgents`), esmaecendo os demais agentes (`0,12` de opacidade).
- **Destaque coordenado por hover (`src/context/hoverStore.ts` + `VegaChart`):** passar o mouse em um agente num gráfico esmaece os outros em todas as visões (`0,25` de opacidade) via `view.signal(...)`, **sem recriar gráficos nem perder brushes**.

---

### Bloco B — Novas Perguntas Analíticas (P1 a P17)

#### P1–P3 · Múltiplos agentes e equipes por PR

- **Arquivo:** `./data/multi_agent_teams.json` · **Recorte:** Curado (`≥100★`)
- **Como usar:** use `summary` para KPIs de destaque; `distribution` para gráfico de barras de `1..4` agentes; `top_teams` (barras horizontais ordenadas por `prs`, coloridas por `n_agents`); e `external_ai_bots` para tabela/callout complementar.
- **Relação com Bloco A:** complementa `NetworkChart` (A13) — aqui a co-ocorrência acontece dentro do **mesmo PR**, lá no **mesmo repositório**.
- **Insights:**
  - **P1:** **31.724** de 361.296 PRs (**8,78%**) envolvem **2 a 4 agentes** distintos do AIDev (unindo autor + revisões + comentários + commits).
  - **P2:** **91,22%** têm 1 agente, **8,27%** (29.890) têm 2 agentes, **0,48%** (1.746) têm 3 agentes e **0,02%** (88) têm 4 agentes.
  - **P3:** A dupla líder é **`Claude Code + Copilot`** (**13.572 PRs**, **42,78%** dos PRs multiagente), seguida de `Claude Code + Codex` (**5.593**) e `Copilot + Codex` (**3.858**). Entre trios e quartetos lideram `Claude Code + Copilot + Cursor` (**698**) e `Claude Code + Cursor + Devin + Codex` (**62**). Entre bots externos de review, `coderabbitai[bot]` aparece em **43.946 PRs** (12,16%).

#### P4–P5 · Tempo até merge e múltiplas correções

- **Arquivo:** `./data/corrections_before_merge.json` · **Recorte:** Universo + Curado (mergeados)
- **Como usar:** use `merge_time_slices` para dumbbell/intervalo IQR (`p25_h`, `median_h`, `p75_h` em escala log) comparando `Universo (all_*)` vs `Curado (>=100★)`; use `fixes` para barras agrupadas comparando `pct_gt1_commit`, `pct_cr_human` e `pct_fp_ge1`.
- **Relação com Bloco A:** P4 compara Universo vs Curado nos quartis de tempo (sobreposição direta com `MergeBoxplotChart` A8) e se aprofunda com a ECDF contínua de `MergeTimesChart` (A6).
- **Insights:**
  - **P4 (Velocidade):** **`Codex`** é o mais rápido nos dois recortes — mediana de **0,011h** (~40s; **93,79%** em <1h) no Universo e **0,067h** (~4 min; **74,76%** em <1h) no Curado. **`Copilot`** é o mais lento (**0,458h** no Universo; **2,357h** no Curado).
  - **P5 (Múltiplas correções):** **`Copilot`** lidera em múltiplos commits (**97,26%** com >1 commit; mediana 3,0 — influenciado pelo commit inicial de plano) e em pedidos humanos de mudança (**7,37%** com `CHANGES_REQUESTED`), seguido de **`Devin`** (**6,37%**). **`Claude Code`** lidera em force-pushes (**19,71%** com ≥1 `head_ref_force_pushed`).

#### P6–P7 · Concentração por repositório (Pareto) e Top repositórios

- **Arquivo:** `./data/repo_pareto.json` · **Recorte:** Universo (`957.209` repos; `44.547` PRs sem `repo_id` auditados em `audit`) + Curado
- **Como usar:** use `curves` (`pct_repos` × `pct_prs`) para curva de Lorenz/Pareto com `checkpoints` (anotações Top 1%/10%/20% e Gini); use `top_repos_universe` e `top_repos_curated` para barras horizontais coloridas por `dominant_agent`.
- **Relação com Bloco A:** traz a visão macro (Lorenz/Gini em Universo + Curado), enquanto `ParetoChart` (A12) e `RepositoriesChart` (A10) permitem filtrar dinamicamente o recorte Curado (inclusive ocultando dominantes `≥1.000 PRs`).
- **Insights:**
  - **P6 (Pareto):** Concentração extrema (muito além de 80/20): o **Top 1%** dos repositórios concentra **35,92%** dos PRs, o **Top 10%** concentra **72,28%** e o **Top 20%** concentra **82,66%** (**Gini = 0,7732**). `Codex` é o mais concentrado (**Gini = 0,7991**) e `Cursor` o mais disperso (**Gini = 0,6555**).
  - **P7 (Top repos):** No Universo lideram `Zion-support/zion.app` (**23.212 PRs**, Cursor 90,6%) e `mochilang/mochi` (**13.461 PRs**, Codex 100%). No Curado (≥100★) lideram `mochilang/mochi` (**13.461**), `github/gh-aw` (**8.775**, Copilot 96,9%) e `openclaw/openclaw` (**5.248**, Claude Code 60,4%).

#### P8 · Tipos de revisão e hipótese de confiabilidade

- **Arquivo:** `./data/review_reliability.json` · **Recorte:** Curado (`≥100★`)
- **Como usar:** use `states` (filtrando `user_type` = `User` vs `Bot`) para barras 100% empilhadas de `APPROVED`/`COMMENTED`/`CHANGES_REQUESTED`/`DISMISSED`; use `reliability` para scatter (`pct_with_human_rev` × `merge_rate_all`) e barras comparando `merge_sem_rev` vs `merge_com_rev`.
- **Relação com Bloco A:** avança sobre `ReviewTypesChart` (A7) ao sair de "quem revisou o PR" para "qual foi o estado da revisão e como o merge muda com ou sem revisão humana" (evitando leitura causal).
- **Insights:**
  - Humanos (`User`) distribuem-se entre `COMMENTED` (**56,2%**), `APPROVED` (**36,4%**) e `CHANGES_REQUESTED` (**6,1%**); Bots (`Bot`) quase só comentam (**96,2%** `COMMENTED`).
  - **Menos revisões ≠ ferramenta mais confiável:** `Codex` (só **11,0%** revisados por humanos) e `Claude Code` (**27,0%**) têm alto merge mesmo _sem_ review no GitHub (**74,8%** e **68,1%** — uso solo/validação local), enquanto em `Copilot` e `Devin` (fluxo colaborativo com gate de review), o merge salta de **43,0% → 84,4%** e **38,5% → 88,1%** quando há revisão humana.

#### P9 · Atividade diária e ritmo semanal

- **Arquivo:** `./data/daily_activity_universe.json` · **Recorte:** Universo (`all_*`, UTC)
- **Como usar:** use `daily` para _small multiples_ (6 mini-séries com eixos Y independentes para `Codex` não achatar `Devin`/`Cursor`), anotando os pontos de `peaks_by_agent`; use `weekday_profile` para heatmap `agente × dia da semana`.
- **Relação com Bloco A:** complementa `CalendarChart` (A1, diário no Curado) e `HourlyActivityChart` (A3, matriz 7×24 no Curado com recorte por hora).
- **Insights:**
  - **Datas de pico:** `Codex` em `2025-06-04` (**27.336**), `Claude Code` em `2026-03-24` (**26.766**), `Copilot` em `2026-03-10` (**14.242**), `Jules` em `2026-01-25` (**6.203**), `Cursor` em `2025-10-13` (**3.425**) e `Devin` em `2026-03-25` (**874**).
  - **Ritmo semanal:** Cinco agentes têm pico na **terça-feira** (com `Devin` mais restrito a dias úteis: só **20,0%** no fim de semana). **`Jules`** é a exceção, com pico no **domingo** (**29,1%** da atividade no fim de semana).

#### P10–P11 · Migração entre agentes (2025→2026) e perfil dos desenvolvedores

- **Arquivo:** `./data/developer_migration_profile.json` · **Recorte:** Universo (contas humanas; `bot_audit` documenta que `Devin` 100%, `Jules` 99,99% e `Copilot` 98,74% usam contas bot)
- **Como usar:** use `transitions_2025_2026` para diagrama Sankey ou matriz de transição 4×4; `account_cohorts` para barras 100% empilhadas; `follower_tiers` para barras agrupadas de `merge_rate` por faixa de seguidores.
- **Insights:**
  - **P10:** **5,20%** (**20.774** de **399.474** devs humanos) usaram 2+ agentes. De 2025 para 2026, `Claude Code` reteve **91,2%** da base e atraiu **16,9%** dos usuários de `Codex` (3.271 devs) e **25,7%** dos de `Cursor` (1.037 devs). `Cursor` teve retenção de **49,5%**.
  - **P11:** **37,6%** dos usuários do `Claude Code` são veteranos (`<2016`), contra **15,0%** no `Codex` e **13,8%** no `Cursor`. Contas com `100+` seguidores têm menor taxa de merge que contas de `0` seguidores em `Codex` (**78,0%** vs **86,2%**) e `Claude Code` (**86,2%** vs **88,9%**).

#### P12–P13 · Testes automatizados, balanço de código e revisor de IA

- **Arquivo:** `./data/tests_bloat_ai_reviewers.json` · **Recorte:** Curado (`≥100★`)
- **Como usar:** use `tests_and_balance` para barras de `% PRs com teste`, delta de merge e barra 100% `pct_add_share` vs `pct_del_share`; use `ai_reviewer_effect` e `human_x_ai_control` para comparação em pares (`has_ai_review` 0 vs 1).
- **Insights:**
  - **P12:** `Codex` lidera em testes (**49,9%** dos PRs) e `Devin` tem a menor taxa (**32,2%**). Cinco agentes são fortemente aditivos (**63,9%–70,9%** de adições), enquanto **`Devin` é a única exceção com predomínio de deleções (63,1% deleções vs 36,9% adições)**.
  - **P13:** Revisão por bot de IA aumenta a média de commits até o merge em **todos** os agentes (e também no controle 2×2: sem humano `2,95 → 4,36` commits; com humano `4,58 → 6,51` commits).

#### P14 · PRs ligados a Issues

- **Arquivo:** `./data/issues_resolution.json` · **Recorte:** Curado (`≥100★`)
- **Como usar:** use `by_agent` para barras de `pct_com_issue`, comparação `merge_com_issue` vs `merge_sem_issue`, e range plot `i2pr_p25_h`–`i2pr_med_h`–`i2pr_p75_h`; use `by_source` (`body` vs `timeline`) para nota/detalhe.
- **Insights:** **`Claude Code`** (**25,2%**, 43.454 PRs) e **`Copilot`** (**19,2%**, 18.942 PRs) concentram os vínculos com issues (`Cursor` tem só **6,7%**). PRs com issue nem sempre têm maior merge (em `Codex` cai -22,6 pp) porque enfrentam tarefas reais mais difíceis. Da abertura da issue até o PR, `Devin` tem a menor mediana (**18,0h**), seguido de `Claude Code` (**33,7h**).

#### P15–P17 · Muro das estrelas, linguagens e revisão linha a linha

- **Arquivo:** `./data/stars_languages_inline.json` · **Recorte:** Universo (`P15`, `P16`) + Curado (`P17`)
- **Como usar:** use `stars_wall` para gráfico de linhas `star_bucket` (`0★` → `>10k★`) × `merge_rate` e `median_h`; `languages_universe` para heatmap `agente × Top 8 linguagens`; `inline_by_agent` e `inline_top_extensions` para barras duplas Humano vs Bot.
- **Relação com Bloco A:** **P15** (faixas no Universo) prepara o terreno para `ScatterChart` (A11, dispersão por repo em `≥100★`); **P16** (participação nas linguagens no Universo) dialoga com `LanguagesChart` (A9, taxa de merge por linguagem no Curado).
- **Insights:**
  - **P15 (Muro das estrelas):** de `0★` para `>10k★`, a taxa de merge despenca em todos os líderes (`Claude Code` **90,3% → 52,3%**, `Codex` **86,6% → 40,4%**, `Jules` **62,3% → 35,4%**), enquanto o tempo mediano salta de minutos para horas.
  - **P16 (Linguagens):** `TypeScript` e `Python` dominam (`Cursor` 39,9% e `Devin` 41,4% em TS; `Codex` 26,1% em Python), com nichos claros (`Copilot` 6,0% em `C#`, `Claude Code` 7,0% em `Rust` e 6,5% em `Go`).
  - **P17 (Comentários inline):** `Codex` recebe mais comentários inline humanos por PR revisado (**2,01**, com **57,0%** de respostas em thread), e `Jules`/`Copilot` lideram em bots (**4,16** e **3,39**). Extensões mais comentadas: `.ts` (**41.629**), `.cs` (**37.939**), `.md` (**36.051**) e `.py` (**32.060**).

---

## 5. Roteiro da Apresentação Guiada (Estrutura Unificada em 6 Atos)

Para integrar o protótipo guiado com todas as visualizações deste repositório sem duplicação nem lacunas, recomenda-se o modelo **Martini Glass**: uma sequência guiada em **6 Atos** (com recortes e anotações de insight por cena) que desemboca em um capítulo final de **Exploração Livre** com os filtros coordenados (`FilterBar`, `ComparisonBar` e hover global).

### Ato 1 — Antes de confiar nos números (Metodologia e Cobertura)

1. **Cena 1.1 · A pista externa (`DetectionGapChart` + auxiliar `DetectionRatioChart` · `./data/detection_gap.json` · Histórico `mar–set/2025`):** mostra como a busca no GitHub revelou o sub-registro do Claude Code frente ao AIDev original, com `Codex` (`C1`) e `Devin` (`C2`) calibrando o método.
2. **Cena 1.2 · A correção no snapshot 2026 (`P18` · `./data/claude_filter_coverage.json` · Universo + Curado):** mostra o salto de cobertura de **4,06% → 99,43%** no Universo (fator **24,46×**), a mudança de participação (**1,03% → 20,39%**) e o viés de taxa de merge/tempo no filtro antigo (`curated_bias`).

### Ato 2 — Quando e em que ritmo eles trabalham (Adoção e Tempo)

1. **Cena 2.1 · Curva de adoção mensal (`MonthlyChart` · `./data/monthly_agents.json` · Curado `≥100★`):** evolução dos 6 agentes lado a lado (modos `Volume`, `Volume (log)` e `Participação (%)`, com meses de borda parciais marcados).
2. **Cena 2.2 · Ritmo diário, picos e semanas (`CalendarChart` · `./data/calendar.json` · Curado + `P9` · `./data/daily_activity_universe.json` · Universo):** combina o calendário em grade (seleção de período + escala symlog) com os _small multiples_ de picos no Universo e o contraste semanal (`terça-feira` na maioria vs **domingo** no `Jules`).
3. **Cena 2.3 · Janela de 24 horas (`HourlyActivityChart` · `./data/hourly_activity.json` · Curado `≥100★`):** heatmap `7×24` exclusivo do dashboard, respeitando a nota de fuso horário (`CHRT-009`).

### Ato 3 — O que acontece com os PRs (Desfecho, Velocidade e Atrito)

1. **Cena 3.1 · Panorama de desfechos (`OutcomesChart` · `./data/outcomes.json` · Curado `≥100★`):** distribuição completa `merged / closed / open` (Proporção vs Quantidade, diferenciando base total e taxa de merge entre resolvidos).
2. **Cena 3.2 · Velocidade até o merge (`P4` · `./data/corrections_before_merge.json` + `MergeTimesChart` · `./data/merge_times.json` · Universo + Curado):** compara quartis entre Universo e Curado (dumbbell IQR de P4, que substitui ou evolui o `MergeBoxplotChart`) e aprofunda na curva **ECDF contínua** (`MergeTimesChart`). _(Manter `MergeBoxplotChart` disponível se o usuário quiser comparar quartis isolados no modo exploratório.)_
3. **Cena 3.3 · Correções e atrito antes do merge (`P5` · `./data/corrections_before_merge.json` · Curado `≥100★`):** `>1 commit` (`Copilot` 97,26%), `CHANGES_REQUESTED` e `force-push` (`Claude Code` 19,71%).
4. **Cena 3.4 · Testes e balanço de código (`P12` · `./data/tests_bloat_ai_reviewers.json` · Curado `≥100★`):** proporção de PRs com testes (`Codex` 49,9%) e contraste adições vs deleções (exceção do `Devin`: 63,1% deleções).
5. **Cena 3.5 · Vínculo com Issues (`P14` · `./data/issues_resolution.json` · Curado `≥100★`):** taxa de vínculo (`Claude Code` 25,2%), impacto no merge e tempo `issue → PR`.

### Ato 4 — Revisão humana, bots e qualidade

1. **Cena 4.1 · Quem revisa cada agente (`ReviewTypesChart` · `./data/review_types.json` · Curado `≥100★`):** composição `none`, `bot_only`, `human`, `human_changes`.
2. **Cena 4.2 · Estados de revisão e hipótese de confiabilidade (`P8` · `./data/review_reliability.json` · Curado `≥100★`):** contraste `User` vs `Bot` e evidência de que menos revisões humanas não implica maior confiabilidade intrínseca (`Codex`/`Claude Code` em uso solo vs gate colaborativo de `Copilot`/`Devin`).
3. **Cena 4.3 · Efeito de revisores de IA (`P13` · `./data/tests_bloat_ai_reviewers.json` · Curado `≥100★`):** impacto na média de commits até o merge com controle 2×2 (sem humano `2,95 → 4,36`; com humano `4,58 → 6,51`).
4. **Cena 4.4 · Revisão linha a linha (`P17` · `./data/stars_languages_inline.json` · Curado `≥100★`):** comentários inline Humano vs Bot e extensões mais comentadas (`.ts`, `.cs`, `.md`, `.py`).

### Ato 5 — Onde a atividade se concentra e como os agentes coexistem (Ecossistema)

1. **Cena 5.1 · Popularidade e o "Muro das estrelas" (`P15` · `./data/stars_languages_inline.json` + `ScatterChart` · `./data/repositories.json` · Universo + Curado):** queda agregada de `0★ → >10k★` (P15) seguida da dispersão real e brush por faixa de estrelas nos repositórios `≥100★` (`ScatterChart`).
2. **Cena 5.2 · Linguagens de atuação × aceitação (`P16` · `./data/stars_languages_inline.json` + `LanguagesChart` · `./data/languages.json` · Universo + Curado):** onde cada agente atua no Universo (P16) vs qual é a taxa de aceitação por `linguagem × agente` no Curado (`LanguagesChart`).
3. **Cena 5.3 · Concentração extrema e dominantes (`P6–P7` · `./data/repo_pareto.json` + `ParetoChart` + `RepositoriesChart` · `./data/repositories.json` · Universo + Curado):** curva de Lorenz/Gini (`0,7732`) e Top repositórios fixos (P6–P7) combinados com Pareto e ranking interativos (incluindo o filtro `ocultar dominantes ≥ 1.000 PRs`).
4. **Cena 5.4 · Coexistência em PRs e em repositórios (`P1–P3` · `./data/multi_agent_teams.json` + `NetworkChart` · `./data/agent_repository_network.json` · Curado `≥100★`):** equipes no mesmo PR (**8,78%** multiagente, `coderabbitai[bot]` em 12,16%) junto à **matriz agente × repositório** separando compartilhados (`C`) e exclusivos (`E`).

### Ato 6 — Quem usa e para onde está indo + Exploração Livre

1. **Cena 6.1 · Migração entre agentes e perfil humano (`P10–P11` · `./data/developer_migration_profile.json` · Universo, contas humanas):** fluxo de transição 2025→2026 (retenção de 91,2% no `Claude Code`), auditoria de contas bot (`Devin`/`Jules`/`Copilot`), antiguidade da conta (`37,6%` veteranos `<2016` no `Claude Code`) e faixas de seguidores.
2. **Cena 6.2 · Exploração Livre (Martini Glass aberto):** painel completo com `FilterBar`, `ComparisonBar` (1v1) e destaque coordenado por hover sobre as visões interativas do Bloco A (com lazy load de `repositories.json` e `hourly_activity.json`).

---

### Matriz de Rastreabilidade (Cobertura 100%)

| Origem                             | Item                                             | Ato no Roteiro                                   |
| ---------------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| Dashboard atual (Bloco A)          | `DetectionGapChart` (+ `DetectionRatioChart`)    | Ato 1 (Cena 1.1)                                 |
| Dashboard atual (Bloco A)          | `MonthlyChart`                                   | Ato 2 (Cena 2.1)                                 |
| Dashboard atual (Bloco A)          | `CalendarChart`                                  | Ato 2 (Cena 2.2)                                 |
| Dashboard atual (Bloco A)          | `HourlyActivityChart`                            | Ato 2 (Cena 2.3)                                 |
| Dashboard atual (Bloco A)          | `OutcomesChart`                                  | Ato 3 (Cena 3.1)                                 |
| Dashboard atual (Bloco A)          | `MergeTimesChart` e `MergeBoxplotChart`          | Ato 3 (Cena 3.2) + Ato 6 (Exploração)            |
| Dashboard atual (Bloco A)          | `ReviewTypesChart`                               | Ato 4 (Cena 4.1)                                 |
| Dashboard atual (Bloco A)          | `ScatterChart`                                   | Ato 5 (Cena 5.1)                                 |
| Dashboard atual (Bloco A)          | `LanguagesChart`                                 | Ato 5 (Cena 5.2)                                 |
| Dashboard atual (Bloco A)          | `ParetoChart` e `RepositoriesChart`              | Ato 5 (Cena 5.3)                                 |
| Dashboard atual (Bloco A)          | `NetworkChart` (matriz C/E)                      | Ato 5 (Cena 5.4)                                 |
| Dashboard atual (Interação)        | `FilterBar`, `ComparisonBar`, `hoverStore`       | Ato 6 (Cena 6.2) e filtros contextuais nas cenas |
| Roteiro do ZIP (Seção 3 + Bloco B) | **P18** (`claude_filter_coverage.json`)          | Ato 1 (Cena 1.2)                                 |
| Roteiro do ZIP (Bloco B)           | **P9** (`daily_activity_universe.json`)          | Ato 2 (Cena 2.2)                                 |
| Roteiro do ZIP (Bloco B)           | **P4**, **P5**, **P12**, **P14**                 | Ato 3 (Cenas 3.2–3.5)                            |
| Roteiro do ZIP (Bloco B)           | **P8**, **P13**, **P17**                         | Ato 4 (Cenas 4.2–4.4)                            |
| Roteiro do ZIP (Bloco B)           | **P15**, **P16**, **P6–P7**, **P1–P3**           | Ato 5 (Cenas 5.1–5.4)                            |
| Roteiro do ZIP (Bloco B)           | **P10–P11** (`developer_migration_profile.json`) | Ato 6 (Cena 6.1)                                 |

### Checklist de Qualidade para o Protótipo Unificado

1. **Paleta única:** usar exclusivamente os 6 hex codes da Seção 1 (`src/lib/colors.ts`).
2. **Recorte explícito em toda cena:** sempre exibir no subtítulo se a métrica vem do **Curado (`≥100★`)**, **Universo (`all_*`)** ou **Auditoria histórica (`mar–set/2025`)**.
3. **Sem inferência causal:** nos dados observacionais (ex.: **P8** confiabilidade, **P13** revisor de IA, **P14** issues), descrever associações e hipóteses sem afirmar causalidade.
4. **Carregamento sob demanda:** lazy load de `repositories.json` (~5,0 MB) e `hourly_activity.json` (~2,3 MB) ao entrar nos respectivos atos/abas.

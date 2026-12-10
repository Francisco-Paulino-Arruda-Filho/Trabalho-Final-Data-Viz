# Visualizações atuais do dashboard

Inventário da aplicação na branch `main`, recapturado em 10 de dezembro de 2026 já com a **paleta oficial unificada** (`Claude Code` `#8C6D00`, `Codex` `#0072B2`, `Copilot` `#D55E00`, `Cursor` `#009E73`, `Devin` `#6B5B95`, `Jules` `#CC79A7`). As imagens mostram os cartões no estado inicial, em tela de 1440 × 1000 pixels, com os dados atualmente embarcados na aplicação. São referências para reaproveitar o desenho, a paleta e as perguntas no novo protótipo; não representam resultados recalculados com os JSONs do snapshot 2026.

**Atenção ao recorte:** a aplicação atual informa dados de 24/12/2024 a 24/10/2025, com meses de borda incompletos. O [guia de dados e insights](GUIA_DADOS_E_INSIGHTS.md) deste ZIP descreve um snapshot até 31/03/2026, com recortes curado (repositórios com pelo menos 100 estrelas) e universo. As contagens, a cobertura do Claude Code, o período e eventualmente os esquemas mudam entre as versões: conferir os arquivos e indicar o recorte antes de comparar resultados ou reutilizar componentes. Nesta versão 2 do ZIP, `public/data/detection_gap.json` também acompanha o pacote como evidência histórica separada (janela `mar–set/2025`), complementando `claude_filter_coverage.json` (P18) sem misturar suas bases.

As imagens são estáticas: não mostram tooltips, seleções, alternâncias e demais interações. A matriz agente–repositório tem rolagem horizontal, e sua imagem mostra a parte inicialmente visível.

## Quando cada agente entrou em cena

### 1. Atividade diária

**Pergunta:** Em que dias cada agente esteve mais ativo?  
**Visual:** calendário em grade, com intensidade de cor para quantidade de PRs. Filtra por agente e permite selecionar período.  
**Dados atuais / no ZIP:** `data/calendar.json`. O calendário pode ser reaproveitado com o recorte curado atualizado; `data/daily_activity_universe.json` abre a possibilidade de explorar a atividade no universo (P9).

![Atividade diária](visualizacoes/01-atividade-diaria.png)

### 2. Volume mensal por agente

**Pergunta:** Como a adoção de cada agente evolui e quando passa a ter volume relevante?  
**Visual:** linhas por agente, com alternativas de volume, escala logarítmica e participação; responde a agente e período.  
**Dados:** `data/monthly_agents.json`. A série atualizada permite observar a evolução do Claude Code, respeitando o recorte curado e a cobertura do novo período.

![Volume mensal por agente](visualizacoes/02-volume-mensal.png)

### 3. Atividade por dia e horário

**Pergunta:** Em quais dias da semana e horários os PRs são mais frequentes?  
**Visual:** mapa de calor de dia da semana × hora; responde a agente e período.  
**Dados:** `data/hourly_activity.json`. A aplicação atual declara o fuso desconhecido; o guia do ZIP descreve os dados novos como UTC. Confirmar a proveniência antes de rotular o novo gráfico.

![Atividade por dia e horário](visualizacoes/03-atividade-dia-horario.png)

## Quem a gente consegue ver?

### 4. Claude Code: AIDev × busca no GitHub

**Pergunta:** Quanto do Claude Code fica fora do dataset por causa do método de detecção?  
**Visual:** barras mensais lado a lado por fonte, com Codex e Devin como controles; não reage aos filtros globais.  
**Dados atuais / no ZIP:** `data/detection_gap.json` (incluído nesta v2 do ZIP como auditoria externa histórica de `mar–set/2025`). **Continuação no snapshot 2026:** `data/claude_filter_coverage.json` (P18 do guia) documenta os sinais de detecção, o ganho de cobertura e o viés do filtro anterior já mitigado. São análises complementares em janelas distintas: manter os recortes separados ao apresentar o arco completo no Ato 1.

![Claude Code: AIDev x busca no GitHub](visualizacoes/04-cobertura-claude.png)

## O que acontece com os PRs

### 5. Desfecho dos PRs

**Pergunta:** Quais agentes têm mais PRs aceitos e quais têm mais fechados sem merge?  
**Visual:** barras empilhadas por desfecho, em proporção ou quantidade; filtra por agente. O percentual dos segmentos inclui PRs abertos; a taxa de merge usa apenas PRs resolvidos.  
**Dados:** `data/outcomes.json`.

![Desfecho dos PRs](visualizacoes/05-desfecho-prs.png)

### 6. Tempo até o merge

**Pergunta:** Quanto tempo leva para um PR ser aceito e isso varia entre agentes?  
**Visual:** distribuição acumulada por agente, com tempo em escala logarítmica e destaque da mediana; filtra por agente.  
**Dados:** `data/merge_times.json`, seção `ecdf`. Para comparar universo e curado, consultar também `data/corrections_before_merge.json` (P4).

![Tempo até o merge](visualizacoes/06-tempo-merge.png)

### 7. Tipos de revisão por agente

**Pergunta:** Como a participação humana e de bots varia entre os agentes?  
**Visual:** barras empilhadas em proporção ou quantidade por categoria de revisão; filtra por agente.  
**Dados:** `data/review_types.json`. `data/review_reliability.json` permite aprofundar estados de revisão e relações com merge (P8), sem presumir causalidade.

![Tipos de revisão por agente](visualizacoes/07-tipos-revisao.png)

### 8. Distribuição do tempo até merge

**Pergunta:** Além da mediana, quão dispersos são os tempos de integração?  
**Visual:** resumo tipo boxplot com quartis, mediana e extremos em eixo logarítmico; filtra por agente.  
**Dados:** `data/merge_times.json`, seção `summary`. `data/corrections_before_merge.json` acrescenta comparações entre recortes (P4–P5).

![Distribuição do tempo até merge](visualizacoes/08-distribuicao-tempo-merge.png)

### 9. Aceitação por linguagem

**Pergunta:** A taxa de aceitação muda conforme a linguagem?  
**Visual:** mapa de calor linguagem × agente, com taxa de merge e valor na célula; filtra por agente e permite selecionar linguagem.  
**Dados:** `data/languages.json`. O guia também apresenta linguagens do universo em `data/stars_languages_inline.json` (P16); conferir as métricas antes de reutilizar a codificação.

![Aceitação por linguagem](visualizacoes/09-aceitacao-linguagem.png)

## Onde a atividade se concentra

### 10. Repositórios com mais PRs

**Pergunta:** A atividade está distribuída entre muitos repositórios ou concentrada em poucos?  
**Visual:** ranking de barras, com cor para agente principal; responde a agente, linguagem, estrelas e ocultação de dominantes e permite selecionar repositório.  
**Dados:** `data/repositories.json`. O ZIP traz também rankings por recorte em `data/repo_pareto.json` (P7).

![Repositórios com mais PRs](visualizacoes/10-repositorios-prs.png)

### 11. Popularidade × aceitação

**Pergunta:** A taxa de aceitação muda conforme a popularidade do repositório?  
**Visual:** dispersão com estrelas no eixo horizontal logarítmico, taxa de merge no vertical, tamanho por PRs e cor por agente principal. Permite selecionar faixa de estrelas.  
**Dados:** `data/repositories.json`. Para investigar faixas de estrelas no universo, consultar `data/stars_languages_inline.json` (P15), observando as diferenças de recorte e agregação.

![Popularidade x aceitação](visualizacoes/11-popularidade-aceitacao.png)

### 12. Concentração de PRs por repositório (Pareto)

**Pergunta:** Qual parcela dos PRs está concentrada nos repositórios mais ativos?  
**Visual:** barras de PRs por repositório e linha de participação acumulada no total filtrado.  
**Dados atuais:** `data/repositories.json`. `data/repo_pareto.json` acrescenta curvas e indicadores para universo e curado (P6–P7); conferir a definição dos denominadores.

![Concentração de PRs por repositório](visualizacoes/12-pareto.png)

### 13. Matriz agente–repositório

**Pergunta:** Quais repositórios os agentes compartilham e quais são exclusivos de um agente?  
**Visual:** matriz agente × repositório; intensidade da célula representa PRs e os grupos distinguem repositórios compartilhados e exclusivos. Permite selecionar agente ou repositório.  
**Dados:** `data/agent_repository_network.json` e `data/repositories.json`; a matriz atual cobre até 100 repositórios. A imagem mostra apenas as colunas visíveis no início da rolagem.

![Matriz agente–repositório](visualizacoes/13-matriz-agente-repositorio.png)

## Outras perguntas disponíveis no ZIP

O [guia completo](GUIA_DADOS_E_INSIGHTS.md) descreve dados e sugestões para ampliar o protótipo. Além das extensões indicadas acima, ele inclui equipes multiagente (P1–P3), migração e perfil de desenvolvedores (P10–P11), testes e revisores de IA (P12–P13), vínculos com issues (P14) e comentários em linhas de código (P17). Essas perguntas ainda não têm cartões próprios na aplicação atual. Antes de adotar os insights como conclusões, conferir definições, bases de comparação e limitações no guia e nos JSONs.

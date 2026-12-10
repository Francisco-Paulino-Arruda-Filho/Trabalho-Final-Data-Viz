# storytelling spec

## Purpose

Narrativa guiada em formato _Martini Glass_ (Segel & Heer) sobre agentes de código de IA abrindo pull requests no GitHub (dataset AIDev, 24/12/2024 a 31/03/2026). As cenas 1 a 10 conduzem o leitor por scroll vertical com um gráfico fixo (`position: sticky`) por cena cujos filtros mudam a cada insight; a cena 11 ("Sua vez") abre o painel de BI completo com visões coordenadas.

## Architecture

- **11 cenas, 49 insights** (+ passo 0 da capa = 50 passos achatados em `STEPS`), carregados de `src/data/storyScriptRaw.json` e tipados em `src/data/storyScript.ts`:
  1. `explosao` — Ato 2 · Adoção — Explosão — colunas empilhadas por mês (7 insights)
  2. `pista` — Ato 1 · Metodologia — Pista externa — barras AIDev × busca no GitHub (`detection_gap`, 4 insights)
  3. `detector` — Ato 1 · Metodologia — Detector — sinais de detecção do Claude Code (P18, 5 insights)
  4. `migracao` — Ato 6 · Quem usa — Migração — matriz de transição 2025→2026 (P10–11, 4 insights)
  5. `ritmo` — Ato 2 · Ritmo — Ritmo — calendário diário (A1, 5 insights)
  6. `repos` — Ato 5 · Ecossistema — Repositórios — top repositórios + quadro Pareto (A10/A12/P6/P7, 5 insights)
  7. `desfecho` — Ato 3 · Desfecho — Desfecho — barras 100% merged/closed/open (A5, 4 insights)
  8. `tempo` — Ato 3 · Velocidade — Tempo — boxplot do tempo até o merge (A8/P4, 5 insights)
  9. `muro` — Ato 5 · Ecossistema — Muro — % merge por faixa de estrelas (P15, 4 insights)
  10. `revisao` — Ato 4 · Revisão — Revisão — tipos de revisão + mediana (A7/P8, 5 insights)
  11. `livre` — Ato 6 · Exploração livre — Sua vez — BI completo coordenado (1 insight)
- **Visualizações**: D3 v7 nas 10 cenas guiadas; Vega-Lite 6 (`VegaChart` em tema navy) e D3 v7 na cena 11 (BI).

## Requirements

- STORY-001 (must): A faixa fixa no topo (`166px` de altura) permanece sempre visível e reúne marca, status (`cena X/11 · insight Y/N`), barra de progresso, estações 1–11 (números; cena ativa exibe nome), controles Anterior / Auto-Pausa / Próximo, pontos dos insights da cena e o `FactoryPanel` à direita durante a narrativa.
- STORY-012 (must): Na capa, o mesmo painel animado ocupa o lugar da ilustração do hero; ao entrar na narrativa por qualquer forma de navegação ele encolhe e se desloca até a barra, retornando ao hero ao voltar à capa. O layout se adapta a telas menores e a transição respeita movimento reduzido.
- STORY-013 (must): Ao chegar a “Sua vez”, inclusive por rolagem, a fábrica sai da cena de revisão e mostra os seis robôs distribuídos na esteira com caixas em movimento, independentemente dos filtros do painel.
- STORY-002 (must): O `FactoryPanel` renderiza um SVG ilustrado de 11 camadas (esteira, robôs nas cores de marca, operários, caixas, detector, quadro de lâmpadas, caçambas, relógio + prensa, posto do inspetor, pilhas de repositórios, painel de controle, lupa externa, muro das estrelas e seta de migração) que reage dinamicamente à cena, ao insight ativo, aos filtros efetivos e exibe a legenda contextual (`pleg`).
- STORY-003 (must): Cada cena guiada possui exatamente uma visualização em `position: sticky` à direita e blocos de texto à esquerda. O insight 0 abre sem filtro; os seguintes aplicam filtros com transição animada (400–600 ms, desabilitada em `prefers-reduced-motion`).
- STORY-004 (must): Cada passo é um estado determinístico `{ step, filters, highlight, scaleMode }`, idêntico por clique, teclado, scroll vertical ou autoplay.
- STORY-005 (must): Chips de filtro clicáveis permitem desligar e religar filtros individuais (`agent`, `series`, `period`, `signal`, `excludeRepo`, `callout`, `universe`). O chip de recorte (`universe`, `curated`, `audit`, `humans`) é fixo e sempre visível em todo gráfico. Botões "desligar filtros" e "↺ restaurar filtros" (também acionado por `Escape`) alternam entre o gráfico cru e o estado do insight.
- STORY-006 (must): Botões de escala segmentados (`aria-pressed`) existem nas 8 cenas com múltiplas escalas (`explosao`, `pista`, `detector`, `migracao`, `ritmo`, `repos`, `tempo`, `muro`) e exibem aviso honesto quando a escala foge do padrão (ou sempre em `muro`). `desfecho` e `revisao` exibem texto fixo explicando que 0–100% é a única escala honesta para partes de um todo.
- STORY-007 (must): Autoplay usa `durationSec` quando definido no insight ou `Math.max(3, Math.round(7 * factor))` (`5/7` se mensagem < 70 caracteres, `9/7` se > 100 caracteres, `1` caso contrário). Interação manual (scroll, clique em chip/escala/gráfico) pausa o autoplay. Avançar de passo limpa overrides, chips desligados e escala customizada.
- STORY-008 (must): Navegação por teclado suporta `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Space` (autoplay fora de botões) e `Escape` (restaurar filtros).
- STORY-009 (must): Acessibilidade e projetor (`1440×900`): textos não decorativos ≥ 16 px, alvos interativos ≥ 44 px, `aria-pressed` / `aria-disabled`, foco visível (`#F2C14E`), respeito a `@media (prefers-reduced-motion: reduce)`.
- STORY-010 (must): Todos os números exibidos nos textos e gráficos batem com os JSONs em `public/data/*.json`, verificados automaticamente por `tests/data/numberVerification.test.ts`.
- STORY-011 (must): Carregamento em duas fases (`useAppData`): Fase A carrega imediatamente os JSONs leves usados nas cenas 1–10; Fase B carrega em segundo plano / sob demanda `repositories.json` e `hourly_activity.json` para a cena 11 (BI).

## Contract

- Store da história: `src/context/StoryContext.tsx`.
- Roteiro e agregações: `src/data/storyScript.ts`, `src/data/aggregations.ts`, `src/data/useAppData.ts`.
- Helpers D3 e tooltip: `src/components/story-charts/d3Helpers.ts`, `StoryTooltip.tsx`, `RobotAvatar.tsx`.
- Idioma: todo código, identificadores, CSS e testes em inglês; toda interface renderizada em português do Brasil.

## Verification

- `bun run format:check`, `bun run lint`, `bun run test` (incluindo `tests/data/numberVerification.test.ts` e `tests/context/StoryContext.test.ts`), `bun run build` e inspeção visual em `1440×900`.

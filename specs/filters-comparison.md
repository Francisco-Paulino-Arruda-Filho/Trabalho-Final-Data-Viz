# filters-comparison spec

## Purpose

Estado global de filtros, comparação entre agentes e controles de exibição do BI (cena 11), compartilhado via `FilterProvider` / `useFilters` (`src/context/FilterContext.tsx`). Contrato do trabalho: qualquer mudança de comportamento exige atualizar este spec.

## Requirements

- FILT-001 (must): Os filtros globais são: agentes (multi), período `[início, fim]`, linguagem (única), repositório (único), faixa de estrelas `[min, max]` e ocultar repositórios dominantes. O estado inicial é vazio (`EMPTY_FILTERS`). Verification: `bun run test` (`tests/context/FilterContext.test.ts`).
- FILT-002 (must): Agente, linguagem e repositório alternam: aplicar o mesmo valor de novo o remove. Verification: `bun run test` + manual.
- FILT-003 (must): Período e faixa de estrelas iguais ao valor atual não geram novo estado (evita re-render e laço com brushes). Verification: `bun run test`.
- FILT-004 (must): Um repositório é dominante quando tem `n_pr >= 1000` (`DOMINANT_MIN_PRS`); com `hideDominant` ativo ele sai de todas as visões por repositório. Verification: `bun run test`.
- FILT-005 (must): `matchRepo(repo, filters, opts)` aplica agente principal, linguagem, dominantes e estrelas (limites inclusivos); `ignoreAgents` e `ignoreStars` pulam os respectivos critérios. Período e repositório não são aplicados por `matchRepo`. Verification: `bun run test`.
- FILT-006 (must): A comparação guarda até dois agentes distintos; escolher o mesmo agente nos dois lados mantém só o primeiro. Verification: `bun run test`.
- FILT-007 (must): Com pelo menos um agente na comparação, ela tem prioridade sobre o filtro de agentes: `focusAgents` vira os agentes comparados e `focusFilters` é `filters` com `agents = focusAgents`. Verification: `bun run test`.
- FILT-008 (must): `isFiltered` é verdadeiro se qualquer filtro global estiver ativo, `starBucket !== null` ou houver comparação. Verification: `bun run test`.
- FILT-009 (must): `reset` limpa filtros, comparação, `starBucket` e hover global e incrementa `resetToken`; `clearStarsRange` também limpa `starBucket` e incrementa `resetToken`. Gráficos com brush interno remontam quando `resetToken` muda. Verification: `bun run test`.
- FILT-010 (must): `useFilters` fora de um `FilterProvider` lança erro. Verification: `bun run test`.
- FILT-011 (must): A lógica pura de estado (`yMode`, `drawerTab`, `starBucket`, toggle, reset) é coberta por testes unitários em `tests/context/FilterContext.test.ts`. Verification: `bun run test`.
- FILT-012 (should): Os gráficos do BI filtram com `focusFilters`, para que a comparação também filtre as visões por repositório. Verification: `bun run dev`.
- FILT-013 (must): `FilterContext` expõe `yMode: "volume" | "log" | "share"` (padrão `"volume"`) + `setYMode`, `drawerTab: string | null` (padrão `"P1"`) + `setDrawerTab`, e `starBucket: number | null` (padrão `null`) + `setStarBucket` (sincronizado com as faixas discretas de estrelas do BI, além de `starsRange`). Verification: `bun run test`.

## Contract

- API pública: `FilterProvider`, `useFilters`, `matchRepo`, `EMPTY_FILTERS`, `DOMINANT_MIN_PRS`, `STAR_BUCKET_RANGES`, tipos `Filters`, `CompareAgents`, `MonthlyYMode`.
- Fora do escopo: estado de navegação das cenas guiadas (`src/context/StoryContext.tsx`) e hover transitório (`src/context/hoverStore.ts`).

## Verification

- `bun run test`, `bun run build`, conforme a Definition of Done em `AGENTS.md`.

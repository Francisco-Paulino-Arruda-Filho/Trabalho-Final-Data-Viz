# data-pipeline spec

## Purpose

Como os dados chegam ao dashboard. Os CSVs agregados do AIDev-pop são gerados fora deste
repositório e versionados em `data/`. Dois notebooks em `scripts/` transformam esses CSVs nos
JSONs pré-agregados de `public/data/`, que o app carrega por fetch. O app nunca lê `data/`
diretamente.

## Inventory

| Etapa                                                                    | Arquivos                                                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Entrada (gerada fora do repo)                                            | `data/pr_slim.csv`, `data/repos.csv`, `data/meta.json`, `data/comparacao.csv` (recorte histórico) |
| `scripts/prepare_data.ipynb`                                             | 8 JSONs base do pipeline local (recorte 2024–2025)                                                |
| `scripts/prepare_extra_data.ipynb`                                       | `review_types.json`, `hourly_activity.json` (pipeline local 2024–2025)                            |
| `scripts/prepare_detection.ipynb`                                        | `detection_gap.json` (auditoria histórica `mar–set/2025`)                                         |
| Snapshot externo 2026 (`public_data_v2.zip` / `export_frontend_data.py`) | 10 JSONs base atualizados (`2024-12-24` a `2026-03-31`) + 10 JSONs analíticos P1–P18              |
| Saída (`public/data/`)                                                   | 21 arquivos `.json` (10 base + 10 analíticos + `detection_gap.json`)                              |

## Requirements

- PIPE-001 (must): `data/` é o local canônico dos CSVs de entrada; eles vêm do AIDev-pop (Li, Zhang e Hassan, 2026) e são produzidos fora deste repositório. Verification: manual read-through.
- PIPE-002 (must): `public/data/` contém os 21 JSONs documentados (`10` JSONs base do snapshot externo de março de 2026 + `10` JSONs analíticos P1–P18 provenientes de `public_data_v2.zip` + `detection_gap.json` histórico gerado por `scripts/prepare_detection.ipynb`). Os notebooks locais `prepare_data.ipynb` e `prepare_extra_data.ipynb` pertencem ao pipeline do snapshot anterior (`2024-12-24` a `2025-10-24`) e não regeneram o snapshot 2026 enquanto o exportador `export_frontend_data.py` e os parquets externos não estiverem disponíveis no repositório. Verification: `ls public/data/*.json | wc -l` = 21 + conferência contra `docs/SCHEMA.md`.
- PIPE-003 (must): O formato dos 10 JSONs base consumidos pelo app e de `detection_gap.json` corresponde aos tipos em `src/lib/types.ts` (`Meta`, `DayData`, `MonthlyRow`, `OutcomeRow`, `MergeTimesData`, `LanguageRow`, `Repo`, `NetworkData`, `ReviewTypeRow`, `HourlyActivityRow`) e `src/lib/detectionGap.ts` (`DetectionRow`). Mudar um formato exige atualizar o tipo e este spec juntos. Verification: `bun run build` sai com 0 + inspeção visual em `bun run visual`.
- PIPE-004 (must): Os JSONs em `public/data/` são artefatos gerados: não são editados à mão nem reformatados por ferramentas (eles estão no ignore do `bun fmt` em `bunfig.toml`). Verification: `bun fmt --check` não lista `public/data`.
- PIPE-005 (must): A rede agente–repositório inclui só os 100 repositórios com mais PRs (`NETWORK_TOP = 100` em `prepare_data.ipynb`). Verification: manual read-through.
- PIPE-006 (should): Os dois notebooks devem ler de `data/` e gravar em `public/data/` a partir da raiz do projeto, qualquer que seja o diretório de execução. Hoje `prepare_data.ipynb` lê de `out/agg/`, e `prepare_extra_data.ipynb` grava em `<cwd>/public/data/`. Verification: rodar os dois notebooks a partir de `scripts/` e conferir `git status` em `public/data/`.
- PIPE-007 (could): Os notebooks devem rodar de forma reprodutível por comando (por exemplo, `jupyter nbconvert --execute`), com as dependências Python declaradas. Verification: comando executa com saída 0.
- PIPE-008 (must): `prepare_extra_data.ipynb` agrega `date`, `dow` e `hour` já existentes em `pr_slim.csv` e não converte esses campos entre fusos. A zona/fuso representada por eles não está documentada nem pode ser inferida do pipeline atual; manter essa incerteza explícita e não rotular os horários como UTC, horário local ou outro fuso até confirmar a proveniência na fonte. Verification: read-through do notebook e da documentação de origem, quando disponível.

## Contract

- O app depende apenas de `public/data/*.json`; `data/` e `scripts/` não entram no bundle.
- Fora do escopo: a extração original do AIDev (fora do repo), a interpretação dos gráficos (ver `charts.md`).

## Verification

- `bun run build` e verificação manual no `bun run dev` após regenerar os dados, conforme a Definition of Done em `AGENTS.md`.

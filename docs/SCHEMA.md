# Contrato dos dados estáticos para o Front-end (`public/data/`)

Todos os arquivos abaixo são gerados diretamente a partir dos parquets atualizados em `data/` (`2024-12-24` → `2026-03-31`, 361.296 PRs curados e 7.685.281 PRs no universo) por meio de um único script:

```bash
uv run python scripts/export_frontend_data.py
```

Os nomes de agentes são padronizados em todos os arquivos: `Codex`, `Copilot`, `Claude Code`, `Cursor`, `Jules`, `Devin`.

---

## Parte A — 10 JSONs originais (compatíveis com `prepare_data.ipynb` e `prepare_extra_data.ipynb`)

Recorte: **Curado (`pull_request.parquet`, repositórios ≥100★)**.

| Arquivo                         | Formato / Estrutura | Chaves principais                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `meta.json`                     | Objeto              | `total_prs`, `total_repositories`, `universe_total_prs`, `universe_total_repositories`, `agents`, `languages`, `outcomes`, `review_types`, `stars_bins`, `date_min`, `date_max`, `network_top_repositories`, `source_metadata`, `datasets`, `methodological_notes` |
| `monthly_agents.json`           | Array               | `month` (`YYYY-MM`), `agent`, `prs`                                                                                                                                                                                                                                |
| `outcomes.json`                 | Array               | `agent`, `outcome` (`merged`/`closed`/`open`), `count`, `total_agent`, `percentage`                                                                                                                                                                                |
| `merge_times.json`              | Objeto              | `summary`: `[{agent, n, min, q1, median, q3, p90, p95, max}]`; `ecdf`: `[{agent, ttm_hours, probability}]`                                                                                                                                                         |
| `calendar.json`                 | Array               | `date`, `count`, `dow` (`0`=Seg..`6`=Dom), `week`, `agents: {agent: count}`                                                                                                                                                                                        |
| `languages.json`                | Array               | `language`, `agent`, `outcome`, `count`, `total`, `percentage`                                                                                                                                                                                                     |
| `repositories.json`             | Array (compacto)    | `repo_id`, `repo`, `language`, `stars`, `forks`, `n_pr`, `n_merged`, `n_closed`, `median_ttm_h`, `pct_human_review`, `main_agent`                                                                                                                                  |
| `agent_repository_network.json` | Objeto              | `nodes: [{id, label, type, repo_id?}]`, `edges: [{source, target, prs}]`, `config`                                                                                                                                                                                 |
| `review_types.json`             | Array               | `agent`, `review_type` (`none`/`bot_only`/`human`/`human_changes`), `count`, `total_agent`, `percentage`                                                                                                                                                           |
| `hourly_activity.json`          | Array (compacto)    | `date`, `dow`, `hour` (`0..23`), `agent`, `count`                                                                                                                                                                                                                  |

---

## Parte B — 10 JSONs novos (perguntas P1–P18 de `notebooks/perguntas/`)

| Arquivo                            | Perguntas | Recorte                      | Chaves de topo e estrutura                                                                                                                   |
| ---------------------------------- | --------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `multi_agent_teams.json`           | P1–P3     | Curado (≥100★)               | `summary`, `distribution`, `top_teams`, `external_ai_bots`                                                                                   |
| `corrections_before_merge.json`    | P4–P5     | Universo + Curado            | `merge_time_slices` (`slice`, `agent`, quantis, `<1h`, `<24h`), `fixes` (`med_commits`, `pct_gt1_commit`, `pct_cr_human`, `pct_fp_ge1`, ...) |
| `repo_pareto.json`                 | P6–P7     | Universo + Curado            | `audit`, `checkpoints` (`top_0_1_pct..top_20_pct`, `gini`), `curves` (100 quantis por escopo), `top_repos_universe`, `top_repos_curated`     |
| `review_reliability.json`          | P8        | Curado (≥100★)               | `states` (`agent`, `user_type`, `state`, `reviews`, `pct`), `reliability` (`merge_sem_rev`, `merge_com_rev`, `pct_cr_entre_revisados`, ...)  |
| `daily_activity_universe.json`     | P9        | Universo (`all_*`, compacto) | `daily`, `peaks_by_agent` (Top 5/agente), `peaks_overall` (Top 10), `weekday_profile`                                                        |
| `developer_migration_profile.json` | P10–P11   | Universo (contas humanas)    | `bot_audit`, `loyalty`, `transitions_2025_2026`, `account_cohorts`, `follower_tiers`                                                         |
| `tests_bloat_ai_reviewers.json`    | P12–P13   | Curado (≥100★)               | `tests_and_balance`, `ai_reviewer_effect`, `human_x_ai_control`                                                                              |
| `issues_resolution.json`           | P14       | Curado (≥100★)               | `by_agent` (`pct_com_issue`, `merge_com_issue`, `merge_sem_issue`, `i2pr_med_h`, ...), `by_source`                                           |
| `stars_languages_inline.json`      | P15–P17   | Universo + Curado            | `stars_wall`, `languages_universe`, `inline_by_agent`, `inline_top_extensions`                                                               |
| `claude_filter_coverage.json`      | P18       | Universo + Curado            | `coverage_venn`, `universe_share`, `monthly_signals`, `curated_bias`                                                                         |

---

## Parte C — Arquivo complementar exclusivo do repositório principal (`detection_gap.json`)

| Arquivo              | Origem / Janela                                                                 | Formato / Estrutura | Chaves principais                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `detection_gap.json` | Auditoria externa histórica (`mar–set/2025`, `scripts/prepare_detection.ipynb`) | Array               | `query` (`Q1` réplica AIDev, `Q2` busca descrição Claude Code, `C1` controle Codex, `C2` controle Devin), `month` (`YYYY-MM`), `aidev`, `search` |

> **Nota:** `detection_gap.json` não é gerado por `scripts/export_frontend_data.py` e representa um recorte histórico separado do snapshot 2026; nunca misturar suas contagens com `claude_filter_coverage.json`.

---

## Parte C — Arquivo complementar exclusivo do repositório principal (`detection_gap.json`)

| Arquivo              | Origem / Janela                                                                 | Formato / Estrutura | Chaves principais                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `detection_gap.json` | Auditoria externa histórica (`mar–set/2025`, `scripts/prepare_detection.ipynb`) | Array               | `query` (`Q1` réplica AIDev, `Q2` busca descrição Claude Code, `C1` controle Codex, `C2` controle Devin), `month` (`YYYY-MM`), `aidev`, `search` |

> **Nota:** `detection_gap.json` não é gerado por `scripts/export_frontend_data.py` e representa um recorte histórico separado do snapshot 2026; nunca misturar suas contagens com `claude_filter_coverage.json`.

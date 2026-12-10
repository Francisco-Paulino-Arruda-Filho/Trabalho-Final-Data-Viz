# Incorporação dos dados de março de 2026

Status: aprovada e implementada.

## Objetivo

Incorporar o snapshot distribuído em `public_data_v2.zip` (derivado de `public_data.zip`, com os 20 JSONs do snapshot de março de 2026) ao dashboard e disponibilizar seus guias e capturas em `docs/`. Manter explícitas as diferenças entre o recorte curado, o universo e a auditoria histórica de detecção.

## Requisitos implementados

- Os dez JSONs compartilhados foram substituídos pelos do snapshot 2026 e os dez JSONs analíticos P1–P18 foram adicionados em `public/data/`, sem editar seu conteúdo. `detection_gap.json` foi preservado para sustentar a auditoria histórica de detecção (`mar–set/2025`, AIDev v4).
- O período no rodapé e os meses de borda parciais em `MonthlyChart` passaram a ser derivados dinamicamente de `date_min` e `date_max` em `meta.json` (`24/12/2024` a `31/03/2026`), distinguindo explicitamente a auditoria histórica de detecção do snapshot atualizado.
- Os três guias (`docs/GUIA_DADOS_E_INSIGHTS.md`, `docs/SCHEMA.md`, `docs/VISUALIZACOES_ATUAIS.md`) e as 13 capturas (`docs/visualizacoes/`) estão disponíveis na documentação do repositório e empacotados em `public_data_v2.zip`.
- A origem externa dos arquivos, as diferenças em relação aos notebooks locais e a impossibilidade de regenerar o snapshot 2026 sem o exportador e fontes externas foram registradas em `specs/data-pipeline.md` e `specs/charts.md`.
- Integridade, compatibilidade de tipos, testes, build e inspeção visual com Playwright foram verificados após a incorporação.

## Limites

As novas perguntas P1–P18 ficam documentadas e seus dados disponíveis, sem exigir novos gráficos nesta etapa. Não atribuir relações causais aos achados observacionais. A análise antiga de detecção não deve ser confundida com a cobertura do Claude no snapshot novo.

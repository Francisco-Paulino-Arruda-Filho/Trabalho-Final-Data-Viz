# Inspeção visual com Playwright

Status: aprovada.

## Objetivo

Permitir que agentes capturem e inspecionem o storytelling guiado (cenas 1–10) e o BI (cena 11) em diferentes tamanhos de tela (incluindo o alvo de projetor `1440×900`) e estados de filtros, chips e escalas, com comandos reproduzíveis e sem alterar o comportamento da aplicação.

## Requisitos

- VIS-001: Playwright e Chromium são instalados com Bun; a configuração inicia o servidor Vite quando necessário e considera o caminho base `/Trabalho-Final-Data-Viz/`.
- VIS-002: O comando de captura aceita viewport por largura e altura (incluindo `1440×900` para projetor) ou presets de celular, tablet e desktop, além de caminho de saída, URL e opção de página inteira ou viewport.
- VIS-003: O comando permite navegar por passos/cenas do storytelling, desligar/restaurar chips de filtro, alternar escalas, abrir abas da gaveta do BI e aplicar filtros globais do BI (agentes, dominantes, período, etc.) por interações reais.
- VIS-004: A captura aguarda o carregamento dos dados (Fase A e, na cena 11, Fase B) e a renderização dos gráficos; falhas de carregamento, seletores ou interações causam erro explícito e código de saída diferente de zero.
- VIS-005: Um comando executa uma matriz reproduzível de capturas cobrindo capa, cenas guiadas, estados de chips/escalas e BI (inicial e filtrado). Artefatos gerados ficam em `visual-results/` (fora do controle de versão).
- VIS-006: O README documenta instalação do navegador, comandos, parâmetros, exemplos e localização dos artefatos. A ajuda dos comandos descreve as opções disponíveis.
- VIS-007: A verificação inclui executar capturas reais e conferir legibilidade em `1440×900` (sem texto cortado, sem texto não decorativo < 16 px, contraste adequado no tema creme/navy).
- VIS-008: O Makefile expõe a captura com repasse de opções (`make visual ARGS="..."`), uma captura contra o servidor de desenvolvimento já em execução (`make visual-dev`) e a ajuda das opções (`make visual-help`).
- VIS-009: O comando de captura aceita `--selector SELETOR` para salvar apenas o elemento indicado em vez da página ou do viewport, mantendo filtros e interações. O seletor deve identificar exatamente um elemento; zero ou vários causam erro explícito e código de saída diferente de zero.

## Limites

- As capturas são instrumentos de inspeção visual, sem exigir comparação pixel-a-pixel automática com imagens de referência.
- Filtros e interações devem ser aplicados por interações reais; seletores inválidos falham explicitamente.

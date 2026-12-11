# Proposta de alteração — rolagem nas cenas guiadas

Status: aprovada pelo usuário; requisitos incorporados em `specs/storytelling.md`.

## Problema

A matriz de migração e quadros auxiliares podem exceder a área disponível do cartão. A rolagem interna pode ocultar cabeçalhos ou células e conflita com a leitura durante o scrollytelling. As cenas de migração, repositórios e revisão usam ou permitem rolagem interna.

## Alterações propostas

- Substituir STORY-014: a matriz de migração e seus cabeçalhos devem caber inteiros na área disponível, com legenda visível; o quadro de contas humanas não deve encobrir a matriz. Ao sair do estado do quadro, não pode restar deslocamento que esconda a matriz. Não exigir rolagem automática do quadro.
- Complementar STORY-015 e STORY-016: dimensionar gráfico e quadros para preservar valores, eixos e legendas; evitar rolagem interna em 1024×768, 1280×720 e 1440×900 quando o conteúdo couber legivelmente. Em tamanhos menores, manter todo o conteúdo acessível sem sobreposição, com rolagem identificável quando necessária.
- Preservar dados, escalas, filtros, seleção e sequência narrativa. Verificar também o deslocamento entre insights, inclusive após abrir e fechar cada quadro.

## Verificação

Teste de regressão antes da implementação; inspeção visual das cenas 4, 6 e 10 nos três tamanhos, com quadros abertos e fechados; executar format:check, lint, test e build.

## Complemento proposto — capa em telas amplas ou zoom reduzido

- Em viewports largos e altos, ampliar proporcionalmente a ilustração da fábrica e a hierarquia visual da capa para aproveitar o espaço disponível, preservando limites de leitura para os textos.
- Manter título, indicadores, botões e fonte visíveis, sem sobreposição; preservar a transição da fábrica para o cabeçalho e o comportamento em telas menores.
- Verificar a capa em 1024×768, 1280×720, 1440×900 e viewport amplo equivalente ao zoom reduzido, além da navegação entre capa e primeira cena.

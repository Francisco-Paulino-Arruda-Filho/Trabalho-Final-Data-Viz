# A fábrica de PRs — Trabalho Final de Visualização de Dados

Dashboard interativo (React + Vega-Lite + D3) que compara pull requests abertos por agentes de código (Claude Code, Codex, Copilot, Cursor, Devin e Jules) a partir do dataset AIDev. A aplicação tem duas partes:

- **Narrativa guiada (cenas 1 a 10):** cada cena responde a uma pergunta com um gráfico e passos de insight, navegáveis por clique, teclado, rolagem ou modo automático.
- **Painel livre (cena 11 · "Sua vez"):** cartões coordenados com filtros globais de agente, período, linguagem e estrelas, além de uma gaveta com perguntas extras (P1–P17).

## Requisitos

| Ferramenta                         | Para quê                                        | Obrigatória?                   |
| ---------------------------------- | ----------------------------------------------- | ------------------------------ |
| [Bun](https://bun.com) 1.x         | instalar dependências, rodar, testar e compilar | sim                            |
| Git                                | clonar o repositório                            | não (se você recebeu o `.zip`) |
| GNU Make                           | atalhos do `Makefile`                           | não                            |
| Python 3 + Jupyter (pandas, numpy) | regenerar os dados em `public/data/`            | não                            |

O projeto usa **somente o Bun** como runtime e gerenciador de pacotes. Não é preciso instalar Node.js, e os comandos usam `bun`/`bunx` no lugar de `npm`/`npx`.

### Instalando o Bun

**Linux e macOS** (no Linux é preciso ter o `unzip` instalado):

```bash
curl -fsSL https://bun.com/install | bash
```

Feche e reabra o terminal (ou rode `source ~/.bashrc` / `source ~/.zshrc`) para que o comando `bun` fique disponível.

**Windows** (PowerShell, Windows 10 versão 1809 ou mais recente):

```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

Depois, abra um novo terminal.

**Alternativas:** `brew install oven-sh/bun/bun` (macOS com Homebrew) ou `npm install -g bun` (se você já tiver Node.js).

Confira a instalação:

```bash
bun --version   # deve imprimir 1.x.y
```

## Como rodar

1. Entre na pasta do projeto (a pasta extraída do `.zip` ou o repositório clonado):

   ```bash
   cd Trabalho-Final-Data-Viz
   ```

2. Instale as dependências (cria a pasta `node_modules/`):

   ```bash
   bun install
   ```

3. Suba o servidor de desenvolvimento:

   ```bash
   bun run dev
   ```

4. Abra no navegador: **<http://localhost:5173/Trabalho-Final-Data-Viz/>**

   O caminho `/Trabalho-Final-Data-Viz/` é obrigatório, porque a aplicação é publicada com esse prefixo no GitHub Pages. Abrir só `http://localhost:5173/` mostra uma página vazia.

Para parar o servidor, use `Ctrl + C` no terminal.

### Versão de produção

```bash
bun run build     # checa os tipos e gera a versão otimizada em dist/
bun run preview   # serve dist/ em http://localhost:4173/Trabalho-Final-Data-Viz/
```

## Outros comandos

| Comando                                   | O que faz                                            |
| ----------------------------------------- | ---------------------------------------------------- |
| `bun run test`                            | roda os testes (Vitest) uma vez                      |
| `bun run test:watch`                      | roda os testes a cada alteração                      |
| `bun run lint`                            | analisa o código com o oxlint                        |
| `bun run format` / `bun run format:check` | formata o código ou só verifica a formatação (oxfmt) |
| `bun run build`                           | checagem de tipos (`tsc`) + build do Vite            |

Com o GNU Make instalado, `make help` lista atalhos equivalentes. Por exemplo, `make dev` sobe o servidor e `make check` roda formatação, lint, testes e build sem alterar arquivos.

## Estrutura

```text
src/
  components/
    story-charts/   gráficos D3 das cenas 1–10
    charts/         gráficos Vega-Lite do painel (cena 11)
    bi/             painel coordenado, cartões de pergunta e gaveta P1–P17
    chrome/         barra superior, legenda, filtros e painel da "fábrica"
  context/          estado de filtros e da narrativa
  data/             roteiro das cenas e agregações dos dados
  lib/              cores, locale pt-BR e utilitários
public/data/        JSONs que a aplicação carrega (já gerados)
data/               CSVs de entrada usados para gerar public/data/
scripts/            notebooks de preparação dos dados e script de capturas
tests/              testes Vitest (espelham src/)
specs/              especificações de cada área do dashboard
docs/               guia dos dados, esquema e imagens das visualizações
```

## Dados

Os JSONs em `public/data/` já vêm prontos, e **não é preciso rodar nada em Python** para usar o dashboard. Eles são gerados a partir dos CSVs de `data/` pelos notebooks de `scripts/`:

- `prepare_data.ipynb`
- `prepare_detection.ipynb`
- `prepare_extra_data.ipynb`

Os notebooks precisam de Python 3 com Jupyter, pandas e numpy. Não edite os JSONs à mão: regenere-os pelos notebooks. Detalhes em `docs/GUIA_DADOS_E_INSIGHTS.md` e `docs/SCHEMA.md`.

## Inspeção visual com Playwright (opcional)

Para capturar telas automaticamente, instale o Chromium uma vez:

```bash
bun run visual:install
```

No Linux, o Playwright pode pedir dependências de sistema. Sem `--url`, o script sobe e encerra o Vite sozinho numa porta livre.

```bash
bun run visual -- --help                 # lista as opções
bun run visual -- --story-suite          # capa, cenas 1–10 e painel BI em 1440×900
bun run visual -- --width 1280 --height 720 --viewport-only --output visual-results/tela.png
bun run visual -- --url http://127.0.0.1:5173/Trabalho-Final-Data-Viz/   # reaproveita o `bun run dev`
```

As imagens ficam em `visual-results/`. Os presets são `mobile` (390×844), `tablet` (768×1024) e `desktop` (1440×900).

Outras opções:

- `--click` aceita um seletor e pode ser repetido.
- `--drag x1,y1,x2,y2` arrasta entre coordenadas do viewport.
- `--wait` ajusta a espera em milissegundos.

Pelo Makefile, as opções vão em `ARGS`, por exemplo `make visual ARGS="--preset mobile"`.

## Solução de problemas

- **`bun: command not found`:** reabra o terminal depois de instalar o Bun, ou adicione `~/.bun/bin` ao `PATH`.
- **Página em branco no navegador:** confira se a URL termina em `/Trabalho-Final-Data-Viz/`.
- **Porta 5173 ocupada:** rode `bun run dev -- --port 3000` e abra `http://localhost:3000/Trabalho-Final-Data-Viz/`.

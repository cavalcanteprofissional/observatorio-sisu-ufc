<div align="center">

# Observatório SISU-UFC

<img src="docs/assets/dashboard-preview.png" alt="Prévia do dashboard de notas de corte com filtros, KPIs, gráfico de evolução e tabela" width="100%">

<a href="https://github.com/cavalcanteprofissional/observatorio-sisu-ufc/actions/workflows/coleta.yml"><img alt="Coleta de notas de corte" src="https://github.com/cavalcanteprofissional/observatorio-sisu-ufc/actions/workflows/coleta.yml/badge.svg"></a>
<a href="https://github.com/cavalcanteprofissional/observatorio-sisu-ufc/actions/workflows/deploy.yml"><img alt="Deploy GitHub Pages" src="https://github.com/cavalcanteprofissional/observatorio-sisu-ufc/actions/workflows/deploy.yml/badge.svg"></a>
<a href="https://github.com/cavalcanteprofissional/observatorio-sisu-ufc/actions/workflows/tests.yml"><img alt="Testes" src="https://github.com/cavalcanteprofissional/observatorio-sisu-ufc/actions/workflows/tests.yml/badge.svg"></a>
<a href="https://cavalcanteprofissional.github.io/observatorio-sisu-ufc/"><img alt="Abrir dashboard no GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-Abrir%20dashboard-222222"></a>
<img alt="Python 3.12" src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&amp;logoColor=white">
<img alt="JavaScript vanilla" src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&amp;logoColor=black">
<img alt="HTML5" src="https://img.shields.io/badge/HTML5-UI-E34F26?logo=html5&amp;logoColor=white">
<img alt="CSS3" src="https://img.shields.io/badge/CSS3-Design-1572B6?logo=css3&amp;logoColor=white">
<img alt="Chart.js 4.4.1" src="https://img.shields.io/badge/Chart.js-4.4.1-FF6384">
<img alt="20 testes pytest" src="https://img.shields.io/badge/pytest-20%20testes-2A9D8F">
<img alt="27 testes Node" src="https://img.shields.io/badge/node%3Atest-27%20testes-339933?logo=node.js&amp;logoColor=white">
<img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub%20Actions-CI%20%2B%20deploy-2088FF?logo=githubactions&amp;logoColor=white">
<img alt="Schema 2.3" src="https://img.shields.io/badge/schema-2.3-0B6E4F">
<img alt="9.471 registros" src="https://img.shields.io/badge/dataset-9%2C471%20registros-274C9B">

<p><strong>Painel público e base auditável das notas de corte do SISU-UFC, do PDF oficial ao gráfico interativo.</strong></p>

<p>Pipeline em Python coleta e normaliza fontes do MEC/UFC, versiona o CSV canônico e publica um dashboard estático para explorar séries históricas por curso, campus, turno, formação e modalidade.</p>

<p><a href="https://cavalcanteprofissional.github.io/observatorio-sisu-ufc/"><strong>Acessar o dashboard interativo</strong></a></p>
<p><a href="https://cavalcanteprofissional.github.io/observatorio-sisu-ufc/analise.html"><strong>Abrir análise avançada (boxplots, correlação, ARIMA/SARIMA)</strong></a></p>

<sub>Prévia gerada a partir de <code>data/notas_corte.json</code>. Para a versão interativa, abra o link acima ou sirva o repositório por HTTP.</sub>

</div>

---

## Sumário

- [Visão geral](#visao-geral)
- [Stack tecnológica](#stack-tecnologica)
- [Explore o dashboard](#explore-o-dashboard)
- [Análise avançada](#analise-avancada)
- [Arquitetura do dashboard](#arquitetura-do-dashboard)
- [Pipeline ETL de dados](#pipeline-etl-de-dados)
- [Versionamento](#versionamento)
- [Quickstart](#quickstart)
- [Comandos avançados](#comandos-avancados)
- [Qualidade e testes](#qualidade-e-testes)
- [Estrutura do repositório](#estrutura-do-repositorio)
- [Interpretação segura das cotas](#interpretacao-segura-das-cotas)
- [Roadmap](#roadmap)
- [Fontes e documentação](#fontes-e-documentacao)

---

<a id="visao-geral"></a>

## Visão geral

Este projeto transforma PDFs e planilhas oficiais do SISU em uma base histórica da UFC e em um painel estático navegável. Ele responde perguntas como:

- Qual foi a nota de corte de um curso, campus, formação e turno em cada edição?
- Como uma cota histórica `L1` se relaciona com `LB_EP`?
- Quando a nota é da Chamada Regular e quando é das Demais Chamadas?
- Por que um cotista pode ser classificado em ampla concorrência desde 2024?
- Como o turno oficial `Vespertino e Noturno` aparece agrupado como `Integral`?

| Dimensão | Estado atual |
| --- | --- |
| Período | 2011–2025 |
| Registros | 9.471 |
| Cursos | 87 |
| Campi | 7 (Cariri, Crateús, Fortaleza, Itapajé, Quixadá, Russas, Sobral) |
| Colunas canônicas | 27 |
| Fontes | 3.720 do XLSX do MEC + 5.751 do PDF da UFC |
| Atualização | diária às 06:00 UTC, com disparo manual |
| Schema do JSON | `2.3` |

A partir de 2021 a base cobre **todos os cursos e campi da UFC** via XLSX MEC + PDF UFC. O recorte 2011–2020 foi ampliado pelo parser histórico de PDFs (formatos 2011–2020), mantendo `curso_original`/campos `_original` para auditoria.

---

<a id="stack-tecnologica"></a>

## Stack tecnológica

| Camada | Tecnologia | Uso no projeto |
| --- | --- | --- |
| Coleta | Python 3.12, `requests` | download com cache, retry e SHA-256 |
| Parsing | `pdfplumber`, `openpyxl` | leitura de PDFs da UFC e XLSX do MEC |
| Qualidade | `pytest`, `node:test` | 20 testes Python + 27 testes Node |
| Frontend | HTML5, CSS3, JavaScript vanilla | dashboard sem build e sem framework |
| Visualização | Chart.js 4.4.1 via CDN | evolução, barras e gráficos da análise avançada |
| Estatística | `statsmodels`, `numpy`, `pandas`, `scipy` | ARIMA/SARIMA, ADF/KPSS, Ljung-Box e decomposição pré-computados |
| Helpers estatísticos | JavaScript vanilla | correlação, ACF/PACF, boxplot e KDE no navegador |
| Dados | CSV + JSON | CSV canônico, JSON derivado e JSON de modelos para o navegador |
| Automação | GitHub Actions | testes, coleta, versionamento dos dados e deploy |
| Publicação | GitHub Pages | site estático, sem backend |
| Conferência opcional | BigQuery | comparação com microdados públicos do MEC |

> Não há `package.json`, bundler ou etapa de compilação: o dashboard é servido diretamente a partir de `index.html`, `assets/` e `data/`.

---

## Explore o dashboard

Versão publicada: [cavalcanteprofissional.github.io/observatorio-sisu-ufc/](https://cavalcanteprofissional.github.io/observatorio-sisu-ufc/).

Para rodar localmente, suba um servidor na raiz do repositório:

```bash
python -m http.server 8000
# Windows:
python -m http.server 8000 --directory "D:\BACK UP\TECNOLOGIA\REPOSITORIOS\bi_ufc"
```

Abra <http://localhost:8000/>. O uso de HTTP é obrigatório porque o painel carrega o JSON com `fetch`; abrir com `file://` não funciona.

Recursos disponíveis:

- filtros colapsados por padrão, ordenados por impacto;
- grupos com recorte da URL abertos e destacados, com resumo em chips;
- “ou” dentro da categoria e “e” entre categorias;
- busca em curso/campus, contadores por opção e botão “Limpar filtros”;
- KPIs gerais e lista de médias por turno oficial com variação;
- gráfico de evolução e gráfico de barras por modalidade;
- tabela ordenável e paginada, com primeira coluna fixa no mobile;
- exportação CSV com as 27 colunas na mesma ordem da tabela;
- URL compartilhável, incluindo `ordem` e `direcao` quando diferentes do padrão.

Exemplo de recorte compartilhável:

```text
?ano=2025&modalidade=LB_EP&modalidade=LI_PPI&turnoOficial=Noturno&ordem=curso&direcao=1
```

---

<a id="analise-avancada"></a>

## Análise avançada

A página [`analise.html`](analise.html) estende o painel com exploração estatística. Ela carrega os modelos de `data/analise_avancada.json` e os registros de `data/notas_corte.json`:

- boxplot por ano e por modalidade, com quartis, mediana, média, whiskers e outliers;
- violin + raincloud com densidade KDE e pontos jitter determinísticos;
- matriz de correlação Pearson/Spearman com overlap mínimo e lista dos pares mais fortes;
- ACF/PACF com bandas de 95%, decomposição em tendência/sazonal e diagnóstico de resíduos (histograma, QQ-plot e ACF);
- ARIMA com seleção por AICc entre os candidatos pré-computados, validação `holdout`, previsão com IC 80/95% e tabela comparativa das ordens;
- SARIMA `m=2` **didático**, disponível apenas para séries com 2º semestre e sempre acompanhado de aviso.

A unidade modelada é `curso × modalidade × turno`, com mediana quando há múltiplos campi no mesmo ano. Existem 405 séries com pelo menos 10 anos entre 2011 e 2025 e 37 com SARIMA. Como há no máximo 15 observações anuais, as previsões são exploratórias e não substituem o edital ou a nota oficial.

Para gerar ou atualizar os modelos:

```bash
python -m pip install -r requirements-analise.txt
python -m analise.modelos
python -m analise.modelos --dry-run
```

O workflow `tests.yml` roda Python, Node, checagem de sintaxe e `git diff --check`; o de coleta também atualiza `data/analise_avancada.json` após o ETL, e o deploy publica `analise.html` junto com o painel principal. O rodapé das duas páginas segue o padrão do Linktree Cavalcante, alinhado ao mesmo `.container` do body em todas as viewports: copyright com ano dinâmico à esquerda e assinatura “Produzido por” à direita, com `filter: invert(1)` para funcionar no tema claro. A confirmação visual final ainda está pendente.

---

## Arquitetura do dashboard

```mermaid
flowchart TB
    subgraph Fontes["Dados versionados"]
        JSON[("data/notas_corte.json<br/>schema 2.3")]
        CSV[("data/notas_corte.csv<br/>fonte canônica")]
        MODELOS[("data/analise_avancada.json<br/>schema 1.0 · ARIMA/SARIMA")]
        CSV --> JSON
        CSV --> MODELOS
    end

    subgraph Navegador["Navegador"]
        HTML["index.html<br/>marcação acessível + canvas"]
        FILTROS["assets/filtros.js<br/>domínios, filtros, chips, querystring"]
        APP["assets/app.js<br/>fetch, estado e renderização"]
        ESTADO["estado em memória<br/>filtros · nota · ordem · página"]
        KPI["KPIs<br/>recorte · edição recente · turnos"]
        GRAF["Chart.js<br/>linha + barras"]
        TABELA["Tabela<br/>13 colunas · paginação · CSV"]
        URL["history.replaceState<br/>URL compartilhável"]
        AVISOS["avisos contextuais<br/>legado · turno · formação"]

        HTML --> APP
        FILTROS --> APP
        APP --> ESTADO
        ESTADO --> KPI
        ESTADO --> GRAF
        ESTADO --> TABELA
        ESTADO --> URL
        ESTADO --> AVISOS
    end

    subgraph Analise["Análise avançada"]
        PAGE["analise.html<br/>controles + metodologia"]
        AFILTROS["assets/filtros-analise.js<br/>cursos · contadores · querystring"]
        ASTATS["helpers embutidos em analise.js<br/>correlação · ACF · boxplot · KDE"]
        AAPP["assets/analise.js<br/>estado · gráficos · exports"]
        AGRAF["Chart.js<br/>ajuste · resíduos · boxplot · violin"]
        HEAT["Heatmap DOM<br/>matriz de correlação"]

        FILTROS --> AFILTROS
        PAGE --> AAPP
        AFILTROS --> AAPP
        ASTATS --> AAPP
        AAPP --> AGRAF
        AAPP --> HEAT
    end

    CDN["Chart.js 4.4.1<br/>CDN jsDelivr"] --> GRAF
    CDN --> AGRAF
    JSON --> APP
    MODELOS --> AAPP
    JSON --> AAPP
    TABELA --> DOWNLOAD["notas_corte_filtrado.csv"]
```

Fluxo de uma interação:

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as filtros.js
    participant A as app.js
    participant N as Navegador

    U->>A: abre a página
    A->>N: fetch data/notas_corte.json
    A->>F: deQueryString(location.search, domínios)
    A->>A: render()
    A->>N: atualiza filtros, KPIs, gráficos, tabela e URL
    U->>A: marca valor / ordena / muda página
    A->>F: alternarValor() ou nova ordem
    A->>N: render() com mensagem via aria-live
```

Pontos de design:

- `filtros.js` é puro e testável no Node; não depende do DOM.
- `app.js` concentra efeitos, eventos e renderização.
- `render()` aceita `manterPagina`, `mensagem` e `somenteTabela` para evitar trabalho desnecessário.
- A URL é sincronizada com `replaceState`, sem adicionar histórico a cada clique.
- Se a CDN do Chart.js falhar, a tabela e os KPIs continuam funcionando.

---

## Pipeline ETL de dados

```mermaid
flowchart LR
    subgraph Entradas["Fontes oficiais"]
        PDF["PDFs da UFC<br/>2011–2025"]
        XLSX["XLSX do MEC<br/>2021–2025"]
        PAGINAS["Páginas oficiais<br/>descoberta 2026+"]
    end

    subgraph Coleta["Coleta e parsing"]
        CAT["catalog.py + discovery.py<br/>edições e URLs"]
        SRC["sources.py<br/>cache .cache · retry · SHA-256"]
        XP["xlsx_parser.py<br/>colunas dinâmicas"]
        PP["pdf_parser.py<br/>estratégias por ano"]
        NORM["normalizers.py + records.py<br/>curso · formação · campus · turno · cota"]
    end

    subgraph Consolidacao["Consolidação segura"]
        MERGE["Merge por chave<br/>XLSX prevalece na Regular<br/>PDF acrescenta Demais Chamadas"]
        VAL["validator.py<br/>duplicatas · faixas · obrigatórios"]
        PROTECT["proteger()<br/>bloqueia queda acima de 50%"]
        WRITE["escrita atômica<br/>.tmp → replace()"]
    end

    subgraph Saidas["Saídas versionadas"]
        CANON[("data/notas_corte.csv")]
        JSON[("data/notas_corte.json")]
        DIV["divergencias_coletadas.md"]
        ISSUE["issue_payload.md"]
    end

    PDF --> CAT
    XLSX --> CAT
    PAGINAS --> CAT
    CAT --> SRC
    SRC --> XP
    SRC --> PP
    XP --> MERGE
    PP --> MERGE
    MERGE --> NORM
    NORM --> VAL
    VAL --> PROTECT
    PROTECT --> WRITE
    WRITE --> CANON
    CANON --> JSON
    MERGE --> DIV
    VAL --> ISSUE
```

Regras importantes do merge:

1. Quando PDF e XLSX trazem a mesma chave, o **XLSX prevalece na Chamada Regular**.
2. O PDF acrescenta as **Demais Chamadas** e pode detalhar o `turno_oficial`.
3. A chave de deduplicação usa `turno_chave`, preservando rótulos específicos sem sobrescrever o turno do XLSX.
4. Divergências de nota são registradas em `data/divergencias_coletadas.md`.
5. Falhas de validação não apagam a base anterior: o pipeline gera um payload de issue e mantém os dados existentes.

---

## Versionamento

Existem duas camadas de versão: a do **esquema de dados** e a do **código/dashboard**.

### Esquema de dados

| Versão | Mudança representativa | Registros |
| --- | --- | ---: |
| `0.1.0` | JSON como fonte de verdade | 8 |
| `2.0.0` | CSV passa a ser canônico | 56 |
| `2.1.0` | cobertura histórica 2011–2020 | 149 |
| `2.2.0` | todas as modalidades, duas notas, dois semestres e todos os cursos | 4.289 |
| `2.3.0` | padronização de cursos/ABI e parser histórico 2011–2020 ampliado | 9.471 |

O JSON carrega `schema_version`, `atualizado_em`, `fonte_canonical` e `registros`. O histórico completo está em [`docs/ALTERACOES_DADOS.md`](docs/ALTERACOES_DADOS.md).

### Código e publicação

- Release notes em [`CHANGELOG.md`](CHANGELOG.md), no formato Keep a Changelog.
- Hoje não há tags Git; o controle é feito por commits + `CHANGELOG.md` + `schema_version`.
- O workflow de coleta commita `chore: atualiza notas de corte SISU-UFC` quando os dados mudam.
- O workflow de testes valida o repositório a cada push, pull request e execução manual.
- O workflow de deploy publica `index.html`, `analise.html`, `assets/` e `data/` no GitHub Pages a cada push em `main`.

```mermaid
sequenceDiagram
    participant A as GitHub Actions
    participant E as ETL
    participant G as Git / main
    participant P as GitHub Pages

    A->>E: coleta diária 06:00 UTC
    E->>E: valida e escreve CSV + JSON
    E->>G: commit quando há alteração
    G->>P: push dispara deploy
    P-->>G: page_url disponível no workflow
```

---

## Quickstart

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
python -m pip install -r requirements-analise.txt

python -m pytest -q
python -m etl.main
python -m analise.modelos
python -m http.server 8000
```

Se as dependências estatísticas já estiverem instaladas, `python -m analise.modelos --dry-run` imprime o resumo sem gravar o JSON.

Para gerar novamente apenas o JSON a partir do CSV canônico:

```bash
python -m etl.main --years 2025 --source xlsx --dry-run
python -m etl.main --descoberta --dry-run
```

<a id="comandos-avancados"></a>

### Comandos avançados

<details>
<summary>Ver flags completas do ETL</summary>

| Flag | Efeito |
| --- | --- |
| `--years 2024,2025` | restringe as edições processadas |
| `--source auto\|xlsx\|pdf` | escolhe a fonte; padrão `auto` |
| `--exclude-legacy` | remove códigos `L*` históricos |
| `--preservar-vespertino` | mantém `Vespertino e Noturno` no campo agrupado |
| `--nota-principal regular\|demais` | define `nota_corte`; padrão `regular` |
| `--descoberta` | descobre edições 2026+ no site oficial |
| `--allow-shrink` | permite queda superior a 50% no volume |
| `--dry-run` | valida e imprime sem gravar |
| `--refresh` | ignora o cache de downloads |

Conferência opcional em BigQuery:

```bash
python -m pip install -r requirements-bigquery.txt
BIGQUERY_PROJECT=<projeto> python -m etl.bigquery_check --ano 2021
```

</details>

---

## Qualidade e testes

| Verificação | Comando |
| --- | --- |
| ETL, normalização e modelos | `python -m pytest -q` |
| Sintaxe do app | `node --check assets/app.js` |
| Sintaxe da análise | `node --check assets/analise.js` |
| Sintaxe dos helpers | `node --check assets/filtros.js && node --check assets/filtros-analise.js && node --check assets/estatistica.js` |
| Filtros e querystring | `node --test tests/test_filtros.js` |
| Filtros da análise | `node --test tests/test_analise_filtros.js` |
| Estatística do navegador | `node --test tests/test_estatistica.js` |
| Todos os testes Node | `node --test tests/test_analise_filtros.js tests/test_filtros.js tests/test_estatistica.js` |
| CI | `.github/workflows/tests.yml` |
| Geração dos modelos | `python -m analise.modelos --dry-run` |
| YAML dos workflows | `python -c "import yaml; yaml.safe_load(open('.github/workflows/coleta.yml'))"` |
| Diff sem espaços problemáticos | `git diff --check` |

Validações registradas em 2026-11-29 (sem novo ETL; base de 2026-11-28 mantida): **20/20** testes Python, **27/27** testes Node, `node --check` nos cinco arquivos JavaScript e `git diff --check` sem falhas. Os testes Python cobrem ETL, normalização e modelos; os testes Node cobrem filtros/querystring, filtros de curso da análise, parâmetros inválidos da URL, comparação com vazios e os helpers estatísticos embutidos na análise. Checks automatizados de UI foram executados com Playwright instalado fora do repositório, sem `package.json` no projeto; a revisão visual final da análise avançada segue pendente em `TODO.md`.

---

<a id="estrutura-do-repositorio"></a>

## Estrutura do repositório

```text
observatorio-sisu-ufc/
├── .github/
│   └── workflows/
│       ├── coleta.yml         # coleta, modelos e versionamento dos dados
│       ├── deploy.yml         # publicação de index.html, analise.html, assets e data
│       └── tests.yml          # pytest, node:test, sintaxe JS e diff
├── .opencode/
│   └── skills/
│       └── cotas-sisu/
│           └── SKILL.md       # regras rápidas de cotas da UFC
├── analise/
│   ├── __init__.py
│   └── modelos.py             # ARIMA/SARIMA, AICc, validação e JSON derivado
├── assets/
│   ├── analise.css            # estilos específicos da análise avançada
│   ├── analise.js             # estado, gráficos, helpers e exports da análise avançada
│   ├── app.js                 # estado, renderização e eventos
│   ├── estatistica.js         # fonte testável no Node dos helpers embutidos em analise.js
│   ├── filtros-analise.js     # cursos, contadores e querystring da análise
│   ├── filtros.js             # helpers puros e querystring do painel
│   ├── images/
│   │   └── assinatura-lucas.png
│   └── style.css
├── data/
│   ├── analise_avancada.json  # modelos consumidos pela análise (schema 1.0)
│   ├── divergencias_coletadas.md
│   ├── notas_corte.csv        # fonte canônica (27 colunas)
│   └── notas_corte.json       # consumido pelo dashboard (schema 2.3)
├── docs/
│   ├── assets/
│   │   └── dashboard-preview.png
│   ├── ADR-001-fonte-de-dados.md
│   ├── ALTERACOES_DADOS.md
│   ├── COTAS_SISU.md          # referência interpretada das regras oficiais
│   ├── DATA_DICTIONARY.md
│   ├── DIVERGENCIAS_E_DUVIDAS.md
│   ├── OPEN_QUESTIONS.md
│   ├── REQUIREMENTS.md
│   └── SOURCES.md
├── etl/
│   ├── __init__.py
│   ├── bigquery_check.py      # conferência opcional no BigQuery
│   ├── catalog.py             # edições e URLs oficiais
│   ├── discovery.py           # descoberta de novas edições
│   ├── main.py                # orquestração
│   ├── normalizers.py
│   ├── pdf_parser.py
│   ├── records.py
│   ├── sources.py             # download, cache e retry
│   ├── validator.py
│   └── xlsx_parser.py
├── tests/
│   ├── test_analise.py
│   ├── test_estatistica.js
│   ├── test_etl.py
│   └── test_filtros.js
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── TODO.md
├── analise.html
├── index.html
├── requirements-analise.txt
├── requirements-bigquery.txt
└── requirements.txt
```

---

<a id="interpretacao-segura-das-cotas"></a>

## Interpretação segura das cotas

`formação` e `modalidade` são dimensões diferentes: Licenciatura e Bacharelado aparecem em **Formação**; `AC`, `LB_EP`, `LI_PPI` e os códigos `L*` aparecem em **Modalidade**. `AC` é ampla concorrência, não cota.

O painel preserva rótulos oficiais de turno e sinaliza equivalências históricas com selos na tabela. Em caso de dúvida, o **edital vigente** prevalece sobre qualquer resumo deste repositório.

Leia a [referência de cotas](docs/COTAS_SISU.md) para detalhar lei, portarias, ordem de ocupação das vagas e mudanças de 2024, 2025 e 2026.

---

## Roadmap

- revisar os 38 registros históricos com `formacao = Não informado` (limitação dos PDFs 2011–2013) e mapear formação quando houver fonte confiável;
- confirmar a equivalência de códigos `L9`, `L10`, `L13` e `L14`;
- formalizar a prioridade entre notas quando apenas uma delas existir;
- criar tags semânticas para ligar releases do código ao `schema_version`;
- permitir override/local do Chart.js para uso offline;
- internacionalizar a interface;
- validar a conferência opcional do BigQuery em um projeto autorizado.

---

<a id="fontes-e-documentacao"></a>

## Fontes e documentação

Fontes primárias:

- [SISU-UFC — notas de corte](https://sisu.ufc.br/pt/notas-de-corte-2/)
- [MEC — documentos do SISU](https://www.gov.br/mec/pt-br/sisu/documentos)
- [Lei de Cotas 2026 — UFC](https://sisu.ufc.br/pt/lei-de-cotas-2026/)
- [FAQ da Lei de Cotas 2026 — UFC](https://sisu.ufc.br/pt/duvidas-frequentes-2026/lei-de-cotas-2026-faq/)
- [Lei 12.711/2012](https://www.planalto.gov.br/ccivil_03/_Ato2011-2014/2012/Lei/L12711.htm)

Documentação do projeto:

- [Requisitos](docs/REQUIREMENTS.md)
- [Fontes](docs/SOURCES.md)
- [Dicionário de dados](docs/DATA_DICTIONARY.md)
- [Decisões em aberto](docs/OPEN_QUESTIONS.md)
- [Divergências e ressalvas](docs/DIVERGENCIAS_E_DUVIDAS.md)
- [Alterações na base](docs/ALTERACOES_DADOS.md)
- [ADR da fonte de dados](docs/ADR-001-fonte-de-dados.md)
- [Changelog](CHANGELOG.md)

Projeto independente. Dados públicos das páginas oficiais da UFC e do MEC; em caso de dúvida, o edital vigente prevalece.

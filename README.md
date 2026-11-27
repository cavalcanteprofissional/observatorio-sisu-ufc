# BI de Notas de Corte SISU-UFC — Ciências Sociais (Licenciatura)

Dashboard estático para acompanhar as notas de corte de **Ciências Sociais — Licenciatura**, campus Fortaleza, em todas as modalidades (cotas e ampla concorrência), nas edições do SISU-UFC. O projeto é independente do Painel Dinâmico em Power BI da UFC, usado apenas como referência analítica.

Status: **v0.2.0** — pipeline com 56 registros (2021–2025), CSV canônico, descoberta de novas edições e frontend com filtros. Decisões em [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md); ressalvas em [`docs/DIVERGENCIAS_E_DUVIDAS.md`](docs/DIVERGENCIAS_E_DUVIDAS.md).

## Estrutura

```text
bi_ufc/
├── .github/workflows/
│   ├── coleta.yml          # schedule + workflow_dispatch (ETL)
│   └── deploy.yml          # publicação no GitHub Pages
├── data/
│   ├── notas_corte.csv     # fonte canônica (gerada pela pipeline)
│   ├── notas_corte.json    # derivado do CSV, consumido pelo frontend
│   └── divergencias_coletadas.md
├── docs/
│   ├── REQUIREMENTS.md
│   ├── DATA_DICTIONARY.md
│   ├── SOURCES.md
│   ├── ADR-001-fonte-de-dados.md
│   ├── OPEN_QUESTIONS.md
│   ├── DIVERGENCIAS_E_DUVIDAS.md
│   └── ALTERACOES_DADOS.md
├── etl/
│   ├── catalog.py          # catálogo e semestre
│   ├── discovery.py        # novas edições 2026+
│   ├── sources.py          # download com cache e retry
│   ├── normalizers.py      # modalidades, turnos e notas
│   ├── xlsx_parser.py      # fonte primária: XLSX do MEC
│   ├── pdf_parser.py       # duas colunas de nota nos PDFs da UFC
│   ├── records.py
│   ├── validator.py
│   ├── bigquery_check.py   # conferência opcional (2017–2022)
│   └── main.py             # CLI de orquestração
├── tests/
├── assets/
├── index.html
├── requirements.txt
├── requirements-bigquery.txt
└── ...
```

## Instalação local

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
```

## Rodando o pipeline

```bash
python -m pytest -q

# Coleta controlada, sem gravar
python -m etl.main --years 2025 --source xlsx --dry-run

# Coleta completa: regrava data/notas_corte.csv e deriva o JSON
python -m etl.main

# Descobrir edições 2026+ automaticamente
python -m etl.main --descoberta

# Usar a nota das Demais Chamadas como padrão nos gráficos
python -m etl.main --nota-principal demais
```

Flags úteis: `--exclude-legacy`, `--preservar-vespertino`, `--source pdf`, `--refresh`, `--allow-shrink`.

A pipeline grava também `data/divergencias_coletadas.md`. Toda alteração metodológica deve ser registrada em `docs/ALTERACOES_DADOS.md` e `docs/DIVERGENCIAS_E_DUVIDAS.md`.

### Conferência opcional no BigQuery

```bash
python -m pip install -r requirements-bigquery.txt
BIGQUERY_PROJECT=<projeto-com-permissao> python -m etl.bigquery_check.py --ano 2021
```

Também é possível autenticar com `GOOGLE_ACCESS_TOKEN="$(gcloud auth print-access-token)"` ou com Application Default Credentials. A base `basedosdados.br_mec_sisu.microdados` cobre apenas 2017–2022 e contém microdados pessoais; nada é importado para o repositório.

## Rodando o frontend

```bash
python -m http.server 8000
# abrir http://localhost:8000/
```

## Deploy no GitHub Pages

1. Push de `main` para `https://github.com/cavalcanteprofissional/bi_ufc.git`.
2. Em **Settings → Pages → Build and deployment**, selecionar **GitHub Actions**.
3. `.github/workflows/deploy.yml` publica a raiz do repositório.
4. `.github/workflows/coleta.yml` roda em `workflow_dispatch` e diariamente, comita alterações em `data/` e abre/comenta issue se houver falha.

## Ressalvas principais

- `L1`, `L2`, `L5`, `L6`, `L10`, `L13` e `L14` são códigos históricos; o dashboard sinaliza equivalências e incertezas.
- `Vespertino e Noturno` é exibido como `Integral` por decisão, mas `turno_oficial` preserva o rótulo original.
- 2021–2023 têm duas notas por linha: Chamada Regular e Demais Chamadas. 2024–2025 têm apenas a Chamada Regular.
- As edições `2º/2021`, `2022/2` e `2023/2` não têm registros de Fortaleza no curso alvo.
- 2024 e 2025 são edições únicas (`semestre = 1`).
- `pdfplumber` é obrigatório; `pdftotext -layout` desalinha colunas e não deve ser usado.

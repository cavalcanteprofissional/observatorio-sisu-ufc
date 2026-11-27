# BI de Notas de Corte SISU-UFC — Ciências Sociais (LB_EP)

Dashboard estático para acompanhar as notas de corte de **Ciências Sociais — Licenciatura**, campus Fortaleza, modalidade **LB_EP**, nas edições do SISU-UFC. O projeto é independente do Painel Dinâmico em Power BI da UFC, usado apenas como referência analítica.

Status: **esqueleto inicial (v0.1.0)** — documentação, pipeline de coleta validável e frontend mínimo. Decisões em aberto estão em [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md).

## Estrutura

```text
bi_ufc/
├── .github/workflows/
│   ├── coleta.yml          # schedule + workflow_dispatch (ETL)
│   └── deploy.yml          # publicação no GitHub Pages
├── data/
│   ├── notas_corte.json    # dados versionados (consumidos pelo fetch)
│   └── notas_corte.csv     # espelho legível do JSON
├── docs/
│   ├── REQUIREMENTS.md     # requisitos funcionais e não funcionais
│   ├── DATA_DICTIONARY.md  # esquema dos registros
│   ├── SOURCES.md          # fontes investigadas e achados por edição
│   ├── ADR-001-fonte-de-dados.md
│   └── OPEN_QUESTIONS.md   # decisões que precisam de resposta
├── etl/
│   ├── catalog.py          # catálogo de edições e URLs oficiais
│   ├── sources.py          # download com cache e retry
│   ├── normalizers.py      # normalização de modalidade/turno/números
│   ├── xlsx_parser.py      # fonte primária: relatórios do MEC
│   ├── pdf_parser.py       # fonte auxiliar: PDFs da UFC
│   ├── validator.py        # validação e proteção contra sobrescrita
│   └── main.py             # CLI de orquestração
├── tests/                  # testes unitários (pytest)
├── assets/
│   ├── app.js
│   └── style.css
├── index.html
├── requirements.txt
├── .gitignore
├── README.md
├── TODO.md
└── CHANGELOG.md
```

## Instalação local

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
```

## Rodando o pipeline

```bash
# Testes sem rede
python -m pytest -q

# Coleta controlada (uma edição, sem gravar)
python -m etl.main --years 2025 --source xlsx --dry-run

# Coleta completa e gravação de data/notas_corte.{json,csv}
python -m etl.main

# Incluir o código histórico L1 como equivalente ao LB_EP (decisão em aberto)
python -m etl.main --include-legacy --map-vespertino-noturno
```

O dataset versionado atual foi gerado com `--include-legacy --map-vespertino-noturno` (8 registros, 2021–2025) para cobrir o período solicitado. Até que as perguntas em `docs/OPEN_QUESTIONS.md` sejam respondidas, use as mesmas flags nas atualizações; uma execução sem elas será bloqueada pela proteção contra perda de dados.

O módulo `etl` ignora registros que não passam na validação, preserva o arquivo anterior se a coleta ficar vazia ou destrutiva e gera `data/issue_payload.md` para notificação manual/automatizada.

## Rodando o frontend

O frontend consome `data/notas_corte.json` via `fetch`, portanto precisa de um servidor HTTP local:

```bash
python -m http.server 8000
# abrir http://localhost:8000/
```

## Deploy no GitHub Pages

1. Criar repositório, fazer push de `main`.
2. Em **Settings → Pages → Build and deployment**, selecionar **GitHub Actions**.
3. O workflow `.github/workflows/deploy.yml` publica a raiz do repositório (onde está `index.html`).
4. O workflow `coleta.yml` roda em `workflow_dispatch` ou em `0 6 1 12 *` e comita alterações em `data/` quando houver dados novos válidos.

## Fontes e ressalvas

- PDFs oficiais: <https://sisu.ufc.br/pt/notas-de-corte-2/>
- Relatórios estruturados do MEC (XLSX): <https://www.gov.br/mec/pt-br/sisu/documentos>
- Detalhamento completo em [`docs/SOURCES.md`](docs/SOURCES.md).

**Atenção:** antes de 2024 a cota equivalente à LB_EP era denominada `L1` nos relatórios; em 2022/2024/2025 o curso aparece com menos turnos do que em 2021; em 2023 o PDF traz o turno como `Vespertino e Noturno`. O XLSX do MEC é a fonte primária e o PDF da UFC é conferido com `pdfplumber` (evitar `pdftotext -layout`, que desalinha colunas em 2025).

# BI de Notas de Corte SISU

Coleta, organiza e visualiza notas de corte do SISU a partir de fontes públicas. O projeto mantém um histórico auditável em CSV, gera um JSON para o dashboard e atualiza os dados automaticamente no GitHub.

> **Escopo atual:** UFC, campus Fortaleza, Ciências Sociais — Licenciatura.  
> A pipeline, porém, não é fixa nesse recorte: cursos, campus, turnos e modalidades são parâmetros dos filtros e das tabelas de normalização.

## O que o projeto faz

- Baixa PDFs oficiais da UFC e relatórios XLSX do MEC com cache e nova tentativa.
- Extrai notas de Chamada Regular, Demais Chamadas e todas as modalidades encontradas.
- Normaliza códigos históricos, turnos e formatos diferentes de cada ano.
- Valida os registros antes de gravar e evita sobrescrever a base com resultados vazios ou muito menores.
- Publica um dashboard estático com filtros, KPIs, gráficos e exportação CSV.
- Descobre automaticamente novas edições quando elas aparecem nas páginas oficiais.

Status: **v0.3.0** — 149 registros (2011–2025), CSV canônico, JSON derivado e atualização diária.

## Comece aqui

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt

python -m pytest -q
python -m etl.main
python -m http.server 8000
# abrir http://localhost:8000/
```

Para testar sem gravar:

```bash
python -m etl.main --years 2025 --source xlsx --dry-run
python -m etl.main --descoberta --dry-run
```

## Como funciona

1. `etl/catalog.py` lista as edições conhecidas e suas URLs oficiais.
2. `etl/sources.py` faz o download com cache e retry.
3. `etl/xlsx_parser.py` e `etl/pdf_parser.py` extraem os dados conforme o formato da edição.
4. `etl/normalizers.py` uniformiza curso, campus, turno, modalidade e nota.
5. `etl/validator.py` checa duplicatas, faixas e queda suspeita de registros.
6. `etl/main.py` grava `data/notas_corte.csv` e deriva `data/notas_corte.json`.

Quando PDF e XLSX trazem a mesma chave, o XLSX prevalece na Chamada Regular; o PDF complementa as Demais Chamadas e registra divergências em `data/divergencias_coletadas.md`.

## Estrutura

```text
.github/workflows/
  coleta.yml        # coleta diária/manual e commit dos dados
  deploy.yml        # publicação no GitHub Pages
data/
  notas_corte.csv   # fonte canônica
  notas_corte.json  # consumido pelo frontend
  divergencias_coletadas.md
docs/               # requisitos, fontes, decisões e histórico
etl/                # coleta, parsing, normalização e validação
tests/
assets/
index.html
```

## Personalizando o escopo

- Para outro curso/campus: ajuste `CURSO_NORMALIZADO`, `CAMPUS_NORMALIZADO` e os filtros em `etl/normalizers.py` / `etl/pdf_parser.py`.
- Para outra IES: troque as URLs em `etl/catalog.py` e `etl/discovery.py`.
- Para outra modalidade padrão: use `--nota-principal demais` ou altere o padrão no workflow.
- Flags úteis: `--exclude-legacy`, `--preservar-vespertino`, `--source pdf`, `--refresh`, `--allow-shrink`, `--years`.

Toda mudança de regra deve ser acompanhada de teste e registrada em `docs/ALTERACOES_DADOS.md`.

## Atualização automática

- `.github/workflows/coleta.yml` roda diariamente às 06:00 UTC e também por `workflow_dispatch`.
- `.github/workflows/deploy.yml` publica a raiz do repositório no GitHub Pages.
- Se a validação falhar, o workflow escreve `data/issue_payload.md` e abre/comenta uma issue.

## Qualidade e auditoria

```bash
python -m pytest -q
node --check assets/app.js
python -c "import yaml; yaml.safe_load(open('.github/workflows/coleta.yml'))"
```

Conferência opcional no BigQuery (dados pessoais nunca são importados):

```bash
python -m pip install -r requirements-bigquery.txt
BIGQUERY_PROJECT=<projeto-com-permissao> python -m etl.bigquery_check.py --ano 2021
```

Também aceita `GOOGLE_ACCESS_TOKEN="$(gcloud auth print-access-token)"` ou Application Default Credentials.

## Documentação

- [Requisitos](docs/REQUIREMENTS.md)
- [Fontes](docs/SOURCES.md)
- [Dicionário de dados](docs/DATA_DICTIONARY.md)
- [Decisões](docs/OPEN_QUESTIONS.md)
- [Divergências e ressalvas](docs/DIVERGENCIAS_E_DUVIDAS.md)
- [Alterações na base](docs/ALTERACOES_DADOS.md)
- [ADR da fonte de dados](docs/ADR-001-fonte-de-dados.md)
- [Changelog](CHANGELOG.md)

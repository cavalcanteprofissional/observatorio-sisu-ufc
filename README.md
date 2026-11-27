# Notas de Corte SISU — painel e pipeline de dados

Transforme PDFs e planilhas oficiais do SISU em um histórico limpo, auditável e fácil de explorar. Este projeto reúne notas de corte da UFC em um CSV canônico, gera um JSON para o dashboard e publica tudo no GitHub Pages.

> **Escopo:** todos os cursos e campi da UFC a partir de 2021. O histórico 2011–2020 é mantido com o recorte original disponível nos PDFs antigos, com evolução gradual prevista na roadmap.

## Por que usar

- **Visão completa:** 4.289 registros, 78 cursos e 6 campi; ano, semestre, edição, curso, formação, campus, turno, cota e as duas colunas de nota.
- **Rastreabilidade:** cada registro aponta para o PDF/XLSX oficial usado na coleta.
- **Histórico confiável:** códigos antigos, turnos e mudanças de nomenclatura são preservados, não apagados.
- **Atualização automática:** coleta diária, validação antes de gravar e publicação no Pages.
- **Interpretação segura:** referência dedicada para não confundir Licenciatura/Bacharelado com modalidade de cota.
- **Exploração flexível:** filtros colapsados por padrão, grupos ativos em destaque com chips, seleção múltipla, contadores, busca e recorte refletido na URL.

## Comece em 3 passos

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt

python -m pytest -q
python -m etl.main
python -m http.server 8000
```

Abra <http://localhost:8000/>. Para servir um diretório específico no Windows:

```bash
python -m http.server 8000 --directory "D:\BACK UP\TECNOLOGIA\REPOSITORIOS\bi_ufc"
```

> O dashboard usa `fetch`; abra pelo endereço acima, não com `file://`.

## O que você consegue responder

- Qual foi a nota de corte de um curso, campus, formação e turno em cada edição?
- Como uma cota histórica `L1` se relaciona com `LB_EP`?
- Quando a nota é da Chamada Regular e quando é das Demais Chamadas?
- Por que um cotista pode ser classificado em ampla concorrência desde 2024?
- Como o turno oficial `Vespertino e Noturno` aparece agrupado como `Integral`?

Para as duas últimas perguntas, veja a [referência de cotas](docs/COTAS_SISU.md).

## Como funciona

1. `etl/catalog.py` lista as edições e URLs oficiais.
2. `etl/sources.py` baixa com cache e nova tentativa.
3. `etl/xlsx_parser.py` lê a planilha do MEC; `etl/pdf_parser.py` complementa com o PDF da UFC.
4. `etl/normalizers.py` separa curso, formação, campus, turno e cota, preservando os valores originais.
5. `etl/validator.py` bloqueia duplicatas, faixas inválidas e quedas suspeitas.
6. `etl/main.py` grava `data/notas_corte.csv` (fonte canônica) e deriva `data/notas_corte.json` (`schema_version = 2.2`).
7. `assets/filtros.js` normaliza filtros, resumo dos grupos, ordenação (`ordem`/`direcao`) e querystring; `assets/app.js` oferece KPIs, gráficos, tabela paginada/ordenável e exportação CSV na ordem exibida.

Quando PDF e XLSX trazem a mesma chave, o XLSX prevalece na Chamada Regular; o PDF acrescenta as Demais Chamadas e pode detalhar o turno oficial. Divergências ficam em `data/divergencias_coletadas.md`.

## Testes rápidos

```bash
python -m etl.main --years 2025 --source xlsx --dry-run
python -m etl.main --descoberta --dry-run
python -m pytest -q
node --check assets/app.js
node --check assets/filtros.js
node --test tests/test_filtros.js
python -c "import yaml; yaml.safe_load(open('.github/workflows/coleta.yml'))"
```

## Estrutura

```text
.github/workflows/
  coleta.yml        # coleta diária/manual e commit dos dados
  deploy.yml        # publicação no GitHub Pages
.opencode/skills/
  cotas-sisu/       # skill com regras rápidas de cotas
data/
  notas_corte.csv   # fonte canônica
  notas_corte.json  # consumido pelo dashboard
  divergencias_coletadas.md
docs/
  COTAS_SISU.md     # referência oficial interpretada
  DATA_DICTIONARY.md
  SOURCES.md
etl/                # coleta, parsing, normalização e validação
assets/
  app.js            # renderização, KPIs, gráficos e tabela
  filtros.js        # estado dos filtros e querystring
  style.css
index.html
```

Os filtros usam “ou” dentro da mesma categoria e “e” entre categorias. “Todos” é o estado neutro (checkboxes desmarcados); marcar um valor cria uma seleção explícita. Os grupos começam fechados e os que vêm da URL abrem automaticamente, com o resumo em chips (`LB_EP`, `LI_PPI`, `+N`). A ordem de impacto é Ano → Modalidade → Turno oficial → Curso → Campus → Formação → Semestre.

A URL pode ser copiada para compartilhar o recorte e a ordenação, por exemplo `?ano=2025&modalidade=LB_EP&modalidade=LI_PPI&turnoOficial=Noturno&ordem=curso&direcao=1`. O padrão (`ano` decrescente) não aparece na URL. A tabela e o CSV usam a mesma ordenação.

O dashboard também inclui região única de anúncio para leitores de tela, foco visível, estados de carregamento/erro/vazio, KPIs por turno em lista, gráficos com contexto textual e primeira coluna fixa na tabela rolável do mobile.

## Referência de cotas

O arquivo [`docs/COTAS_SISU.md`](docs/COTAS_SISU.md) resume as páginas oficiais da UFC sobre a [Lei de Cotas 2026](https://sisu.ufc.br/pt/lei-de-cotas-2026/) e suas [dúvidas frequentes](https://sisu.ufc.br/pt/duvidas-frequentes-2026/lei-de-cotas-2026-faq/). Ele documenta:

- as oito modalidades vigentes e a ampla concorrência;
- mudanças de 2024, 2025 e 2026;
- ordem de ocupação das vagas;
- códigos históricos `L*` e suas equivalências;
- a diferença entre formação, cota e turno.

O mesmo conteúdo alimenta o skill `cotas-sisu` em `.opencode/skills/cotas-sisu/SKILL.md`. Se o skill foi adicionado durante uma sessão do opencode, reinicie a ferramenta para carregá-lo.

## Customização

- `--exclude-legacy`: remove códigos `L*` históricos.
- `--preservar-vespertino`: mantém rótulos oficiais como `Vespertino e Noturno` também no campo agrupado.
- `--nota-principal demais`: usa Demais Chamadas como `nota_corte` nos gráficos.
- `--years`, `--source`, `--refresh`, `--allow-shrink` e `--descoberta`: controlam escopo e atualização.

Mudanças de regra devem vir acompanhadas de teste e de registro em `docs/ALTERACOES_DADOS.md`.

## Automação e qualidade

- `.github/workflows/coleta.yml` roda diariamente às 06:00 UTC e por disparo manual.
- `.github/workflows/deploy.yml` publica o dashboard no GitHub Pages.
- Falhas de validação geram `data/issue_payload.md`, que o workflow transforma em issue.
- Conferência opcional no BigQuery em `requirements-bigquery.txt`, sem importar dados pessoais.

## Documentação

- [Referência de cotas](docs/COTAS_SISU.md)
- [Requisitos](docs/REQUIREMENTS.md)
- [Fontes](docs/SOURCES.md)
- [Dicionário de dados](docs/DATA_DICTIONARY.md)
- [Decisões e perguntas em aberto](docs/OPEN_QUESTIONS.md)
- [Divergências e ressalvas](docs/DIVERGENCIAS_E_DUVIDAS.md)
- [Alterações na base](docs/ALTERACOES_DADOS.md)
- [ADR da fonte de dados](docs/ADR-001-fonte-de-dados.md)
- [Changelog](CHANGELOG.md)

Projeto independente. Dados públicos das páginas oficiais da UFC e do MEC; em caso de dúvida, o edital vigente prevalece.

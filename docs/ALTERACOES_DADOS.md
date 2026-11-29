# Alterações na base canônica

Arquivo canônico: `data/notas_corte.csv`. O JSON é gerado **a partir dele** pela pipeline; edições manuais devem ser feitas na pipeline e reaplicadas com `python -m etl.main`, nunca diretamente no JSON.

## Histórico

### 2026-11-28 — v2.3.0

- Padronização de `curso`: capitalização de título com sigla preservada apenas para `UFC`; `curso_original` não é alterado.
- `ABI` (Área Básica de Ingresso) reconhecida em `formacao` quando a fonte não informa grau explícito; grau explícito prevalece. `FORMACOES_CANONICAS` inclui `Área Básica de Ingresso`.
- Parser PDF histórico ampliado (2011–2020): 2012/2, 2013 e PDFs modernos por curso/campus/turno/modalidade; campus Cariri; turnos `Vespertino` e `Turno Indefinido` normalizados com rótulo preservado.
- `schema_version` do JSON passou para `2.3`. ETL executado pelo usuário em 2026-11-28 regenerou a base: **9.471 registros, 87 cursos, 7 campi, 27 colunas, 2011–2025, 3.720 XLSX + 5.751 PDF**.
- Ressalva: 38 registros históricos (2011–2013) permanecem com `formacao = Não informado` por limitação da fonte PDF; manter até confirmação por fonte oficial.

### 2026-11-27 — v2.2.0

- Base ampliada de 149 para **4.289 registros**, mantendo o recorte `ies = UFC` e cobrindo 2011–2025.
- A partir de 2021, passaram a ser coletados **todos os cursos e campi da UFC**, não apenas `Ciências Sociais — Licenciatura` em Fortaleza: 78 cursos e 6 campi no dataset gerado.
- `curso`, `formacao` e `campus` viraram campos próprios, sempre acompanhados de `_original` com o texto da fonte. A normalização usa `FORMACOES_CANONICAS`: `Licenciatura`, `Bacharelado`, `Tecnólogo` e `Não informado`.
- O parser 2021+ passou a ser genérico: usa o vocabulário do XLSX para curso/formação/campus, aceita colunas em ordens diferentes e trata `-`/`NAO SE APLICA` como nota vazia. Isso resolveu o formato de 2022 e as notas duplicadas de 2023/2025.
- `turno` continua agrupando séries; `turno_oficial` preserva o rótulo da fonte; novo campo `turno_chave` passou a defender a deduplicação, evitando que `Integral` do XLSX sobrescreva `Vespertino e Noturno` ou `Matutino e Vespertino` do PDF.
- `modalidade_por_descricao` passou a marcar `LB_Q` e `LI_Q` com `equivalencia_legacy = False`, refletindo a inclusão de quilombolas em 2024.
- `turno_oficial_xlsx` preserva o rótulo bruto da planilha quando o PDF traz um turno mais detalhado.
- `data/notas_corte.json` passou a usar `schema_version = 2.2` e 27 colunas por registro.
- Documentação de cotas criada em `docs/COTAS_SISU.md` e skill `cotas-sisu` adicionada em `.opencode/skills/cotas-sisu/SKILL.md`.

### 2026-11-27 — v2.1.0

- Base ampliada de 56 para **149 registros**, cobrindo 2011–2025.
- Foram adicionadas ao catálogo as edições 2011, 2012/1, 2012/2, 2013, 2014, 2015, 2016, 2017, 2018, 2019 e 2020, todas com PDF oficial da UFC e sem XLSX mapeado.
- `etl/pdf_parser.py` passou a tratar três formatos históricos: linhas sem cota (2011/2012), tabela com colunas `AC/L1-L4` (2014/2015) e linhas com código de modalidade (2013 e 2016+).
- Códigos históricos `L3`, `L4`, `L09`/`L9` passaram a ser aceitos. `L3`/`L4` equivalem a `LI_EP`/`LI_PPI`; `L9` permanece preservado por falta de legenda confirmada.
- Códigos com zero à esquerda (`L01`, `L02`, `L05`, `L06`) passaram a ser normalizados sem perder `modalidade_original`.
- `turno_oficial` passou a aceitar `Diurno` e `Matutino e Vespertino`, ambos normalizados para `Integral`.
- Registros de 2011–2020 têm `fonte_tipo = pdf` e `fonte_xlsx` vazio.
- `data/notas_corte.json` passou a usar `schema_version = 2.1`.

### 2026-11-27 — v2.0.0

- Base ampliada de 8 para **56 registros**.
- Passaram a ser exportadas todas as modalidades encontradas, não apenas `L1`/`LB_EP`.
- Foram incluídas as colunas `nota_corte_chamada_regular` e `nota_corte_demais_chamadas`; `nota_corte` permanece como coluna de conveniência, igual à Chamada Regular por padrão.
- Foi incluída a coluna `semestre` (`1` ou `2`) para todas as edições.
- Foi incluída a coluna `turno_oficial` para preservar `Vespertino e Noturno` quando o valor for mapeado para `Integral`.
- `Vespertino e Noturno` passou a ser mapeado para `Integral` (decisão do usuário).
- Códigos legados `L1`, `L2`, `L5`, `L6`, `L10`, `L13`, `L14` passaram a ser aceitos e sinalizados com `equivalencia_legacy`.
- O mapeamento de `L10`/`L14` foi corrigido após confronto com descrições e notas do XLSX.
- O CSV passou a ser a fonte de verdade; `data/notas_corte.json` é derivado dele com `schema_version = 2.0`.
- Foi adicionada a descoberta automática de edições 2026+ a partir das páginas oficiais.

### 2026-11-27 — v0.1.0

- Seed inicial com 8 registros: apenas `L1`/`LB_EP`, Integral e Noturno, 2021–2025.
- `Vespertino e Noturno` era mapeado para `Noturno` quando a flag `--map-vespertino-noturno` era usada.
- JSON era a fonte de verdade e o CSV um espelho.

## Como registrar uma nova alteração

1. Ajustar a regra no código (`etl/normalizers.py`, `etl/xlsx_parser.py`, `etl/pdf_parser.py` ou `etl/catalog.py`).
2. Rodar `python -m pytest -q`.
3. Rodar `python -m etl.main` para regenerar o CSV.
4. Descrever aqui o motivo, a regra anterior e a nova regra.
5. Registrar divergências metodológicas em `docs/DIVERGENCIAS_E_DUVIDAS.md`.

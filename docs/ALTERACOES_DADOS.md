# Alterações na base canônica

Arquivo canônico: `data/notas_corte.csv`. O JSON é gerado **a partir dele** pela pipeline; edições manuais devem ser feitas na pipeline e reaplicadas com `python -m etl.main`, nunca diretamente no JSON.

## Histórico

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

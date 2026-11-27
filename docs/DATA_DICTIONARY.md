# Dicionário de dados

Arquivo canônico: `data/notas_corte.csv`. `data/notas_corte.json` é gerado a partir dele e usado pelo frontend.

```csv
ano,semestre,edicao_sisu,curso,campus,turno,turno_oficial,modalidade,modalidade_original,equivalencia_legacy,nota_corte_chamada_regular,nota_corte_demais_chamadas,nota_corte,fonte_tipo,fonte_pdf,fonte_xlsx,data_coleta,observacao
2025,1,SISU 2025,Ciências Sociais - Licenciatura,Fortaleza,Integral,Integral,LB_EP,LB_EP,false,666.84,,666.84,xlsx,https://...,https://...,2026-11-27,
```

## Campos

| Campo | Tipo | Obrigatório | Regra |
| --- | --- | --- | --- |
| `ano` | inteiro | sim | 2021–2026 no escopo atual |
| `semestre` | enum | sim | `1` ou `2`; edições únicas usam `1` |
| `edicao_sisu` | string | sim | Ex.: `SISU 2º/2021`, `SISU 2023/1`, `SISU 2025` |
| `curso` | string | sim | `Ciências Sociais - Licenciatura` |
| `campus` | string | sim | `Fortaleza` |
| `turno` | enum | sim | `Integral` ou `Noturno` (normalizado) |
| `turno_oficial` | enum | sim | `Integral`, `Noturno` ou `Vespertino e Noturno` (rótulo da fonte) |
| `modalidade` | enum | sim | Código canônico, inclusive legados preservados (`L10`, `L13`, `L14`) |
| `modalidade_original` | string | sim | Código inferido/presente na fonte (`L1`, `LB_EP`, `AC`, etc.) |
| `equivalencia_legacy` | booleano | sim | `true` quando a modalidade vem do pré-2024 |
| `nota_corte_chamada_regular` | número | sim | Nota da Chamada Regular (`NU_NOTACORTE` ou 1º número do PDF) |
| `nota_corte_demais_chamadas` | número | não | 2º número do PDF em 2021–2023; vazio quando ausente |
| `nota_corte` | número | sim | Igual à Regular por padrão; pode ser a final com `--nota-principal demais` |
| `fonte_tipo` | enum | sim | `xlsx` ou `pdf` |
| `fonte_pdf` | URL | sim | PDF oficial da UFC da edição |
| `fonte_xlsx` | URL ou vazio | não | XLSX oficial do MEC usado como fonte da nota |
| `data_coleta` | data ISO | sim | Data do processamento |
| `observacao` | string | não | Avisos metodológicos e da edição |

## Chave de deduplicação

`(ano, semestre, edicao_sisu, turno_oficial, modalidade_original)`.

Quando a mesma chave aparece nas duas fontes:

1. o XLSX fornece `nota_corte_chamada_regular`;
2. o PDF acrescenta `nota_corte_demais_chamadas`;
3. divergências na nota regular são registradas em `data/divergencias_coletadas.md`, com precedência do XLSX.

## Convenções

- Vírgula decimal dos PDFs é convertida para ponto.
- Valores `0`, `Não se aplica` e células vazias são descartados.
- `equivalencia_legacy = true` exige aviso visual no dashboard.
- `turno_oficial != turno` exige aviso de que `Vespertino e Noturno` foi enquadrado como `Integral`.
- Alterações na base devem seguir `docs/ALTERACOES_DADOS.md`.

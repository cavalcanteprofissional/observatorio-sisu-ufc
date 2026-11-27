# Dicionário de dados

Arquivo canônico: `data/notas_corte.json`.

```json
{
  "schema_version": "1.0",
  "atualizado_em": "2026-11-27",
  "registros": [
    {
      "ano": 2025,
      "edicao_sisu": "SISU 2025",
      "curso": "Ciências Sociais - Licenciatura",
      "campus": "Fortaleza",
      "turno": "Integral",
      "modalidade": "LB_EP",
      "modalidade_original": "LB_EP",
      "equivalencia_legacy": false,
      "nota_corte": 666.84,
      "fonte_tipo": "xlsx",
      "fonte_pdf": "https://sisu.ufc.br/wp-content/uploads/2025/12/notas-de-corte-sisu-ufc-2025.pdf",
      "fonte_xlsx": "https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-sisu-2025-inscricoes-e-notas-de-corte.xlsx",
      "data_coleta": "2026-11-27"
    }
  ]
}
```

## Campos

| Campo | Tipo | Obrigatório | Regra |
| --- | --- | --- | --- |
| `ano` | inteiro | sim | 2021–2025 no escopo atual |
| `edicao_sisu` | string | sim | Ex.: `SISU 2023/1`, `SISU 2º/2021` |
| `curso` | string | sim | Valor normalizado `Ciências Sociais - Licenciatura` |
| `campus` | string | sim | `Fortaleza` |
| `turno` | enum | sim | `Integral`, `Noturno` ou `Vespertino e Noturno` (ver decisão em aberto) |
| `modalidade` | enum | sim | `LB_EP` (após normalização) |
| `modalidade_original` | string | sim | Código presente na fonte: `L1`, `LB_EP`, etc. |
| `equivalencia_legacy` | booleano | sim | `true` quando `modalidade_original` é `L1` (pré-2024) |
| `nota_corte` | número | sim | 0 < nota <= 1000; valores `0`/`Não se aplica` são descartados |
| `fonte_tipo` | enum | sim | `xlsx` ou `pdf` |
| `fonte_pdf` | URL | sim | PDF oficial da UFC da edição, mesmo quando a nota veio do XLSX |
| `fonte_xlsx` | URL or null | não | Relatório oficial do MEC usado como fonte da nota |
| `data_coleta` | date (ISO) | sim | Data da coleta (UTC) |

## Chave de deduplicação

`(ano, edicao_sisu, turno, modalidade_original)`.

Quando a mesma chave aparece em mais de uma fonte, o XLSX do MEC prevalece; divergências são registradas em log para revisão.

## Convenções

- Notas usam ponto decimal no JSON (`641.96`), independentemente da vírgula usada nos PDFs.
- `data_coleta` é a data de processamento, não a data de publicação do PDF.
- Nas planilhas de 2021–2023, o código `L1` é inferido a partir da descrição da cota (o arquivo não traz a coluna `TIPO_CONCORRENCIA`), por isso `modalidade_original` é normalizado para `L1`.
- A coluna de nota considerada é a da **Chamada Regular**; a coluna "Demais Chamadas" existe em algumas edições e é ignorada (decisão em aberto).

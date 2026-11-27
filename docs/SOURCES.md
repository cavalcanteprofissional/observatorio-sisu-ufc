# Fontes de dados — pesquisa inicial

Pesquisa realizada em 2026-11-27.

## 1. PDFs oficiais da UFC

Página índice: <https://sisu.ufc.br/pt/notas-de-corte-2/>

| Edição | URL |
| --- | --- |
| SISU 2025 | https://sisu.ufc.br/wp-content/uploads/2025/12/notas-de-corte-sisu-ufc-2025.pdf |
| SISU 2024 | https://sisu.ufc.br/wp-content/uploads/2025/01/notas-de-corte-sisu-2024-ufc-atualizado.pdf |
| SISU 2023 | https://sisu.ufc.br/wp-content/uploads/2024/01/sisu-2023-notas-de-corte.pdf |
| SISU 2022 | https://sisu.ufc.br/wp-content/uploads/2022/12/sisu-2022-notas-de-corte.pdf |
| SISU 2º/2021 | https://sisu.ufc.br/wp-content/uploads/2022/01/sisu-2-2021-notas-de-corte.pdf |
| SISU 1º/2021 | https://sisu.ufc.br/wp-content/uploads/2022/01/sisu-1-2021-notas-de-corte.pdf |

## 2. Relatórios estruturados do MEC (XLSX)

Página índice: <https://www.gov.br/mec/pt-br/sisu/documentos>. URLs validadas com HTTP 200:

| Edição | URL |
| --- | --- |
| SISU 2025 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-sisu-2025-inscricoes-e-notas-de-corte.xlsx |
| SISU 2024 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-sisu-2024-inscricoes-e-notas-de-corte.xlsx |
| SISU 2023/2 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-2023-2-inscricoes-e-notas-de-corte.xlsx |
| SISU 2023/1 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-2023-1-inscricoes-e-notas-de-corte.xlsx |
| SISU 2022/2 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-sisu-2022-2-inscricoes-e-notas-de-corte.xlsx |
| SISU 2022/1 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-inscricoes-e-notas-de-corte-sisu-2022-1.xlsx |
| SISU 1º/2021 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-sisu-2021-1-inscricoes-e-nota-de-corte.xlsx |
| SISU 2º/2021 | https://www.gov.br/mec/pt-br/sisu/relatorios/portal-sisu-sisu-2021-2-inscricoes-e-notas-de-corte.xlsx |

Cada planilha possui uma aba `inscricao_*` com colunas como `NO_IES`, `NO_CAMPUS`, `NO_CURSO`, `DS_GRAU`, `DS_TURNO`, `TIPO_CONCORRENCIA`/`DS_MOD_CONCORRENCIA`, `NU_NOTACORTE`. O cabeçalho muda entre edições (ex.: `QT_VAGAS_CONCORRENCIA` → `QT_VAGAS_OFERTADAS`), por isso o parser localiza colunas pelo nome, não por posição fixa.

## 3. Existe API ou CSV oficial?

- **Não foi encontrada uma API pública oficial de notas de corte** no site da UFC. A API REST WordPress do site (`/wp-json/wp/v2/...`) respondeu HTTP 401 para navegação anônima, e o índice HTML já expõe todos os links de PDF.
- **O MEC publica relatórios em XLSX, não CSV.** A conversão para CSV é feita localmente no ETL (`data/notas_corte.csv` é a fonte canônica; o JSON é derivado dela).
- `dadosabertos.mec.gov.br/sisu` traz CSVs, mas focados em **lista de espera** e relatórios agregados antigos (2019–2023), sem a granularidade desejada por curso/turno/cota.
- `basedosdados.org` (`basedosdados.br_mec_sisu.microdados`) cobre 2017–2022 via BigQuery; a consulta funcionou com um projeto autorizado, mas a tabela contém microdados pessoais e não cobre 2023–2026. Fica apenas como conferência opcional (`etl/bigquery_check.py`).
- Não há indício de endpoint público equivalente ao dataset do Painel Power BI da UFC.

**Conclusão:** a combinação **XLSX do MEC (primário) + PDF da UFC (rastreabilidade e fallback)** é a opção mais estável e auditável.

## 4. Achados por edição (Ciências Sociais, Fortaleza)

| Edição | Observação |
| --- | --- |
| SISU 1º/2021 | `Licenciatura — L1`: Integral 636,30 e Noturno 660,78 (Chamada Regular). |
| SISU 2º/2021 | PDF contém apenas o campus de Itapajé; não há registros de Fortaleza. |
| SISU 2022 | `Licenciatura — L1`: Integral 628,34 e Noturno 630,44. |
| SISU 2023 | XLSX/Integral `L1`: 659,54. PDF/`Vespertino e Noturno` (código 116834) `L1`: 641,96. São registros distintos, preservados com `turno_oficial`. Há também `CIÊNCIAS SOCIAIS (DIURNO)` (INEP 313982), fora do escopo. |
| SISU 2024 | `Licenciatura — Integral — LB_EP` com 655,34. |
| SISU 2025 | `Integral — LB_EP` com 666,84 no XLSX e no PDF (extração com `pdfplumber`). |

### Implicações

1. `L1` é o código histórico cuja descrição é "renda familiar bruta per capita igual ou inferior a 1,5 salário mínimo + ensino médio em escola pública" — o equivalente mais próximo do `LB_EP` atual (a partir de 2024, com limite de 1 salário mínimo e nova redação da Lei de Cotas). Comparar L1 e LB_EP sem ressalva é metodologicamente frágil.
2. O turno `Noturno` não está disponível para a Licenciatura em todas as edições; em 2023 o rótulo é `Vespertino e Noturno` e foi mapeado para `Integral` por decisão, com `turno_oficial` preservado.
3. A conversão `pdftotext -layout` produz colunas desalinhadas em 2025 (a nota da `AC` parece pertencer à `LB_EP`). Com `pdfplumber`, a leitura nativa retorna 666,84 para `LB_EP`, igual ao XLSX. Por isso o parser usa `pdfplumber` e mantém a validação cruzada como salvaguarda.

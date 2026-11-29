# Fontes de dados — Observatório SISU-UFC

Pesquisa realizada em 2026-11-27.

## 1. PDFs oficiais da UFC

Página índice: <https://sisu.ufc.br/pt/notas-de-corte-2/>

| Edição | URL | Observação |
| --- | --- | --- |
| SISU 2025 | https://sisu.ufc.br/wp-content/uploads/2025/12/notas-de-corte-sisu-ufc-2025.pdf | |
| SISU 2024 | https://sisu.ufc.br/wp-content/uploads/2025/01/notas-de-corte-sisu-2024-ufc-atualizado.pdf | |
| SISU 2023 | https://sisu.ufc.br/wp-content/uploads/2024/01/sisu-2023-notas-de-corte.pdf | PDF único para as duas edições |
| SISU 2022 | https://sisu.ufc.br/wp-content/uploads/2022/12/sisu-2022-notas-de-corte.pdf | PDF único para as duas edições |
| SISU 2º/2021 | https://sisu.ufc.br/wp-content/uploads/2022/01/sisu-2-2021-notas-de-corte.pdf | Apenas Itapajé |
| SISU 1º/2021 | https://sisu.ufc.br/wp-content/uploads/2022/01/sisu-1-2021-notas-de-corte.pdf | |
| SISU 1º/2020 | https://sisu.ufc.br/wp-content/uploads/2021/03/sisu-2020-notas-de-corte.pdf | Somente PDF; sem XLSX mapeado |
| SISU 1º/2019 | https://sisu.ufc.br/wp-content/uploads/2019/10/sisu-2019-notas-de-corte.pdf | Somente PDF |
| SISU 1º/2018 | https://sisu.ufc.br/wp-content/uploads/2018/12/sisu-2018-notas-de-corte.pdf | Códigos com zero à esquerda |
| SISU 1º/2017 | https://sisu.ufc.br/wp-content/uploads/2018/01/notas-de-corte-2017.pdf | Somente PDF |
| SISU 1º/2016 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2016.pdf | L3/L4; renomeados em 2017 |
| SISU 2015 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2015.pdf | Colunas AC/L1-L4 |
| SISU 2014 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2014.pdf | Colunas AC/L1-L4 |
| SISU 2013 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2013.pdf | Códigos AC/L2/L4 |
| SISU 2012/2 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2012-2.pdf | Sem registros interpretáveis |
| SISU 2012/1 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2012-1.pdf | Sem cotas discriminadas |
| SISU 2011 | https://sisu.ufc.br/wp-content/uploads/2014/02/notas-de-corte-2011.pdf | Sem cotas discriminadas |

Para 2011–2020 não há XLSX do MEC mapeado no catálogo; essas edições usam apenas o PDF da UFC.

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

**Conclusão:** para 2021 em diante, a combinação **XLSX do MEC (primário) + PDF da UFC (rastreabilidade e fallback)** é a opção mais estável e auditável. Para 2011–2020, o PDF oficial da UFC é a única fonte disponível no pipeline.

### Regras de cota

As regras de interpretação das modalidades estão consolidadas em [`COTAS_SISU.md`](COTAS_SISU.md), com base em:

- [Lei de Cotas — SISU UFC 2026](https://sisu.ufc.br/pt/lei-de-cotas-2026/)
- [FAQ de cotas — SISU UFC 2026](https://sisu.ufc.br/pt/duvidas-frequentes-2026/lei-de-cotas-2026-faq/)

## 4. Achados por edição (amostra histórica usada na validação)

| Edição | Observação |
| --- | --- |
| SISU 1º/2021 | `Licenciatura — L1`: Integral 636,30 e Noturno 660,78 (Chamada Regular). |
| SISU 2º/2021 | PDF contém apenas o campus de Itapajé; não há registros de Fortaleza. |
| SISU 2022 | `Licenciatura — L1`: Integral 628,34 e Noturno 630,44. |
| SISU 2023 | XLSX/Integral `L1`: 659,54. PDF/`Vespertino e Noturno` (código 116834) `L1`: 641,96. São registros distintos, preservados com `turno_oficial`/`turno_chave`. `CIÊNCIAS SOCIAIS (DIURNO)` (INEP 313982) também entrou no dataset ampliado. |
| SISU 2024 | `Licenciatura — Integral — LB_EP` com 655,34. |
| SISU 2025 | `Integral — LB_EP` com 666,84 no XLSX e no PDF (extração com `pdfplumber`). |
| SISU 2020 | PDF com modalidades `AC`, `L1`, `L2`, `L5`, `L6`, `L10` e `L14`; sem XLSX. |
| SISU 2019 | Mesmo conjunto de 2018, sem `L09`; sem XLSX. |
| SISU 2018 | Códigos com zero à esquerda (`L01`, `L02`, `L05`, `L06`, `L09`, `L10`, `L13`, `L14`). |
| SISU 2017 | Códigos `AC`, `L1`, `L2`, `L5`, `L6`, `L10`, `L13`, `L14`. |
| SISU 1º/2016 | Códigos `AC`, `L1`, `L2`, `L3`, `L4`, `L10`, `L13`, `L14`; `L3`/`L4` foram renomeados para `L5`/`L6` em 2017. |
| SISU 2015 | Colunas `AC`, `L1`, `L2`, `L3`, `L4`, sem nota final. |
| SISU 2014 | Colunas `AC`, `L1`, `L2`, `L3`, `L4`, sem nota final. |
| SISU 2013 | Códigos `AC`, `L2` e `L4`; sem nota final explícita. |
| SISU 2012/2 | PDF não traz registros interpretáveis pela pipeline. |
| SISU 2012/1 | Duas notas por linha, sem cotas discriminadas; linhas do curso vêm quebradas entre `Fortaleza` e o fechamento do parêntese. |
| SISU 2011 | Duas notas por linha, sem cotas discriminadas (`1ª Chamada` e `Final`). |

### Implicações

1. `L1` é o código histórico cuja descrição é "renda familiar bruta per capita igual ou inferior a 1,5 salário mínimo + ensino médio em escola pública" — o equivalente mais próximo do `LB_EP` atual (a partir de 2024, com limite de 1 salário mínimo e nova redação da Lei de Cotas). Comparar L1 e LB_EP sem ressalva é metodologicamente frágil.
2. O turno `Noturno` não está disponível para a Licenciatura em todas as edições; em 2023 o rótulo é `Vespertino e Noturno` e foi mapeado para `Integral` por decisão, com `turno_oficial` preservado.
3. A conversão `pdftotext -layout` produz colunas desalinhadas em 2025 (a nota da `AC` parece pertencer à `LB_EP`). Com `pdfplumber`, a leitura nativa retorna 666,84 para `LB_EP`, igual ao XLSX. Por isso o parser usa `pdfplumber` e mantém a validação cruzada como salvaguarda.
4. Em 2011 e 2012/1 não há códigos de cota; os registros são gravados como `AC` com observação explícita.
5. Em 2014/2015 as cinco colunas do cabeçalho (`AC`, `L1`, `L2`, `L3`, `L4`) são explodidas em cinco registros por turno, sem nota final.
6. `L09` aparece em 2018, mas o PDF não traz legenda confirmando sua regra; o código canônico é preservado como `L9` e sinalizado como histórico.

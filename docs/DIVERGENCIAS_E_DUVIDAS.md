# Divergências, ressalvas e dúvidas registradas

Este documento é o registro metodológico humano. A última execução da pipeline também grava divergências automáticas em `data/divergencias_coletadas.md`.

## Fontes e precedência

- `XLSX do MEC` é a fonte primária da nota da Chamada Regular (`NU_NOTACORTE`).
- `PDF da UFC` complementa a nota das Demais Chamadas (segundo número da linha) e serve como conferência.
- Quando os números da Chamada Regular divergem, o XLSX prevalece e o fato é gravado no arquivo automático.

## BigQuery / Base dos Dados

Foi possível consultar o BigQuery, mas **não como fonte principal**:

- Dataset: `basedosdados.br_mec_sisu.microdados`.
- Cobertura confirmada: `2017–2022` (`MIN(ano)=2017`, `MAX(ano)=2022`, `34.700.256` linhas).
- O projeto configurado no `gcloud` (`residencia-tech-gcp-25d2`) não tem acesso; o projeto acessível encontrado foi `karaoke-flow-509317`.
- Consultas com `--project_id=basedosdados` falharam com `Access Denied: Project basedosdados: User does not have bigquery.jobs.create permission in project basedosdados`.
- A tabela é de **microdados** e contém colunas pessoais (inclusive `cpf`); nada disso foi importado para o repositório.
- A API `https://basedosdados.org/api/3/action/bd_dataset_show?id=8326e3d7-9cd2-4144-863f-c380fefef82c` respondeu `404`.

Conclusão: BigQuery fica apenas como conferência opcional (`python -m etl.bigquery_check.py --ano 2021`), com `BIGQUERY_PROJECT` definido pelo usuário. A base não cobre 2023–2026 e não substitui XLSX/PDF.

## Edições dentro do ano

- `SISU 1º/2021`, `SISU 2º/2021`, `SISU 2022/1`, `SISU 2022/2`, `SISU 2023/1` e `SISU 2023/2` estão no catálogo com `semestre` `1` ou `2`.
- As edições `2º/2021`, `2022/2` e `2023/2` **não produziram registros**: os PDFs são os mesmos das primeiras edições e os XLSX não trazem dados novos. Isso está registrado, não é falha de parsing.
- `SISU 2024` e `SISU 2025` são edições únicas; recebem `semestre = "1"`.
- 2026 ainda não tinha XLSX publicado em 2026-11-27. O módulo `etl/discovery.py` procura links novos nas páginas oficiais e só cria a edição quando PDF e XLSX existem.

## Turno `Vespertino e Noturno`

Por decisão do usuário, o valor é mapeado para `Integral`. Ainda assim:

- em 2023, as linhas do PDF usam o código de curso `116834`, historicamente associado ao turno Noturno;
- o XLSX de 2023/1 traz registros de `Integral` com notas diferentes das do PDF.

Para não misturar séries diferentes, o CSV mantém `turno` (`Integral`), `turno_oficial` (`Vespertino e Noturno`) e `turno_chave` (o próprio rótulo do PDF). A chave de deduplicação usa `turno_chave`, então o PDF específico e o `Integral` do XLSX coexistem sem sobrescrever um ao outro. O dashboard exibe aviso quando `turno_oficial != turno`.

## Modalidades legadas

O mapeamento abaixo foi inferido cruzando os códigos do PDF com as descrições e notas do XLSX:

| Código antigo | Modalidade canônica | Descrição observada |
| --- | --- | --- |
| `L1` | `LB_EP` | renda familiar + escola pública (até 1,5 salário mínimo) |
| `L2` | `LB_PPI` | renda familiar + escola pública + PPI |
| `L3` | `LI_EP` | escola pública, independentemente da renda (código usado até 2016) |
| `L4` | `LI_PPI` | escola pública + PPI, independentemente da renda (código usado até 2016) |
| `L5` | `LI_EP` | escola pública, independentemente da renda |
| `L6` | `LI_PPI` | escola pública + PPI, independentemente da renda |
| `L09` / `L9` | `L9` | preservado; regra não confirmada na legenda do PDF |
| `L10` | `L10` | deficiência + PPI + renda familiar |
| `L14` | `L14` | deficiência + PPI, independentemente da renda |
| `L13` | `L13` | preservado sem equivalência moderna confirmada |

`L10` e `L14` são mantidos como códigos próprios porque as regras de PCD/PPI não correspondem de forma segura a uma única modalidade moderna. `equivalencia_legacy = true` sinaliza o caso.

Ao longo do trabalho, uma versão inicial mapeava incorretamente `L14` para `LB_PCD_PPI` e `L10` para `LB_PCD`; isso foi corrigido ao confrontar 445,20 / 512,50 do PDF com as descrições do XLSX.

## Extração de 2025

`pdftotext -layout` desalinha as colunas de 2025 e faz `671,62` parecer a nota da `LB_EP`. O valor correto é `666,84`, confirmado por `pdfplumber` e pelo XLSX. O parser oficial usa `pdfplumber`; `pdftotext -layout` não deve ser usado como fonte.

## Período 2011–2020 (somente PDF)

- Não há XLSX do MEC mapeado para essas edições. A validação cruzada não existe; cada registro tem `fonte_tipo = pdf` e `fonte_xlsx` vazio.
- `SISU 2012/2` não contém `Ciências Sociais — Licenciatura` em Fortaleza. Isso está registrado no catálogo e não é erro de parsing.
- 2011 e 2012/1 mostram apenas duas notas por linha (`1ª Chamada` e `Final`), sem códigos de cota. Decisão adotada: gravar como `AC`, com `observacao` explicando a ausência de cotas discriminadas.
- 2013 traz `AC`, `L2` e `L4`, sem coluna de nota final.
- 2014 e 2015 trazem colunas `AC`, `L1`, `L2`, `L3`, `L4`; cada coluna virou um registro de Chamada Regular, sem Demais Chamadas.
- 2016 repete `L3`/`L4`; a própria página da UFC observa que esses códigos foram renomeados para `L5`/`L6` a partir de 2017. O código original é preservado em `modalidade_original`.
- 2018 usa códigos com zero à esquerda (`L01`, `L02`, `L05`, `L06`, `L09`, `L10`, `L13`, `L14`); a normalização remove os zeros para a modalidade canônica, mas guarda o código original.
- **Decisão crítica pendente de confirmação:** `L09` aparece em 2018 sem legenda que confirme sua regra. Mantemos `modalidade = L9` e `modalidade_original = L09`, sem equivalência moderna.

## Turnos históricos

`Diurno` (2011/2012) e `Matutino e Vespertino` (2014) passaram a integrar `turno_oficial`. Por decisão de consistência com as séries posteriores, ambos são normalizados para `turno = Integral`, preservando o rótulo da fonte. O frontend oferece filtros e KPIs para esses rótulos.

## Curso e formação separados

Até a v2.1, o projeto ficava restrito a `Ciências Sociais — Licenciatura` em Fortaleza. Na v2.2, `curso` e `formacao` viraram colunas independentes e o parser 2021+ usa o vocabulário do XLSX para aceitar qualquer curso/câmpus da UFC. Isso inclui, por exemplo, `CIÊNCIAS SOCIAIS (DIURNO)` (INEP `313982`), que antes ficava fora do dataset.

O campo `formacao_original` preserva o texto da fonte. Quando a planilha não permite inferir o grau, a pipeline grava `formacao = Não informado` em vez de inventar uma formação. A exceção é a ABI: se a fonte traz `Área Básica de Ingresso (ABI)`, o campo canônico passa a `Área Básica de Ingresso` (v2.3), sem confundir forma de ingresso com grau ou cota.

`ABI` significa **Área Básica de Ingresso**, uma forma de ingresso com habilitação dupla em Licenciatura e Bacharelado na mesma entrada (ex.: Educação Física da UFC). Os 8 registros de 2025 chegaram como `ABI - EDUCAÇÃO FÍSICA` em `curso_original`; no campo canônico `curso`, o prefixo foi removido para `Educação Física`, e a informação ABI ficou em `formacao`/`formacao_original`. Se a fonte trouxer grau explícito, ele prevalece sobre ABI.

Desde a v2.3, a capitalização dos nomes canônicos de curso é uniforme: `Ciência de Dados`, `Dança`, `Design - Moda`, `Engenharia Civil`, `Engenharia de Minas`, `Engenharia de Pesca` e `Redes de Computadores`. Apenas siglas explicitamente permitidas (`UFC`) permanecem em maiúsculas; `curso_original` não é alterado.

## Escopo atual da base

A base gerada em 2026-11-28 (ETL executado pelo usuário) contém **9.471 registros, 87 cursos e 7 campi** (`Cariri`, `Crateús`, `Fortaleza`, `Itapajé`, `Quixadá`, `Russas`, `Sobral`), 2011–2025, 17 edições. Distribuição de formação: 7.208 Bacharelado, 2.085 Licenciatura, 122 Tecnólogo, 18 Área Básica de Ingresso e 38 `Não informado`. Fontes: 3.720 XLSX MEC + 5.751 PDF UFC. As divergências automáticas ficam em `data/divergencias_coletadas.md`.

Os 38 `Não informado` são registros históricos de PDFs 2011–2013 sem grau explícito identificável pelo parser; devem ser revisados com fonte oficial antes de inferência.

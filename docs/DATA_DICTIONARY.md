# Dicionário de dados

Arquivo canônico: `data/notas_corte.csv` (27 colunas). `data/notas_corte.json` é gerado a partir dele e usado pelo frontend; `schema_version = 2.3`.

```csv
ano,semestre,edicao_sisu,ies,ies_original,curso,curso_original,formacao,formacao_original,campus,campus_original,municipio_campus,turno,turno_oficial,turno_chave,turno_oficial_xlsx,modalidade,modalidade_original,equivalencia_legacy,nota_corte_chamada_regular,nota_corte_demais_chamadas,nota_corte,fonte_tipo,fonte_pdf,fonte_xlsx,data_coleta,observacao
2025,1,SISU 2025,UFC,UNIVERSIDADE FEDERAL DO CEARÁ,Ciências Sociais,CIENCIAS SOCIAIS,Licenciatura,LICENCIATURA,Fortaleza,FORTALEZA,Fortaleza,Integral,Integral,Integral,INTEGRAL,LB_EP,LB_EP,false,666.84,,666.84,xlsx,https://...,https://...,2026-11-27,
```

## Campos

| Campo | Tipo | Obrigatório | Regra |
| --- | --- | --- | --- |
| `ano` | inteiro | sim | 2011–2025 no dataset atual; 2026 pode ser descoberto automaticamente |
| `semestre` | enum | sim | `1` ou `2`; edições únicas usam `1` |
| `edicao_sisu` | string | sim | Ex.: `SISU 2º/2021`, `SISU 2023/1`, `SISU 2025` |
| `ies` | enum | sim | `UFC`; filtro fixo da pipeline |
| `ies_original` | string | sim | Nome da IES como aparece na fonte |
| `curso` | string | sim | Nome canônico sem grau e sem prefixo `ABI -`: `Ciência de Dados`, `Educação Física`, `Administração` |
| `curso_original` | string | sim | Curso como aparece na fonte, incluindo sufixos como `(DIURNO)` |
| `formacao` | enum | sim | `Licenciatura`, `Bacharelado`, `Tecnólogo`, `Área Básica de Ingresso` ou `Não informado` |
| `formacao_original` | string | sim | Formação como aparece na fonte (`LICENCIATURA`, `BACHARELADO`, etc.) |
| `campus` | enum | sim | `Cariri`, `Crateús`, `Fortaleza`, `Itapajé`, `Quixadá`, `Russas` ou `Sobral` |
| `campus_original` | string | sim | Câmpus como aparece na fonte |
| `municipio_campus` | string | sim | Município do câmpus quando disponível na fonte |
| `turno` | enum | sim | Turno agrupado das séries: `Integral` ou `Noturno` |
| `turno_oficial` | enum | sim | Rótulo da fonte: `Integral`, `Noturno`, `Vespertino e Noturno`, `Diurno` ou `Matutino e Vespertino` |
| `turno_chave` | enum | sim | Chave de deduplicação do turno: rótulo específico do PDF ou turno do XLSX |
| `turno_oficial_xlsx` | string | sim | Rótulo bruto da coluna de turno do XLSX (`INTEGRAL`, `NOTURNO`, etc.) |
| `modalidade` | enum | sim | Código canônico da concorrência/cota: `AC`, `LB_*`, `LI_*` ou legado preservado (`L9`, `L10`, `L13`, `L14`) |
| `modalidade_original` | string | sim | Código inferido/presente na fonte (`L1`, `LB_EP`, `L05`, `AC`, etc.) |
| `equivalencia_legacy` | booleano | sim | `true` quando o código foi traduzido de modalidade pré-2024 |
| `nota_corte_chamada_regular` | número | sim | Nota da Chamada Regular (`NU_NOTACORTE` ou 1º número do PDF) |
| `nota_corte_demais_chamadas` | número | não | 2º número do PDF em 2011/2012 e 2021–2023; vazio quando ausente |
| `nota_corte` | número | sim | Igual à Regular por padrão; pode ser a final com `--nota-principal demais` |
| `fonte_tipo` | enum | sim | `xlsx` ou `pdf` |
| `fonte_pdf` | URL | sim | PDF oficial da UFC da edição |
| `fonte_xlsx` | URL ou vazio | não | XLSX oficial do MEC; vazio em 2011–2020 |
| `data_coleta` | data ISO | sim | Data do processamento |
| `observacao` | string | não | Avisos metodológicos e da edição |

## Chave de deduplicação

```
(ano, semestre, edicao_sisu, ies, curso, formacao, campus, turno_chave, modalidade_original)
```

`turno_chave` existe para não fundir turnos com rótulos diferentes que caem no mesmo grupo:

- XLSX: usa o `turno` (`Integral` ou `Noturno`), pois a planilha não detalha mais;
- PDF: usa `turno_oficial` quando o PDF é mais específico (`Vespertino e Noturno`, `Matutino e Vespertino`, `Diurno`);
- PDFs históricos: sempre usam `turno_oficial`.

Assim, `Vespertino e Noturno` e `Integral` coexistem sem sobrescrever um ao outro, embora ambos apareçam como `turno = Integral` nas séries.

Quando a mesma chave aparece nas duas fontes:

1. o XLSX fornece `nota_corte_chamada_regular`;
2. o PDF acrescenta `nota_corte_demais_chamadas`;
3. divergências na nota regular são registradas em `data/divergencias_coletadas.md`, com precedência do XLSX.

## Convenções

- Vírgula decimal dos PDFs é convertida para ponto.
- Valores `0`, `-`, `NAO SE APLICA`, `Não se aplica` e células vazias são descartados ou convertidos em nota vazia.
- `equivalencia_legacy = true` exige aviso visual no dashboard.
- `turno_oficial != turno` exige aviso de que o rótulo original foi enquadrado como `Integral`.
- `curso`/`formacao`/`campus` são canônicos; os campos `_original` preservam a redação da fonte.
- `curso` usa capitalização de título; siglas só permanecem em maiúsculas quando explicitamente permitidas (`UFC`).
- `Área Básica de Ingresso` (`ABI`) é usada quando a fonte informa apenas a forma de ingresso; não é grau nem cota, e um grau explícito prevalece sobre ela.
- `modalidade` nunca é inferida a partir de `formacao`; Licenciatura/Bacharelado/ABI não são cotas.
- Para 2011–2020 não há XLSX; a nota vem do PDF histórico. A base atual (v2.3) inclui 5.751 registros `fonte_tipo=pdf`.
- Existem 38 registros históricos com `formacao = Não informado` por limitação da fonte; não inferir grau sem evidência oficial.
- Alterações na base devem seguir `docs/ALTERACOES_DADOS.md`.

## JSON de análise avançada

`data/analise_avancada.json` é derivado, não canônico. É gerado por `python -m analise.modelos` e consumido por `analise.html` (`schema_version = 1.0`).

| Campo | Tipo | Significado |
| --- | --- | --- |
| `schema_version` | string | Versão do contrato do JSON de modelos (`1.0`) |
| `gerado_em` | data ISO | `data_coleta` máxima presente no CSV de origem |
| `campo_nota` | enum | Coluna usada na modelagem; padrão `nota_corte_chamada_regular` |
| `agregacao` | enum | `mediana` (padrão) ou `media` quando há múltiplos registros no mesmo ano |
| `min_anos` | inteiro | Mínimo de anos exigidos por série (`10` na geração atual) |
| `parametros` | objeto | Limite da grade (`p`, `d`, `q`, ordem sazonal, `m=2`) e número máximo de candidatos detalhados |
| `resumo` | objeto | Total de séries, séries com SARIMA, observações e candidatos anuais |
| `avisos` | array[string] | Ressalvas metodológicas exibidas na página |
| `series[]` | array | Uma entrada por série `curso × modalidade × turno` com pelo menos `min_anos` |
| `series[].id` | string | `curso|modalidade|turno`, usado na URL e nos exports |
| `series[].anos`, `series[].valores` | array | Eixo anual e nota agregada por ano |
| `series[].periodos`, `series[].valores_periodo` | array | Eixo por edição (`ano/semestre`) e nota agregada |
| `series[].n_por_ano` | array | Quantidade de registros brutos por ano |
| `series[].tem_semestre_2` | booleano | Indica se a série tem qualquer edição do 2º semestre |
| `series[].sazonalidade_fragil` | booleano | Sinaliza que SARIMA `m=2` é didático para a série |
| `series[].avisos` | array[string] | Avisos específicos da série (cota legada, múltiplos campi, semestre esparso) |

Cada série contém `modelos.anual` e, quando elegível, `modelos.semestral`. Cada modelo traz:

| Campo | Tipo | Significado |
| --- | --- | --- |
| `periodos`, `valores` | array | Eixo e valores efetivamente modelados |
| `estacionariedade` | objeto | `p`-valores de ADF e KPSS |
| `decomposicao` | objeto | `tendencia`, `sazonal` e `residuo` alinhados ao eixo |
| `candidatos[]` | array | Todas as ordens testadas com AIC, AICc e BIC |
| `melhores[]` | array | Até 8 modelos com ajuste, resíduos, previsão e Ljung-Box |
| `selecionado` | objeto | Modelo de menor AICc, sempre o primeiro de `melhores` |
| `previsao` | objeto | `media`, limites 80%/95% e rótulos dos próximos períodos |
| `validacao` | objeto | `passagens`, RMSE, MAE e MAPE no `holdout` do melhor modelo anual |

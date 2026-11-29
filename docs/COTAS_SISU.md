# Referência de cotas SISU-UFC

Documento de apoio para interpretar, auditar e responder perguntas sobre **modalidades de concorrência** no SISU da UFC. Ele serve como referência humana e como base do skill `.opencode/skills/cotas-sisu/SKILL.md`.

Fontes primárias:

- [Lei de Cotas — SISU UFC 2026](https://sisu.ufc.br/pt/lei-de-cotas-2026/)
- [Dúvidas Frequentes — Lei de Cotas — SISU UFC 2026](https://sisu.ufc.br/pt/duvidas-frequentes-2026/lei-de-cotas-2026-faq/)
- [Lei nº 12.711/2012](https://www.planalto.gov.br/ccivil_03/_Ato2011-2014/2012/Lei/L12711.htm)
- [Portaria nº 2.027/2023](https://www.in.gov.br/en/web/dou/-/portaria-n-2.027-de-16-de-novembro-de-2023-524246713)
- [Portaria nº 1.127/2024](https://www.in.gov.br/en/web/dou/-/portaria-n-1.127-de-22-de-novembro-de-2024-597411407)

> As páginas oficiais não substituem a leitura do edital vigente. Em caso de conflito, edital e legislação prevalecem.

## Termos usados neste repositório

| Termo do CSV/dashboard | Significado | Não confundir com |
| --- | --- | --- |
| `curso` | Nome do curso, sem o grau: `Ciências Sociais`, `Administração` | `formacao` |
| `formacao` | Grau do curso (`Licenciatura`, `Bacharelado`, `Tecnólogo`) ou forma de ingresso `Área Básica de Ingresso` (ABI) | `modalidade` |
| `modalidade` | Código canônico da concorrência/cota: `AC`, `LB_EP`, `LI_PPI` | `formacao` |
| `modalidade_original` | Código como apareceu na fonte: `L1`, `L01`, `LB_EP` | `modalidade` |
| `turno` | Turno agrupado usado nas séries: `Integral`, `Noturno` | `turno_oficial` |
| `turno_oficial` | Rótulo da fonte: `Vespertino e Noturno`, `Matutino e Vespertino`, `Diurno` | `turno` |
| `turno_chave` | Chave de deduplicação: rótulo específico do PDF ou turno do XLSX | `turno` |

**Regra de ouro:** Licenciatura/Bacharelado é **formação**. AC/LB_*/LI_* é **modalidade de concorrência (cota)**. O dashboard mantém os dois conceitos em filtros separados.

> `Área Básica de Ingresso` (ABI) é a única exceção não-grau em `formacao`: registra a forma de ingresso com dupla habilitação quando a fonte não informa o grau. Não é cota e não substitui um grau explícito.

## Regras gerais

- Todas as modalidades de cota exigem ensino médio cursado integralmente em escola pública ou em escola comunitária de educação do campo conveniada com o poder público.
- Também podem concorrer quem obteve certificado pelo ENEM, ENCCEJA ou exames estaduais de certificação, desde que a instituição seja estatal, distrital ou federal. Supletivo privado não é aceito.
- Não pode concorrer a cota quem cursou qualquer parte do ensino médio em escola particular, filantrópica, cenecista, confessional ou similar não conveniada, nem quem cursou o ensino médio no exterior.
- Colégios militares são considerados escolas públicas para esse fim.
- Graduados e egressos cotistas podem concorrer novamente, desde que atendam aos pré-requisitos da cota pretendida.

## Modalidades vigentes

### Ampla concorrência

- `AC`: ampla concorrência. Não é cota, mas aparece na mesma coluna de modalidade das fontes.

### Escola pública com renda (LB_*)

Renda familiar bruta mensal de até **1 salário mínimo por pessoa**, calculada pela média dos rendimentos brutos dos últimos três meses anteriores à inscrição, dividida pelo número de pessoas da família.

| Código | Requisito adicional |
| --- | --- |
| `LB_EP` | Escola pública, sem outro critério étnico-racial ou de deficiência |
| `LB_PPI` | Pretos, pardos ou indígenas |
| `LB_PCD` | Pessoas com deficiência |
| `LB_Q` | Quilombolas |

### Escola pública independente da renda (LI_*)

| Código | Requisito adicional |
| --- | --- |
| `LI_EP` | Escola pública, sem outro critério |
| `LI_PPI` | Pretos, pardos ou indígenas |
| `LI_PCD` | Pessoas com deficiência |
| `LI_Q` | Quilombolas |

Definições oficiais:
- **PPI:** pretos, pardos ou indígenas, conforme autodeclaração e regras de heteroidentificação do edital.
- **Quilombola:** remanescente de comunidade de quilombo, segundo critérios de auto atribuição e ancestralidade negra resistente, nos termos do Decreto nº 4.887/2003.
- **PCD:** pessoa com impedimento de longo prazo conforme Linha de Corte do Grupo de Washington e Lei nº 13.146/2015. A partir do SISU 2026, a fibromialgia com CID M79.7 também pode ser enquadrada, mediante laudo atualizado de reumatologista ou especialista.

## Ocupação das vagas (SISU 2024+)

A ordem oficial de seleção é:

1. ampla concorrência, independentemente da modalidade escolhida;
2. quem não é selecionado na ampla disputa concorre às cotas conforme o perfil socioeconômico informado no SISU, nesta ordem:
   - `LI_EP`, `LI_PCD`, `LI_Q`, `LI_PPI`;
   - `LB_EP`, `LB_PCD`, `LB_Q`, `LB_PPI`.

Isso explica duas situações frequentes:

- Um cotista pode ser aprovado em `AC` sem “usar” a cota.
- Um candidato pode ser classificado em modalidade diferente da que marcou na inscrição, porque o SISU considera as respostas do questionário socioeconômico.

A documentação exigida é a da **vaga ocupada**, não necessariamente a da modalidade marcada. Se o enquadramento for indeferido, o candidato é eliminado do processo seletivo, sem retorno para outra modalidade ou lista de espera. Candidato convocado que não ativa matrícula perde a vaga.

## Mudanças por edição

### 2024

- Limite de renda passou de 1,5 para **1 salário mínimo por pessoa** (Lei nº 14.723/2023 e Portaria nº 2.027/2023).
- Quilombolas foram incluídos.
- Cotistas passaram a disputar primeiro a ampla concorrência já na Chamada Regular.
- Nomenclatura mudou de letras+números para letras: `LB_Q`, `LI_PCD`, etc.

### 2025

- Reserva de vagas para quem cursou todo o ensino médio em escola rural ou de educação do campo conveniada (Portaria nº 1.127/2024).

### 2026

- Fibromialgia (CID M79.7) passou a ser aceita como deficiência, com laudo médico atualizado.

## Códigos históricos preservados

O pipeline mantém `modalidade_original` e sinaliza `equivalencia_legacy = true` quando aplicável.

| Código histórico | Equivalência canônica | Observação |
| --- | --- | --- |
| `L1` | `LB_EP` | Renda + escola pública |
| `L2` | `LB_PPI` | Renda + PPI |
| `L3` | `LI_EP` | Usado até 2016; renomeado `L5` em 2017 |
| `L4` | `LI_PPI` | Usado até 2016; renomeado `L6` em 2017 |
| `L5` | `LI_EP` | Escola pública independente da renda |
| `L6` | `LI_PPI` | PPI independente da renda |
| `L9`, `L10`, `L13`, `L14` | preservados | Sem equivalência confirmada; não devem ser “traduzidos” automaticamente |

`L01`, `L02`, `L05`, `L06`, `L09` etc. são a mesma codificação com zero à esquerda; o original é preservado.

## Como o projeto aplica essas regras

- Nunca converte `formacao` em `modalidade`.
- Nunca funde `turno` e `turno_oficial`: o primeiro agrupa séries; o segundo guarda o rótulo original da fonte. `turno_chave` impede que dois turnos oficiais diferentes sejam sobrescritos na deduplicação.
- Nunca descarta `modalidade_original` ao normalizar um código legado.
- Usa `AC` para “Ampla concorrência” e para PDFs antigos sem cotas discriminadas, com observação explícita.
- Mantém duas colunas de nota: Chamada Regular e Demais Chamadas. `nota_corte` é apenas a coluna escolhida para os gráficos.
- Usa o XLSX como fonte prioritária da Chamada Regular; o PDF complementa Demais Chamadas e detalha `turno_oficial` quando o XLSX traz apenas o turno agrupado.
- Reporta divergências em `data/divergencias_coletadas.md`.

## Respostas rápidas

**P: Licenciatura é cota?**<br>
Não. É `formacao`. Cota é `modalidade`, por exemplo `LB_EP`.

**P: Por que um cotista entrou em AC?**<br>
Desde 2024, cotistas concorrem primeiro à ampla concorrência; só entram na cota se não forem selecionados nela.

**P: Posso concorrer se estudei em colégio militar?**<br>
Sim, desde que todo o ensino médio tenha sido em escola pública; colégios militares se enquadram na LDB.

**P: Posso concorrer se já tenho graduação?**<br>
Sim, desde que atenda aos requisitos da cota, inclusive ensino médio integral em escola pública.

**P: O que fazer em caso de suspeita de fraude?**<br>
Denúncia centralizada na Ouvidoria da UFC: <https://ouvidoria.ufc.br>.

**P: Posso abrir mão da vaga para continuar na ampla?**<br>
Não. A vaga é perdida se a matrícula não for ativada.

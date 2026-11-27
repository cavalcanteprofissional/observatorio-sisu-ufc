# Requisitos

## Funcionais

| ID | Requisito | Status no esqueleto |
| --- | --- | --- |
| F1 | KPI: nota mais recente por turno | Implementado |
| F2 | KPI: variação percentual vs. ano anterior | Implementado |
| F3 | KPI: média histórica da modalidade no período filtrado | Implementado |
| F4 | Gráfico de linha com séries Integral/Noturno e hover | Implementado (Chart.js) |
| F5 | Gráfico de barras comparativo por ano | Implementado |
| F6 | Tabela com todos os registros, ordenação e filtros | Implementado |
| F7 | Filtros globais: ano (multi-select) e turno | Implementado |
| F8 | Estado vazio/indisponível explícito | Implementado |
| F9 | Rastreabilidade por registro (link para PDF/XLSX) | Implementado |
| F10 | Exportação CSV da tabela filtrada | Implementado |
| F11 | Pipeline de coleta agendado e manual | Implementado |
| F12 | Validação e não sobrescrita de dados válidos | Implementado |
| F13 | Equivalência L1 ↔ LB_EP (pré-2024) | Configurável (`--include-legacy`), decisão pendente |
| F14 | Turno `Vespertino e Noturno` enquadrado em `Noturno` | Configurável (`--map-vespertino-noturno`), decisão pendente |

## Não funcionais

| ID | Requisito | Solução adotada |
| --- | --- | --- |
| N1 | GitHub Pages, sem backend | HTML/CSS/JS + JSON versionado |
| N2 | Dados versionados no repositório | `data/notas_corte.json` e `.csv` |
| N3 | Custo zero | GitHub Actions + Pages + CDNs públicas |
| N4 | Separação ETL / dados / frontend | Diretórios `etl/`, `data/`, `assets/` |
| N5 | Resiliência a mudança de layout dos PDFs | Parsing por padrão de texto + XLSX como fonte primária |
| N6 | Rastreabilidade e auditoria | `fonte_pdf`, `fonte_xlsx`, `data_coleta`, `fonte_tipo` |
| N7 | Qualidade dos dados | Validação de campos, faixa de nota, duplicatas e comparação com dataset anterior |
| N8 | Privacidade | Apenas dados públicos agregados; nenhum dado pessoal |
| N9 | Acessibilidade/responsividade | Layout fluido, rótulos nos controles, tabela com cabeçalhos |

## Fora de escopo

- Replicar identidade visual do Power BI da UFC.
- Dados por candidato, listas de espera ou chamadas complementares.
- Previsões de nota de corte.
- Backend, banco de dados ou autenticação.

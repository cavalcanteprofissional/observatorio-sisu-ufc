# Requisitos

## Funcionais

| ID | Requisito | Status |
| --- | --- | --- |
| F1 | KPI: nota mais recente por turno/modalidade | Implementado |
| F2 | KPI: variação percentual vs. ano anterior | Implementado |
| F3 | KPI: média histórica no período filtrado | Implementado |
| F4 | Gráfico de linha com séries por turno e hover | Implementado (Chart.js) |
| F5 | Gráfico de barras comparativo por ano | Implementado |
| F6 | Tabela com todos os registros, ordenação e filtros | Implementado |
| F7 | Filtros globais: ano, curso, formação, campus, semestre, modalidade (cota), turno e nota, com padrão “Todos/Todas” | Implementado |
| F8 | Estado vazio/indisponível explícito | Implementado |
| F9 | Rastreabilidade por registro (PDF/XLSX) | Implementado |
| F10 | Exportação CSV da tabela filtrada | Implementado |
| F11 | Pipeline de coleta agendado e manual | Implementado |
| F12 | Validação e não sobrescrita de dados válidos | Implementado |
| F13 | Equivalência L* ↔ modalidades modernas com aviso | Implementado |
| F14 | `Vespertino e Noturno` mapeado para `Integral`, com `turno_oficial` preservado | Implementado |
| F15 | Todas as modalidades e as duas colunas de nota no CSV | Implementado |
| F16 | Ambas as edições por ano com campo `semestre` | Implementado |
| F17 | Descoberta automática de 2026+ | Implementado |
| F18 | Registro de divergências e alterações da base em documentação | Implementado |
| F19 | Cobertura histórica 2011–2020 com formatos antigos de PDF | Implementado |
| F20 | Filtros para turnos históricos (`Diurno`, `Matutino e Vespertino`) | Implementado |
| F21 | Todos os cursos e campi da UFC a partir de 2021 | Implementado |
| F22 | Valor canônico + valor original para IES, curso, formação, campus e turno | Implementado |
| F23 | `turno_chave` para não fundir turnos oficiais diferentes na deduplicação | Implementado |
| F24 | Tabela paginada e exportação com 27 colunas | Implementado |
| F25 | Referência de cotas e skill para interpretação das modalidades | Implementado |
| F26 | Página de análise avançada com boxplot por ano/modalidade e violin/raincloud | Implementado |
| F27 | Matriz de correlação Pearson/Spearman com overlap mínimo e pares mais fortes | Implementado |
| F28 | ACF/PACF, decomposição e diagnóstico de resíduos com bandas e QQ-plot | Implementado |
| F29 | ARIMA com seleção por AICc, validação holdout, previsão com IC e tabela de candidatos | Implementado |
| F30 | SARIMA didático `m=2` sinalizado para séries com 2º semestre | Implementado |
| F31 | Exportação da série em CSV e do modelo selecionado em JSON | Implementado |

## Não funcionais

| ID | Requisito | Solução adotada |
| --- | --- | --- |
| N1 | GitHub Pages, sem backend | HTML/CSS/JS + JSON versionado |
| N2 | Dados versionados no repositório | `data/notas_corte.csv` (canônico) e `.json` (derivado) |
| N3 | Custo zero | GitHub Actions + Pages + CDN do Chart.js |
| N4 | Separação ETL / dados / frontend | Diretórios `etl/`, `data/`, `assets/` |
| N5 | Resiliência a mudança de layout | Parsing por padrão de texto + XLSX como fonte primária |
| N6 | Rastreabilidade e auditoria | `fonte_pdf`, `fonte_xlsx`, `data_coleta`, `fonte_tipo`, campos `_original`, `turno_chave` |
| N7 | Qualidade dos dados | Validação de campos, faixa de nota, duplicatas e comparação com dataset anterior |
| N8 | Privacidade | Apenas dados públicos agregados; nenhum dado pessoal do BigQuery importado |
| N9 | Acessibilidade/responsividade | Layout fluido, rótulos nos controles, tabela com cabeçalhos |
| N10 | Histórico metodológico | `docs/ALTERACOES_DADOS.md` e `docs/DIVERGENCIAS_E_DUVIDAS.md` |
| N11 | Separação entre modelos e visualização | `analise/modelos.py` pré-computa; helpers embutidos em `assets/analise.js` calculam métricas leves no navegador |
| N12 | Dependências estatísticas isoladas | `requirements-analise.txt`, sem alterar o ambiente do ETL |

## Fora de escopo

- Replicar identidade visual do Power BI da UFC.
- Dados por candidato, listas de espera ou microdados do MEC.
- Previsões oficiais de nota de corte (o modelo é exploratório e não substitui o edital).
- Backend, banco de dados ou autenticação.

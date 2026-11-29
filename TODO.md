# TODO

Legenda: `[x]` implementado; `[ ]` pendente; `[?]` depende de confirmação em [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md).

## Documentação e especificação
- [x] README com instalação, execução e deploy
- [x] Requisitos funcionais e não funcionais (`docs/REQUIREMENTS.md`)
- [x] Dicionário de dados (`docs/DATA_DICTIONARY.md`)
- [x] Pesquisa de fontes (`docs/SOURCES.md`)
- [x] ADR de fonte de dados (`docs/ADR-001-fonte-de-dados.md`)
- [x] Decisões e perguntas em aberto (`docs/OPEN_QUESTIONS.md`)
- [x] Divergências e dúvidas (`docs/DIVERGENCIAS_E_DUVIDAS.md`)
- [x] Histórico de alterações da base (`docs/ALTERACOES_DADOS.md`)
- [x] CHANGELOG
- [x] Referência de cotas SISU-UFC (`docs/COTAS_SISU.md`)
- [x] Skill `cotas-sisu` (`.opencode/skills/cotas-sisu/SKILL.md`)

## Dados e ETL
- [x] Catálogo de edições 2011–2025 com URLs oficiais
- [x] Download com cache/retry e logging
- [x] Parser de XLSX do MEC (colunas dinâmicas)
- [x] Parser de PDF da UFC (duas colunas de nota e formatos 2011–2020)
- [x] Normalização de todas as modalidades, turnos e notas
- [x] Validação antes de gravar (não sobrescrever com dados inválidos)
- [x] CSV canônico e JSON derivado regenerados (`schema_version = 2.3`) — **9.471 registros, 87 cursos, 7 campi** após ETL executado pelo usuário em 2026-11-28
- [x] Testes unitários dos normalizadores, validador e modelos (20 pytest)
- [x] Inclusão de L* como equivalência histórica, com aviso
- [x] `Vespertino e Noturno` mapeado para `Integral`, com rótulo preservado
- [x] Diff e proteção contra redução indevida da base
- [x] `data_coleta` via CLI/env para rodadas reprodutíveis
- [x] Colunas canônicas + originais (curso, formação, campus, turno, IES)
- [x] `formacao` separada de `modalidade`
- [x] PDF como fonte complementar 2021+ (chamada regular + demais)
- [x] Parser 2021+ genérico (ordens de colunas diferentes e notas duplicadas)
- [x] `turno_chave` para preservar turnos específicos sem sobrescrever o XLSX
- [x] Parser histórico 2011–2020 ampliado (2012/2, 2013, PDFs modernos, campus Cariri, turnos indefinidos/vespertino)
- [ ] Revisar 38 registros históricos com `formacao = Não informado` (PDFs 2011–2013; mapear com fonte confiável)
- [ ] Confirmar se o padrão dos gráficos deve ser `Demais Chamadas` em vez da Chamada Regular
- [ ] Validar a conferência opcional do BigQuery em um projeto autorizado pelo usuário
- [?] Confirmar se `L09` (2018) deve receber uma equivalência moderna
- [?] Confirmar se 2011/2012 sem cota devem continuar gravados como `AC`

## Frontend
- [x] `fetch` de `data/notas_corte.json`
- [x] KPIs (última nota, delta, média)
- [x] Gráfico de evolução e comparação (Chart.js)
- [x] Tabela ordenável com filtros e exportação CSV
- [x] Filtros de curso, formação, campus, modalidade (cota), semestre e nota, com padrão “Todos/Todas”
- [x] Tabela paginada (100 registros por página)
- [x] Exportação CSV com todos os campos canônicos
- [x] Avisos visuais para legado e turno oficial
- [x] Estado vazio explícito
- [x] Link para PDF/XLSX de origem em cada registro
- [x] Filtros multi-seleção em todas as categorias, com busca em curso/campus e contadores
- [x] Estado dos filtros refletido na querystring (URL compartilhável)
- [x] KPIs dinâmicos por turno e gráfico de barras por modalidade
- [x] Refresh visual: tokens de cor/espaçamento, tabela com cabeçalho fixo e melhor acessibilidade
- [x] Filtros colapsados por padrão, abertos/destacados quando vêm da URL, com resumo em chips
- [x] Ordem de impacto dos filtros e semântica explícita de “Todos”
- [x] Ordenação da tabela e do CSV refletida na URL (`ordem`/`direcao`)
- [x] Estados de carregamento/erro/vazio, região única de anúncio e foco visível
- [x] KPIs por turno em lista e gráfico de barras com uma barra por modalidade
- [x] Primeira coluna da tabela fixa e tabela rolável no mobile
- [ ] Internacionalização e override de CDN do Chart.js (offline)

## Análise avançada
- [x] Página `analise.html` com metodologia, controles, KPIs e exportação
- [x] Boxplot por ano/modalidade e violin/raincloud em plugins Chart.js
- [x] Matriz de correlação Pearson/Spearman com overlap mínimo e pares mais fortes
- [x] ACF/PACF, decomposição e diagnóstico de resíduos (histograma, QQ-plot, ACF)
- [x] ARIMA por AICc com validação holdout, previsão com IC e tabela de candidatos
- [x] SARIMA `m=2` didático com aviso explícito de esparsidade
- [x] Motor Python `analise/modelos.py` e JSON derivado `data/analise_avancada.json` (schema 1.0)
- [x] Helpers `assets/estatistica.js` e testes Node; testes Python do motor
- [x] Compatibilidade com extensões que definem `module` global no navegador
- [x] Helpers estatísticos embutidos em `analise.js`, sem script/global/fetch adicional
- [x] Erros de rede identifiquem o caminho dos JSONs na mensagem exibida
- [x] `requirements-analise.txt`, workflow de coleta e deploy atualizados
- [x] `CONTRIBUTING.md`, `LICENSE` e documentação atualizada
- [ ] Reavaliar a grade de modelos se novas edições semestrais aumentarem a base temporal

## Automação
- [x] Workflow de coleta (schedule + dispatch)
- [x] Workflow de deploy do Pages
- [x] Issue automática em caso de falha
- [ ] Validar execução real dos workflows após o segundo push

## Estado da entrega (2026-11-29)

- [x] ETL executado pelo usuário (`python -m etl.main`) e base auditada
- [x] Base atual: **9.471 registros, 87 cursos, 7 campi, 27 colunas, `schema_version = 2.3`**
- [x] Fontes: 3.720 XLSX MEC + 5.751 PDF UFC; 2011–2025; 17 edições; semestres 1:9408/2:63
- [x] Formações: Bacharelado 7208, Licenciatura 2085, Tecnólogo 122, ABI 18, Não informado 38 (histórico 2011–2013)
- [x] Validações locais: `python -m pytest -q` (20/20), `node --test tests/test_analise_filtros.js tests/test_filtros.js tests/test_estatistica.js` (27/27), `node --check` nos cinco arquivos JavaScript, `git diff --check`
- [x] CI com `.github/workflows/tests.yml` cobrindo pytest, Node, sintaxe JavaScript e diff
- [x] Filtro de cursos da análise avançada com multisseleção, busca, contadores, chips e URL compartilhável
- [ ] Rodapé padrão do Linktree Cavalcante nas duas páginas: assinatura invertida e alinhamento ao `.container` do site aplicados, aguardando confirmação visual
- [x] Docs/changelog/readme/todo/skill atualizados para refletir a base real e as melhorias de UI
- [ ] Revisar 38 `Não informado` históricos com fonte confiável antes de release/tag

## Melhorias pendentes da análise avançada

- [ ] Confirmar visualmente o rodapé corrigido nas duas páginas, em desktop e mobile, após o `filter: invert(1)` e o alinhamento ao `.container` do site
- [ ] Revisar os filtros de cursos em cenários extremos: poucos cursos selecionados, nenhum resultado e URL compartilhada
- [ ] Revisar a legibilidade da matriz de correlação e dos gráficos quando o recorte deixa poucas séries
- [ ] Registrar o aceite final da UI da análise antes de release/tag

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
- [x] CSV canônico com 4.289 registros e JSON derivado (`schema_version = 2.2`)
- [x] Testes unitários dos normalizadores e validador
- [x] Inclusão de L* como equivalência histórica, com aviso
- [x] `Vespertino e Noturno` mapeado para `Integral`, com rótulo preservado
- [x] Duas colunas de nota exportadas
- [x] Ambas as edições por ano com `semestre`
- [x] Descoberta automática de 2026+
- [x] Gráficos agregam por média quando “Todas” as modalidades está selecionada
- [x] Todos os cursos/campi UFC a partir de 2021, com canônico + original
- [x] Parser 2021+ genérico (ordens de colunas diferentes e notas duplicadas)
- [x] `turno_chave` para preservar turnos específicos sem sobrescrever o XLSX
- [ ] Estender 2011–2020 para todos os cursos/campi
- [?] Definir destino dos 8 registros com `formacao = Não informado`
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

## Automação
- [x] Workflow de coleta (schedule + dispatch)
- [x] Workflow de deploy do Pages
- [x] Issue automática em caso de falha
- [ ] Validar execução real dos workflows após o segundo push

## Estado da entrega (2026-11-27)
- [x] Base regenerada: 4.289 registros, 78 cursos, 6 campi, 27 colunas e `schema_version = 2.2`
- [x] Validações locais: `python -m pytest -q` (11/11), `node --check assets/app.js`, `py_compile` e `git diff --check`
- [x] Documentação de cotas, README, dicionário, changelog e skill atualizados
- [x] Reiniciar o OpenCode para carregar a skill `cotas-sisu` e confirmar com uma pergunta de teste sobre `LB_EP`
- [x] Validações de UI: `node --check assets/app.js`, `node --test tests/test_filtros.js` e `git diff --check`
- [x] 2ª rodada validada: pytest 11/11, `node --check` em app/filtros, `node --test` 9/9 e `git diff --check`

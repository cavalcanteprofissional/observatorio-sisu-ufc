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

## Dados e ETL
- [x] Catálogo de edições 2011–2025 com URLs oficiais
- [x] Download com cache/retry e logging
- [x] Parser de XLSX do MEC (colunas dinâmicas)
- [x] Parser de PDF da UFC (duas colunas de nota e formatos 2011–2020)
- [x] Normalização de todas as modalidades, turnos e notas
- [x] Validação antes de gravar (não sobrescrever com dados inválidos)
- [x] CSV canônico com 149 registros e JSON derivado
- [x] Testes unitários dos normalizadores e validador
- [x] Inclusão de L* como equivalência histórica, com aviso
- [x] `Vespertino e Noturno` mapeado para `Integral`, com rótulo preservado
- [x] Duas colunas de nota exportadas
- [x] Ambas as edições por ano com `semestre`
- [x] Descoberta automática de 2026+
- [x] Gráficos agregam por média quando “Todas” as modalidades está selecionada
- [ ] Confirmar se o padrão dos gráficos deve ser `Demais Chamadas` em vez da Chamada Regular
- [ ] Validar a conferência opcional do BigQuery em um projeto autorizado pelo usuário
- [?] Confirmar se `L09` (2018) deve receber uma equivalência moderna
- [?] Confirmar se 2011/2012 sem cota devem continuar gravados como `AC`

## Frontend
- [x] `fetch` de `data/notas_corte.json`
- [x] KPIs (última nota, delta, média)
- [x] Gráfico de evolução e comparação (Chart.js)
- [x] Tabela ordenável com filtros e exportação CSV
- [x] Filtros de modalidade, semestre e nota
- [x] Avisos visuais para legado e turno oficial
- [x] Estado vazio explícito
- [x] Link para PDF/XLSX de origem em cada registro
- [ ] Internacionalização e override de CDN do Chart.js (offline)

## Automação
- [x] Workflow de coleta (schedule + dispatch)
- [x] Workflow de deploy do Pages
- [x] Issue automática em caso de falha
- [ ] Validar execução real dos workflows após o segundo push

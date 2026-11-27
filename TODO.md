# TODO

Legenda: `[x]` implementado no esqueleto; `[ ]` pendente; `[?]` depende de decisão em [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md).

## Documentação e especificação
- [x] README com instalação, execução e deploy
- [x] Requisitos funcionais e não funcionais (`docs/REQUIREMENTS.md`)
- [x] Dicionário de dados (`docs/DATA_DICTIONARY.md`)
- [x] Pesquisa de fontes (API/CSV/PDF/XLSX) (`docs/SOURCES.md`)
- [x] ADR de fonte de dados (`docs/ADR-001-fonte-de-dados.md`)
- [x] Perguntas críticas em aberto (`docs/OPEN_QUESTIONS.md`)
- [x] CHANGELOG inicial

## Dados e ETL
- [x] Catálogo de edições 2021–2025 com URLs oficiais
- [x] Download com cache/retry e logging
- [x] Parser de XLSX do MEC (colunas dinâmicas)
- [x] Parser de PDF da UFC (detecção por padrão de texto)
- [x] Normalização de modalidade, turno e nota
- [x] Validação antes de gravar (não sobrescrever com dados inválidos)
- [x] Geração de JSON + CSV versionados (seed: 8 registros, 2021–2025, com flags legacy)
- [x] Testes unitários dos normalizadores e validador
- [ ] [?] Confirmar se `L1` (pré-2024) entra como LB_EP equivalente
- [ ] [?] Confirmar tratamento de `Vespertino e Noturno`
- [ ] [?] Decidir entre nota da Chamada Regular (atual) e nota final
- [ ] Incorporar 2026 quando o relatório oficial do MEC for publicado
- [ ] Notificar issue automaticamente quando a extração falhar (hoje gera payload)

## Frontend
- [x] `fetch` de `data/notas_corte.json`
- [x] KPIs (última nota por turno, delta, média histórica)
- [x] Gráfico de evolução (séries por turno)
- [x] Gráfico de comparação entre turnos
- [x] Tabela ordenável com filtros e exportação CSV
- [x] Estado vazio explícito
- [x] Link para PDF/XLSX de origem em cada registro
- [x] Layout responsivo
- [ ] Internacionalização e override de CDN do Chart.js (offline)

## Automação
- [x] Workflow de coleta (schedule + dispatch)
- [x] Workflow de deploy do Pages
- [ ] Validar execução real dos workflows após o primeiro push

# Changelog

Todas as mudanças relevantes serão documentadas aqui. Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Unreleased]

## [0.3.0] - 2026-11-27

### Adicionado
- Cobertura histórica 2011–2020 a partir dos PDFs oficiais da UFC.
- Parsers específicos para linhas sem cota, tabelas com colunas `AC/L1-L4` e códigos antigos.
- Códigos históricos `L3`, `L4` e `L09`/`L9`; normalização de códigos com zero à esquerda.
- Turnos oficiais `Diurno` e `Matutino e Vespertino` no filtro, nos KPIs e nos gráficos.

### Alterado
- README reescrito de forma genérica, sem prender o projeto a um único curso.
- `data/notas_corte.json` passou a usar `schema_version = 2.1`.
- Pipeline ampliada de 56 para 149 registros.
- Documentação de fontes, divergências e alterações atualizada com as decisões históricas.

## [0.2.0] - 2026-11-27

### Adicionado
- Todas as modalidades de cota e ampla concorrência no CSV canônico.
- Colunas `semestre`, `turno_oficial`, `nota_corte_chamada_regular` e `nota_corte_demais_chamadas`.
- Descoberta automática de novas edições nas páginas oficiais (`etl/discovery.py`).
- Conferência opcional no BigQuery (`etl/bigquery_check.py`) e `requirements-bigquery.txt`.
- Documentação de divergências/dúvidas e de alterações na base.

### Alterado
- `data/notas_corte.csv` passou a ser a fonte canônica; o JSON é gerado a partir dele.
- `Vespertino e Noturno` passou a ser mapeado para `Integral`, preservando `turno_oficial`.
- Códigos legados `L1`, `L2`, `L5`, `L6`, `L10`, `L13`, `L14` passaram a ser incluídos com aviso.
- Pipeline ampliada de 8 para 56 registros.
- Workflow de coleta atualizado para novas flags e maior frequência.

## [0.1.0] - 2026-11-27

### Adicionado
- Estrutura inicial do repositório e documentação de especificação.
- Pesquisa de fontes oficiais: PDFs da UFC, relatórios XLSX do MEC e bases terceiras.
- Pipeline ETL com catálogo de edições, download com cache, parsers de XLSX/PDF, normalização e validação.
- Workflows de coleta agendada/manual e deploy no GitHub Pages.
- Dashboard estático com KPIs, gráficos, tabela filtrável e exportação CSV.

# Changelog

Todas as mudanças relevantes serão documentadas aqui. Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Unreleased]

### Adicionado
- Seleção múltipla em todos os filtros, com busca em curso/campus, contadores por opção e botão “Limpar filtros”.
- Estado dos filtros refletido na querystring, permitindo copiar a URL com o recorte atual.
- Helpers puros em `assets/filtros.js` e testes `node:test` em `tests/test_filtros.js`.
- Filtros colapsados por padrão; grupos vindos da URL abrem e ficam em destaque, com resumo em chips (`+N`).
- Ordenação da tabela e do CSV compartilhável pela URL (`ordem`/`direcao`), com padrão `ano` decrescente omitido.
- Região única de anúncio, link de salto, foco visível e estados explícitos de carregamento, erro e vazio.
- Página `analise.html` com boxplot, violin/raincloud, matriz de correlação, ACF/PACF, decomposição, resíduos, ajuste/previsão ARIMA e SARIMA didático.
- Motor `analise/modelos.py` com grade de candidatos, AICc/AIC/BIC, ADF/KPSS, Ljung-Box, holdout, decomposição e previsão com IC 80/95%; saída em `data/analise_avancada.json` (`schema 1.0`).
- Helpers puros `assets/estatistica.js` (Pearson, Spearman, quartis, ACF/PACF, KDE, quantil normal) e testes `node:test`.
- Testes Python para agregação das séries, métricas de validação, ajuste e validação do payload.
- `requirements-analise.txt` com dependências estatísticas isoladas do ETL.
- `CONTRIBUTING.md` com fluxo de desenvolvimento e `LICENSE` MIT com ressalva sobre a natureza pública dos dados.
- Workflow `.github/workflows/tests.yml` com pytest, testes Node, checagem de sintaxe JavaScript e `git diff --check`.
- Testes Node para `parametrosInvalidos` e `compararValores` em `assets/filtros.js`.
- Módulo puro `assets/filtros-analise.js` e testes `node:test` para cursos, contadores, querystring e parâmetros inválidos da análise avançada.
- Filtro de cursos multisseleção na análise avançada, com busca, contadores, chips, “Limpar filtros” e URL compartilhável (`curso=A&curso=B`).
- Estrutura do rodapé padrão do Linktree Cavalcante nas duas páginas, com assinatura copiada para `assets/images/assinatura-lucas.png` e alinhamento ao `.container` do site; acabamento visual pendente de confirmação em `TODO.md`.

### Alterado
- KPIs e gráficos passam a mostrar apenas os turnos e modalidades selecionados; “Todos” preserva a agregação por média.
- Segundo gráfico passa a comparar modalidades na edição recente, em vez de duplicar a evolução por turno.
- Refresh visual com tokens semânticos, cabeçalho de tabela fixo, selos de legado/turno original e melhorias de acessibilidade.
- Ordem dos filtros passou a ser Ano → Modalidade → Turno oficial → Curso → Campus → Formação → Semestre; “Todos” é estado neutro e desmarcar o último valor volta a ele.
- KPIs por turno passaram a uma lista com média, variação e `n`; gráfico de comparação mostra uma barra por modalidade com rótulos e contexto textual.
- Tabela mantém a primeira coluna fixa e passa a ter dica de rolagem no mobile; “Limpar filtros” também restaura ordenação e busca.
- README reformulado com preview do painel, badges de stack/CI, diagramas Mermaid da arquitetura do dashboard, do pipeline ETL e do versionamento.
- Padronização da capitalização dos nomes canônicos de curso no CSV; `curso_original` preserva a redação da fonte.
- `ABI` (Área Básica de Ingresso) passa a ser reconhecida em `formacao` quando a fonte não informa grau explícito; grau explícito prevalece sobre ABI.
- Parser PDF histórico ampliado (2011–2020): formatos 2012/2, 2013 e PDFs modernos com extração por curso/campus/turno/modalidade, incluindo campus Cariri e turnos `Vespertino`/`Turno Indefinido`.
- `schema_version` do JSON derivado passou para `2.3`; ETL executado pelo usuário em 2026-11-28 regenerou `data/notas_corte.csv` e `data/notas_corte.json` (**9.471 registros, 87 cursos, 7 campi, 2011–2025, 3.720 XLSX + 5.751 PDF**). Docs atualizados para refletir a base real; 38 registros históricos permanecem com `formacao = Não informado` por limitação da fonte.
- `index.html` passou a ter navegação para a análise avançada; `deploy.yml` publica `analise.html` e `coleta.yml` regenera os modelos após o ETL.
- README, TODO, `docs/REQUIREMENTS.md` e `docs/DATA_DICTIONARY.md` documentam a página, as ressalvas estatísticas e o contrato do JSON de modelos.
- Documentação do checkpoint consolidada para 20 testes Python, 18 testes Node, 13 colunas na tabela, deploy com `analise.html` e caminho local correto do repositório; revisões posteriores atualizadas para 21 e, com os filtros da análise, 27 testes Node.

### Corrigido
- Análise avançada falhava em `correlacionarSeries` quando extensões do navegador definem `module` global; `estatistica.js` agora expõe `Estatistica` e `estatistica` antes do ramo CommonJS, e `analise.js` resolve o alias tardiamente após carregar os JSONs.
- Mensagem de erro da análise agora identifica qual `fetch` falhou e não sugere ETL à toa. Como extensões do navegador bloqueavam até o fallback do helper, as funções estatísticas foram embutidas em `analise.js`; a página não depende mais de script, global ou `fetch` adicional, e `estatistica.js` permanece como fonte testável no Node.
- Análise avançada passou a destacar o menor AICc com classe própria, limpar a seleção quando a referência muda e comunicar gráficos vazios com texto e `aria-label`; eixos Y de ACF, histograma e QQ receberam títulos, e o resumo da metodologia foi alinhado ao padrão do painel.
- Dashboard passou a desabilitar contadores com zero resultado, avisar quando a busca não encontra valores, avisar sobre parâmetros inválidos na URL, desabilitar “Limpar filtros” quando não há filtro e devolver o foco ao primeiro resumo após limpar.
- Ordenação da tabela e do CSV usa comparador estável para valores vazios, sempre no fim; o foco visível dos botões de ordenação foi restaurado e o `URL.revokeObjectURL` foi adiado para não cancelar downloads.
- Carregamento do dashboard e da análise usa `cache: 'no-cache'`, marca `aria-busy`, desabilita controles e esconde painéis; “Tentar novamente” recarrega os dados via `fetch` sem recarregar a página e recebe o foco na falha.
- Análise avançada passou a aplicar o recorte de cursos também ao pool de séries da matriz de correlação, a avisar sobre parâmetros de URL ignorados e a manter compatibilidade com links antigos que usavam um único `curso`.

## [0.4.0] - 2026-11-27

### Adicionado
- Coleta 2021+ de todos os cursos e campi da UFC: 4.289 registros, 78 cursos e 6 campi.
- Colunas `ies`, `ies_original`, `curso`, `curso_original`, `formacao`, `formacao_original`, `campus`, `campus_original`, `municipio_campus`, `turno_chave` e `turno_oficial_xlsx`.
- Filtros de formação e campus, tabela paginada e exportação com todos os campos canônicos.
- Referência `docs/COTAS_SISU.md` e skill `cotas-sisu` com regras oficiais de cotas da UFC.

### Alterado
- Parser 2021+ passou a ser genérico e usar o vocabulário do XLSX; corrigidas leituras de 2022, 2023 e 2025.
- Chave de deduplicação agora usa `turno_chave`, preservando turnos específicos do PDF sem sobrescrever o turno do XLSX.
- `schema_version` do JSON passou para `2.2`.
- README e dicionário de dados reescritos para o escopo ampliado.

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

# ADR-001 — Fonte de dados e normalização histórica

- **Status:** aceito (decisões do usuário em 2026-11-27)
- **Data:** 2026-11-27

## Contexto

A UFC publica PDFs com layouts que mudam a cada edição. O MEC publica relatórios XLSX estruturados, com código explícito de modalidade a partir de 2024 e descrições textuais antes disso. Não há API pública estável. O BigQuery da Base dos Dados cobre apenas 2017–2022 e contém microdados pessoais, por isso não pode ser a fonte principal.

## Decisão

1. **XLSX do MEC como fonte primária da Chamada Regular**; PDF da UFC como complemento das Demais Chamadas e como rastreabilidade.
2. Em divergência de valores da Chamada Regular, **prevalece o XLSX**, com registro automático em `data/divergencias_coletadas.md`.
3. Incluir **todas as modalidades**, com códigos legados `L*` preservados quando não houver equivalência segura. `L1` é equivalente histórico de `LB_EP` e recebe aviso visual.
4. Mapear `Vespertino e Noturno` para **`Integral`**, mantendo `turno_oficial` com o rótulo original e aviso visual.
5. Exportar **as duas colunas de nota**; `nota_corte` usa a Chamada Regular por padrão, com opção `--nota-principal demais`.
6. Manter **ambas as edições por ano** e gravar `semestre` no CSV.
7. Usar `data/notas_corte.csv` como **arquivo canônico**; o JSON é gerado a partir dele.
8. Descobrir automaticamente novas edições (2026+) nas páginas oficiais, exigindo PDF e XLSX.
9. Para 2011–2020, usar **somente o PDF da UFC**, pois não há XLSX mapeado; formatos antigos têm parsers dedicados e observações explícitas na base.

## Consequências

- A série temporal mistura regras de cotas diferentes; os avisos visuais são obrigatórios.
- Registros com `turno_oficial = Vespertino e Noturno` e `turno = Integral` coexistem com registros de `Integral` do XLSX; a chave inclui `turno_oficial`.
- Novas edições só entram quando houver PDF e XLSX publicados.
- Qualquer alteração metodológica precisa ser registrada em `docs/ALTERACOES_DADOS.md` e `docs/DIVERGENCIAS_E_DUVIDAS.md`.

## Alternativas consideradas

- **Apenas PDFs da UFC:** frágil a mudanças de layout e não fornece `NU_NOTACORTE` estruturado.
- **Base dos Dados/BigQuery:** útil para conferência de 2017–2022, mas cobertura insuficiente e presença de microdados pessoais.
- **Painel Power BI da UFC:** sem exportação pública conhecida; usado apenas como referência.

# ADR-001 — Fonte de dados e equivalência histórica

- **Status:** proposto (depende das respostas em `OPEN_QUESTIONS.md`)
- **Data:** 2026-11-27

## Contexto

A UFC publica PDFs com layouts que mudam a cada edição. O MEC publica relatórios XLSX estruturados, com código de modalidade explícito a partir de 2024 e descrições textuais antes disso. Não há API pública estável.

## Decisão proposta

1. **XLSX do MEC como fonte primária das notas**, PDF da UFC como fonte de rastreabilidade e fallback.
2. Quando as duas fontes divergem, **prevalece o XLSX**, com aviso em log e registro no payload de issue. Até agora as fontes concordaram nas edições testadas; a divergência detectada em 2025 era artefato do `pdftotext -layout`, corrigido com `pdfplumber`.
3. Para edições anteriores a 2024, manter `modalidade_original = L1` e gerar `modalidade = LB_EP` **somente com a opção `--include-legacy`**, marcando `equivalencia_legacy = true`.
4. Para `Vespertino e Noturno`, preservar o rótulo oficial por padrão; a opção `--map-vespertino-noturno` o converte em `Noturno`.
5. Usar a nota da **Chamada Regular** por padrão; a coluna "Demais Chamadas" fica fora do escopo até nova decisão.

## Consequências

- O dashboard pode mostrar anos sem dados (estado vazio), o que é preferível a exibir valores incorretos.
- Séries temporais que misturam L1 e LB_EP exigem aviso metodológico visível na interface.
- O pipeline continua funcional mesmo se um PDF mudar de layout, desde que o XLSX correspondente esteja disponível.

## Alternativas consideradas

- **Apenas PDFs da UFC:** reproduz a fonte institucional, mas frágil (tabelas intercaladas em 2023 e dependência do extrator de texto).
- **Base dos Dados/BigQuery:** excelente para análise nacional, mas exige credenciais e foge do escopo estático/custo zero.
- **Painel Power BI da UFC:** sem dados exportáveis conhecidos; serving apenas como referência visual.

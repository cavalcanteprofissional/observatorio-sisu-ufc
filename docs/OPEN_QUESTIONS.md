# Decisões e perguntas em aberto

## Decisões confirmadas pelo usuário

1. **Cota histórica:** incluir `L1` (e demais códigos `L*`) como equivalência histórica, com aviso visual no dashboard.
2. **Turno:** mapear `Vespertino e Noturno` para **`Integral`**. O rótulo original continua disponível em `turno_oficial` para auditoria.
3. **Notas e modalidades:** incluir **todas** as modalidades (cotas e ampla concorrência) e **as duas colunas de nota** encontradas nos PDFs antigos.
4. **Edições:** manter **ambas as edições por ano** e gravar o campo `semestre` no CSV da pipeline.
5. **Período:** incluir 2026 assim que for publicado; descoberta automática implementada para novos PDFs/XLSX.
6. **Frontend:** Chart.js aceito; React/Vue não trariam vantagem para um site sem build.

## Reexplicação da pergunta 3

A pergunta **não** era sobre cotas. Ela era sobre **qual dos dois números** aparece ao lado de cada cota nos PDFs de 2021–2023.

Exemplo real extraído do PDF de `SISU 1º/2021`:

```text
13982 FORTALEZA CIÊNCIAS SOCIAIS LICENCIATURA INTEGRAL AC 649,56 626,74
```

- `AC` é a **modalidade** (ampla concorrência).
- `649,56` é a nota da **Chamada Regular**.
- `626,74` é a nota das **Demais Chamadas** (nota final após as chamadas complementares/listas de espera).
- Em 2024 e 2025 o PDF/XLSX traz apenas um número: a Chamada Regular.

Outro exemplo, agora com cota:

```text
13982 FORTALEZA CIÊNCIAS SOCIAIS LICENCIATURA INTEGRAL L1 636,30 632,98
```

- `L1` é a cota histórica (baixa renda + escola pública).
- `636,30` = Chamada Regular.
- `632,98` = Demais Chamadas.

Como você pediu “todas”, a pipeline agora exporta:

- todas as modalidades: `AC`, `LB_EP`, `LI_EP`, `LB_PPI`, `LI_PPI`, `LB_PCD`, `LI_PCD`, `LB_Q`, `LI_Q` e códigos legados `L1`, `L2`, `L5`, `L6`, `L10`, `L13`, `L14`;
- as duas colunas: `nota_corte_chamada_regular` e `nota_corte_demais_chamadas`;
- `nota_corte` como coluna única usada pelos gráficos, com padrão igual à Chamada Regular.

Se desejar que o padrão do gráfico seja a nota final, basta rodar a pipeline com `--nota-principal demais` (ou alterar o padrão no workflow).

## Ainda em aberto

- O dashboard deve trocar o padrão dos gráficos para `Demais Chamadas`? Hoje o padrão é `Chamada Regular`; o seletor de nota está implementado.
- O workflow deve criar a issue automaticamente quando a coleta falhar? Hoje ele comenta/cria issue apenas se houver `data/issue_payload.md`, comportamento já ativo.
- Deseja vender o Chart.js no repositório para funcionar totalmente offline? Hoje ele vem de CDN.

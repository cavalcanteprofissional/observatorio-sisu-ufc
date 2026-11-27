# Perguntas críticas em aberto

Responda para fechar o esqueleto e consolidar os dados iniciais.

1. **Equivalência da cota histórica:** até 2023 a UFC usa `L1` (baixa renda + escola pública, até 1,5 salário mínimo), e a partir de 2024 usa `LB_EP` (até 1 salário mínimo). Devemos incluir `L1` como `LB_EP` (`equivalencia_legacy: true`) para ter 2021–2025, ou manter apenas `LB_EP` literal (2024–2025)?
2. **Turnos:** a Licenciatura tem Integral e Noturno em 2021/2022/2023 (no PDF de 2023 o rótulo é `Vespertino e Noturno`), mas apenas Integral em 2024/2025. Desejamos (a) manter somente os turnos oficiais encontrados, (b) mapear `Vespertino e Noturno` para `Noturno`, ou (c) ampliar o escopo para o Bacharelado?
3. **Fonte de verdade:** confirmar precedência do XLSX do MEC sobre o PDF da UFC quando divergirem (as fontes concordaram em todas as edições testadas)?
4. **Qual nota:** a nota exibida deve ser a da **Chamada Regular** (implementado) ou a **nota final/das demais chamadas** presente em 2021–2023?
5. **Edições dentro do ano:** em 2021 e 2022/2023 existem duas edições por ano. O dashboard deve usar apenas a 1ª edição como série principal, a 2ª como linha tracejada, ou todas sem distinção (houve mudança de regra de cotas em 2024 e de ENEM em 2026)?
6. **Período:** manter 2021–2025 ou incluir 2026 quando o relatório do MEC for publicado (o site da UFC já tem material de 2026, mas o relatório oficial de notas de corte ainda não foi localizado)?
7. **Bibliotecas do frontend:** aceitar Chart.js via CDN ( simples, sem build ) ou prefere ECharts/Tabulator com arquivos vendidos no repositório para funcionar offline?
8. **Notificações:** o pipeline deve apenas gerar um payload de issue (implementado) ou usar `GITHUB_TOKEN` para abrir a issue automaticamente quando a coleta falhar?

---
name: cotas-sisu
description: Referência para cotas SISU-UFC, modalidades LB_*/LI_*, códigos L históricos, turno, formação, ABI (Área Básica de Ingresso), capitalização de cursos e ocupação de vagas. Use quando o usuário perguntar sobre AC, LB_EP, LI_PPI, L1, ABI, cotas 2024/2025/2026, ou interpretação dos campos do CSV do Observatório SISU-UFC.
---

# Cotas SISU-UFC

Use `docs/COTAS_SISU.md` como fonte completa antes de responder.

Regras curtas:

1. `formacao` é Licenciatura/Bacharelado/Tecnólogo, com a exceção `Área Básica de Ingresso` (ABI) quando a fonte não traz grau. `modalidade` é a cota (`AC`, `LB_*`, `LI_*`). Nunca misture os dois conceitos.
2. `turno` agrupa séries; `turno_oficial` preserva o rótulo da fonte; `turno_chave` impede que rótulos diferentes sejam fundidos na deduplicação. `Vespertino e Noturno`, `Matutino e Vespertino`, `Vespertino`, `Diurno` e `Turno Indefinido` podem virar `Integral` no agrupamento, sem perder o original.
3. Desde o SISU 2024, cotista concorre primeiro à ampla concorrência; se não for selecionado, disputa as cotas conforme o questionário socioeconômico, na ordem `LI_EP`, `LI_PCD`, `LI_Q`, `LI_PPI`, `LB_EP`, `LB_PCD`, `LB_Q`, `LB_PPI`.
4. Renda para `LB_*` é de até 1 salário mínimo bruto por pessoa, desde 2024.
5. `L1`→`LB_EP`, `L2`→`LB_PPI`, `L3`→`LI_EP`, `L4`→`LI_PPI`, `L5`→`LI_EP`, `L6`→`LI_PPI`. Preserve `modalidade_original`; `L9`, `L10`, `L13` e `L14` ficam sem equivalência confirmada.
6. 2025 inclui escolas rurais/de educação do campo conveniadas; 2026 inclui fibromialgia com CID M79.7 e laudo atualizado.
7. Fontes oficiais: <https://sisu.ufc.br/pt/lei-de-cotas-2026/> e <https://sisu.ufc.br/pt/duvidas-frequentes-2026/lei-de-cotas-2026-faq/>. Sempre recomende conferir o edital vigente.
8. `curso` usa capitalização de título e não inclui o prefixo `ABI -`; `ABI` fica em `formacao`/`formacao_original` quando não há grau explícito. `curso_original` preserva a redação da fonte. No projeto Observatório SISU-UFC, os campos do CSV seguem `docs/DATA_DICTIONARY.md`.

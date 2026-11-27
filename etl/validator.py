"""Validação dos registros e proteção contra sobrescrita destrutiva."""

from __future__ import annotations

from collections import Counter

from etl.records import chave

CAMPOS_OBRIGATORIOS = (
    "ano",
    "edicao_sisu",
    "curso",
    "campus",
    "turno",
    "modalidade",
    "modalidade_original",
    "equivalencia_legacy",
    "nota_corte",
    "fonte_tipo",
    "fonte_pdf",
    "data_coleta",
)
TURNOS_VALIDOS = {"Integral", "Noturno", "Vespertino e Noturno"}


def validar(registros: list[dict]) -> list[str]:
    erros: list[str] = []
    contagem = Counter(chave(registro) for registro in registros)

    for chave_repetida, quantidade in contagem.items():
        if quantidade > 1:
            erros.append(f"Registro duplicado: {chave_repetida} ({quantidade})")

    for posicao, registro in enumerate(registros, start=1):
        for campo in CAMPOS_OBRIGATORIOS:
            if campo not in registro or registro[campo] is None:
                erros.append(f"Registro {posicao}: campo obrigatório ausente '{campo}'")
        if not isinstance(registro.get("ano"), int):
            erros.append(f"Registro {posicao}: 'ano' deve ser inteiro")
        if registro.get("turno") not in TURNOS_VALIDOS:
            erros.append(f"Registro {posicao}: turno inválido '{registro.get('turno')}'")
        if registro.get("modalidade") != "LB_EP":
            erros.append(f"Registro {posicao}: modalidade deve ser LB_EP")
        nota = registro.get("nota_corte")
        if not isinstance(nota, (int, float)) or not 0 < nota <= 1000:
            erros.append(f"Registro {posicao}: nota fora da faixa válida ({nota})")
        if not isinstance(registro.get("equivalencia_legacy"), bool):
            erros.append(f"Registro {posicao}: 'equivalencia_legacy' deve ser booleano")
    return erros


def proteger(anteriores: list[dict], novos: list[dict], permitir_reducao: bool = False) -> tuple[bool, str]:
    """Impede gravar um dataset vazio ou muito menor que o anterior."""
    if not novos:
        return False, "Nenhum registro válido foi extraído; dados anteriores preservados."
    if permitir_reducao:
        return True, "Redução aceita explicitamente via --allow-shrink."

    if anteriores and len(novos) < len(anteriores) * 0.5:
        return (
            False,
            f"Queda de {len(anteriores)} para {len(novos)} registros (>50%); "
            "dados anteriores preservados. Use --allow-shrink se isso for esperado.",
        )
    return True, "Validação de segurança concluída."


def payload_issue(motivo: str, detalhes: list[str] | None = None) -> str:
    linhas = [
        "### Falha na coleta de notas de corte",
        "",
        motivo,
        "",
        "Verifique os logs do workflow `coleta.yml` e os PDFs/XLSX oficiais.",
    ]
    if detalhes:
        linhas += ["", "Detalhes:", ""] + [f"- {detalhe}" for detalhe in detalhes[:50]]
    return "\n".join(linhas) + "\n"

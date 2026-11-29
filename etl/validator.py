"""Validação dos registros e proteção contra sobrescrita destrutiva."""

from __future__ import annotations

from collections import Counter

from etl.normalizers import FORMACOES_CANONICAS, MODALIDADES_VALIDAS
from etl.records import chave

CAMPOS_OBRIGATORIOS = (
    "ano",
    "semestre",
    "edicao_sisu",
    "ies",
    "ies_original",
    "curso",
    "curso_original",
    "formacao",
    "formacao_original",
    "campus",
    "campus_original",
    "municipio_campus",
    "turno",
    "turno_oficial",
    "turno_chave",
    "modalidade",
    "modalidade_original",
    "equivalencia_legacy",
    "nota_corte_chamada_regular",
    "nota_corte",
    "fonte_tipo",
    "fonte_pdf",
    "data_coleta",
)
TURNOS_VALIDOS = {
    "Integral",
    "Noturno",
    "Vespertino e Noturno",
    "Diurno",
    "Matutino e Vespertino",
}
TURNOS_OFICIAIS_VALIDOS = TURNOS_VALIDOS | {"Vespertino", "Turno Indefinido"}
TURNOS_CHAVE_VALIDOS = TURNOS_OFICIAIS_VALIDOS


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
        if registro.get("semestre") not in {"1", "2"}:
            erros.append(f"Registro {posicao}: semestre inválido '{registro.get('semestre')}'")
        if registro.get("turno") not in TURNOS_VALIDOS:
            erros.append(f"Registro {posicao}: turno inválido '{registro.get('turno')}'")
        if registro.get("turno_oficial") not in TURNOS_OFICIAIS_VALIDOS:
            erros.append(f"Registro {posicao}: turno oficial inválido '{registro.get('turno_oficial')}'")
        if registro.get("turno_chave") not in TURNOS_CHAVE_VALIDOS:
            erros.append(f"Registro {posicao}: turno chave inválido '{registro.get('turno_chave')}'")
        if registro.get("formacao") not in FORMACOES_CANONICAS:
            erros.append(f"Registro {posicao}: formação inválida '{registro.get('formacao')}'")
        if registro.get("modalidade") not in MODALIDADES_VALIDAS:
            erros.append(f"Registro {posicao}: modalidade inválida '{registro.get('modalidade')}'")
        for campo in ("nota_corte", "nota_corte_chamada_regular"):
            nota = registro.get(campo)
            if not isinstance(nota, (int, float)) or not 0 < nota <= 1000:
                erros.append(f"Registro {posicao}: {campo} fora da faixa válida ({nota})")
        nota_final = registro.get("nota_corte_demais_chamadas")
        if nota_final is not None and (not isinstance(nota_final, (int, float)) or not 0 < nota_final <= 1000):
            erros.append(f"Registro {posicao}: nota_corte_demais_chamadas inválida ({nota_final})")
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

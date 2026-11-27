"""Construção padronizada dos registros exportados."""

from __future__ import annotations

from etl.catalog import Edicao
from etl.normalizers import CAMPUS_NORMALIZADO, CURSO_NORMALIZADO


def novo_registro(
    *,
    edicao: Edicao,
    turno: str,
    turno_oficial: str,
    modalidade: tuple[str, bool, str],
    nota_chamada_regular: float | None,
    nota_demais_chamadas: float | None,
    fonte_tipo: str,
    data_coleta: str,
    fonte_xlsx: str | None = None,
    observacao: str = "",
) -> dict:
    nota_principal = nota_chamada_regular if nota_chamada_regular is not None else nota_demais_chamadas
    return {
        "ano": edicao.ano,
        "semestre": edicao.semestre,
        "edicao_sisu": edicao.edicao_sisu,
        "curso": CURSO_NORMALIZADO,
        "campus": CAMPUS_NORMALIZADO,
        "turno": turno,
        "turno_oficial": turno_oficial,
        "modalidade": modalidade[0],
        "modalidade_original": modalidade[2],
        "equivalencia_legacy": modalidade[1],
        "nota_corte_chamada_regular": nota_chamada_regular,
        "nota_corte_demais_chamadas": nota_demais_chamadas,
        "nota_corte": nota_principal,
        "fonte_tipo": fonte_tipo,
        "fonte_pdf": edicao.pdf_url,
        "fonte_xlsx": fonte_xlsx,
        "data_coleta": data_coleta,
        "observacao": observacao or edicao.pdf_observacao,
    }


def chave(registro: dict) -> tuple:
    return (
        registro["ano"],
        registro["semestre"],
        registro["edicao_sisu"],
        registro["turno_oficial"],
        registro["modalidade_original"],
    )

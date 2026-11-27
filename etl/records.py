"""Construção padronizada dos registros exportados."""

from __future__ import annotations

from etl.catalog import Edicao
from etl.normalizers import CAMPUS_NORMALIZADO, CURSO_NORMALIZADO


def novo_registro(
    edicao: Edicao,
    turno: str,
    modalidade: str,
    modalidade_original: str,
    equivalencia_legacy: bool,
    nota: float,
    fonte_tipo: str,
    data_coleta: str,
    fonte_xlsx: str | None = None,
) -> dict:
    return {
        "ano": edicao.ano,
        "edicao_sisu": edicao.edicao_sisu,
        "curso": CURSO_NORMALIZADO,
        "campus": CAMPUS_NORMALIZADO,
        "turno": turno,
        "modalidade": modalidade,
        "modalidade_original": modalidade_original,
        "equivalencia_legacy": equivalencia_legacy,
        "nota_corte": nota,
        "fonte_tipo": fonte_tipo,
        "fonte_pdf": edicao.pdf_url,
        "fonte_xlsx": fonte_xlsx,
        "data_coleta": data_coleta,
    }


def chave(registro: dict) -> tuple:
    return (
        registro["ano"],
        registro["edicao_sisu"],
        registro["turno"],
        registro["modalidade_original"],
    )

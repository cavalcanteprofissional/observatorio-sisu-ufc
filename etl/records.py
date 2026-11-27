"""Construção padronizada dos registros exportados."""

from __future__ import annotations

from etl.catalog import Edicao


def novo_registro(
    *,
    edicao: Edicao,
    curso: str,
    formacao: str,
    campus: str,
    turno: str,
    turno_oficial: str,
    modalidade: tuple[str, bool, str],
    nota_chamada_regular: float | None,
    nota_demais_chamadas: float | None,
    fonte_tipo: str,
    data_coleta: str,
    turno_chave: str = "",
    turno_oficial_xlsx: str = "",
    ies: str = "UFC",
    ies_original: str = "UFC",
    curso_original: str = "",
    formacao_original: str = "",
    campus_original: str = "",
    municipio_campus: str = "",
    fonte_xlsx: str | None = None,
    observacao: str = "",
) -> dict:
    nota_principal = nota_chamada_regular if nota_chamada_regular is not None else nota_demais_chamadas
    return {
        "ano": edicao.ano,
        "semestre": edicao.semestre,
        "edicao_sisu": edicao.edicao_sisu,
        "ies": ies,
        "ies_original": ies_original or ies,
        "curso": curso,
        "curso_original": curso_original or curso,
        "formacao": formacao,
        "formacao_original": formacao_original or formacao,
        "campus": campus,
        "campus_original": campus_original or campus,
        "municipio_campus": municipio_campus,
        "turno": turno,
        "turno_oficial": turno_oficial,
        "turno_chave": turno_chave or turno_oficial or turno,
        "turno_oficial_xlsx": turno_oficial_xlsx,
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
        registro["ies"],
        registro["curso"],
        registro["formacao"],
        registro["campus"],
        registro.get("turno_chave") or registro["turno"],
        registro["modalidade_original"],
    )

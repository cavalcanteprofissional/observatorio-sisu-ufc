"""Leitura dos relatórios XLSX do MEC (fonte primária)."""

from __future__ import annotations

import logging
from pathlib import Path

from openpyxl import load_workbook

from etl.catalog import Edicao
from etl.normalizers import (
    detectar_turno_oficial,
    espacos_normalizados,
    modalidade_por_descricao,
    normalizar_campus,
    normalizar_ies,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
    separar_curso_formacao,
)
from etl.records import novo_registro

logger = logging.getLogger(__name__)

_CANDIDATOS = {
    "ies": ("SG_IES", "NO_IES"),
    "campus": ("NO_CAMPUS",),
    "municipio": ("NO_MUNICIPIO_CAMPUS",),
    "curso": ("NO_CURSO",),
    "grau": ("DS_GRAU",),
    "turno": ("DS_TURNO",),
    "modalidade": ("TIPO_CONCORRENCIA", "DS_MOD_CONCORRENCIA", "NO_MOD_CONCORRENCIA"),
    "nota": ("NU_NOTACORTE",),
}


def _indice_colunas(cabecalho: tuple) -> dict[str, int]:
    nomes = [espacos_normalizados(valor) for valor in cabecalho]
    indice: dict[str, int] = {}
    for campo, opcoes in _CANDIDATOS.items():
        indice[campo] = next(
            (posicao for posicao, nome in enumerate(nomes) if nome in opcoes), -1
        )
    return indice


def _valor(linha: tuple, indice: dict[str, int], campo: str):
    posicao = indice.get(campo, -1)
    return linha[posicao] if 0 <= posicao < len(linha) else None


def parse_xlsx(
    caminho: Path,
    edicao: Edicao,
    incluir_legacy: bool,
    data_coleta: str,
) -> list[dict]:
    registros: list[dict] = []
    workbook = load_workbook(caminho, read_only=True, data_only=True)
    try:
        for planilha in workbook.worksheets:
            linhas = planilha.iter_rows(values_only=True)
            indice: dict[str, int] | None = None
            for linha in linhas:
                if indice is None:
                    candidato = _indice_colunas(linha)
                    if candidato["nota"] >= 0 and candidato["curso"] >= 0:
                        indice = candidato
                    continue

                ies_original = _valor(linha, indice, "ies")
                ies_normalizada = espacos_normalizados(ies_original)
                if ies_normalizada != "UFC" and "FEDERAL DO CEARA" not in ies_normalizada:
                    continue

                curso_original, formacao_original = _valor(linha, indice, "curso"), _valor(
                    linha, indice, "grau"
                )
                curso, curso_original, formacao, formacao_original = separar_curso_formacao(
                    curso_original, formacao_original
                )
                campus_original = _valor(linha, indice, "campus")
                municipio_campus = _valor(linha, indice, "municipio")
                campus = normalizar_campus(campus_original, municipio_campus)

                descricao_modalidade = _valor(linha, indice, "modalidade")
                modalidade = normalizar_modalidade(descricao_modalidade, incluir_legacy)
                if modalidade is None:
                    modalidade = modalidade_por_descricao(descricao_modalidade, incluir_legacy)
                if modalidade is None:
                    continue

                valor_turno = _valor(linha, indice, "turno")
                turno = normalizar_turno(valor_turno)
                turno_oficial = detectar_turno_oficial(valor_turno)
                nota_regular = parse_nota(_valor(linha, indice, "nota"))
                if turno is None or turno_oficial is None or nota_regular is None:
                    logger.debug(
                        "Ignorando linha sem turno/nota válidos em %s: %s",
                        edicao.edicao_sisu,
                        str(linha)[:180],
                    )
                    continue

                registros.append(
                    novo_registro(
                        edicao=edicao,
                        ies=normalizar_ies(ies_original),
                        ies_original=str(ies_original or ""),
                        curso=curso,
                        curso_original=curso_original,
                        formacao=formacao,
                        formacao_original=str(formacao_original),
                        campus=campus,
                        campus_original=str(campus_original or ""),
                        municipio_campus=str(municipio_campus or ""),
                        turno=turno,
                        turno_oficial=turno_oficial,
                        turno_chave=turno,
                        turno_oficial_xlsx=str(valor_turno or ""),
                        modalidade=modalidade,
                        nota_chamada_regular=nota_regular,
                        nota_demais_chamadas=None,
                        fonte_tipo="xlsx",
                        data_coleta=data_coleta,
                        fonte_xlsx=edicao.xlsx_url,
                    )
                )
    finally:
        workbook.close()

    logger.info("%s: %d registro(s) no XLSX", edicao.edicao_sisu, len(registros))
    return registros

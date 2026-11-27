"""Leitura dos relatórios XLSX do MEC (fonte primária)."""

from __future__ import annotations

import logging
from pathlib import Path

from openpyxl import load_workbook

from etl.catalog import Edicao
from etl.normalizers import (
    e_campus_fortaleza,
    e_curso_alvo,
    espacos_normalizados,
    modalidade_por_descricao,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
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
    "modalidade": ("TIPO_CONCORRENCIA", "DS_MOD_CONCORRENCIA"),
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
    mapear_vespertino: bool,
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

                ies = espacos_normalizados(_valor(linha, indice, "ies"))
                if ies != "UFC" and "FEDERAL DO CEARA" not in ies:
                    continue
                if not e_campus_fortaleza(
                    _valor(linha, indice, "campus"), _valor(linha, indice, "municipio")
                ):
                    continue

                curso = _valor(linha, indice, "curso")
                grau = _valor(linha, indice, "grau")
                if not e_curso_alvo(curso, grau):
                    continue

                descricao_modalidade = _valor(linha, indice, "modalidade")
                modalidade = normalizar_modalidade(descricao_modalidade, incluir_legacy)
                modalidade_original = str(descricao_modalidade).strip()
                if modalidade is None:
                    legado = modalidade_por_descricao(descricao_modalidade, incluir_legacy)
                    if legado:
                        modalidade = legado[:2]
                        modalidade_original = legado[2]
                if modalidade is None:
                    continue
                turno = normalizar_turno(_valor(linha, indice, "turno"), mapear_vespertino)
                nota = parse_nota(_valor(linha, indice, "nota"))
                if turno is None or nota is None:
                    logger.debug(
                        "Ignorando linha sem turno/nota válidos em %s: %s",
                        edicao.edicao_sisu,
                        str(linha)[:180],
                    )
                    continue

                registros.append(
                    novo_registro(
                        edicao=edicao,
                        turno=turno,
                        modalidade=modalidade[0],
                        modalidade_original=modalidade_original,
                        equivalencia_legacy=modalidade[1],
                        nota=nota,
                        fonte_tipo="xlsx",
                        data_coleta=data_coleta,
                        fonte_xlsx=edicao.xlsx_url,
                    )
                )
    finally:
        workbook.close()

    logger.info("%s: %d registro(s) no XLSX", edicao.edicao_sisu, len(registros))
    return registros

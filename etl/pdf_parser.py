"""Leitura dos PDFs da UFC por detecção de padrões de texto.

O parser não usa coordenadas fixas: procura, na mesma linha, campus, curso,
formação, turno e modalidade. Linhas ambíguas são ignoradas e registradas em log.
"""

from __future__ import annotations

import logging
import re
from pathlib import Path

from etl.catalog import Edicao
from etl.normalizers import (
    e_campus_fortaleza,
    espacos_normalizados,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
)
from etl.records import novo_registro

logger = logging.getLogger(__name__)

_MODALIDADE_RE = re.compile(r"\b(LB_EP|L1)\b")
_NOTA_RE = re.compile(r"\d{1,3}(?:[.,]\d{1,2})")


def parse_linha(
    linha: str,
    edicao: Edicao,
    incluir_legacy: bool,
    mapear_vespertino: bool,
    data_coleta: str,
) -> dict | None:
    texto = espacos_normalizados(linha)
    if "FORTALEZA" not in texto:
        return None
    if "CIENCIAS SOCIAIS" not in texto or "LICENCIATURA" not in texto:
        return None

    encontrada = _MODALIDADE_RE.search(texto)
    if not encontrada:
        return None
    modalidade = normalizar_modalidade(encontrada.group(1), incluir_legacy)
    if modalidade is None:
        return None

    turno = normalizar_turno(texto, mapear_vespertino)
    nota_texto = _NOTA_RE.search(linha)
    if turno is None or nota_texto is None:
        logger.debug("Linha rejeitada (turno/nota): %s", linha[:160])
        return None
    nota = parse_nota(nota_texto.group(0))
    if nota is None:
        return None

    if not e_campus_fortaleza(texto):
        return None

    return novo_registro(
        edicao=edicao,
        turno=turno,
        modalidade=modalidade[0],
        modalidade_original=encontrada.group(1),
        equivalencia_legacy=modalidade[1],
        nota=nota,
        fonte_tipo="pdf",
        data_coleta=data_coleta,
    )


def parse_pdf(
    caminho: Path,
    edicao: Edicao,
    incluir_legacy: bool,
    mapear_vespertino: bool,
    data_coleta: str,
) -> list[dict]:
    try:
        import pdfplumber
    except ImportError as exc:  # pragma: no cover - dependência declarada
        raise RuntimeError("Instale as dependências: python -m pip install -r requirements.txt") from exc

    registros: list[dict] = []
    with pdfplumber.open(caminho) as pdf:
        for pagina in pdf.pages:
            texto = pagina.extract_text() or ""
            for linha in texto.splitlines():
                registro = parse_linha(
                    linha, edicao, incluir_legacy, mapear_vespertino, data_coleta
                )
                if registro:
                    registros.append(registro)

    logger.info("%s: %d registro(s) no PDF", edicao.edicao_sisu, len(registros))
    return registros

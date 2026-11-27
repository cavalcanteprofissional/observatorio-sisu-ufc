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
    detectar_turno_oficial,
    e_campus_fortaleza,
    espacos_normalizados,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
)
from etl.records import novo_registro

logger = logging.getLogger(__name__)

_MODALIDADE_RE = re.compile(
    r"\b(AC|LB_EP|LI_EP|LB_PPI|LI_PPI|LB_PCD|LI_PCD|LB_Q|LI_Q|L1|L2|L5|L6|L10|L13|L14)\b"
)
_NOTAS_RE = re.compile(r"(?<!\d)(\d{1,3}[.,]\d{1,2})(?!\d)")


def parse_linha(
    linha: str,
    edicao: Edicao,
    incluir_legacy: bool = True,
    preservar_vespertino: bool = False,
    data_coleta: str = "",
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

    turno = normalizar_turno(texto, preservar_vespertino)
    turno_oficial = detectar_turno_oficial(texto)
    notas = [parse_nota(valor) for valor in _NOTAS_RE.findall(linha)]
    notas_validas = [nota for nota in notas if nota is not None]
    if turno is None or turno_oficial is None or not notas_validas:
        logger.debug("Linha rejeitada (turno/nota): %s", linha[:160])
        return None
    if not e_campus_fortaleza(texto):
        return None

    return novo_registro(
        edicao=edicao,
        turno=turno,
        turno_oficial=turno_oficial,
        modalidade=modalidade,
        nota_chamada_regular=notas_validas[0],
        nota_demais_chamadas=notas_validas[1] if len(notas_validas) > 1 else None,
        fonte_tipo="pdf",
        data_coleta=data_coleta,
    )


def parse_pdf(
    caminho: Path,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
) -> list[dict]:
    try:
        import pdfplumber
    except ImportError as exc:
        raise RuntimeError("Instale as dependências: python -m pip install -r requirements.txt") from exc

    registros: list[dict] = []
    with pdfplumber.open(caminho) as pdf:
        for pagina in pdf.pages:
            texto = pagina.extract_text() or ""
            for linha in texto.splitlines():
                registro = parse_linha(
                    linha, edicao, incluir_legacy, preservar_vespertino, data_coleta
                )
                if registro:
                    registros.append(registro)

    logger.info("%s: %d registro(s) no PDF", edicao.edicao_sisu, len(registros))
    return registros

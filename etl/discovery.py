"""Descoberta automática de novas edições publicadas após o catálogo fixo."""

from __future__ import annotations

import html
import logging
import re
from urllib.parse import urljoin

from etl.catalog import (
    MEC_SISU_DOCUMENTS_PAGE,
    UFC_NOTAS_DE_CORTE_PAGE,
    EDICOES,
    Edicao,
    semestre_da_edicao,
)
from etl.sources import baixar_html

logger = logging.getLogger(__name__)

_LINK_RE = re.compile(
    r"<a\b[^>]*href=[\"']([^\"']+)[\"'][^>]*>(.*?)</a>", re.IGNORECASE | re.DOTALL
)
_ANO_RE = re.compile(r"(20\d{2})")
_TAG_RE = re.compile(r"<[^>]+>")


def _texto_limpo(valor: str) -> str:
    return " ".join(html.unescape(_TAG_RE.sub(" ", valor)).split())


def _links(html_pagina: str, extensao: str, pagina: str) -> list[tuple[str, str]]:
    encontrados: list[tuple[str, str]] = []
    for href, texto in _LINK_RE.findall(html_pagina):
        if not href.lower().split("?")[0].endswith(extensao):
            continue
        encontrados.append((urljoin(pagina, html.unescape(href)), _texto_limpo(texto)))
    return encontrados


def _semestre(texto: str) -> str:
    if re.search(r"(2\xba|2\s*semestre|segundo|\/2\b|-2\b)", texto, re.IGNORECASE):
        return "2"
    return semestre_da_edicao(texto)


def descobrir_edicoes(min_ano: int | None = None) -> tuple[Edicao, ...]:
    ano_minimo = min_ano if min_ano is not None else max(e.ano for e in EDICOES) + 1
    try:
        html_ufc = baixar_html(UFC_NOTAS_DE_CORTE_PAGE)
    except Exception as exc:
        logger.warning("Não foi possível descobrir PDFs na UFC: %s", exc)
        html_ufc = ""
    try:
        html_mec = baixar_html(MEC_SISU_DOCUMENTS_PAGE)
    except Exception as exc:
        logger.warning("Não foi possível descobrir XLSX no MEC: %s", exc)
        html_mec = ""

    pdfs: dict[tuple[int, str], str] = {}
    for url, texto in _links(html_ufc, ".pdf", UFC_NOTAS_DE_CORTE_PAGE):
        alvo = f"{texto} {url}".lower()
        if "notas-de-corte" not in alvo and "notas de corte" not in alvo:
            continue
        ano = _ANO_RE.search(alvo)
        if not ano:
            continue
        pdfs[(int(ano.group(1)), _semestre(alvo))] = url

    xlsx: dict[tuple[int, str], str] = {}
    for url, texto in _links(html_mec, ".xlsx", MEC_SISU_DOCUMENTS_PAGE):
        alvo = f"{texto} {url}".lower()
        if "inscri" not in alvo or "nota" not in alvo:
            continue
        ano = _ANO_RE.search(alvo)
        if not ano:
            continue
        xlsx[(int(ano.group(1)), _semestre(alvo))] = url

    descobertas: list[Edicao] = []
    for chave in sorted(set(pdfs) & set(xlsx)):
        ano, semestre = chave
        if ano < ano_minimo:
            continue
        rotulo = f"SISU {ano}" if semestre == "1" else f"SISU {semestre}º/{ano}"
        descobertas.append(
            Edicao(
                ano=ano,
                edicao_sisu=rotulo,
                pdf_url=pdfs[chave],
                xlsx_url=xlsx[chave],
                pdf_observacao="Edição descoberta automaticamente nas páginas oficiais.",
                semestre=semestre,
            )
        )
        logger.info("Nova edição descoberta: %s", rotulo)
    return tuple(descobertas)

"""Leitura dos PDFs da UFC por detecção de padrões de texto.

Cada edição tem um formato próprio. O parser escolhe a estratégia pelo ano:
linhas com cota (2013+), tabela com colunas AC/L1-L4 (2014/2015) ou
linhas sem cotas discriminadas (2011/2012).
"""

from __future__ import annotations

import logging
import re
from pathlib import Path

from etl.catalog import Edicao
from etl.normalizers import (
    detectar_turno_oficial,
    espacos_normalizados,
    normalizar_campus,
    normalizar_formacao,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
    separar_curso_formacao,
)
from etl.records import novo_registro

logger = logging.getLogger(__name__)

_MODALIDADE_RE = re.compile(
    r"\b(AC|LB_EP|LI_EP|LB_PPI|LI_PPI|LB_PCD|LI_PCD|LB_Q|LI_Q|LB_PCD_PPI|L\d{1,2})\b"
)
_NUMERO_PADRAO = r"(\d{1,3}[.,]\d{1,2})"
_NOTAS_RE = re.compile(rf"(?<!\d){_NUMERO_PADRAO}(?!\d)")
_ANOS_SEM_COTA = {2011, 2012}
_ANOS_COLUNAS = {2014, 2015}
_COLUNAS_ANTIGAS = ("AC", "L1", "L2", "L3", "L4")
_NOTA_OU_NA = r"(?:\d{1,3}[.,]\d{1,2}|NAO SE APLICA|-)"
_TAIL_RE = re.compile(
    rf"\s+(?P<modalidade>AC|LB_[A-Z_]+|LI_[A-Z_]+|L\d{{1,2}})\s+"
    rf"(?P<notas>{_NOTA_OU_NA}(?:\s+{_NOTA_OU_NA})?)\s*$"
)
_TURNO_RE = re.compile(
    r"\b(?P<turno>VESPERTINO E NOTURNO|MATUTINO E VESPERTINO|INTEGRAL|NOTURNO|DIURNO)\b"
)
_FORMACAO_INICIO_RE = re.compile(r"^(?P<formacao>LICENCIATURA|BACHARELADO|TECNOLOGO)\b\s*")
_FORMACAO_FINAL_RE = re.compile(r"\s+(?P<formacao>LICENCIATURA|BACHARELADO|TECNOLOGO)$")


def _dados_historicos() -> dict:
    curso, curso_original, formacao, formacao_original = separar_curso_formacao(
        "Ciências Sociais - Licenciatura", "Licenciatura"
    )
    return {
        "curso": curso,
        "curso_original": curso_original,
        "formacao": formacao,
        "formacao_original": formacao_original,
        "campus": "Fortaleza",
        "campus_original": "Fortaleza",
    }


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

    modalidade = None
    for encontrada in _MODALIDADE_RE.finditer(texto):
        candidata = normalizar_modalidade(encontrada.group(1), incluir_legacy)
        if candidata is not None:
            modalidade = candidata
            break
    if modalidade is None:
        return None

    turno = normalizar_turno(texto, preservar_vespertino)
    turno_oficial = detectar_turno_oficial(texto)
    notas = [parse_nota(valor) for valor in _NOTAS_RE.findall(linha)]
    notas_validas = [nota for nota in notas if nota is not None]
    if turno is None or turno_oficial is None or not notas_validas:
        logger.debug("Linha rejeitada (turno/nota): %s", linha[:160])
        return None
    if "FORTALEZA" not in texto:
        return None

    return novo_registro(
        edicao=edicao,
        **_dados_historicos(),
        turno=turno,
        turno_oficial=turno_oficial,
        turno_chave=turno_oficial,
        modalidade=modalidade,
        nota_chamada_regular=notas_validas[0],
        nota_demais_chamadas=notas_validas[1] if len(notas_validas) > 1 else None,
        fonte_tipo="pdf",
        data_coleta=data_coleta,
    )


def _parse_sem_cota(
    texto_pagina: str,
    edicao: Edicao,
    preservar_vespertino: bool,
    data_coleta: str,
) -> list[dict]:
    texto = espacos_normalizados(texto_pagina)
    numero = _NUMERO_PADRAO
    padroes = (
        rf"FORTALEZA CIENCIAS SOCIAIS \((DIURNO|NOTURNO)-LICENCIATURA\) \d+ {numero} {numero}",
        rf"CIENCIAS SOCIAIS \((DIURNO|NOTURNO)- FORTALEZA \d+ {numero} {numero} LICENCIATURA\)",
    )
    registros: list[dict] = []
    vistos: set[tuple] = set()
    for padrao in padroes:
        for encontrado in re.finditer(padrao, texto):
            turno_oficial = detectar_turno_oficial(encontrado.group(1))
            turno = normalizar_turno(encontrado.group(1), preservar_vespertino)
            if turno is None or turno_oficial is None:
                continue
            chave = (turno_oficial, encontrado.group(2), encontrado.group(3))
            if chave in vistos:
                continue
            vistos.add(chave)
            registros.append(
                novo_registro(
                    edicao=edicao,
                    **_dados_historicos(),
                    turno=turno,
                    turno_oficial=turno_oficial,
                    turno_chave=turno_oficial,
                    modalidade=("AC", False, "AC"),
                    nota_chamada_regular=parse_nota(encontrado.group(2)),
                    nota_demais_chamadas=parse_nota(encontrado.group(3)),
                    fonte_tipo="pdf",
                    data_coleta=data_coleta,
                    observacao="Sem cotas discriminadas; notas da 1ª chamada e final.",
                )
            )
    return registros


def _parse_colunas(
    texto_pagina: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
) -> list[dict]:
    modalidades = []
    for codigo in _COLUNAS_ANTIGAS:
        normalizada = normalizar_modalidade(codigo, incluir_legacy)
        if normalizada is not None:
            modalidades.append(normalizada)
    if len(modalidades) != len(_COLUNAS_ANTIGAS):
        logger.warning("%s: não foi possível mapear as colunas antigas", edicao.edicao_sisu)
        return []

    registros: list[dict] = []
    for linha in texto_pagina.splitlines():
        texto = espacos_normalizados(linha)
        if "FORTALEZA" not in texto:
            continue
        if "CIENCIAS SOCIAIS" not in texto or "LICENCIATURA" not in texto:
            continue
        turno = normalizar_turno(texto, preservar_vespertino)
        turno_oficial = detectar_turno_oficial(texto)
        notas = [parse_nota(valor) for valor in _NOTAS_RE.findall(linha)]
        notas_validas = [nota for nota in notas if nota is not None]
        if turno is None or turno_oficial is None or len(notas_validas) != len(modalidades):
            logger.debug("Linha de colunas rejeitada: %s", linha[:160])
            continue
        for modalidade, nota in zip(modalidades, notas_validas):
            registros.append(
                novo_registro(
                    edicao=edicao,
                    **_dados_historicos(),
                    turno=turno,
                    turno_oficial=turno_oficial,
                    turno_chave=turno_oficial,
                    modalidade=modalidade,
                    nota_chamada_regular=nota,
                    nota_demais_chamadas=None,
                    fonte_tipo="pdf",
                    data_coleta=data_coleta,
                    observacao="Tabela com colunas AC/L1-L4; sem nota final discriminada.",
                )
            )
    return registros


def _indice_vocabulario(vocabulario: list[dict] | None) -> list[dict]:
    itens: list[dict] = []
    for registro in vocabulario or []:
        cursos = {
            espacos_normalizados(registro.get("curso")),
            espacos_normalizados(registro.get("curso_original")),
        } - {""}
        campi = {
            espacos_normalizados(registro.get("campus")),
            espacos_normalizados(registro.get("campus_original")),
        } - {""}
        if cursos:
            itens.append({"cursos": cursos, "campi": campi, "registro": registro})
    return sorted(itens, key=lambda item: max(len(valor) for valor in item["cursos"]), reverse=True)


def _curso_por_sufixo(prefixo: str, itens: list[dict]) -> tuple[dict, str] | None:
    for item in itens:
        for curso in sorted(item["cursos"], key=len, reverse=True):
            if prefixo.endswith(curso):
                return item, curso
    return None


def _campus_no_texto(texto: str, itens: list[dict]) -> tuple[dict, str] | None:
    candidatos = [
        (valor, item)
        for item in itens
        for valor in item["campi"]
        if valor and valor in texto
    ]
    if not candidatos:
        return None
    valor, item = max(candidatos, key=lambda par: len(par[0]))
    return item, valor


def parse_linha_generica(
    linha: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    itens: list[dict],
) -> dict | None:
    if not itens:
        return None
    texto = espacos_normalizados(linha)
    cauda = _TAIL_RE.search(texto)
    if cauda is None:
        return None
    prefixo = texto[: cauda.start()].strip()
    turno_encontrado = _TURNO_RE.search(prefixo)
    if turno_encontrado is None:
        return None
    antes = prefixo[: turno_encontrado.start()].strip()
    depois = prefixo[ turno_encontrado.end() :].strip()

    formacao_pdf = ""
    formacao_inicial = _FORMACAO_INICIO_RE.match(depois)
    if formacao_inicial:
        formacao_pdf = formacao_inicial.group("formacao")
        depois = depois[formacao_inicial.end() :].strip()
    else:
        formacao_final = _FORMACAO_FINAL_RE.search(antes)
        if formacao_final:
            formacao_pdf = formacao_final.group("formacao")
            antes = antes[: formacao_final.start()].strip()

    curso_item = _curso_por_sufixo(antes, itens)
    if curso_item is None:
        return None
    item_curso, curso_normalizado = curso_item
    restante = f"{antes[: -len(curso_normalizado)]} {depois}".strip()
    campus_item = _campus_no_texto(restante, itens)
    if campus_item is None:
        return None
    item_campus, campus_normalizado = campus_item

    modalidade = normalizar_modalidade(cauda.group("modalidade"), incluir_legacy)
    notas = [parse_nota(valor) for valor in cauda.group("notas").split()]
    turno = normalizar_turno(turno_encontrado.group("turno"), preservar_vespertino)
    turno_oficial = detectar_turno_oficial(turno_encontrado.group("turno"))
    if modalidade is None or not notas or notas[0] is None:
        return None
    if turno is None or turno_oficial is None:
        return None

    base_curso = item_curso["registro"]
    base_campus = item_campus["registro"]
    formacao = normalizar_formacao(formacao_pdf)
    formacao_original = formacao_pdf
    if formacao == "Não informado":
        formacao = base_curso["formacao"]
        formacao_original = base_curso.get("formacao_original", "")

    return novo_registro(
        edicao=edicao,
        ies=base_curso.get("ies", "UFC"),
        ies_original=base_curso.get("ies_original", "UFC"),
        curso=base_curso["curso"],
        curso_original=base_curso.get("curso_original", ""),
        formacao=formacao,
        formacao_original=formacao_original,
        campus=base_campus["campus"],
        campus_original=campus_normalizado,
        municipio_campus=base_campus.get("municipio_campus", ""),
        turno=turno,
        turno_oficial=turno_oficial,
        turno_chave=turno_oficial,
        modalidade=modalidade,
        nota_chamada_regular=notas[0],
        nota_demais_chamadas=notas[1] if len(notas) > 1 else None,
        fonte_tipo="pdf",
        data_coleta=data_coleta,
        observacao="Curso, formação e campus conferidos com o XLSX oficial da edição.",
    )


def parse_pdf(
    caminho: Path,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    vocabulario: list[dict] | None = None,
) -> list[dict]:
    try:
        import pdfplumber
    except ImportError as exc:
        raise RuntimeError("Instale as dependências: python -m pip install -r requirements.txt") from exc

    registros: list[dict] = []
    with pdfplumber.open(caminho) as pdf:
        for pagina in pdf.pages:
            texto = pagina.extract_text() or ""
            if edicao.ano in _ANOS_SEM_COTA:
                registros.extend(
                    _parse_sem_cota(texto, edicao, preservar_vespertino, data_coleta)
                )
                continue
            if edicao.ano in _ANOS_COLUNAS:
                registros.extend(
                    _parse_colunas(
                        texto, edicao, incluir_legacy, preservar_vespertino, data_coleta
                    )
                )
                continue
            if edicao.ano >= 2021:
                itens = _indice_vocabulario(vocabulario)
                for linha in texto.splitlines():
                    registro = parse_linha_generica(
                        linha, edicao, incluir_legacy, preservar_vespertino, data_coleta, itens
                    )
                    if registro:
                        registros.append(registro)
                continue
            for linha in texto.splitlines():
                registro = parse_linha(
                    linha, edicao, incluir_legacy, preservar_vespertino, data_coleta
                )
                if registro:
                    registros.append(registro)

    logger.info("%s: %d registro(s) no PDF", edicao.edicao_sisu, len(registros))
    return registros

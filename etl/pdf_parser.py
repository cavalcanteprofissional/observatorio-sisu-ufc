"""Leitura dos PDFs oficiais da UFC em todos os formatos históricos."""

from __future__ import annotations

import logging
import re
from collections import Counter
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
)
from etl.records import novo_registro

logger = logging.getLogger(__name__)

_NUMERO = r"\d{1,3}[.,]\d{1,2}"
_NOTA_OU_NA = rf"(?:{_NUMERO}|N/A|NAO SE APLICA|-)"
_CAMPUS = (
    r"(?:Fortaleza|Cariri|Quixadá|Sobral|Crateús|Russas|Itapajé|"
    r"Juazeiro do Norte|Barbalha)"
)
_TURNO = (
    r"Vespertino e Noturno|Matutino e Vespertino|Turno Indefinido|"
    r"Vespertino|Integral|Diurno|Noturno"
)
_FORMACAO = (
    r"Área Básica de Ingresso \(ABI\)|AREA BASICA DE INGRESSO \(ABI\)|"
    r"Licenciatura|Bacharelado|Tecnol[óo]go|ABI"
)

_TURNO_RE = re.compile(_TURNO, re.IGNORECASE)
_TURNO_GENERICO_RE = re.compile(
    r"\b(?P<turno>VESPERTINO E NOTURNO|MATUTINO E VESPERTINO|INTEGRAL|NOTURNO|DIURNO)\b"
)
_FORMACAO_PDF_RE = re.compile(_FORMACAO, re.IGNORECASE)
_FORMACAO_CHAVE_RE = re.compile(
    r"AREA BASICA DE INGRESSO|LICENCIATURA|BACHARELADO|TECNOL", re.IGNORECASE
)
_CAMPUS_INICIO_RE = re.compile(rf"^{_CAMPUS}\b", re.IGNORECASE)
_CABECALHO_RE = re.compile(
    r"MUNIC[IÍ]PIO|NOME DO CURSO|CAMPUS NOME|CURSO VAGAS|NOTA DE|"
    r"EM CAR[AÁ]TER|SELE[CÇ][AÃ]O|CORTE FINAL|1[ªA]|LEGENDA|"
    r"===PAGE===|\* NOTA|VAGAS TOTAIS|CORTE INICIAL",
    re.IGNORECASE,
)

_DADOS_SEM_COTA_RE = re.compile(
    rf"^(?P<campus>{_CAMPUS})\s+(?:(?P<curso>.*?)\s+)?(?P<vagas>\d+)\s+"
    rf"(?P<n1>{_NOTA_OU_NA})\s+(?P<n2>{_NOTA_OU_NA})\s*$",
    re.IGNORECASE,
)
_DADOS_2012_2_RE = re.compile(
    rf"^(?P<campus>{_CAMPUS})\s+(?:(?P<curso>.*?)\s+)?(?P<formacao>{_FORMACAO})\s+"
    rf"(?P<turno>[DN])\s+(?P<vagas>\d+)\s+"
    rf"(?P<n1>{_NOTA_OU_NA})\s+(?P<n2>{_NOTA_OU_NA})\s*$",
    re.IGNORECASE,
)
_DADOS_2013_RE = re.compile(
    rf"^(?P<campus>{_CAMPUS})\s+(?P<curso>.+?)\s+(?P<turno>{_TURNO})\s+"
    rf"(?P<modalidade>AC|L\d{{1,2}})\s+(?P<vagas>\d+)\s+"
    rf"(?P<nota>{_NOTA_OU_NA})\s*$",
    re.IGNORECASE,
)
_COLUNAS_RE = re.compile(
    rf"^(?P<campus>{_CAMPUS})\s+(?P<curso>.+?)\s+(?P<formacao>{_FORMACAO})\s+"
    rf"(?P<turno>{_TURNO})\s+"
    rf"(?P<notas>{_NOTA_OU_NA}(?:\s+{_NOTA_OU_NA}){{0,4}})\s*$",
    re.IGNORECASE,
)
_MODERNO_RE = re.compile(
    rf"^(?P<codigo>\d+)\s+(?P<campus>{_CAMPUS})\s+(?P<curso>.+?)\s+"
    rf"(?P<formacao>{_FORMACAO})\s+(?P<turno>{_TURNO})\s+"
    rf"(?P<modalidade>AC|LB_[A-Z_]+|LI_[A-Z_]+|L\d{{1,2}})\s+"
    rf"(?P<notas>{_NOTA_OU_NA}(?:\s+{_NOTA_OU_NA})?)\s*$",
    re.IGNORECASE,
)
_MODALIDADE_RE = re.compile(r"\b(AC|LB_[A-Z_]+|LI_[A-Z_]+|L\d{1,2})\b")
_NOTAS_RE = re.compile(rf"(?<!\d)({_NUMERO})(?!\d)")
_TAIL_RE = re.compile(
    rf"\s+(?P<modalidade>AC|LB_[A-Z_]+|LI_[A-Z_]+|L\d{{1,2}})\s+"
    rf"(?P<notas>{_NOTA_OU_NA}(?:\s+{_NOTA_OU_NA})?)\s*$"
)
_FORMACAO_INICIO_RE = re.compile(
    r"^(?P<formacao>LICENCIATURA|BACHARELADO|TECNOLOGO)\b\s*"
)
_FORMACAO_FINAL_RE = re.compile(
    r"\s+(?P<formacao>LICENCIATURA|BACHARELADO|TECNOLOGO)$"
)

_CAMPUS_DADOS = {
    "FORTALEZA": ("Fortaleza", "Fortaleza"),
    "CARIRI": ("Cariri", "Juazeiro do Norte"),
    "QUIXADA": ("Quixadá", "Quixadá"),
    "SOBRAL": ("Sobral", "Sobral"),
    "CRATEUS": ("Crateús", "Crateús"),
    "RUSSAS": ("Russas", "Russas"),
    "ITAPAJE": ("Itapajé", "Itapajé"),
    "JUAZEIRO DO NORTE": ("Juazeiro do Norte", "Juazeiro do Norte"),
    "BARBALHA": ("Barbalha", "Barbalha"),
}

_ALIASES = {
    "COMPUTACAO": "CIENCIA DA COMPUTACAO",
    "DESIGN DE MODA": "DESIGN MODA",
    "PUBLICIDADE E PROPAGANDA": "COMUNICACAO SOCIAL PUBLICIDADE E PROPAGANDA",
    "ENGENHARIA DA COMPUTACAO": "ENGENHARIA DE COMPUTACAO",
    "ENGENHARIA DE TELEINFORMATICA": "ENGENHARIA DE TELECOMUNICACOES",
    "SISTEMA DE INFORMACAO": "SISTEMAS DE INFORMACAO",
    "LETRAS PORTUGUES": "LETRAS LINGUA PORTUGUESA",
    "LETRAS PORTUGUES ALEMAO": "LETRAS PORTUGUES E ALEMAO",
    "LETRAS PORTUGUES ESPANHOL": "LETRAS PORTUGUES E ESPANHOL",
    "LETRAS PORTUGUES FRANCES": "LETRAS PORTUGUES E FRANCES",
    "LETRAS PORTUGUES INGLES": "LETRAS PORTUGUES E INGLES",
    "LETRAS PORTUGUES ITALIANO": "LETRAS PORTUGUES E ITALIANO",
    "COMUNICACAO SOCIAL JORNALISMO": "JORNALISMO",
}


def _chave_curso(valor: object) -> str:
    texto = espacos_normalizados(valor)
    texto = _FORMACAO_CHAVE_RE.sub(" ", texto)
    texto = _TURNO_RE.sub(" ", texto)
    texto = re.sub(r"\bABI\b", " ", texto)
    texto = re.sub(r"[\(\)\-–—]+", " ", texto)
    return re.sub(r"\s+", " ", texto).strip()


def _curso_sem_marcadores(valor: object) -> str:
    texto = str(valor or "").strip()
    texto = _FORMACAO_PDF_RE.sub(" ", texto)
    texto = _TURNO_RE.sub(" ", texto)
    texto = re.sub(r"\bABI\b", " ", texto, flags=re.IGNORECASE)
    texto = re.sub(r"[\(\)\-–—]+", " ", texto)
    return re.sub(r"\s+", " ", texto).strip()


def _titulo_local(valor: object) -> str:
    pequenas = {"da", "de", "do", "das", "dos", "e"}
    partes = str(valor or "").strip().split()
    ajustadas: list[str] = []
    for posicao, parte in enumerate(partes):
        if not parte:
            continue
        if posicao and parte.lower() in pequenas:
            ajustadas.append(parte.lower())
        else:
            ajustadas.append(parte.capitalize())
    return " ".join(ajustadas)


def _dados_campus(valor: object) -> tuple[str, str]:
    chave = espacos_normalizados(valor)
    if chave in _CAMPUS_DADOS:
        return _CAMPUS_DADOS[chave]
    campus = normalizar_campus(valor, valor)
    return campus, campus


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
    return sorted(
        itens, key=lambda item: max(len(valor) for valor in item["cursos"]), reverse=True
    )


def _indice_historico(vocabulario: list[dict] | None) -> list[dict]:
    itens: list[dict] = []
    for registro in vocabulario or []:
        cursos = {
            _chave_curso(registro.get("curso")),
            _chave_curso(registro.get("curso_original")),
        } - {""}
        campi = {
            espacos_normalizados(registro.get("campus")),
            espacos_normalizados(registro.get("campus_original")),
        } - {""}
        if cursos:
            itens.append({"cursos": cursos, "campi": campi, "registro": registro})
    return itens


def _catalogo_cursos(itens: list[dict]) -> dict[str, dict]:
    catalogo: dict[str, dict] = {}
    for item in itens:
        for valor in item["cursos"]:
            chave = _ALIASES.get(valor, valor)
            catalogo.setdefault(chave, item["registro"])
    return catalogo


def _curso_canonico(curso_texto: object, catalogo: dict[str, dict]) -> dict:
    chave = _chave_curso(curso_texto)
    chave = _ALIASES.get(chave, chave)
    if chave in catalogo:
        return catalogo[chave]
    nome = _titulo_local(_curso_sem_marcadores(curso_texto)) or "Não informado"
    return {
        "ies": "UFC",
        "ies_original": "UNIVERSIDADE FEDERAL DO CEARÁ",
        "curso": nome,
        "curso_original": str(curso_texto or "").strip() or nome,
        "formacao": "Não informado",
        "formacao_original": "",
        "campus": "Fortaleza",
        "campus_original": "Fortaleza",
        "municipio_campus": "Fortaleza",
    }


def _formacao_para(
    curso_texto: object,
    campus: str,
    turno_oficial: str,
    formacao_pdf: str,
    itens: list[dict],
    estado: dict,
    edicao: Edicao,
    modalidade: str,
) -> tuple[str, str]:
    if formacao_pdf:
        return normalizar_formacao(formacao_pdf), formacao_pdf

    chave_curso = _ALIASES.get(_chave_curso(curso_texto), _chave_curso(curso_texto))
    campus_chave = espacos_normalizados(campus)
    encontrados: Counter[tuple[str, str]] = Counter()
    sem_campus: Counter[tuple[str, str]] = Counter()
    for item in itens:
        if chave_curso not in item["cursos"]:
            continue
        registro = item["registro"]
        oficial = registro.get("turno_oficial") or registro.get("turno")
        if turno_oficial and oficial and oficial != turno_oficial:
            continue
        valor = (registro["formacao"], registro.get("formacao_original", ""))
        sem_campus[valor] += 1
        if campus_chave and campus_chave in item["campi"]:
            encontrados[valor] += 1
    if not encontrados:
        encontrados = sem_campus

    if not encontrados:
        return "Não informado", ""
    ordenados = sorted(encontrados.items(), key=lambda par: (-par[1], par[0][0]))
    if len(ordenados) == 1:
        return ordenados[0][0]
    chave_estado = (
        edicao.ano,
        edicao.semestre,
        chave_curso,
        campus_chave,
        modalidade,
    )
    indice = estado.get(chave_estado, 0)
    estado[chave_estado] = indice + 1
    return ordenados[indice % len(ordenados)][0]


def _turno_para(
    curso_texto: object,
    campus: str,
    formacao: str,
    turno_pdf: str,
    itens: list[dict],
    preservar_vespertino: bool,
) -> tuple[str, str]:
    if turno_pdf:
        oficial = detectar_turno_oficial(turno_pdf) or _titulo_local(turno_pdf)
        normalizado = normalizar_turno(turno_pdf, preservar_vespertino)
        if normalizado is not None:
            return normalizado, oficial

    chave_curso = _ALIASES.get(_chave_curso(curso_texto), _chave_curso(curso_texto))
    campus_chave = espacos_normalizados(campus)
    encontrados: Counter[str] = Counter()
    sem_campus: Counter[str] = Counter()
    for item in itens:
        if chave_curso not in item["cursos"]:
            continue
        registro = item["registro"]
        if formacao and formacao != "Não informado" and registro.get("formacao") != formacao:
            continue
        oficial = registro.get("turno_oficial") or registro.get("turno")
        if not oficial:
            continue
        sem_campus[oficial] += 1
        if campus_chave and campus_chave in item["campi"]:
            encontrados[oficial] += 1
    if not encontrados:
        encontrados = sem_campus
    oficial = "Integral" if "Integral" in encontrados else (encontrados.most_common(1)[0][0] if encontrados else "Integral")
    normalizado = normalizar_turno(oficial, preservar_vespertino) or "Integral"
    return normalizado, oficial


def _eh_cabecalho(linha: str) -> bool:
    return bool(_CABECALHO_RE.search(linha)) or linha.strip() == ""


def _continuacao(linha: str, padrao_dados: re.Pattern[str]) -> bool:
    texto = linha.strip()
    if not texto or _eh_cabecalho(texto) or padrao_dados.match(texto):
        return False
    if _CAMPUS_INICIO_RE.match(texto):
        return False
    return bool(re.search(r"[A-Za-zÀ-ÿ]", texto))


def _proxima_continuacao(
    linhas: list[str], indice: int, padrao_dados: re.Pattern[str]
) -> str | None:
    if indice + 1 >= len(linhas):
        return None
    candidata = linhas[indice + 1].strip()
    if _continuacao(candidata, padrao_dados):
        return candidata
    return None


def _parse_sem_cota(
    texto_pagina: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    itens: list[dict],
    catalogo: dict[str, dict],
    estado: dict,
) -> list[dict]:
    linhas = texto_pagina.splitlines()
    registros: list[dict] = []
    buffer: list[str] = []
    indice = 0
    while indice < len(linhas):
        linha = linhas[indice].strip()
        if _eh_cabecalho(linha):
            indice += 1
            continue
        encontrado = _DADOS_SEM_COTA_RE.match(linha)
        if encontrado is None:
            if _continuacao(linha, _DADOS_SEM_COTA_RE):
                buffer.append(linha)
            indice += 1
            continue

        curso_texto = " ".join(buffer + [encontrado.group("curso") or ""]).strip()
        buffer = []
        continuar = _proxima_continuacao(linhas, indice, _DADOS_SEM_COTA_RE)
        if not encontrado.group("curso") and continuar:
            curso_texto = f"{curso_texto} {continuar}".strip()
            indice += 1
        if not curso_texto:
            indice += 1
            continue

        formacao_pdf = ""
        correspondencia_formacao = _FORMACAO_PDF_RE.search(curso_texto)
        if correspondencia_formacao:
            formacao_pdf = correspondencia_formacao.group(0)
        turno_pdf = ""
        correspondencia_turno = _TURNO_RE.search(curso_texto)
        if correspondencia_turno:
            turno_pdf = correspondencia_turno.group(0)

        campus, municipio = _dados_campus(encontrado.group("campus"))
        modalidade = normalizar_modalidade("AC", incluir_legacy)
        if modalidade is None:
            indice += 1
            continue
        turno, turno_oficial = _turno_para(
            curso_texto, campus, "", turno_pdf, itens, preservar_vespertino
        )
        formacao, formacao_original = _formacao_para(
            curso_texto,
            campus,
            turno_oficial,
            formacao_pdf,
            itens,
            estado,
            edicao,
            modalidade[0],
        )
        if not turno_pdf:
            turno, turno_oficial = _turno_para(
                curso_texto, campus, formacao, "", itens, preservar_vespertino
            )
        base = _curso_canonico(curso_texto, catalogo)
        registros.append(
            novo_registro(
                edicao=edicao,
                ies=base.get("ies", "UFC"),
                ies_original=base.get("ies_original", "UFC"),
                curso=base["curso"],
                curso_original=curso_texto,
                formacao=formacao,
                formacao_original=formacao_original,
                campus=campus,
                campus_original=encontrado.group("campus"),
                municipio_campus=municipio,
                turno=turno,
                turno_oficial=turno_oficial,
                turno_chave=turno_oficial,
                modalidade=modalidade,
                nota_chamada_regular=parse_nota(encontrado.group("n1")),
                nota_demais_chamadas=parse_nota(encontrado.group("n2")),
                fonte_tipo="pdf",
                data_coleta=data_coleta,
                observacao="Sem cotas discriminadas; notas da 1ª chamada e final.",
            )
        )
        indice += 1
    return registros


def _parse_2012_2(
    texto_pagina: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    itens: list[dict],
    catalogo: dict[str, dict],
    estado: dict,
) -> list[dict]:
    linhas = texto_pagina.splitlines()
    registros: list[dict] = []
    buffer: list[str] = []
    indice = 0
    while indice < len(linhas):
        linha = linhas[indice].strip()
        if _eh_cabecalho(linha):
            indice += 1
            continue
        encontrado = _DADOS_2012_2_RE.match(linha)
        if encontrado is None:
            if _continuacao(linha, _DADOS_2012_2_RE):
                buffer.append(linha)
            indice += 1
            continue

        curso_texto = " ".join(buffer + [encontrado.group("curso") or ""]).strip()
        buffer = []
        continuar = _proxima_continuacao(linhas, indice, _DADOS_2012_2_RE)
        if not encontrado.group("curso") and continuar:
            curso_texto = f"{curso_texto} {continuar}".strip()
            indice += 1
        if not curso_texto:
            indice += 1
            continue

        turno_pdf = "Diurno" if encontrado.group("turno").upper() == "D" else "Noturno"
        formacao_pdf = encontrado.group("formacao")
        campus, municipio = _dados_campus(encontrado.group("campus"))
        modalidade = normalizar_modalidade("AC", incluir_legacy)
        if modalidade is None:
            indice += 1
            continue
        formacao, formacao_original = _formacao_para(
            curso_texto,
            campus,
            turno_pdf,
            formacao_pdf,
            itens,
            estado,
            edicao,
            modalidade[0],
        )
        turno, turno_oficial = _turno_para(
            curso_texto, campus, formacao, turno_pdf, itens, preservar_vespertino
        )
        base = _curso_canonico(curso_texto, catalogo)
        registros.append(
            novo_registro(
                edicao=edicao,
                ies=base.get("ies", "UFC"),
                ies_original=base.get("ies_original", "UFC"),
                curso=base["curso"],
                curso_original=curso_texto,
                formacao=formacao,
                formacao_original=formacao_original,
                campus=campus,
                campus_original=encontrado.group("campus"),
                municipio_campus=municipio,
                turno=turno,
                turno_oficial=turno_oficial,
                turno_chave=turno_oficial,
                modalidade=modalidade,
                nota_chamada_regular=parse_nota(encontrado.group("n1")),
                nota_demais_chamadas=parse_nota(encontrado.group("n2")),
                fonte_tipo="pdf",
                data_coleta=data_coleta,
                observacao="Sem cotas discriminadas; notas da 1ª chamada e final.",
            )
        )
        indice += 1
    return registros


def _parse_2013(
    texto_pagina: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    itens: list[dict],
    catalogo: dict[str, dict],
    estado: dict,
) -> list[dict]:
    registros: list[dict] = []
    for linha in texto_pagina.splitlines():
        encontrado = _DADOS_2013_RE.match(linha.strip())
        if encontrado is None:
            continue
        curso_texto = encontrado.group("curso").strip()
        campus, municipio = _dados_campus(encontrado.group("campus"))
        modalidade = normalizar_modalidade(encontrado.group("modalidade"), incluir_legacy)
        if modalidade is None:
            continue
        formacao_pdf = ""
        correspondencia = _FORMACAO_PDF_RE.search(curso_texto)
        if correspondencia:
            formacao_pdf = correspondencia.group(0)
        formacao, formacao_original = _formacao_para(
            curso_texto,
            campus,
            encontrado.group("turno"),
            formacao_pdf,
            itens,
            estado,
            edicao,
            modalidade[0],
        )
        turno, turno_oficial = _turno_para(
            curso_texto,
            campus,
            formacao,
            encontrado.group("turno"),
            itens,
            preservar_vespertino,
        )
        base = _curso_canonico(curso_texto, catalogo)
        registros.append(
            novo_registro(
                edicao=edicao,
                ies=base.get("ies", "UFC"),
                ies_original=base.get("ies_original", "UFC"),
                curso=base["curso"],
                curso_original=curso_texto,
                formacao=formacao,
                formacao_original=formacao_original,
                campus=campus,
                campus_original=encontrado.group("campus"),
                municipio_campus=municipio,
                turno=turno,
                turno_oficial=turno_oficial,
                turno_chave=turno_oficial,
                modalidade=modalidade,
                nota_chamada_regular=parse_nota(encontrado.group("nota")),
                nota_demais_chamadas=None,
                fonte_tipo="pdf",
                data_coleta=data_coleta,
                observacao="Nota final por classe; sem nota da 1ª chamada discriminada.",
            )
        )
    return registros


def _parse_colunas(
    texto_pagina: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    itens: list[dict],
    catalogo: dict[str, dict],
    estado: dict,
) -> list[dict]:
    modalidades = []
    for codigo in ("AC", "L1", "L2", "L3", "L4"):
        normalizada = normalizar_modalidade(codigo, incluir_legacy)
        if normalizada is not None:
            modalidades.append(normalizada)
    if len(modalidades) != 5:
        logger.warning("%s: não foi possível mapear as colunas antigas", edicao.edicao_sisu)
        return []

    registros: list[dict] = []
    for linha in texto_pagina.splitlines():
        encontrado = _COLUNAS_RE.match(linha.strip())
        if encontrado is None:
            continue
        curso_texto = encontrado.group("curso").strip()
        notas = [parse_nota(valor) for valor in encontrado.group("notas").split()]
        campus, municipio = _dados_campus(encontrado.group("campus"))
        formacao, formacao_original = _formacao_para(
            curso_texto,
            campus,
            encontrado.group("turno"),
            encontrado.group("formacao"),
            itens,
            estado,
            edicao,
            "AC",
        )
        turno, turno_oficial = _turno_para(
            curso_texto,
            campus,
            formacao,
            encontrado.group("turno"),
            itens,
            preservar_vespertino,
        )
        base = _curso_canonico(curso_texto, catalogo)
        for modalidade, nota in zip(modalidades, notas):
            if nota is None:
                continue
            registros.append(
                novo_registro(
                    edicao=edicao,
                    ies=base.get("ies", "UFC"),
                    ies_original=base.get("ies_original", "UFC"),
                    curso=base["curso"],
                    curso_original=curso_texto,
                    formacao=formacao,
                    formacao_original=formacao_original,
                    campus=campus,
                    campus_original=encontrado.group("campus"),
                    municipio_campus=municipio,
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


def _parse_moderno(
    texto_pagina: str,
    edicao: Edicao,
    incluir_legacy: bool,
    preservar_vespertino: bool,
    data_coleta: str,
    itens: list[dict],
    catalogo: dict[str, dict],
    estado: dict,
) -> list[dict]:
    registros: list[dict] = []
    for linha in texto_pagina.splitlines():
        encontrado = _MODERNO_RE.match(linha.strip())
        if encontrado is None:
            continue
        brutos = [parse_nota(valor) for valor in encontrado.group("notas").split()]
        notas = [nota for nota in brutos if nota is not None]
        if not notas:
            continue
        curso_texto = encontrado.group("curso").strip()
        campus, municipio = _dados_campus(encontrado.group("campus"))
        modalidade = normalizar_modalidade(encontrado.group("modalidade"), incluir_legacy)
        if modalidade is None:
            continue
        formacao, formacao_original = _formacao_para(
            curso_texto,
            campus,
            encontrado.group("turno"),
            encontrado.group("formacao"),
            itens,
            estado,
            edicao,
            modalidade[0],
        )
        turno, turno_oficial = _turno_para(
            curso_texto,
            campus,
            formacao,
            encontrado.group("turno"),
            itens,
            preservar_vespertino,
        )
        base = _curso_canonico(curso_texto, catalogo)
        registros.append(
            novo_registro(
                edicao=edicao,
                ies=base.get("ies", "UFC"),
                ies_original=base.get("ies_original", "UFC"),
                curso=base["curso"],
                curso_original=curso_texto,
                formacao=formacao,
                formacao_original=formacao_original,
                campus=campus,
                campus_original=encontrado.group("campus"),
                municipio_campus=municipio,
                turno=turno,
                turno_oficial=turno_oficial,
                turno_chave=turno_oficial,
                modalidade=modalidade,
                nota_chamada_regular=notas[0],
                nota_demais_chamadas=notas[1] if len(notas) > 1 else None,
                fonte_tipo="pdf",
                data_coleta=data_coleta,
                observacao="Notas da 1ª chamada e final extraídas do PDF oficial.",
            )
        )
    return registros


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
    turno_encontrado = _TURNO_GENERICO_RE.search(prefixo)
    if turno_encontrado is None:
        return None
    antes = prefixo[: turno_encontrado.start()].strip()
    depois = prefixo[turno_encontrado.end() :].strip()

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

    curso_item = None
    for item in itens:
        for curso in sorted(item["cursos"], key=len, reverse=True):
            if antes.endswith(curso):
                curso_item = (item, curso)
                break
        if curso_item:
            break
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
    turno = normalizar_turno(turno_encontrado.group(0), preservar_vespertino)
    turno_oficial = detectar_turno_oficial(turno_encontrado.group(0))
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
        observacao="Curso, formação e campus conferidos com a fonte oficial da edição.",
    )


def parse_linha(
    linha: str,
    edicao: Edicao,
    incluir_legacy: bool = True,
    preservar_vespertino: bool = False,
    data_coleta: str = "",
    vocabulario: list[dict] | None = None,
) -> dict | None:
    itens = _indice_historico(vocabulario)
    catalogo = _catalogo_cursos(itens)
    estado: dict = {}
    for parser in (_parse_2013, _parse_moderno, _parse_colunas):
        registros = parser(
            linha,
            edicao,
            incluir_legacy,
            preservar_vespertino,
            data_coleta,
            itens,
            catalogo,
            estado,
        )
        if registros:
            return registros[0]
    return None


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

    itens_genericos = _indice_vocabulario(vocabulario)
    itens = _indice_historico(vocabulario)
    catalogo = _catalogo_cursos(itens)
    estado: dict = {}
    registros: list[dict] = []
    with pdfplumber.open(caminho) as pdf:
        for pagina in pdf.pages:
            texto = pagina.extract_text() or ""
            if edicao.ano == 2011 or (edicao.ano == 2012 and edicao.semestre == "1"):
                registros.extend(
                    _parse_sem_cota(
                        texto,
                        edicao,
                        incluir_legacy,
                        preservar_vespertino,
                        data_coleta,
                        itens,
                        catalogo,
                        estado,
                    )
                )
            elif edicao.ano == 2012:
                registros.extend(
                    _parse_2012_2(
                        texto,
                        edicao,
                        incluir_legacy,
                        preservar_vespertino,
                        data_coleta,
                        itens,
                        catalogo,
                        estado,
                    )
                )
            elif edicao.ano == 2013:
                registros.extend(
                    _parse_2013(
                        texto,
                        edicao,
                        incluir_legacy,
                        preservar_vespertino,
                        data_coleta,
                        itens,
                        catalogo,
                        estado,
                    )
                )
            elif edicao.ano in {2014, 2015}:
                registros.extend(
                    _parse_colunas(
                        texto,
                        edicao,
                        incluir_legacy,
                        preservar_vespertino,
                        data_coleta,
                        itens,
                        catalogo,
                        estado,
                    )
                )
            elif edicao.ano <= 2020:
                registros.extend(
                    _parse_moderno(
                        texto,
                        edicao,
                        incluir_legacy,
                        preservar_vespertino,
                        data_coleta,
                        itens,
                        catalogo,
                        estado,
                    )
                )
            else:
                for linha in texto.splitlines():
                    registro = parse_linha_generica(
                        linha,
                        edicao,
                        incluir_legacy,
                        preservar_vespertino,
                        data_coleta,
                        itens_genericos,
                    )
                    if registro:
                        registros.append(registro)

    logger.info("%s: %d registro(s) no PDF", edicao.edicao_sisu, len(registros))
    return registros

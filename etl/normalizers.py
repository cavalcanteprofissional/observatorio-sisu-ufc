"""Normalização de valores presentes nos PDFs e planilhas oficiais."""

from __future__ import annotations

import re
import unicodedata

TURNOS_PERMITIDOS = {"Integral", "Noturno", "Vespertino e Noturno"}
CURSO_NORMALIZADO = "Ciências Sociais - Licenciatura"
CAMPUS_NORMALIZADO = "Fortaleza"

_MODALIDADES_MODERNAS = {"LB_EP", "LI_EP", "LB_PPI", "LI_PPI", "LB_PCD", "LI_PCD", "LB_Q", "LI_Q", "AC"}
_MAPA_LEGACY = {"L1": "LB_EP"}
_NUMERO_RE = re.compile(r"\d{1,3}(?:[.,]\d{1,2})")


def sem_acentos(valor: object) -> str:
    texto = "" if valor is None else str(valor)
    return unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")


def espacos_normalizados(valor: object) -> str:
    return " ".join(sem_acentos(valor).upper().split())


def normalizar_modalidade(valor: object, incluir_legacy: bool = False) -> tuple[str, bool] | None:
    """Retorna `(modalidade canonica, eh_legacy)` se o valor for LB_EP (ou L1)."""
    codigo = espacos_normalizados(valor).replace(" ", "")
    if codigo in _MODALIDADES_MODERNAS:
        return (codigo, False) if codigo == "LB_EP" else None
    if incluir_legacy and codigo in _MAPA_LEGACY:
        return _MAPA_LEGACY[codigo], True
    return None


def modalidade_por_descricao(valor: object, incluir_legacy: bool = False) -> tuple[str, bool, str] | None:
    """Infere o código L1 nas planilhas antigas, que trazem só a descrição da cota."""
    if not incluir_legacy:
        return None
    texto = espacos_normalizados(valor)
    excluidos = ("PPI", "PRETO", "PARDO", "INDIGENA", "DEFICIENCIA", "QUILOMBOLA")
    if "RENDA FAMILIAR" not in texto or "ESCOLA" not in texto:
        return None
    if any(excluido in texto for excluido in excluidos):
        return None
    return "LB_EP", True, "L1"


def normalizar_turno(valor: object, mapear_vespertino: bool = False) -> str | None:
    texto = espacos_normalizados(valor)
    if "VESPERTINO E NOTURNO" in texto or "VESPERTINO/NOTURNO" in texto:
        return "Noturno" if mapear_vespertino else "Vespertino e Noturno"
    if "INTEGRAL" in texto:
        return "Integral"
    if "NOTURNO" in texto:
        return "Noturno"
    return None


def parse_nota(valor: object) -> float | None:
    """Converte a nota da Chamada Regular; retorna None para ausência/vazio."""
    if valor is None:
        return None
    if isinstance(valor, (int, float)):
        nota = float(valor)
    else:
        texto = str(valor).strip()
        if not texto or "NAO SE APLICA" in espacos_normalizados(texto) or texto.startswith("-"):
            return None
        encontrado = _NUMERO_RE.search(texto.replace("\xa0", " "))
        if not encontrado:
            return None
        nota = float(encontrado.group(0).replace(",", "."))
    if nota <= 0 or nota > 1000:
        return None
    return round(nota, 2)


def e_curso_alvo(curso: object, formacao: object) -> bool:
    return (
        "CIENCIAS SOCIAIS" in espacos_normalizados(curso)
        and "LICENCIATURA" in espacos_normalizados(formacao)
    )


def e_campus_fortaleza(campus: object, municipio: object = "") -> bool:
    return "FORTALEZA" in espacos_normalizados(campus) or "FORTALEZA" in espacos_normalizados(municipio)

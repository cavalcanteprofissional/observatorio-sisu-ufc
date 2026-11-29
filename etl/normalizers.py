"""Normalização de valores presentes nos PDFs e planilhas oficiais."""

from __future__ import annotations

import re
import unicodedata

FORMACAO_ABI = "Área Básica de Ingresso"
FORMACOES_CANONICAS = (
    "Licenciatura",
    "Bacharelado",
    "Tecnólogo",
    FORMACAO_ABI,
    "Não informado",
)
_PALAVRAS_PEQUENAS = {"da", "de", "do", "das", "dos", "e"}
_SIGLAS_PRESERVADAS = {"UFC"}
_ABI_PREFIXO_RE = re.compile(r"^\s*ABI\s*[-–—]\s*", flags=re.IGNORECASE)
_CAMPUS_CANONICOS = (
    ("ITAPAJ", "Itapajé"),
    ("CRATEUS", "Crateús"),
    ("QUIXADA", "Quixadá"),
    ("SOBRAL", "Sobral"),
    ("RUSSAS", "Russas"),
    ("CARIRI", "Cariri"),
    ("FORTALEZA", "Fortaleza"),
)
_FORMACAO_FINAL_RE = re.compile(
    r"\s*[-–—(\[]?\s*(Licenciatura|Bacharelado|Tecn[óo]logo)\s*[)\]]?\s*$",
    flags=re.IGNORECASE,
)

MODALIDADES_MODERNAS = {
    "AC",
    "LB_EP",
    "LI_EP",
    "LB_PPI",
    "LI_PPI",
    "LB_PCD",
    "LI_PCD",
    "LB_Q",
    "LI_Q",
    "LB_PCD_PPI",
}
LEGACY_PARA_MODERNA = {
    "L1": "LB_EP",
    "L2": "LB_PPI",
    "L3": "LI_EP",
    "L4": "LI_PPI",
    "L5": "LI_EP",
    "L6": "LI_PPI",
}
LEGACY_PRESERVADOS = {"L9", "L10", "L13", "L14"}
MODALIDADES_VALIDAS = (
    MODALIDADES_MODERNAS | set(LEGACY_PARA_MODERNA) | LEGACY_PRESERVADOS
)
_NUMERO_RE = re.compile(r"\d{1,3}(?:[.,]\d{1,2})")
_CODIGO_L_RE = re.compile(r"^L0*(\d+)$")


def sem_acentos(valor: object) -> str:
    texto = "" if valor is None else str(valor)
    return unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")


def espacos_normalizados(valor: object) -> str:
    return " ".join(sem_acentos(valor).upper().split())


def _titulo(valor: object) -> str:
    partes = str(valor or "").strip().split()
    if not partes:
        return ""
    ajustadas = []
    for posicao, parte in enumerate(partes):
        if posicao and parte.lower() in _PALAVRAS_PEQUENAS:
            ajustadas.append(parte.lower())
        elif parte.isupper() and parte in _SIGLAS_PRESERVADAS:
            ajustadas.append(parte)
        else:
            ajustadas.append(parte.capitalize())
    return " ".join(ajustadas)


def normalizar_ies(valor: object) -> str:
    texto = espacos_normalizados(valor)
    if "UFC" in texto.split() or "FEDERAL DO CEARA" in texto:
        return "UFC"
    return _titulo(valor) or "Não informado"


def normalizar_formacao(valor: object) -> str:
    texto = espacos_normalizados(valor)
    if "LICENCIATURA" in texto:
        return "Licenciatura"
    if "BACHARELADO" in texto:
        return "Bacharelado"
    if "TECNOL" in texto:
        return "Tecnólogo"
    if "AREA BASICA DE INGRESSO" in texto or re.search(r"\bABI\b", texto):
        return FORMACAO_ABI
    return "Não informado"


def separar_curso_formacao(
    curso: object, formacao: object = ""
) -> tuple[str, str, str, str]:
    texto = str(curso or "").strip()
    encontrada = ""
    correspondencia = _FORMACAO_FINAL_RE.search(texto)
    if correspondencia:
        encontrada = correspondencia.group(1)
        texto = texto[: correspondencia.start()].strip(" -–—([")
    formacao_fonte = str(formacao or "").strip()
    formacao_canonical = normalizar_formacao(formacao_fonte)
    if formacao_canonical == "Não informado":
        formacao_canonical = normalizar_formacao(encontrada)
    curso_canonical = _ABI_PREFIXO_RE.sub("", texto)
    return (
        _titulo(curso_canonical) or "Não informado",
        texto,
        formacao_canonical,
        formacao_fonte or encontrada,
    )


def normalizar_campus(valor: object, municipio: object = "") -> str:
    texto = espacos_normalizados(valor)
    if not texto:
        texto = espacos_normalizados(municipio)
    for sinal, nome in _CAMPUS_CANONICOS:
        if sinal in texto:
            return nome
    return _titulo(valor or municipio) or "Não informado"


def normalizar_modalidade(
    valor: object, incluir_legacy: bool = True
) -> tuple[str, bool, str] | None:
    codigo = espacos_normalizados(valor).replace(" ", "").replace("-", "_")
    if codigo in MODALIDADES_MODERNAS:
        return (codigo, False, codigo)
    base = codigo
    encontrado = _CODIGO_L_RE.match(codigo)
    if encontrado:
        base = f"L{int(encontrado.group(1))}"
    if incluir_legacy and base in LEGACY_PARA_MODERNA:
        return (LEGACY_PARA_MODERNA[base], True, codigo)
    if incluir_legacy and base in LEGACY_PRESERVADOS:
        return (base, True, codigo)
    return None


def modalidade_por_descricao(
    valor: object, incluir_legacy: bool = True
) -> tuple[str, bool, str] | None:
    texto = espacos_normalizados(valor)
    if not texto:
        return None
    if "AMPLA CONCORRENCIA" in texto:
        return ("AC", False, "AC")

    ppi = any(palavra in texto for palavra in ("PPI", "PRETO", "PARDO", "INDIGENA"))
    renda = "RENDA FAMILIAR" in texto
    escola_publica = "ESCOLA" in texto or "ENSINO MEDIO" in texto
    deficiencia = "DEFICIENCIA" in texto
    quilombola = "QUILOMBOLA" in texto or "REMANESCENTE" in texto

    if quilombola:
        return (("LB_Q", False, "LB_Q") if renda else ("LI_Q", False, "LI_Q"))
    if deficiencia and ppi and renda:
        return ("L10", True, "L10")
    if deficiencia and ppi:
        return ("L14", True, "L14")
    if deficiencia and renda:
        return ("LB_PCD", False, "LB_PCD")
    if deficiencia:
        return ("LI_PCD", False, "LI_PCD")
    if renda and escola_publica:
        return (("LB_PPI", True, "L2") if ppi else ("LB_EP", True, "L1"))
    if "INDEPENDENTEMENTE DA RENDA" in texto and escola_publica:
        return (("LI_PPI", True, "L6") if ppi else ("LI_EP", True, "L5"))
    return None


def detectar_turno_oficial(valor: object) -> str | None:
    texto = espacos_normalizados(valor)
    if "VESPERTINO E NOTURNO" in texto or "VESPERTINO/NOTURNO" in texto:
        return "Vespertino e Noturno"
    if "MATUTINO E VESPERTINO" in texto:
        return "Matutino e Vespertino"
    if "TURNO INDEFINIDO" in texto:
        return "Turno Indefinido"
    if "INTEGRAL" in texto:
        return "Integral"
    if "DIURNO" in texto:
        return "Diurno"
    if "NOTURNO" in texto:
        return "Noturno"
    if re.search(r"\bVESPERTINO\b", texto):
        return "Vespertino"
    return None


def normalizar_turno(valor: object, preservar_vespertino: bool = False) -> str | None:
    oficial = detectar_turno_oficial(valor)
    if oficial is None:
        return None
    if oficial in {
        "Vespertino e Noturno",
        "Matutino e Vespertino",
        "Vespertino",
        "Diurno",
        "Turno Indefinido",
    }:
        return oficial if preservar_vespertino else "Integral"
    return oficial


def parse_nota(valor: object) -> float | None:
    if valor is None:
        return None
    if isinstance(valor, (int, float)):
        nota = float(valor)
    else:
        texto = str(valor).strip()
        if (
            not texto
            or "NAO SE APLICA" in espacos_normalizados(texto)
            or re.fullmatch(r"N\s*/\s*A", texto, flags=re.IGNORECASE)
            or texto.startswith("-")
        ):
            return None
        encontrado = _NUMERO_RE.search(texto.replace("\xa0", " "))
        if not encontrado:
            return None
        nota = float(encontrado.group(0).replace(",", "."))
    if nota <= 0 or nota > 1000:
        return None
    return round(nota, 2)

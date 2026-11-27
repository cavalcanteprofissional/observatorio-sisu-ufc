"""Catálogo das edições SISU-UFC no escopo do projeto."""

import re
from dataclasses import dataclass

UFC_NOTAS_DE_CORTE_PAGE = "https://sisu.ufc.br/pt/notas-de-corte-2/"
MEC_SISU_DOCUMENTS_PAGE = "https://www.gov.br/mec/pt-br/sisu/documentos"

_PDF_BASE = "https://sisu.ufc.br/wp-content/uploads"
_XLSX_BASE = "https://www.gov.br/mec/pt-br/sisu/relatorios"


def semestre_da_edicao(edicao_sisu: str) -> str:
    texto = edicao_sisu.upper()
    if re.search(r"(?:^|[^\d])2º/", texto) or re.search(r"/2\b", texto) or "SEGUNDO" in texto:
        return "2"
    return "1"


@dataclass(frozen=True)
class Edicao:
    ano: int
    edicao_sisu: str
    pdf_url: str
    xlsx_url: str
    pdf_observacao: str = ""
    usar_pdf: bool = True
    semestre: str = ""

    def __post_init__(self) -> None:
        if not self.semestre:
            object.__setattr__(self, "semestre", semestre_da_edicao(self.edicao_sisu))


EDICOES: tuple[Edicao, ...] = (
    Edicao(
        2021,
        "SISU 1º/2021",
        f"{_PDF_BASE}/2022/01/sisu-1-2021-notas-de-corte.pdf",
        f"{_XLSX_BASE}/portal-sisu-sisu-2021-1-inscricoes-e-nota-de-corte.xlsx",
    ),
    Edicao(
        2021,
        "SISU 2º/2021",
        f"{_PDF_BASE}/2022/01/sisu-2-2021-notas-de-corte.pdf",
        f"{_XLSX_BASE}/portal-sisu-sisu-2021-2-inscricoes-e-notas-de-corte.xlsx",
        "PDF contém apenas o campus de Itapajé.",
        False,
    ),
    Edicao(
        2022,
        "SISU 2022/1",
        f"{_PDF_BASE}/2022/12/sisu-2022-notas-de-corte.pdf",
        f"{_XLSX_BASE}/portal-sisu-inscricoes-e-notas-de-corte-sisu-2022-1.xlsx",
    ),
    Edicao(
        2022,
        "SISU 2022/2",
        f"{_PDF_BASE}/2022/12/sisu-2022-notas-de-corte.pdf",
        f"{_XLSX_BASE}/portal-sisu-sisu-2022-2-inscricoes-e-notas-de-corte.xlsx",
        "A UFC publicou um único PDF para 2022.",
        False,
    ),
    Edicao(
        2023,
        "SISU 2023/1",
        f"{_PDF_BASE}/2024/01/sisu-2023-notas-de-corte.pdf",
        f"{_XLSX_BASE}/portal-sisu-sisu-2023-1-inscricoes-e-notas-de-corte.xlsx",
    ),
    Edicao(
        2023,
        "SISU 2023/2",
        f"{_PDF_BASE}/2024/01/sisu-2023-notas-de-corte.pdf",
        f"{_XLSX_BASE}/portal-sisu-2023-2-inscricoes-e-notas-de-corte.xlsx",
        "A UFC publicou um único PDF para 2023.",
        False,
    ),
    Edicao(
        2024,
        "SISU 2024",
        f"{_PDF_BASE}/2025/01/notas-de-corte-sisu-2024-ufc-atualizado.pdf",
        f"{_XLSX_BASE}/portal-sisu-sisu-2024-inscricoes-e-notas-de-corte.xlsx",
    ),
    Edicao(
        2025,
        "SISU 2025",
        f"{_PDF_BASE}/2025/12/notas-de-corte-sisu-ufc-2025.pdf",
        f"{_XLSX_BASE}/portal-sisu-sisu-2025-inscricoes-e-notas-de-corte.xlsx",
    ),
)


def edicoes_no_periodo(
    anos: set[int] | None = None, extras: tuple[Edicao, ...] = ()
) -> tuple[Edicao, ...]:
    todas = EDICOES + extras
    if not anos:
        return todas
    return tuple(e for e in todas if e.ano in anos)

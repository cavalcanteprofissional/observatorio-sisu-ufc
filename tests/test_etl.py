"""Testes unitários das regras de normalização e validação."""

from etl.catalog import Edicao
from etl.normalizers import normalizar_modalidade, normalizar_turno, parse_nota
from etl.pdf_parser import parse_linha
from etl.validator import proteger, validar

EDICAO = Edicao(2025, "SISU 2025", "https://example.test/pdf.pdf", "https://example.test/x.xlsx")


def test_modalidade_lb_ep():
    assert normalizar_modalidade(" LB_EP ") == ("LB_EP", False)
    assert normalizar_modalidade("L1") is None
    assert normalizar_modalidade("L1", incluir_legacy=True) == ("LB_EP", True)
    assert normalizar_modalidade("AC") is None


def test_turnos():
    assert normalizar_turno("INTEGRAL") == "Integral"
    assert normalizar_turno("Noturno") == "Noturno"
    assert normalizar_turno("Vespertino e Noturno") == "Vespertino e Noturno"
    assert normalizar_turno("Vespertino e Noturno", True) == "Noturno"


def test_nota():
    assert parse_nota("671,62") == 671.62
    assert parse_nota(641.96) == 641.96
    assert parse_nota("Não se Aplica") is None
    assert parse_nota(0) is None


def test_parse_linha_pdf():
    linha = "116834 Fortaleza CH Ciências Sociais Licenciatura Integral LB_EP 666,84"
    registro = parse_linha(linha, EDICAO, False, False, "2026-11-27")
    assert registro is not None
    assert registro["nota_corte"] == 666.84
    assert registro["turno"] == "Integral"
    assert parse_linha(
        "116834 Fortaleza Ciências Sociais Bacharelado Integral LB_EP 600,00",
        EDICAO,
        False,
        False,
        "2026-11-27",
    ) is None


def test_validacao_e_protecao():
    registro = {
        "ano": 2025,
        "edicao_sisu": "SISU 2025",
        "curso": "Ciências Sociais - Licenciatura",
        "campus": "Fortaleza",
        "turno": "Integral",
        "modalidade": "LB_EP",
        "modalidade_original": "LB_EP",
        "equivalencia_legacy": False,
        "nota_corte": 666.84,
        "fonte_tipo": "xlsx",
        "fonte_pdf": "https://example.test/pdf.pdf",
        "fonte_xlsx": "https://example.test/x.xlsx",
        "data_coleta": "2026-11-27",
    }
    assert validar([registro]) == []
    assert proteger([registro], [])[0] is False
    assert proteger([registro], [registro])[0] is True

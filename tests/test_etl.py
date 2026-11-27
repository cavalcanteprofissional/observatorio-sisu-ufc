"""Testes unitários das regras de normalização e validação."""

from etl.catalog import Edicao, semestre_da_edicao
from etl.normalizers import (
    modalidade_por_descricao,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
)
from etl.pdf_parser import parse_linha
from etl.records import novo_registro
from etl.validator import proteger, validar

EDICAO = Edicao(2025, "SISU 2025", "https://example.test/pdf.pdf", "https://example.test/x.xlsx")


def test_modalidades():
    assert normalizar_modalidade(" LB_EP ") == ("LB_EP", False, "LB_EP")
    assert normalizar_modalidade("AC") == ("AC", False, "AC")
    assert normalizar_modalidade("L1", incluir_legacy=True) == ("LB_EP", True, "L1")
    assert normalizar_modalidade("L1", incluir_legacy=False) is None
    assert normalizar_modalidade("L10", incluir_legacy=True) == ("LB_PCD", True, "L10")


def test_modalidade_por_descricao():
    assert modalidade_por_descricao("Ampla concorrência") == ("AC", False, "AC")
    assert modalidade_por_descricao(
        "Candidatos com renda familiar bruta per capita igual ou inferior a 1,5 salário mínimo que tenham cursado integralmente o ensino médio em escolas públicas"
    ) == ("LB_EP", True, "L1")
    assert modalidade_por_descricao(
        "Candidatos autodeclarados pretos, pardos ou indígenas que, independentemente da renda, tenham cursado integralmente o ensino médio em escolas públicas"
    ) == ("LI_PPI", True, "L6")


def test_turnos():
    assert normalizar_turno("INTEGRAL") == "Integral"
    assert normalizar_turno("Noturno") == "Noturno"
    assert normalizar_turno("Vespertino e Noturno") == "Integral"
    assert normalizar_turno("Vespertino e Noturno", preservar_vespertino=True) == "Vespertino e Noturno"


def test_nota_e_semestre():
    assert parse_nota("671,62") == 671.62
    assert parse_nota(641.96) == 641.96
    assert parse_nota("Não se Aplica") is None
    assert parse_nota(0) is None
    assert semestre_da_edicao("SISU 1º/2021") == "1"
    assert semestre_da_edicao("SISU 2º/2021") == "2"
    assert semestre_da_edicao("SISU 2023/1") == "1"
    assert semestre_da_edicao("SISU 2022/2") == "2"
    assert semestre_da_edicao("SISU 2025") == "1"


def test_parse_linha_pdf_com_duas_notas():
    linha = "116834 Fortaleza CH Ciências Sociais Licenciatura Integral LB_EP 666,84 650,10"
    registro = parse_linha(linha, EDICAO, False, False, "2026-11-27")
    assert registro is not None
    assert registro["nota_corte_chamada_regular"] == 666.84
    assert registro["nota_corte_demais_chamadas"] == 650.10
    assert registro["nota_corte"] == 666.84
    assert registro["turno"] == "Integral"
    oficial = parse_linha(
        "116834 Fortaleza Centro de Humanidades Ciências Sociais Licenciatura Vespertino e Noturno L1 641,96 641,96",
        EDICAO,
        True,
        False,
        "2026-11-27",
    )
    assert oficial is not None
    assert oficial["turno"] == "Integral"
    assert oficial["turno_oficial"] == "Vespertino e Noturno"
    assert parse_linha(
        "116834 Fortaleza Ciências Sociais Bacharelado Integral LB_EP 600,00",
        EDICAO,
        False,
        False,
        "2026-11-27",
    ) is None


def test_validacao_e_protecao():
    registro = novo_registro(
        edicao=EDICAO,
        turno="Integral",
        turno_oficial="Integral",
        modalidade=("LB_EP", False, "LB_EP"),
        nota_chamada_regular=666.84,
        nota_demais_chamadas=None,
        fonte_tipo="xlsx",
        data_coleta="2026-11-27",
        fonte_xlsx="https://example.test/x.xlsx",
    )
    assert validar([registro]) == []
    assert proteger([registro], [])[0] is False
    assert proteger([registro], [registro])[0] is True

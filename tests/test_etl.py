"""Testes unitários das regras de normalização e validação."""

from etl.catalog import Edicao, semestre_da_edicao
from etl.normalizers import (
    FORMACAO_ABI,
    modalidade_por_descricao,
    normalizar_campus,
    normalizar_formacao,
    normalizar_ies,
    normalizar_modalidade,
    normalizar_turno,
    parse_nota,
    separar_curso_formacao,
)
from etl.pdf_parser import (
    _catalogo_cursos,
    _indice_historico,
    _indice_vocabulario,
    _parse_2012_2,
    _parse_2013,
    _parse_colunas,
    _parse_moderno,
    _parse_sem_cota,
    parse_linha,
    parse_linha_generica,
)
from etl.records import novo_registro
from etl.validator import proteger, validar

EDICAO = Edicao(2025, "SISU 2025", "https://example.test/pdf.pdf", "https://example.test/x.xlsx")


def _contexto_historico(vocabulario: list[dict] | None = None) -> tuple[list[dict], dict, dict]:
    itens = _indice_historico(vocabulario)
    return itens, _catalogo_cursos(itens), {}


def test_modalidades():
    assert normalizar_modalidade(" LB_EP ") == ("LB_EP", False, "LB_EP")
    assert normalizar_modalidade("AC") == ("AC", False, "AC")
    assert normalizar_modalidade("L1", incluir_legacy=True) == ("LB_EP", True, "L1")
    assert normalizar_modalidade("L1", incluir_legacy=False) is None
    assert normalizar_modalidade("L10", incluir_legacy=True) == ("L10", True, "L10")
    assert normalizar_modalidade("L01", incluir_legacy=True) == ("LB_EP", True, "L01")
    assert normalizar_modalidade("L09", incluir_legacy=True) == ("L9", True, "L09")
    assert normalizar_modalidade("L3", incluir_legacy=True) == ("LI_EP", True, "L3")
    assert normalizar_modalidade("L4", incluir_legacy=True) == ("LI_PPI", True, "L4")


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
    assert normalizar_turno("Vespertino") == "Integral"
    assert normalizar_turno("Turno Indefinido") == "Integral"


def test_curso_formacao_e_campus():
    assert separar_curso_formacao("Ciências Sociais - Licenciatura", "Licenciatura")[:3] == (
        "Ciências Sociais",
        "Ciências Sociais",
        "Licenciatura",
    )
    assert separar_curso_formacao("ENGENHARIA AMBIENTAL E SANITÁRIA", "Bacharelado")[:3] == (
        "Engenharia Ambiental e Sanitária",
        "ENGENHARIA AMBIENTAL E SANITÁRIA",
        "Bacharelado",
    )
    assert normalizar_campus("Campus UFC Sobral") == "Sobral"
    assert normalizar_campus("CAMPUS DA UFC EM SOBRAL", "Sobral") == "Sobral"
    assert normalizar_campus("", "Fortaleza") == "Fortaleza"


def test_normalizacao_de_cursos_e_formacao_abi():
    cursos = {
        "CIÊNCIA DE DADOS": "Ciência de Dados",
        "DANÇA": "Dança",
        "DESIGN - MODA": "Design - Moda",
        "ENGENHARIA CIVIL": "Engenharia Civil",
        "ENGENHARIA DE MINAS": "Engenharia de Minas",
        "ENGENHARIA DE PESCA": "Engenharia de Pesca",
        "REDES DE COMPUTADORES": "Redes de Computadores",
    }
    for original, esperado in cursos.items():
        assert separar_curso_formacao(original, "Bacharelado")[0] == esperado

    assert separar_curso_formacao(
        "ABI - EDUCAÇÃO FÍSICA", "Área Básica de Ingresso (ABI)"
    ) == (
        "Educação Física",
        "ABI - EDUCAÇÃO FÍSICA",
        FORMACAO_ABI,
        "Área Básica de Ingresso (ABI)",
    )
    assert (
        separar_curso_formacao("ABI - EDUCAÇÃO FÍSICA - Licenciatura", "Licenciatura")[2]
        == "Licenciatura"
    )
    assert normalizar_formacao("Área Básica de Ingresso (ABI)") == FORMACAO_ABI
    assert normalizar_ies("UFC") == "UFC"


def test_nota_e_semestre():
    assert parse_nota("671,62") == 671.62
    assert parse_nota(641.96) == 641.96
    assert parse_nota("Não se Aplica") is None
    assert parse_nota("N/A") is None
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
    bacharelado = parse_linha(
        "116834 Fortaleza Ciências Sociais Bacharelado Integral LB_EP 600,00",
        EDICAO,
        False,
        False,
        "2026-11-27",
    )
    assert bacharelado is not None
    assert bacharelado["formacao"] == "Bacharelado"
    assert bacharelado["nota_corte_chamada_regular"] == 600.0


def test_parse_linha_generica_com_vocabulario():
    vocabulario = [
        {
            "ies": "UFC",
            "ies_original": "UNIVERSIDADE FEDERAL DO CEARÁ",
            "curso": "Ciência da Computação",
            "curso_original": "CIÊNCIA DA COMPUTAÇÃO",
            "formacao": "Bacharelado",
            "formacao_original": "Bacharelado",
            "campus": "Crateús",
            "campus_original": "Campus da UFC em Crateús",
            "municipio_campus": "Crateús",
        }
    ]
    itens = _indice_vocabulario(vocabulario)
    registro = parse_linha_generica(
        "1272079Crateús Crateús Ciência da Computação Bacharelado Integral AC 682,42",
        EDICAO,
        False,
        False,
        "2026-11-27",
        itens,
    )
    assert registro is not None
    assert registro["curso"] == "Ciência da Computação"
    assert registro["formacao"] == "Bacharelado"
    assert registro["campus"] == "Crateús"
    assert registro["modalidade"] == "AC"
    assert registro["nota_corte_chamada_regular"] == 682.42

    historico = parse_linha_generica(
        "13982 Fortaleza Centro de Ciências (CC) Ciências Sociais Licenciatura Noturno L01 649,56 626,74",
        EDICAO,
        True,
        False,
        "2026-11-27",
        _indice_vocabulario(
            [
                {
                    "ies": "UFC",
                    "ies_original": "UFC",
                    "curso": "Ciências Sociais",
                    "curso_original": "CIÊNCIAS SOCIAIS",
                    "formacao": "Licenciatura",
                    "formacao_original": "Licenciatura",
                    "campus": "Fortaleza",
                    "campus_original": "Fortaleza",
                    "municipio_campus": "Fortaleza",
                }
            ]
        ),
    )
    assert historico is not None
    assert historico["modalidade"] == "LB_EP"
    assert historico["modalidade_original"] == "L01"
    assert historico["nota_corte_demais_chamadas"] == 626.74


def test_parse_pdf_anos_sem_cota():
    edicao = Edicao(2011, "SISU 2011", "https://example.test/2011.pdf", "")
    registros = _parse_sem_cota(
        "Fortaleza Ciências Sociais (Diurno-Licenciatura) 25 662.28 645.42",
        edicao,
        False,
        False,
        "2026-11-27",
        *_contexto_historico(),
    )
    assert len(registros) == 1
    assert registros[0]["turno"] == "Integral"
    assert registros[0]["turno_oficial"] == "Diurno"
    assert registros[0]["modalidade_original"] == "AC"
    assert registros[0]["nota_corte_chamada_regular"] == 662.28
    assert registros[0]["nota_corte_demais_chamadas"] == 645.42

    edicao_2012 = Edicao(2012, "SISU 2012/1", "https://example.test/2012.pdf", "")
    registros_2012 = _parse_sem_cota(
        "Ciências Sociais (Diurno-\nFortaleza 25 653,0 629,3\nLicenciatura)",
        edicao_2012,
        False,
        False,
        "2026-11-27",
        *_contexto_historico(),
    )
    assert len(registros_2012) == 1
    assert registros_2012[0]["nota_corte_chamada_regular"] == 653.0
    assert registros_2012[0]["nota_corte_demais_chamadas"] == 629.3


def test_parse_pdf_anos_com_colunas():
    edicao = Edicao(2014, "SISU 2014", "https://example.test/2014.pdf", "")
    registros = _parse_colunas(
        "Campus Curso Grau Turno AC L1 L2 L3 L4\n"
        "FORTALEZA CIÊNCIAS SOCIAIS LICENCIATURA Matutino e Vespertino 648,36 594,8 604,28 412,06 558,26",
        edicao,
        True,
        False,
        "2026-11-27",
        *_contexto_historico(),
    )
    assert len(registros) == 5
    assert [r["modalidade_original"] for r in registros] == ["AC", "L1", "L2", "L3", "L4"]
    assert [r["modalidade"] for r in registros] == [
        "AC",
        "LB_EP",
        "LB_PPI",
        "LI_EP",
        "LI_PPI",
    ]
    assert registros[0]["turno"] == "Integral"
    assert registros[0]["turno_oficial"] == "Matutino e Vespertino"
    assert registros[0]["nota_corte_chamada_regular"] == 648.36
    assert registros[0]["nota_corte_demais_chamadas"] is None


def test_parse_2012_2_com_curso_quebrado_e_turno_por_codigo():
    edicao = Edicao(2012, "SISU 2012/2", "https://example.test/2012-2.pdf", "")
    vocabulario = [
        {
            "curso": "Letras - Português e Alemão",
            "curso_original": "LETRAS (PORTUGUÊS-ALEMÃO)",
            "formacao": "Licenciatura",
            "campus": "Fortaleza",
            "campus_original": "Fortaleza",
            "municipio_campus": "Fortaleza",
            "turno": "Integral",
            "turno_oficial": "Integral",
        }
    ]
    registros = _parse_2012_2(
        "Campus Nome do Curso Formação Turno Vagas Totais Corte Inicial Final\n"
        "Cariri Administração Pública Bacharelado N 50 637,42 565,96\n"
        "Letras (Português-\nFortaleza Licenciatura D 20 658,52 603,76\nAlemão)",
        edicao,
        True,
        False,
        "2026-11-27",
        *_contexto_historico(vocabulario),
    )
    assert len(registros) == 2
    assert registros[0]["turno_oficial"] == "Noturno"
    assert registros[1]["curso"] == "Letras - Português e Alemão"
    assert registros[1]["turno_oficial"] == "Diurno"
    assert registros[1]["nota_corte_chamada_regular"] == 658.52


def test_parse_2013_todos_os_cursos_e_campi():
    edicao = Edicao(2013, "SISU 2013", "https://example.test/2013.pdf", "")
    registros = _parse_2013(
        "Cariri Filosofia – Licenciatura Noturno L4 2 488,48",
        edicao,
        True,
        False,
        "2026-11-27",
        *_contexto_historico(),
    )
    assert len(registros) == 1
    assert registros[0]["campus"] == "Cariri"
    assert registros[0]["municipio_campus"] == "Juazeiro do Norte"
    assert registros[0]["formacao"] == "Licenciatura"
    assert registros[0]["modalidade_original"] == "L4"
    assert registros[0]["modalidade"] == "LI_PPI"


def test_parse_moderno_com_turno_indefinido_e_na():
    edicao = Edicao(2017, "SISU 1º/2017", "https://example.test/2017.pdf", "")
    registros = _parse_moderno(
        "1272079 Fortaleza Ciências Sociais Bacharelado Turno Indefinido AC 566.95 N/A",
        edicao,
        True,
        False,
        "2026-11-27",
        *_contexto_historico(),
    )
    assert len(registros) == 1
    assert registros[0]["turno"] == "Integral"
    assert registros[0]["turno_oficial"] == "Turno Indefinido"
    assert registros[0]["nota_corte_chamada_regular"] == 566.95
    assert registros[0]["nota_corte_demais_chamadas"] is None


def test_parse_linha_codigos_historicos():
    linha_2013 = "Fortaleza Ciências Sociais – Licenciatura Noturno L4 24 597,94"
    registro_2013 = parse_linha(linha_2013, EDICAO, True, False, "2026-11-27")
    assert registro_2013 is not None
    assert registro_2013["modalidade"] == "LI_PPI"
    assert registro_2013["modalidade_original"] == "L4"
    assert registro_2013["nota_corte_chamada_regular"] == 597.94

    linha_2018 = "1272079 Fortaleza Ciências Sociais Licenciatura Integral L09 558.40 428.72"
    registro_2018 = parse_linha(linha_2018, EDICAO, True, False, "2026-11-27")
    assert registro_2018 is not None
    assert registro_2018["modalidade"] == "L9"
    assert registro_2018["modalidade_original"] == "L09"


def test_validacao_e_protecao():
    registro = novo_registro(
        edicao=EDICAO,
        curso="Ciências Sociais",
        formacao="Licenciatura",
        campus="Fortaleza",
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
    assert validar([dict(registro, curso="Educação Física", formacao=FORMACAO_ABI)]) == []
    assert validar([dict(registro, turno_oficial="Turno Indefinido", turno_chave="Turno Indefinido")]) == []
    assert proteger([registro], [])[0] is False
    assert proteger([registro], [registro])[0] is True

"""Testes do motor de séries temporais da análise avançada."""

from analise.modelos import (
    ESQUEMA,
    construir_series,
    metricas,
    modelar_serie,
    validar_payload,
)


def _registro(ano: int, semestre: str, nota: float, campus: str = "Fortaleza", **extras) -> dict:
    registro = {
        "ano": ano,
        "semestre": semestre,
        "curso": "Administração",
        "modalidade": "AC",
        "turno": "Integral",
        "campus": campus,
        "equivalencia_legacy": "false",
        "observacao": "",
        "_nota": nota,
    }
    registro.update(extras)
    return registro


def test_construir_series_agrega_por_ano_e_sinaliza_semestre():
    registros = [
        _registro(ano, "1", 600 + ano - 2011) for ano in range(2011, 2021)
    ]
    registros.append(_registro(2020, "2", 660))
    series = construir_series(registros, min_anos=10)
    assert len(series) == 1
    serie = series[0]
    assert serie["id"] == "Administração|AC|Integral"
    assert serie["anos"] == [str(ano) for ano in range(2011, 2021)]
    assert serie["valores"][-1] == 634.5
    assert serie["n_por_ano"][-1] == 2
    assert serie["tem_semestre_2"] is True
    assert any("2º semestre" in aviso for aviso in serie["avisos"])


def test_construir_series_respeita_minimo_de_anos():
    registros = [_registro(ano, "1", 600.0) for ano in range(2015, 2020)]
    assert construir_series(registros, min_anos=10) == []
    assert len(construir_series(registros, min_anos=5)) == 1


def test_metricas_de_validacao():
    resultado = metricas([100.0, 200.0], [110.0, 180.0])
    assert resultado["rmse"] == 15.8114
    assert resultado["mae"] == 15.0
    assert resultado["mape"] == 10.0
    assert metricas([], []) == {"rmse": None, "mae": None, "mape": None}


def test_modelar_serie_gera_candidatos_previsao_e_validacao():
    valores = [600 + indice * 2 + (3 if indice % 3 == 0 else -2) for indice in range(12)]
    serie = {
        "id": "teste|AC|Integral",
        "anos": [str(2011 + indice) for indice in range(12)],
        "valores": valores,
        "periodos": [f"{2011 + indice}/1" for indice in range(12)],
        "valores_periodo": valores,
    }
    modelo = modelar_serie(serie, max_candidatos=2, validar=True)
    assert modelo is not None
    assert modelo["quantidade_candidatos"] >= 2
    assert len(modelo["melhores"]) == 2
    assert len(modelo["selecionado"]["ajuste"]) == len(valores)
    assert len(modelo["selecionado"]["previsao"]["media"]) <= 3
    assert modelo["selecionado"]["validacao"]["passagens"] in {2, 3}
    assert modelo["estacionariedade"]["adf_p"] is not None


def test_validar_payload():
    valores = [600 + indice for indice in range(10)]
    serie = {
        "id": "teste|AC|Integral",
        "anos": [str(2011 + indice) for indice in range(10)],
        "valores": valores,
        "periodos": [f"{2011 + indice}/1" for indice in range(10)],
        "valores_periodo": valores,
    }
    modelo = modelar_serie(serie, max_candidatos=1, validar=False)
    payload = {
        "schema_version": ESQUEMA,
        "series": [{**serie, "modelos": {"anual": modelo, "semestral": None}}],
    }
    validar_payload(payload)
    payload["series"][0]["valores"] = valores[:-1]
    try:
        validar_payload(payload)
    except AssertionError:
        return
    raise AssertionError("validar_payload deveria rejeitar séries desalinhadas")

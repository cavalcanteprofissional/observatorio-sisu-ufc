"""Geração dos modelos de séries temporais consumidos pela análise avançada."""

from __future__ import annotations

import argparse
import csv
import json
import math
import warnings
from collections import defaultdict
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from statsmodels.stats.diagnostic import acorr_ljungbox
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.seasonal import seasonal_decompose
from statsmodels.tsa.stattools import adfuller, kpss

RAIZ = Path(__file__).resolve().parents[1]
CAMINHO_CSV = RAIZ / "data" / "notas_corte.csv"
CAMINHO_SAIDA = RAIZ / "data" / "analise_avancada.json"
CAMPOS_NOTA = {
    "regular": "nota_corte_chamada_regular",
    "demais": "nota_corte_demais_chamadas",
}
ESQUEMA = "1.0"
ORDEM_MAXIMA = 3
D_MAXIMA = 1
ORDEM_SAZONAL_MAXIMA = 1
HORIZONTE = 3
MAX_CANDIDATOS = 8
MIN_OBSERVACOES_SAZONAIS = 8


def _limpo(valor: Any) -> float | None:
    if valor is None:
        return None
    try:
        numero = float(valor)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(numero):
        return None
    return round(numero, 4)


def _agregar(valores: list[float], metodo: str) -> float:
    if metodo == "media":
        return float(np.mean(valores))
    return float(np.median(valores))


def carregar_registros(caminho: Path, campo_nota: str) -> list[dict[str, Any]]:
    registros: list[dict[str, Any]] = []
    with caminho.open(encoding="utf-8-sig", newline="") as arquivo:
        for linha in csv.DictReader(arquivo):
            nota = linha.get(campo_nota) or ""
            if nota == "":
                continue
            try:
                valor = float(nota)
            except ValueError:
                continue
            if not math.isfinite(valor):
                continue
            registro = dict(linha)
            registro["ano"] = int(registro["ano"])
            registro["semestre"] = str(registro["semestre"])
            registro["_nota"] = valor
            registros.append(registro)
    return registros


def construir_series(
    registros: list[dict[str, Any]],
    agregacao: str = "mediana",
    min_anos: int = 10,
) -> list[dict[str, Any]]:
    por_periodo: dict[tuple[str, str, str, int, str], list[float]] = defaultdict(list)
    por_ano: dict[tuple[str, str, str, int], list[float]] = defaultdict(list)
    metadados: dict[tuple[str, str, str], dict[str, Any]] = {}

    for registro in registros:
        chave = (registro["curso"], registro["modalidade"], registro["turno"])
        ano = registro["ano"]
        semestre = registro["semestre"]
        nota = registro["_nota"]
        por_periodo[(*chave, ano, semestre)].append(nota)
        por_ano[(*chave, ano)].append(nota)
        dados = metadados.setdefault(chave, {"campi": set(), "observacoes": set(), "legacy": False})
        dados["campi"].add(registro["campus"])
        if registro.get("observacao"):
            dados["observacoes"].add(registro["observacao"])
        if registro.get("equivalencia_legacy", "").lower() == "true":
            dados["legacy"] = True

    agrupadas: dict[tuple[str, str, str], dict[str, Any]] = {}
    for chave, dados in metadados.items():
        periodos = sorted(
            (chave + tuple(chave_periodo[3:]) for chave_periodo in por_periodo if chave_periodo[:3] == chave),
            key=lambda item: (item[3], int(item[4])),
        )
        valores_periodo = [_agregar(por_periodo[tuple(item)], agregacao) for item in periodos]
        anos = sorted({item[3] for item in periodos})
        if len(anos) < min_anos:
            continue
        valores_anos = [_agregar(por_ano[(*chave, ano)], agregacao) for ano in anos]
        rotulos_periodo = [f"{item[3]}/{item[4]}" for item in periodos]
        semestre_2 = sum(1 for item in periodos if item[4] == "2")
        avisos: list[str] = []
        if dados["legacy"]:
            avisos.append("Série contém códigos de cota legados; comparação entre anos é metodologicamente frágil.")
        if len(dados["campi"]) > 1:
            avisos.append(f"Nota agregada de {len(dados['campi'])} campi por {agregacao}.")
        if semestre_2:
            avisos.append(
                f"Série tem {semestre_2} registro(s) de 2º semestre; o componente sazonal é ilustrativo."
            )
        if any("1ª chamada e final" in texto for texto in dados["observacoes"]):
            avisos.append("A fonte registra chamada regular e final; as colunas não são intercambiáveis.")
        if any("nota final por classe" in texto for texto in dados["observacoes"]):
            avisos.append("Em 2013 a coluna regular contém nota final por classe, não nota da 1ª chamada.")
        if any("sem cotas discriminadas" in texto.lower() for texto in dados["observacoes"]):
            avisos.append("Registros históricos sem cotas discriminadas foram gravados como AC.")

        agrupadas[chave] = {
            "id": "|".join(chave),
            "curso": chave[0],
            "modalidade": chave[1],
            "turno": chave[2],
            "anos": [str(ano) for ano in anos],
            "valores": [_limpo(valor) for valor in valores_anos],
            "periodos": rotulos_periodo,
            "valores_periodo": [_limpo(valor) for valor in valores_periodo],
            "n_por_ano": [len(por_ano[(*chave, ano)]) for ano in anos],
            "n_obs": len(periodos),
            "campi": sorted(dados["campi"]),
            "tem_semestre_2": semestre_2 > 0,
            "sazonalidade_fragil": semestre_2 > 0,
            "avisos": avisos,
        }

    return [agrupadas[chave] for chave in sorted(agrupadas)]


def metricas(observados: list[float], previstos: list[float]) -> dict[str, float | None]:
    if not observados or len(observados) != len(previstos):
        return {"rmse": None, "mae": None, "mape": None}
    erro = np.array(observados, dtype=float) - np.array(previstos, dtype=float)
    reais = np.array(observados, dtype=float)
    validos = reais != 0
    return {
        "rmse": _limpo(math.sqrt(float(np.mean(erro**2)))),
        "mae": _limpo(float(np.mean(np.abs(erro)))),
        "mape": _limpo(float(np.mean(np.abs(erro[validos] / reais[validos])) * 100)) if validos.any() else None,
    }


def decompor(valores: list[float], sazonal: bool) -> dict[str, list[float | None]]:
    serie = pd.Series(valores, dtype=float)
    if sazonal and len(serie) >= MIN_OBSERVACOES_SAZONAIS:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            try:
                resultado = seasonal_decompose(serie, period=2, extrapolate_trend="freq")
                return {
                    "tendencia": [_limpo(v) for v in resultado.trend],
                    "sazonal": [_limpo(v) for v in resultado.seasonal],
                    "residuo": [_limpo(v) for v in resultado.resid],
                }
            except (ValueError, TypeError):
                pass
    tendencia = serie.rolling(3, center=True, min_periods=1).median()
    return {
        "tendencia": [_limpo(v) for v in tendencia],
        "sazonal": [_limpo(0.0) for _ in valores],
        "residuo": [_limpo(v) for v in serie - tendencia],
    }


def teste_estacionariedade(valores: list[float]) -> dict[str, float | None]:
    serie = np.asarray(valores, dtype=float)
    resultado: dict[str, float | None] = {"adf_p": None, "kpss_p": None}
    if len(serie) < 4:
        return resultado
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            resultado["adf_p"] = _limpo(adfuller(serie, autolag="AIC")[1])
        except (ValueError, TypeError, np.linalg.LinAlgError):
            pass
        try:
            resultado["kpss_p"] = _limpo(kpss(serie, regression="c", nlags="auto")[1])
        except (ValueError, TypeError):
            pass
    return resultado


def _ajustar(
    valores: list[float],
    ordem: tuple[int, int, int],
    ordem_sazonal: tuple[int, int, int, int],
) -> Any | None:
    tendencia = "c" if ordem[1] == 0 else "n"
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            modelo = ARIMA(
                valores,
                order=ordem,
                seasonal_order=ordem_sazonal,
                trend=tendencia,
                enforce_stationarity=False,
                enforce_invertibility=False,
            )
            return modelo.fit(method="statespace", method_kwargs={"maxiter": 12})
        except (ValueError, TypeError, np.linalg.LinAlgError, OverflowError):
            return None


def _grade(sazonal: bool) -> list[tuple[tuple[int, int, int], tuple[int, int, int, int]]]:
    tipos: list[tuple[tuple[int, int, int], tuple[int, int, int, int]]] = []
    p_max = 2 if sazonal else ORDEM_MAXIMA
    for p in range(p_max + 1):
        for d in range(D_MAXIMA + 1):
            for q in range(p_max + 1):
                if sazonal:
                    for P in range(ORDEM_SAZONAL_MAXIMA + 1):
                        for D in range(D_MAXIMA + 1):
                            for Q in range(ORDEM_SAZONAL_MAXIMA + 1):
                                tipos.append(((p, d, q), (P, D, Q, 2)))
                else:
                    tipos.append(((p, d, q), (0, 0, 0, 0)))
    return tipos


def _detalhes(
    ajuste: Any,
    periodos: list[str],
    valores: list[float],
    ordem: tuple[int, int, int],
    ordem_sazonal: tuple[int, int, int, int],
    validar: bool,
) -> dict[str, Any]:
    residuos = [float(v) for v in ajuste.resid]
    lag = max(1, min(10, len(residuos) // 2))
    ljung: dict[str, float | None] = {"estatistica": None, "p": None}
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            tabela = acorr_ljungbox(residuos, lags=[lag], return_df=True)
            ljung = {
                "estatistica": _limpo(tabela["lb_stat"].iloc[-1]),
                "p": _limpo(tabela["lb_pvalue"].iloc[-1]),
            }
        except (ValueError, TypeError):
            pass

    previsao: dict[str, Any] = {"periodos": [], "media": [], "li80": [], "ls80": [], "li95": [], "ls95": []}
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            futuro = ajuste.get_forecast(steps=HORIZONTE)
            inferior80 = futuro.summary_frame(alpha=0.20)
            inferior95 = futuro.summary_frame(alpha=0.05)
            for indice in range(HORIZONTE):
                if indice >= len(inferior95):
                    break
                previsao["periodos"].append(f"+{indice + 1}")
                previsao["media"].append(_limpo(inferior95["mean"].iloc[indice]))
                previsao["li80"].append(_limpo(inferior80["mean_ci_lower"].iloc[indice]))
                previsao["ls80"].append(_limpo(inferior80["mean_ci_upper"].iloc[indice]))
                previsao["li95"].append(_limpo(inferior95["mean_ci_lower"].iloc[indice]))
                previsao["ls95"].append(_limpo(inferior95["mean_ci_upper"].iloc[indice]))
        except (ValueError, TypeError):
            pass

    detalhes: dict[str, Any] = {
        "ordem": list(ordem),
        "sazonal": list(ordem_sazonal),
        "aic": _limpo(ajuste.aic),
        "aicc": _limpo(ajuste.aicc),
        "bic": _limpo(ajuste.bic),
        "convergido": bool(getattr(ajuste, "mle_retvals", {}).get("converged", False)),
        "ajuste": [_limpo(v) for v in ajuste.fittedvalues],
        "residuos": [_limpo(v) for v in residuos],
        "ljung_box": ljung,
        "previsao": previsao,
        "periodos_observados": periodos,
        "observados": [_limpo(v) for v in valores],
    }

    if validar:
        passagens = 3 if len(valores) >= 12 else 2
        treino = valores[:-passagens]
        esperado = valores[-passagens:]
        ajuste_treino = _ajustar(treino, ordem, ordem_sazonal)
        if ajuste_treino is not None:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                try:
                    previstos = list(ajuste_treino.get_forecast(steps=passagens).predicted_mean)
                    detalhes["validacao"] = {
                        "passagens": passagens,
                        "periodos": periodos[-passagens:],
                        **metricas(esperado, previstos),
                    }
                except (ValueError, TypeError):
                    pass
    return detalhes


def modelar_serie(
    serie: dict[str, Any],
    sazonal: bool = False,
    max_candidatos: int = MAX_CANDIDATOS,
    validar: bool = True,
) -> dict[str, Any] | None:
    periodos = serie["periodos" if sazonal else "anos"]
    valores = serie["valores_periodo" if sazonal else "valores"]
    if len(valores) < MIN_OBSERVACOES_SAZONAIS or len(set(valores)) < 2:
        return None

    candidatos: list[dict[str, Any]] = []
    ajustes: list[tuple[dict[str, Any], Any]] = []
    for ordem, ordem_sazonal in _grade(sazonal):
        ajuste = _ajustar(valores, ordem, ordem_sazonal)
        if ajuste is None:
            continue
        aic = _limpo(ajuste.aic)
        aicc = _limpo(ajuste.aicc)
        bic = _limpo(ajuste.bic)
        if aicc is None:
            continue
        resumo = {
            "ordem": list(ordem),
            "sazonal": list(ordem_sazonal),
            "aic": aic,
            "aicc": aicc,
            "bic": bic,
        }
        candidatos.append(resumo)
        ajustes.append((resumo, ajuste))

    if not ajustes:
        return None

    candidatos.sort(key=lambda item: (item["aicc"], item["bic"]))
    por_chave = {
        tuple(item["ordem"] + item["sazonal"]): ajuste for item, ajuste in ajustes
    }
    melhores: list[dict[str, Any]] = []
    for candidato in candidatos[:max_candidatos]:
        chave = tuple(candidato["ordem"] + candidato["sazonal"])
        ajuste = por_chave[chave]
        melhores.append(
            _detalhes(
                ajuste,
                periodos,
                valores,
                tuple(candidato["ordem"]),
                tuple(candidato["sazonal"]),
                validar and candidato is candidatos[0],
            )
        )

    return {
        "periodos": periodos,
        "valores": [_limpo(v) for v in valores],
        "estacionariedade": teste_estacionariedade(valores),
        "decomposicao": decompor(valores, sazonal),
        "candidatos": candidatos,
        "melhores": melhores,
        "selecionado": melhores[0],
        "quantidade_candidatos": len(candidatos),
    }


def gerar_payload(
    caminho_csv: Path = CAMINHO_CSV,
    nota: str = "regular",
    agregacao: str = "mediana",
    min_anos: int = 10,
    max_candidatos: int = MAX_CANDIDATOS,
    incluir_sazonal: bool = True,
) -> dict[str, Any]:
    if nota not in CAMPOS_NOTA:
        raise ValueError(f"nota inválida: {nota}")
    if agregacao not in {"mediana", "media"}:
        raise ValueError(f"agregação inválida: {agregacao}")

    registros = carregar_registros(caminho_csv, CAMPOS_NOTA[nota])
    series = construir_series(registros, agregacao=agregacao, min_anos=min_anos)
    saida: list[dict[str, Any]] = []
    for serie in series:
        modelo_anual = modelar_serie(serie, sazonal=False, max_candidatos=max_candidatos)
        if modelo_anual is None:
            continue
        modelo: dict[str, Any] = {"anual": modelo_anual, "semestral": None}
        if incluir_sazonal and serie["tem_semestre_2"]:
            modelo["semestral"] = modelar_serie(
                serie, sazonal=True, max_candidatos=max_candidatos, validar=False
            )
        saida.append({**serie, "modelos": modelo})

    gerado_em = max(
        (registro.get("data_coleta", "") for registro in registros),
        default="",
    )
    avisos = [
        "Séries anuais têm no máximo 15 observações: ARIMA é uma exploração, não uma previsão oficial.",
        "Agregação por curso/modalidade/turno pode misturar campi e turnos oficiais diferentes.",
        "SARIMA m=2 é didático: 2º semestre existe em poucas edições e em apenas um registro por série.",
        "Códigos de cota legados e mudanças de cobertura da base impedem comparações sem ressalva.",
        "Demais Chamadas tem lacunas em 2013–2015 e 2024–2025; use Chamada Regular para séries longas.",
    ]
    return {
        "schema_version": ESQUEMA,
        "gerado_em": gerado_em,
        "campo_nota": CAMPOS_NOTA[nota],
        "agregacao": agregacao,
        "min_anos": min_anos,
        "horizonte": HORIZONTE,
        "parametros": {
            "p_max": ORDEM_MAXIMA,
            "d_max": D_MAXIMA,
            "q_max": ORDEM_MAXIMA,
            "p_sazonal_max": ORDEM_SAZONAL_MAXIMA,
            "periodo_sazonal": 2,
            "max_candidatos": max_candidatos,
        },
        "resumo": {
            "series": len(saida),
            "com_sarima": sum(1 for serie in saida if serie["modelos"]["semestral"]),
            "observacoes": sum(len(serie["anos"]) for serie in saida),
            "candidatos_anuais": sum(
                serie["modelos"]["anual"]["quantidade_candidatos"] for serie in saida
            ),
        },
        "avisos": avisos,
        "series": saida,
    }


def validar_payload(payload: dict[str, Any]) -> None:
    assert payload["schema_version"] == ESQUEMA
    assert isinstance(payload["series"], list) and payload["series"]
    for serie in payload["series"]:
        anual = serie["modelos"]["anual"]
        assert len(serie["anos"]) == len(serie["valores"])
        assert len(anual["periodos"]) == len(anual["valores"])
        assert anual["melhores"]
        for modelo in anual["melhores"]:
            assert len(modelo["ajuste"]) == len(anual["valores"])
            assert len(modelo["residuos"]) == len(anual["valores"])
            assert len(modelo["previsao"]["media"]) <= HORIZONTE
        semestral = serie["modelos"]["semestral"]
        if semestral is not None:
            assert len(semestral["periodos"]) == len(semestral["valores"])
            assert semestral["melhores"]


def main() -> int:
    parser = argparse.ArgumentParser(description="Gera modelos ARIMA/SARIMA das notas de corte.")
    parser.add_argument("--csv", type=Path, default=CAMINHO_CSV)
    parser.add_argument("--saida", type=Path, default=CAMINHO_SAIDA)
    parser.add_argument("--nota", choices=sorted(CAMPOS_NOTA), default="regular")
    parser.add_argument("--agregacao", choices=["mediana", "media"], default="mediana")
    parser.add_argument("--min-anos", type=int, default=10)
    parser.add_argument("--max-candidatos", type=int, default=MAX_CANDIDATOS)
    parser.add_argument("--sem-sarima", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    payload = gerar_payload(
        caminho_csv=args.csv,
        nota=args.nota,
        agregacao=args.agregacao,
        min_anos=args.min_anos,
        max_candidatos=args.max_candidatos,
        incluir_sazonal=not args.sem_sarima,
    )
    validar_payload(payload)
    if args.dry_run:
        print(json.dumps(payload["resumo"], ensure_ascii=False, indent=2))
        return 0
    args.saida.parent.mkdir(parents=True, exist_ok=True)
    with args.saida.open("w", encoding="utf-8") as arquivo:
        json.dump(payload, arquivo, ensure_ascii=False, separators=(",", ":"))
        arquivo.write("\n")
    print(
        f"{payload['resumo']['series']} séries, "
        f"{payload['resumo']['com_sarima']} com SARIMA, "
        f"{payload['resumo']['candidatos_anuais']} candidatos anuais -> {args.saida}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

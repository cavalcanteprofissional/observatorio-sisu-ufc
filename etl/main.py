"""Orquestração da coleta: XLSX do MEC, PDF da UFC e descoberta de novas edições."""

from __future__ import annotations

import argparse
import csv
import json
import logging
from datetime import date
from pathlib import Path

from etl.catalog import Edicao, edicoes_no_periodo
from etl.discovery import descobrir_edicoes
from etl.pdf_parser import parse_pdf
from etl.records import chave
from etl.sources import baixar
from etl.validator import payload_issue, proteger, validar
from etl.xlsx_parser import parse_xlsx

logger = logging.getLogger(__name__)

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ / ".cache"
DADOS = RAIZ / "data"
CAMPOS_CSV = (
    "ano",
    "semestre",
    "edicao_sisu",
    "ies",
    "ies_original",
    "curso",
    "curso_original",
    "formacao",
    "formacao_original",
    "campus",
    "campus_original",
    "municipio_campus",
    "turno",
    "turno_oficial",
    "turno_chave",
    "turno_oficial_xlsx",
    "modalidade",
    "modalidade_original",
    "equivalencia_legacy",
    "nota_corte_chamada_regular",
    "nota_corte_demais_chamadas",
    "nota_corte",
    "fonte_tipo",
    "fonte_pdf",
    "fonte_xlsx",
    "data_coleta",
    "observacao",
)
CAMPOS_NUMERICOS = (
    "nota_corte_chamada_regular",
    "nota_corte_demais_chamadas",
    "nota_corte",
)


def argumentos(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--years", help="Anos separados por vírgula (ex.: 2024,2025)")
    parser.add_argument("--source", choices=("auto", "xlsx", "pdf"), default="auto")
    parser.add_argument("--exclude-legacy", action="store_true", help="Exclui códigos L do pré-2024")
    parser.add_argument(
        "--preservar-vespertino",
        action="store_true",
        help="Mantém o rótulo oficial Vespertino e Noturno",
    )
    parser.add_argument(
        "--map-vespertino-noturno",
        action="store_true",
        help="Obsoleto: Vespertino e Noturno agora é mapeado para Integral por padrão",
    )
    parser.add_argument("--nota-principal", choices=("regular", "demais"), default="regular")
    parser.add_argument("--descoberta", action="store_true", help="Descobre edições 2026+")
    parser.add_argument("--allow-shrink", action="store_true")
    parser.add_argument("--dry-run", action="store_true", help="Não grava os arquivos")
    parser.add_argument("--refresh", action="store_true", help="Ignora o cache de downloads")
    return parser.parse_args(argv)


def _converter(registro: dict) -> dict:
    convertido = dict(registro)
    convertido["ano"] = int(convertido["ano"])
    convertido["equivalencia_legacy"] = str(convertido.get("equivalencia_legacy", "")).lower() == "true"
    for campo in CAMPOS_NUMERICOS:
        valor = convertido.get(campo)
        convertido[campo] = float(valor) if valor not in (None, "") else None
    return convertido


def carregar_anteriores(caminho_csv: Path) -> list[dict]:
    if not caminho_csv.exists():
        return []
    try:
        with caminho_csv.open("r", encoding="utf-8-sig", newline="") as arquivo:
            return [_converter(linha) for linha in csv.DictReader(arquivo)]
    except (csv.Error, OSError, ValueError) as exc:
        logger.warning("Não foi possível ler %s: %s", caminho_csv, exc)
        return []


def _valor_csv(valor: object) -> str:
    if valor is None:
        return ""
    if isinstance(valor, bool):
        return "true" if valor else "false"
    return str(valor)


def escrever(registros: list[dict], data_coleta: str) -> None:
    DADOS.mkdir(parents=True, exist_ok=True)
    csv_temp = DADOS / "notas_corte.csv.tmp"
    json_temp = DADOS / "notas_corte.json.tmp"

    with csv_temp.open("w", encoding="utf-8", newline="") as arquivo:
        escritor = csv.DictWriter(arquivo, fieldnames=CAMPOS_CSV, extrasaction="ignore")
        escritor.writeheader()
        for registro in registros:
            escritor.writerow({campo: _valor_csv(registro.get(campo)) for campo in CAMPOS_CSV})

    with csv_temp.open("r", encoding="utf-8", newline="") as arquivo:
        registros_json = [_converter(linha) for linha in csv.DictReader(arquivo)]

    json_temp.write_text(
        json.dumps(
            {
                "schema_version": "2.3",
                "atualizado_em": data_coleta,
                "fonte_canonical": "data/notas_corte.csv",
                "registros": registros_json,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    csv_temp.replace(DADOS / "notas_corte.csv")
    json_temp.replace(DADOS / "notas_corte.json")


def registrar_divergencias(divergencias: list[str], data_coleta: str) -> None:
    DADOS.mkdir(parents=True, exist_ok=True)
    linhas = [
        "# Divergências automáticas da última coleta",
        "",
        f"Coletado em: {data_coleta}",
        "",
    ]
    if divergencias:
        linhas += [f"- {divergencia}" for divergencia in divergencias]
    else:
        linhas.append("Nenhuma divergência automática detectada entre PDF e XLSX.")
    (DADOS / "divergencias_coletadas.md").write_text("\n".join(linhas) + "\n", encoding="utf-8")


def aplicar_nota_principal(registros: list[dict], escolha: str) -> None:
    if escolha != "demais":
        return
    for registro in registros:
        nota = registro.get("nota_corte_demais_chamadas")
        if nota is not None:
            registro["nota_corte"] = nota


def main(argv: list[str] | None = None) -> int:
    args = argumentos(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    data_coleta = date.today().isoformat()
    anos = {int(ano) for ano in args.years.split(",")} if args.years else None

    extras: tuple[Edicao, ...] = ()
    if args.descoberta:
        extras = descobrir_edicoes()
    edicoes = edicoes_no_periodo(anos, extras)
    caminho_csv = DADOS / "notas_corte.csv"
    anteriores = carregar_anteriores(caminho_csv)

    por_chave: dict[tuple, dict] = {}
    divergencias: list[str] = []
    incluir_legacy = not args.exclude_legacy

    for edicao in edicoes:
        vocabulario_xlsx: list[dict] = []
        if args.source in ("auto", "xlsx") and edicao.xlsx_url:
            try:
                arquivo = baixar(edicao.xlsx_url, CACHE, refresh=args.refresh)
                encontrados = parse_xlsx(arquivo, edicao, incluir_legacy, data_coleta)
                vocabulario_xlsx = encontrados
                for registro in encontrados:
                    por_chave[chave(registro)] = registro
            except Exception as exc:
                logger.error("Falha no XLSX %s: %s", edicao.edicao_sisu, exc)
                divergencias.append(f"{edicao.edicao_sisu}: falha no XLSX ({exc})")

        if args.source in ("auto", "pdf") and edicao.usar_pdf:
            try:
                arquivo = baixar(edicao.pdf_url, CACHE, refresh=args.refresh)
                encontrados = parse_pdf(
                    arquivo,
                    edicao,
                    incluir_legacy,
                    args.preservar_vespertino,
                    data_coleta,
                    vocabulario_xlsx if edicao.ano >= 2021 else (vocabulario_xlsx or anteriores),
                )
                for registro in encontrados:
                    chave_registro = chave(registro)
                    existente = por_chave.get(chave_registro)
                    if existente is None:
                        por_chave[chave_registro] = registro
                        continue
                    if existente["nota_corte_chamada_regular"] != registro["nota_corte_chamada_regular"]:
                        divergencias.append(
                            f"{edicao.edicao_sisu}/{registro['curso']}/"
                            f"{registro['formacao']}/{registro['campus']}/"
                            f"{registro['turno_oficial']}/{registro['modalidade_original']}: "
                            f"PDF={registro['nota_corte_chamada_regular']} "
                            f"XLSX={existente['nota_corte_chamada_regular']} (XLSX prevalece)"
                        )
                    oficial_xlsx = existente.get("turno_oficial_xlsx") or existente.get(
                        "turno_oficial", ""
                    )
                    oficial_pdf = registro.get("turno_oficial", "")
                    if oficial_pdf and oficial_pdf != oficial_xlsx and oficial_pdf != registro["turno"]:
                        existente["turno_oficial_xlsx"] = oficial_xlsx
                        existente["turno_oficial"] = oficial_pdf
                        observacao = existente.get("observacao", "")
                        existente["observacao"] = (
                            f"{observacao}; turno oficial detalhado pelo PDF".strip("; ")
                        )
                    existente["nota_corte_demais_chamadas"] = registro["nota_corte_demais_chamadas"]
            except Exception as exc:
                logger.error("Falha no PDF %s: %s", edicao.edicao_sisu, exc)
                divergencias.append(f"{edicao.edicao_sisu}: falha no PDF ({exc})")

    for divergencia in divergencias:
        logger.warning("Divergência: %s", divergencia)

    registros = sorted(
        por_chave.values(),
        key=lambda r: (
            r["ano"],
            r["semestre"],
            r["edicao_sisu"],
            r["curso"],
            r["formacao"],
            r["campus"],
            r["turno_oficial"],
            r["modalidade"],
        ),
    )
    aplicar_nota_principal(registros, args.nota_principal)
    erros = validar(registros)
    if erros:
        logger.error("Validação falhou: %s", "; ".join(erros[:10]))
        DADOS.mkdir(parents=True, exist_ok=True)
        (DADOS / "issue_payload.md").write_text(payload_issue("Validação falhou.", erros), encoding="utf-8")
        return 1

    ok, motivo = proteger(anteriores, registros, permitir_reducao=args.allow_shrink)
    if not ok:
        logger.warning(motivo)
        DADOS.mkdir(parents=True, exist_ok=True)
        (DADOS / "issue_payload.md").write_text(
            payload_issue(motivo, divergencias), encoding="utf-8"
        )
        return 0

    if args.dry_run:
        print(f"Dry-run: {len(registros)} registro(s) válido(s).")
        for registro in registros:
            print(
                f"  {registro['ano']}/{registro['semestre']} "
                f"{registro['curso'][:28]:<28} {registro['formacao'][:13]:<13} "
                f"{registro['campus'][:14]:<14} {registro['turno']:<8} "
                f"{registro['modalidade_original']:<10} "
                f"{registro['nota_corte']:.2f} "
                f"[{registro['fonte_tipo']}]"
            )
        return 0

    escrever(registros, data_coleta)
    registrar_divergencias(divergencias, data_coleta)
    print(f"Gravados {len(registros)} registro(s) em {caminho_csv}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

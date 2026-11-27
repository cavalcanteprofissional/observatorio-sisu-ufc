"""Orquestração da coleta: XLSX do MEC + PDF da UFC."""

from __future__ import annotations

import argparse
import csv
import json
import logging
from datetime import date
from pathlib import Path

from etl.catalog import edicoes_no_periodo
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
    "edicao_sisu",
    "curso",
    "campus",
    "turno",
    "modalidade",
    "modalidade_original",
    "equivalencia_legacy",
    "nota_corte",
    "fonte_tipo",
    "fonte_pdf",
    "fonte_xlsx",
    "data_coleta",
)


def argumentos(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--years", help="Anos separados por vírgula (ex.: 2024,2025)")
    parser.add_argument("--source", choices=("auto", "xlsx", "pdf"), default="auto")
    parser.add_argument("--include-legacy", action="store_true", help="Inclui L1 como LB_EP")
    parser.add_argument("--map-vespertino-noturno", action="store_true")
    parser.add_argument("--allow-shrink", action="store_true")
    parser.add_argument("--dry-run", action="store_true", help="Não grava os arquivos")
    parser.add_argument("--refresh", action="store_true", help="Ignora o cache de downloads")
    return parser.parse_args(argv)


def carregar_anteriores(caminho: Path) -> list[dict]:
    if not caminho.exists():
        return []
    try:
        conteudo = json.loads(caminho.read_text(encoding="utf-8"))
        return list(conteudo.get("registros", []))
    except (json.JSONDecodeError, OSError) as exc:
        logger.warning("Não foi possível ler %s: %s", caminho, exc)
        return []


def escrever(registros: list[dict], data_coleta: str) -> None:
    DADOS.mkdir(parents=True, exist_ok=True)
    json_temp = DADOS / "notas_corte.json.tmp"
    csv_temp = DADOS / "notas_corte.csv.tmp"
    conteudo = {
        "schema_version": "1.0",
        "atualizado_em": data_coleta,
        "registros": registros,
    }
    json_temp.write_text(
        json.dumps(conteudo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    with csv_temp.open("w", encoding="utf-8", newline="") as arquivo:
        escritor = csv.DictWriter(arquivo, fieldnames=CAMPOS_CSV, extrasaction="ignore")
        escritor.writeheader()
        escritor.writerows(registros)
    json_temp.replace(DADOS / "notas_corte.json")
    csv_temp.replace(DADOS / "notas_corte.csv")


def main(argv: list[str] | None = None) -> int:
    args = argumentos(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    data_coleta = date.today().isoformat()
    anos = {int(ano) for ano in args.years.split(",")} if args.years else None
    edicoes = edicoes_no_periodo(anos)
    caminho_json = DADOS / "notas_corte.json"
    anteriores = carregar_anteriores(caminho_json)

    por_chave: dict[tuple, dict] = {}
    divergencias: list[str] = []

    for edicao in edicoes:
        if args.source in ("auto", "xlsx"):
            try:
                arquivo = baixar(edicao.xlsx_url, CACHE, refresh=args.refresh)
                encontrados = parse_xlsx(
                    arquivo, edicao, args.include_legacy, args.map_vespertino_noturno, data_coleta
                )
                for registro in encontrados:
                    por_chave[chave(registro)] = registro
            except Exception as exc:
                logger.error("Falha no XLSX %s: %s", edicao.edicao_sisu, exc)
                divergencias.append(f"{edicao.edicao_sisu}: falha no XLSX ({exc})")

        if args.source in ("auto", "pdf") and edicao.usar_pdf:
            try:
                arquivo = baixar(edicao.pdf_url, CACHE, refresh=args.refresh)
                encontrados = parse_pdf(
                    arquivo, edicao, args.include_legacy, args.map_vespertino_noturno, data_coleta
                )
                for registro in encontrados:
                    chave_registro = chave(registro)
                    existente = por_chave.get(chave_registro)
                    if existente is None:
                        por_chave[chave_registro] = registro
                    elif existente["nota_corte"] != registro["nota_corte"]:
                        divergencias.append(
                            f"{edicao.edicao_sisu}/{registro['turno']}: "
                            f"PDF={registro['nota_corte']} XLSX={existente['nota_corte']} "
                            "(XLSX prevalece)"
                        )
                    else:
                        logger.debug("PDF confirma XLSX para %s", chave_registro)
            except Exception as exc:
                logger.error("Falha no PDF %s: %s", edicao.edicao_sisu, exc)
                divergencias.append(f"{edicao.edicao_sisu}: falha no PDF ({exc})")

    for divergencia in divergencias:
        logger.warning("Divergência: %s", divergencia)

    registros = sorted(
        por_chave.values(), key=lambda r: (r["ano"], r["edicao_sisu"], r["turno"])
    )
    erros = validar(registros)
    if erros:
        logger.error("Validação falhou: %s", "; ".join(erros[:10]))
        (DADOS / "issue_payload.md").write_text(payload_issue("Validação falhou.", erros), encoding="utf-8")
        return 1

    ok, motivo = proteger(anteriores, registros, permitir_reducao=args.allow_shrink)
    if not ok:
        logger.warning(motivo)
        (DADOS / "issue_payload.md").write_text(
            payload_issue(motivo, divergencias), encoding="utf-8"
        )
        return 0

    if args.dry_run:
        print(f"Dry-run: {len(registros)} registro(s) válido(s).")
        for registro in registros:
            print(
                f"  {registro['ano']} {registro['turno']:<22} "
                f"{registro['modalidade_original']:<8} {registro['nota_corte']:.2f} "
                f"[{registro['fonte_tipo']}]"
            )
        return 0

    escrever(registros, data_coleta)
    print(f"Gravados {len(registros)} registro(s) em {DADOS / 'notas_corte.json'}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Conferência opcional no BigQuery (somente 2017–2022)."""

from __future__ import annotations

import argparse
import csv
import os
from pathlib import Path

QUERY = """
SELECT DISTINCT ano, semestre, turno, modalidade_concorrencia, nota_corte
FROM `basedosdados.br_mec_sisu.microdados`
WHERE ano = @ano
  AND sigla_ies = 'UFC'
  AND REGEXP_CONTAINS(nome_curso, r'(?i)CI.NCIA.*SOCIAIS')
  AND nota_corte IS NOT NULL
ORDER BY semestre, turno, modalidade_concorrencia, nota_corte
LIMIT @limite
"""


def argumentos() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ano", type=int, default=2021)
    parser.add_argument("--limite", type=int, default=200)
    parser.add_argument("--projeto", default=os.environ.get("BIGQUERY_PROJECT"))
    parser.add_argument("--csv", type=Path, default=Path("data/notas_corte.csv"))
    return parser.parse_args()


def credenciais():
    from google.auth import default
    from google.oauth2.credentials import Credentials

    token = os.environ.get("GOOGLE_ACCESS_TOKEN")
    if token:
        return Credentials(token)
    return default()[0]


def notas_do_csv(caminho: Path, ano: int) -> set[float]:
    if not caminho.exists():
        return set()
    with caminho.open("r", encoding="utf-8-sig", newline="") as arquivo:
        return {
            float(linha["nota_corte_chamada_regular"])
            for linha in csv.DictReader(arquivo)
            if int(linha["ano"]) == ano and linha.get("nota_corte_chamada_regular")
        }


def main() -> int:
    args = argumentos()
    if not args.projeto:
        print("Defina BIGQUERY_PROJECT ou use --projeto com um projeto que tenha bigquery.jobs.create.")
        return 2
    try:
        from google.cloud import bigquery
    except ImportError:
        print("Instale as dependências opcionais: python -m pip install -r requirements-bigquery.txt")
        return 2

    client = bigquery.Client(project=args.projeto, credentials=credenciais())
    job_config = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("ano", "INT64", args.ano),
            bigquery.ScalarQueryParameter("limite", "INT64", args.limite),
        ]
    )
    resultados = list(client.query(QUERY, job_config=job_config).result())
    locais = notas_do_csv(args.csv, args.ano)
    for linha in resultados:
        encontrado = "sim" if float(linha.nota_corte) in locais else "nao"
        print(
            f"{linha.ano}/{linha.semestre} {linha.turno} | "
            f"{linha.modalidade_concorrencia} | {linha.nota_corte:.2f} | no CSV: {encontrado}"
        )
    print(f"Total no BigQuery: {len(resultados)}; notas locais em {args.ano}: {len(locais)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

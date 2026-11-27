"""Download e cache dos arquivos oficiais."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

logger = logging.getLogger(__name__)

USER_AGENT = "bi-ufc-notas-corte/0.1 (+https://github.com/)"


def _session() -> requests.Session:
    session = requests.Session()
    retry = Retry(
        total=3,
        backoff_factor=1,
        status_forcelist=(429, 500, 502, 503, 504),
        allowed_methods=frozenset({"GET"}),
    )
    session.mount("https://", HTTPAdapter(max_retries=retry))
    session.headers.update({"User-Agent": USER_AGENT})
    return session


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def baixar(url: str, cache_dir: Path, refresh: bool = False) -> Path:
    """Baixa `url` para `.cache`, reaproveitando o arquivo presente."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    destino = cache_dir / url.rsplit("/", 1)[-1]
    if destino.exists() and not refresh:
        logger.info("Cache hit: %s (%s)", destino.name, sha256(destino)[:12])
        return destino

    logger.info("Baixando %s", url)
    with _session() as session:
        resposta = session.get(url, timeout=90)
        resposta.raise_for_status()
        destino.write_bytes(resposta.content)
    logger.info("Salvo %s (%d bytes, sha256=%s)", destino.name, len(resposta.content), sha256(destino)[:12])
    return destino


def baixar_html(url: str, refresh: bool = False) -> str:
    """Busca HTML para descoberta de novas edições, sem gravar em cache."""
    with _session() as session:
        resposta = session.get(url, timeout=60)
        resposta.raise_for_status()
        return resposta.text

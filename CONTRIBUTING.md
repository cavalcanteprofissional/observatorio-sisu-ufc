# Contribuindo

Obrigado por contribuir com o Observatório SISU-UFC. Este documento resume o fluxo de trabalho e as convenções do repositório.

## Pré-requisitos

- Python 3.12
- Node.js 18+ para os testes de frontend
- Chart.js é carregado por CDN; não há `package.json`, bundler nem etapa de build

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
python -m pip install -r requirements-analise.txt
```

## Fluxo de trabalho

1. Crie um branch a partir de `main`.
2. Faça alterações pequenas e focadas; prefira um assunto por commit.
3. Atualize a documentação relacionada à mudança.
4. Rode os testes e as verificações listadas abaixo.
5. Abra um pull request descrevendo o problema, a solução e as ressalvas metodológicas, quando houver.

## Dados

- `data/notas_corte.csv` é a fonte canônica; nunca edite `data/notas_corte.json` manualmente.
- Regere o JSON derivado e os modelos a partir da pipeline:

```bash
python -m etl.main
python -m analise.modelos
```

- Se a coleta falhar, `data/issue_payload.md` é gerado e a base anterior é preservada.
- `python -m analise.modelos --dry-run` valida e imprime o resumo sem gravar o JSON.
- Novas colunas ou mudanças de significado exigem atualização de `docs/DATA_DICTIONARY.md`, `docs/ALTERACOES_DADOS.md` e `schema_version`.

## Testes e verificações

```bash
python -m pytest -q
node --test tests/test_analise_filtros.js tests/test_filtros.js tests/test_estatistica.js
node --check assets/app.js
node --check assets/filtros.js
node --check assets/filtros-analise.js
node --check assets/analise.js
node --check assets/estatistica.js
git diff --check
```

Os mesmos comandos rodam no workflow `.github/workflows/tests.yml` em pushes, pull requests e execuções manuais.

Para conferir as páginas localmente, use HTTP porque os dados são carregados com `fetch`:

```bash
python -m http.server 8000
# abra http://localhost:8000/ e http://localhost:8000/analise.html
```

Para checks automatizados de UI com Playwright, instale o navegador em diretório temporário, fora do repositório, para não criar `package.json` no projeto. Os checks cobrem filtros de curso, URL, estados vazios e geometria/contraste do rodapé; a confirmação visual final continua pendente e deve ser registrada em `TODO.md`.

## Convenções de código

- Frontend sem framework: HTML semântico, CSS com os tokens de `assets/style.css`, JavaScript vanilla e módulos UMD para helpers puros.
- Helpers testáveis no Node devem expor `module.exports` e também uma variável global no navegador, como `assets/filtros.js`, `assets/filtros-analise.js` e `assets/estatistica.js`.
- Gráficos usam Chart.js 4.4.1; quando uma biblioteca não estiver disponível, a tabela e os indicadores devem continuar funcionando.
- A análise avançada separa responsabilidades: `analise/modelos.py` pré-computa modelos estatísticos; `assets/analise.js` lida com estado, renderização e contém os helpers puros usados na página; `assets/estatistica.js` mantém a mesma implementação como fonte testável no Node; `assets/filtros-analise.js` cuida de cursos, contadores e querystring.
- O rodapé das páginas segue o padrão do Linktree Cavalcante e reaproveita o `.container` do site, com `flex-wrap` para acomodar qualquer viewport; a assinatura em `assets/images/assinatura-lucas.png` é invertida via CSS para o tema claro.
- Respeite as ressalvas de cotas, turnos e fontes descritas em `docs/COTAS_SISU.md` e `docs/DIVERGENCIAS_E_DUVIDAS.md`. Em caso de dúvida, o edital vigente prevalece.

## Commits e changelog

- Use mensagens no estilo `feat:`, `fix:`, `docs:` ou `chore:`, em português e no imperativo.
- Mudanças relevantes de código, dados ou documentação devem entrar em `CHANGELOG.md`, em `Unreleased`.
- Não comite credenciais, tokens, arquivos temporários ou downloads em cache.

## Licença

O código é distribuído sob a licença MIT descrita em `LICENSE`. Os dados são públicos e oriundos de fontes oficiais da UFC e do MEC; cada registro mantém links para a fonte e o projeto não concede direitos sobre essas fontes.

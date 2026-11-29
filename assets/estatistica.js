(function (root, factory) {
  'use strict';
  const api = factory();
  root.Estatistica = api;
  root.estatistica = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function depurados(valores) {
    return valores
      .map((valor) => (valor === null || valor === undefined || valor === '' ? null : Number(valor)))
      .filter((valor) => valor !== null && Number.isFinite(valor));
  }

  function media(valores) {
    const itens = depurados(valores);
    if (!itens.length) return null;
    return itens.reduce((soma, valor) => soma + valor, 0) / itens.length;
  }

  function mediana(valores) {
    const itens = depurados(valores).slice().sort((a, b) => a - b);
    if (!itens.length) return null;
    const meio = Math.floor(itens.length / 2);
    return itens.length % 2 ? itens[meio] : (itens[meio - 1] + itens[meio]) / 2;
  }

  function desvioPadrao(valores) {
    const itens = depurados(valores);
    if (itens.length < 2) return null;
    const centro = media(itens);
    const soma = itens.reduce((total, valor) => total + (valor - centro) ** 2, 0);
    return Math.sqrt(soma / (itens.length - 1));
  }

  function quantil(valores, probabilidade) {
    const itens = depurados(valores).slice().sort((a, b) => a - b);
    if (!itens.length) return null;
    if (itens.length === 1) return itens[0];
    const posicao = (itens.length - 1) * probabilidade;
    const inferior = Math.floor(posicao);
    const superior = Math.ceil(posicao);
    if (inferior === superior) return itens[inferior];
    return itens[inferior] + (itens[superior] - itens[inferior]) * (posicao - inferior);
  }

  function paresValidos(x, y) {
    const pares = [];
    for (let indice = 0; indice < Math.min(x.length, y.length); indice += 1) {
      const a = x[indice];
      const b = y[indice];
      if (a === null || a === undefined || b === null || b === undefined) continue;
      const numeroA = Number(a);
      const numeroB = Number(b);
      if (!Number.isFinite(numeroA) || !Number.isFinite(numeroB)) continue;
      pares.push([numeroA, numeroB]);
    }
    return pares;
  }

  function pearson(x, y) {
    const pares = paresValidos(x, y);
    const n = pares.length;
    if (n < 3) return null;
    const mx = pares.reduce((soma, par) => soma + par[0], 0) / n;
    const my = pares.reduce((soma, par) => soma + par[1], 0) / n;
    let numerador = 0;
    let somaX = 0;
    let somaY = 0;
    for (const [a, b] of pares) {
      numerador += (a - mx) * (b - my);
      somaX += (a - mx) ** 2;
      somaY += (b - my) ** 2;
    }
    if (!somaX || !somaY) return null;
    return { r: Math.max(-1, Math.min(1, numerador / Math.sqrt(somaX * somaY))), n };
  }

  function postos(valores) {
    const itens = depurados(valores)
      .map((valor, indice) => ({ valor, indice }))
      .sort((a, b) => a.valor - b.valor);
    const resultado = new Array(itens.length);
    let posicao = 0;
    while (posicao < itens.length) {
      let fim = posicao;
      while (fim + 1 < itens.length && itens[fim + 1].valor === itens[posicao].valor) fim += 1;
      const posto = (posicao + fim) / 2 + 1;
      for (let indice = posicao; indice <= fim; indice += 1) resultado[itens[indice].indice] = posto;
      posicao = fim + 1;
    }
    return resultado;
  }

  function spearman(x, y) {
    const pares = paresValidos(x, y);
    if (pares.length < 3) return null;
    const postosX = postos(pares.map((par) => par[0]));
    const postosY = postos(pares.map((par) => par[1]));
    const resultado = pearson(postosX, postosY);
    return resultado ? { r: resultado.r, n: resultado.n } : null;
  }

  function caixaQuartis(valores) {
    const itens = depurados(valores).slice().sort((a, b) => a - b);
    if (!itens.length) return null;
    const q1 = quantil(itens, 0.25);
    const q2 = quantil(itens, 0.5);
    const q3 = quantil(itens, 0.75);
    const amplitude = q3 - q1;
    const inferior = q1 - 1.5 * amplitude;
    const superior = q3 + 1.5 * amplitude;
    const dentro = itens.filter((valor) => valor >= inferior && valor <= superior);
    return {
      n: itens.length,
      minimo: dentro.length ? dentro[0] : q1,
      maximo: dentro.length ? dentro[dentro.length - 1] : q3,
      q1,
      mediana: q2,
      q3,
      media: media(itens),
      outliers: itens.filter((valor) => valor < inferior || valor > superior),
    };
  }

  function acf(valores, maxLag = 10) {
    const itens = depurados(valores);
    const n = itens.length;
    const limite = Math.min(maxLag, Math.max(0, n - 1));
    if (n < 2) return [1];
    const centro = media(itens);
    const denominador = itens.reduce((soma, valor) => soma + (valor - centro) ** 2, 0);
    if (!denominador) return Array(limite + 1).fill(0);
    const resultados = [1];
    for (let lag = 1; lag <= limite; lag += 1) {
      let soma = 0;
      for (let indice = lag; indice < n; indice += 1) {
        soma += (itens[indice] - centro) * (itens[indice - lag] - centro);
      }
      resultados.push(soma / denominador);
    }
    return resultados;
  }

  function pacf(valores, maxLag = 10) {
    const correlacoes = acf(valores, maxLag);
    const limite = correlacoes.length - 1;
    const resultados = [1];
    const coeficientes = Array.from({ length: limite + 1 }, () => Array(limite + 1).fill(0));
    for (let ordem = 1; ordem <= limite; ordem += 1) {
      let numerador = correlacoes[ordem];
      let denominador = 1;
      for (let indice = 1; indice < ordem; indice += 1) {
        numerador -= coeficientes[ordem - 1][indice] * correlacoes[ordem - indice];
        denominador -= coeficientes[ordem - 1][indice] * correlacoes[indice];
      }
      const parcial = Math.abs(denominador) < 1e-12 ? 0 : numerador / denominador;
      coeficientes[ordem][ordem] = parcial;
      for (let indice = 1; indice < ordem; indice += 1) {
        coeficientes[ordem][indice] =
          coeficientes[ordem - 1][indice] - parcial * coeficientes[ordem - 1][ordem - indice];
      }
      resultados.push(Math.max(-1, Math.min(1, parcial)));
    }
    return resultados;
  }

  function banda(n, nivel = 0.95) {
    const z = { 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 }[nivel] || 1.96;
    return n > 1 ? z / Math.sqrt(n) : 1;
  }

  function histograma(valores, quantidade = 12) {
    const itens = depurados(valores);
    if (!itens.length) return { limites: [], contagens: [] };
    const minimo = Math.min(...itens);
    const maximo = Math.max(...itens);
    if (minimo === maximo) return { limites: [{ inicio: minimo, fim: maximo, centro: minimo }], contagens: [itens.length] };
    const largura = (maximo - minimo) / quantidade;
    const limites = Array.from({ length: quantidade }, (_, indice) => ({
      inicio: minimo + indice * largura,
      fim: minimo + (indice + 1) * largura,
      centro: minimo + (indice + 0.5) * largura,
    }));
    const contagens = Array(quantidade).fill(0);
    for (const valor of itens) {
      const indice = Math.min(quantidade - 1, Math.floor((valor - minimo) / largura));
      contagens[indice] += 1;
    }
    return { limites, contagens };
  }

  function kde(valores, quantidade = 64) {
    const itens = depurados(valores);
    if (!itens.length) return [];
    const minimo = Math.min(...itens);
    const maximo = Math.max(...itens);
    if (minimo === maximo) return [{ x: minimo, y: 1 }];
    const desvio = desvioPadrao(itens) || (maximo - minimo) / 4;
    const amplitudeInterquartil = quantil(itens, 0.75) - quantil(itens, 0.25);
    const largura = 0.9 * Math.min(desvio, amplitudeInterquartil / 1.34 || desvio) * itens.length ** -0.2;
    const suavizacao = largura > 0 ? largura : (maximo - minimo) / quantidade;
    const passo = (maximo - minimo) / (quantidade - 1);
    const constante = 1 / (itens.length * suavizacao * Math.sqrt(2 * Math.PI));
    return Array.from({ length: quantidade }, (_, indice) => {
      const x = minimo + indice * passo;
      const y = itens.reduce(
        (soma, valor) => soma + Math.exp(-0.5 * ((x - valor) / suavizacao) ** 2),
        0
      ) * constante;
      return { x, y };
    });
  }

  function normalQuantil(probabilidade) {
    if (!(probabilidade > 0 && probabilidade < 1)) return null;
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    const limiteInferior = 0.02425;
    if (probabilidade < limiteInferior) {
      const q = Math.sqrt(-2 * Math.log(probabilidade));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (probabilidade > 1 - limiteInferior) return -normalQuantil(1 - probabilidade);
    const q = probabilidade - 0.5;
    const r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  function correlacionarSeries(series, opcoes = {}) {
    const metodo = opcoes.metodo === 'spearman' ? spearman : pearson;
    const minimo = opcoes.minimo || 10;
    const ids = series.map((serie) => serie.id);
    const rotulos = series.map((serie) => serie.rotulo);
    const matriz = series.map(() => series.map(() => null));
    const pares = [];
    for (let i = 0; i < series.length; i += 1) {
      matriz[i][i] = { r: 1, n: depurados(series[i].valores).length };
      for (let j = i + 1; j < series.length; j += 1) {
        const resultado = metodo(series[i].valores, series[j].valores);
        if (!resultado || resultado.n < minimo) continue;
        matriz[i][j] = resultado;
        matriz[j][i] = resultado;
        pares.push({ i, j, r: resultado.r, n: resultado.n });
      }
    }
    pares.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
    return { ids, rotulos, matriz, pares };
  }

  function indiceMelhorAicc(melhores) {
    if (!Array.isArray(melhores) || !melhores.length) return -1;
    let indice = -1;
    let menor = Infinity;
    for (let posicao = 0; posicao < melhores.length; posicao += 1) {
      const detalhes = melhores[posicao];
      const bruto = detalhes && detalhes.aicc;
      if (bruto === null || bruto === undefined || bruto === '') continue;
      const valor = Number(bruto);
      if (!Number.isFinite(valor) || valor >= menor) continue;
      menor = valor;
      indice = posicao;
    }
    return indice;
  }

  return {
    acf,
    banda,
    caixaQuartis,
    correlacionarSeries,
    depurados,
    indiceMelhorAicc,
    desvioPadrao,
    histograma,
    kde,
    media,
    mediana,
    normalQuantil,
    pacf,
    pearson,
    quantil,
    spearman,
  };
});

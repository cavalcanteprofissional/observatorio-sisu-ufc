const CAMINHO_MODELOS = 'data/analise_avancada.json';
const CAMINHO_REGISTROS = 'data/notas_corte.json';
const E = (function () {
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
}());

const CORES_GRAFICO = [
  '#0b6e4f', '#274c9b', '#a15b20', '#7a3b8f', '#b03a5b', '#1f7a8c',
  '#8a6d3b', '#3f6f2b', '#6b4c9a', '#a0522d', '#2f6f6f', '#8b3a62',
];

const estado = Object.assign(FiltrosAnalise.novoEstado(), {
  carregado: false,
  modelos: null,
  series: [],
  registros: [],
  dominios: {},
  avisosUrl: [],
  graficos: {},
});

let eventosInstalados = false;
let eventosBasicosInstalados = false;

function porId(id) {
  return document.getElementById(id);
}

function numero(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const convertido = Number(valor);
  if (!Number.isFinite(convertido)) return '—';
  return convertido.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function anunciar(texto) {
  porId('anuncio').textContent = texto;
}

const IDS_GRAFICOS = [
  'grafico-ajuste',
  'grafico-acf',
  'grafico-decomposicao',
  'grafico-residuos-hist',
  'grafico-residuos-qq',
  'grafico-residuos-acf',
  'grafico-boxplot',
  'grafico-violino',
];

const CONTEXTOS_GRAFICOS = {
  'grafico-ajuste': 'ajuste-contexto',
  'grafico-acf': 'acf-contexto',
  'grafico-decomposicao': 'decomposicao-contexto',
  'grafico-residuos-hist': 'residuos-contexto',
  'grafico-residuos-qq': 'residuos-contexto',
  'grafico-residuos-acf': null,
  'grafico-boxplot': 'boxplot-contexto',
  'grafico-violino': 'violino-contexto',
};

const IDS_CONTROLES = [
  'serie', 'frequencia', 'modelo', 'vista', 'todos-cursos', 'busca-cursos',
  'limpar-cursos', 'ano-inicio', 'ano-fim', 'metodo', 'minimo', 'quantidade',
  'busca-correlacao', 'resetar', 'exportar-serie', 'exportar-modelo',
];

function definirAriaGrafico(id, texto) {
  const canvas = porId(id);
  if (canvas) canvas.setAttribute('aria-label', texto);
}

function mostrarVazio(canvasId, mensagem, contextoId) {
  const canvas = porId(canvasId);
  if (!canvas) return;
  const area = canvas.parentElement;
  let vazio = area.querySelector('.grafico-vazio');
  if (!vazio) {
    vazio = document.createElement('p');
    vazio.className = 'grafico-vazio';
    vazio.setAttribute('role', 'status');
    area.appendChild(vazio);
  }
  vazio.textContent = mensagem;
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  if (contextoId && porId(contextoId)) porId(contextoId).textContent = mensagem;
  definirAriaGrafico(canvasId, mensagem);
}

function limparVazio(canvasId) {
  const canvas = porId(canvasId);
  if (!canvas) return;
  canvas.hidden = false;
  canvas.removeAttribute('aria-hidden');
  const vazio = canvas.parentElement.querySelector('.grafico-vazio');
  if (vazio) vazio.remove();
}

function prepararGraficos() {
  for (const id of IDS_GRAFICOS) limparVazio(id);
}

function periodoGrafico() {
  return `${estado.anoInicio || '—'}–${estado.anoFim || '—'}`;
}

function registrarAvisos(itens) {
  const caixa = porId('aviso');
  const avisos = itens.filter(Boolean);
  caixa.innerHTML = '';
  if (!avisos.length) {
    caixa.hidden = true;
    return;
  }
  caixa.hidden = false;
  caixa.dataset.nivel = avisos.some((item) => item && item.nivel === 'erro')
    ? 'erro'
    : (avisos.some((item) => item && item.nivel === 'atencao') ? 'atencao' : 'info');
  const textos = avisos.map((item) => (typeof item === 'string' ? item : item.texto));
  if (textos.length === 1) {
    const paragrafo = document.createElement('p');
    paragrafo.textContent = textos[0];
    caixa.appendChild(paragrafo);
    return;
  }
  const paragrafo = document.createElement('p');
  paragrafo.textContent = 'Avisos metodológicos:';
  const lista = document.createElement('ul');
  for (const texto of textos) {
    const item = document.createElement('li');
    item.textContent = texto;
    lista.appendChild(item);
  }
  caixa.append(paragrafo, lista);
}

function criarKpi(label, valor, meta) {
  const artigo = document.createElement('article');
  artigo.className = 'card kpi';
  const titulo = document.createElement('p');
  titulo.className = 'kpi-label';
  titulo.textContent = label;
  const forte = document.createElement('p');
  forte.className = 'kpi-valor';
  forte.textContent = valor;
  artigo.append(titulo, forte);
  if (meta) {
    const rodape = document.createElement('p');
    rodape.className = 'kpi-delta';
    rodape.textContent = meta;
    artigo.appendChild(rodape);
  }
  return artigo;
}

function serieAtual() {
  return estado.series.find((serie) => serie.id === estado.serieId) || estado.series[0];
}

function modeloAtual() {
  const serie = serieAtual();
  if (!serie) return null;
  return serie.modelos[estado.frequencia] || serie.modelos.anual;
}

function detalheAtual() {
  const modelo = modeloAtual();
  if (!modelo) return null;
  const indice = Math.max(0, Math.min(estado.modeloIndex, modelo.melhores.length - 1));
  return modelo.melhores[indice];
}

function formatarOrdem(detalhes) {
  const base = `ARIMA(${detalhes.ordem.join(',')})`;
  const sazonal = detalhes.sazonal;
  if (!sazonal.slice(0, 3).some(Boolean)) return base;
  return `${base} + SARIMA(${sazonal.slice(0, 3).join(',')})[m=${sazonal[3]}]`;
}

function rotuloSerie(serie) {
  return `${serie.curso} · ${serie.modalidade} · ${serie.turno}`;
}

function destruirGraficos() {
  for (const grafico of Object.values(estado.graficos)) {
    if (grafico && typeof grafico.destroy === 'function') grafico.destroy();
  }
  estado.graficos = {};
}

function opcoesComuns(xTitulo, opcoes = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: opcoes.legend !== false,
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, padding: 12 },
      },
      tooltip: opcoes.tooltip || {},
    },
    scales: {
      x: {
        title: { display: true, text: xTitulo },
        grid: { display: false },
        ticks: { maxRotation: 45, minRotation: 0, autoSkip: true, maxTicksLimit: 18 },
      },
      y: {
        title: {
          display: true,
          text: Object.prototype.hasOwnProperty.call(opcoes, 'yTitulo') ? opcoes.yTitulo : 'Nota de corte',
        },
        grid: { color: 'rgba(10, 40, 30, .07)' },
      },
    },
  };
}

const pluginBandaIC = {
  id: 'bandaIC',
  beforeDatasetsDraw(chart) {
    const faixa = chart.$ic;
    if (!faixa || !faixa.li.length) return;
    const escalaX = chart.scales.x;
    const escalaY = chart.scales.y;
    if (!escalaX || !escalaY) return;
    const contexto = chart.ctx;
    contexto.save();
    contexto.beginPath();
    let primeiro = true;
    for (let indice = 0; indice < faixa.li.length; indice += 1) {
      const x = escalaX.getPixelForValue(faixa.inicio + 1 + indice);
      const y = escalaY.getPixelForValue(faixa.li[indice]);
      if (primeiro) { contexto.moveTo(x, y); primeiro = false; } else { contexto.lineTo(x, y); }
    }
    for (let indice = faixa.ls.length - 1; indice >= 0; indice -= 1) {
      const x = escalaX.getPixelForValue(faixa.inicio + 1 + indice);
      const y = escalaY.getPixelForValue(faixa.ls[indice]);
      contexto.lineTo(x, y);
    }
    contexto.closePath();
    contexto.fillStyle = 'rgba(176, 58, 91, .12)';
    contexto.fill();
    contexto.restore();
  },
};

const pluginBandas = {
  id: 'bandasACF',
  beforeDatasetsDraw(chart) {
    const banda = chart.$banda;
    if (!banda || !chart.scales.y) return;
    const contexto = chart.ctx;
    contexto.save();
    contexto.setLineDash([5, 4]);
    contexto.strokeStyle = 'rgba(82, 100, 94, .7)';
    for (const valor of [-banda, banda]) {
      const y = chart.scales.y.getPixelForValue(valor);
      contexto.beginPath();
      contexto.moveTo(chart.chartArea.left, y);
      contexto.lineTo(chart.chartArea.right, y);
      contexto.stroke();
    }
    contexto.restore();
  },
};

const pluginCaixas = {
  id: 'caixas',
  afterDatasetsDraw(chart) {
    const caixas = chart.$caixas;
    if (!caixas || !chart.scales.x || !chart.scales.y) return;
    const contexto = chart.ctx;
    const escalaX = chart.scales.x;
    const escalaY = chart.scales.y;
    const largura = Math.max(8, Math.min(38, (escalaX.width / caixas.length) * 0.55));
    contexto.save();
    caixas.forEach((caixa, indice) => {
      const x = escalaX.getPixelForValue(indice);
      const y = (valor) => escalaY.getPixelForValue(valor);
      contexto.strokeStyle = '#52645e';
      contexto.fillStyle = 'rgba(11, 110, 79, .18)';
      contexto.lineWidth = 1.5;
      contexto.beginPath();
      contexto.moveTo(x, y(caixa.minimo));
      contexto.lineTo(x, y(caixa.maximo));
      contexto.stroke();
      for (const valor of [caixa.minimo, caixa.maximo]) {
        contexto.beginPath();
        contexto.moveTo(x - largura / 3, y(valor));
        contexto.lineTo(x + largura / 3, y(valor));
        contexto.stroke();
      }
      const topo = y(caixa.q3);
      const base = y(caixa.q1);
      contexto.fillRect(x - largura / 2, topo, largura, Math.max(1, base - topo));
      contexto.strokeRect(x - largura / 2, topo, largura, Math.max(1, base - topo));
      contexto.beginPath();
      contexto.strokeStyle = '#07553d';
      contexto.lineWidth = 2.5;
      contexto.moveTo(x - largura / 2, y(caixa.mediana));
      contexto.lineTo(x + largura / 2, y(caixa.mediana));
      contexto.stroke();
      contexto.beginPath();
      contexto.fillStyle = '#b03a5b';
      contexto.arc(x, y(caixa.media), 3, 0, Math.PI * 2);
      contexto.fill();
      contexto.fillStyle = '#52645e';
      for (const valor of caixa.outliers) {
        contexto.beginPath();
        contexto.arc(x, y(valor), 2, 0, Math.PI * 2);
        contexto.fill();
      }
    });
    contexto.restore();
  },
};

const pluginViolinos = {
  id: 'violinos',
  beforeDatasetsDraw(chart) {
    const grupos = chart.$violinos;
    if (!grupos || !grupos.length) return;
    const contexto = chart.ctx;
    const maiorDensidade = Math.max(
      1e-9,
      ...grupos.map((grupo) => Math.max(...grupo.densidade.map((ponto) => ponto.y), 1e-9))
    );
    const meiaLargura = Math.max(8, Math.min(30, (chart.scales.x.width / grupos.length) * 0.32));
    contexto.save();
    grupos.forEach((grupo, indice) => {
      const x = chart.scales.x.getPixelForValue(indice);
      contexto.beginPath();
      grupo.densidade.forEach((ponto, posicao) => {
        const px = x + meiaLargura * (ponto.y / maiorDensidade);
        const py = chart.scales.y.getPixelForValue(ponto.x);
        if (posicao === 0) contexto.moveTo(px, py); else contexto.lineTo(px, py);
      });
      for (let posicao = grupo.densidade.length - 1; posicao >= 0; posicao -= 1) {
        const ponto = grupo.densidade[posicao];
        contexto.lineTo(x - meiaLargura * (ponto.y / maiorDensidade), chart.scales.y.getPixelForValue(ponto.x));
      }
      contexto.closePath();
      contexto.fillStyle = 'rgba(39, 76, 155, .16)';
      contexto.strokeStyle = 'rgba(39, 76, 155, .55)';
      contexto.fill();
      contexto.stroke();
    });
    contexto.restore();
  },
  afterDatasetsDraw(chart) {
    const grupos = chart.$violinos;
    if (!grupos) return;
    const contexto = chart.ctx;
    contexto.save();
    contexto.fillStyle = 'rgba(7, 85, 61, .45)';
    grupos.forEach((grupo, indice) => {
      const x = chart.scales.x.getPixelForValue(indice);
      grupo.valores.forEach((valor, posicao) => {
        const deslocamento = (((posicao * 37 + indice * 13) % 97) / 97 - 0.5) * 10;
        contexto.beginPath();
        contexto.arc(x + deslocamento, chart.scales.y.getPixelForValue(valor), 1.8, 0, Math.PI * 2);
        contexto.fill();
      });
    });
    contexto.restore();
  },
};

function montarSeries() {
  const seletor = porId('serie');
  seletor.innerHTML = '';
  const series = estado.series.slice().sort((a, b) => rotuloSerie(a).localeCompare(rotuloSerie(b), 'pt-BR'));
  for (const serie of series) {
    const opcao = document.createElement('option');
    opcao.value = serie.id;
    opcao.textContent = rotuloSerie(serie);
    seletor.appendChild(opcao);
  }
}

function cursosDisponiveis() {
  return Array.isArray(estado.dominios.cursos) ? estado.dominios.cursos : [];
}

function aplicarBuscaCursos(valor) {
  const termo = String(valor || '').trim().toLocaleLowerCase('pt-BR');
  const area = porId('opcoes-cursos');
  const itens = area.querySelectorAll('.filtro-opcao');
  for (const opcao of itens) {
    opcao.hidden = !opcao.textContent.toLocaleLowerCase('pt-BR').includes(termo);
  }
  let aviso = area.querySelector('.filtro-busca-vazio');
  if (![...itens].some((opcao) => !opcao.hidden)) {
    if (!aviso) {
      aviso = document.createElement('p');
      aviso.className = 'filtro-busca-vazio';
      aviso.setAttribute('role', 'status');
      area.appendChild(aviso);
    }
    aviso.textContent = `Nenhum curso encontrado para “${String(valor || '').trim()}”.`;
  } else if (aviso) {
    aviso.remove();
  }
}

function atualizarFiltroCursos() {
  const cursos = cursosDisponiveis();
  const selecionados = estado.cursos.modo === 'custom' ? estado.cursos.valores : cursos;
  const contagens = FiltrosAnalise.contagens(estado, estado.series);
  for (const opcao of porId('opcoes-cursos').querySelectorAll('.filtro-opcao')) {
    const caixa = opcao.querySelector('input');
    const curso = caixa.value;
    const quantidade = contagens.get(curso) || 0;
    const marcada = selecionados.includes(curso);
    caixa.checked = marcada;
    caixa.disabled = quantidade === 0 && !marcada;
    opcao.classList.toggle('selecionada', marcada);
    opcao.classList.toggle('sem-resultados', caixa.disabled);
    opcao.querySelector('[data-contagem]').textContent = String(quantidade);
  }
  const todos = estado.cursos.modo === 'todos';
  const botaoTodos = porId('todos-cursos');
  botaoTodos.setAttribute('aria-pressed', String(todos));
  const botaoLimpar = porId('limpar-cursos');
  botaoLimpar.disabled = todos;
  botaoLimpar.setAttribute('aria-disabled', String(todos));
  const resumo = porId('resumo-cursos');
  resumo.replaceChildren();
  for (const item of FiltrosAnalise.resumoCursos(estado.cursos)) {
    const chip = document.createElement('span');
    chip.className = 'chip-resumo';
    chip.textContent = item;
    resumo.appendChild(chip);
  }
  porId('resumo-filtros-analise').textContent = todos
    ? `${cursos.length} curso(s) disponíveis · todos selecionados.`
    : `${estado.cursos.valores.length} curso(s) selecionado(s).`;
}

function montarFiltroCursos() {
  const area = porId('opcoes-cursos');
  area.replaceChildren();
  for (const curso of cursosDisponiveis()) {
    const rotulo = document.createElement('label');
    rotulo.className = 'filtro-opcao';
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.value = curso;
    const texto = document.createElement('span');
    texto.className = 'filtro-opcao-texto';
    texto.textContent = curso;
    const contagem = document.createElement('span');
    contagem.className = 'filtro-contagem';
    contagem.dataset.contagem = '';
    rotulo.append(caixa, texto, contagem);
    area.appendChild(rotulo);
  }
  atualizarFiltroCursos();
  aplicarBuscaCursos(porId('busca-cursos').value);
}

function montarAnos() {
  if (!estado.anos.length) return;
  for (const id of ['ano-inicio', 'ano-fim']) {
    const seletor = porId(id);
    seletor.innerHTML = '';
    for (const ano of estado.anos) {
      const opcao = document.createElement('option');
      opcao.value = ano;
      opcao.textContent = ano;
      seletor.appendChild(opcao);
    }
  }
}

function montarModelos() {
  const modelo = modeloAtual();
  const seletor = porId('modelo');
  seletor.innerHTML = '';
  if (!modelo) return;
  modelo.melhores.forEach((detalhes, indice) => {
    const opcao = document.createElement('option');
    opcao.value = String(indice);
    opcao.textContent = `${formatarOrdem(detalhes)} · AICc ${numero(detalhes.aicc)}`;
    seletor.appendChild(opcao);
  });
  estado.modeloIndex = Math.max(0, Math.min(estado.modeloIndex, modelo.melhores.length - 1));
  seletor.value = String(estado.modeloIndex);
}

function atualizarFrequencia() {
  const serie = serieAtual();
  const opcao = porId('frequencia').querySelector('option[value="semestral"]');
  const disponivel = Boolean(serie && serie.modelos.semestral);
  opcao.disabled = !disponivel;
  if (!disponivel && estado.frequencia === 'semestral') {
    estado.frequencia = 'anual';
    porId('frequencia').value = 'anual';
  }
}

function sincronizarUrl() {
  const primeira = estado.series[0];
  const consulta = FiltrosAnalise.paraQueryString(estado, estado.dominios, primeira ? primeira.id : '');
  try {
    const sufixo = consulta ? `?${consulta}` : '';
    const destino = `${location.pathname}${sufixo}${location.hash}`;
    if (`${location.pathname}${location.search}${location.hash}` !== destino) {
      history.replaceState(null, '', destino);
    }
  } catch (erro) {
    return;
  }
}

function aplicarQueryString() {
  const primeira = estado.series[0];
  estado.dominios = FiltrosAnalise.dominios(estado.series);
  Object.assign(estado, FiltrosAnalise.deQueryString(location.search, estado.dominios, primeira ? primeira.id : ''));
  estado.avisosUrl = FiltrosAnalise.parametrosInvalidos(location.search, estado.dominios);
  atualizarFrequencia();
  aplicarValoresControles();
  montarModelos();
}

function registrarAvisosRender() {
  const serie = serieAtual();
  const itens = [...(estado.modelos ? estado.modelos.avisos : [])];
  if (estado.avisosUrl.length) {
    const primeiros = estado.avisosUrl.slice(0, 3).join(', ');
    const restantes = estado.avisosUrl.length - 3;
    itens.push({
      texto: `Parâmetros da URL ignorados: ${primeiros}${restantes > 0 ? ` e +${restantes}` : ''}.`,
      nivel: 'atencao',
    });
  }
  if (serie) itens.push(...serie.avisos);
  if (estado.frequencia === 'semestral') {
    itens.push({
      texto: 'SARIMA m=2 é didático: o 2º semestre aparece em poucas edições e com registros esparsos.',
      nivel: 'atencao',
    });
  }
  if (!modeloAtual()) {
    itens.push({ texto: 'Esta série não possui modelo ajustado para a frequência selecionada.', nivel: 'erro' });
  }
  if (typeof Chart === 'undefined') {
    itens.push({ texto: 'Chart.js indisponível: os gráficos não foram desenhados, mas os dados seguem acessíveis.', nivel: 'info' });
  }
  registrarAvisos(itens);
}

function renderKpis() {
  const conteudo = porId('kpis');
  conteudo.innerHTML = '';
  const modelo = modeloAtual();
  const detalhes = detalheAtual();
  if (!modelo || !detalhes) return;
  const validacao = detalhes.validacao;
  const ajuste = detalhes.ajuste || [];
  const ultimoAjuste = ajuste.length ? ajuste[ajuste.length - 1] : null;
  const observado = modelo.valores[modelo.valores.length - 1];
  conteudo.append(
    criarKpi('Observações', String(modelo.valores.length), `${modelo.periodos[0]} a ${modelo.periodos[modelo.periodos.length - 1]}`),
    criarKpi('Ordem selecionada', formatarOrdem(detalhes), `${modelo.quantidade_candidatos} candidatos avaliados`),
    criarKpi('AICc', numero(detalhes.aicc), `AIC ${numero(detalhes.aic)} · BIC ${numero(detalhes.bic)}`),
    criarKpi('Último ajuste vs. observado', numero(ultimoAjuste), `observado ${numero(observado)}`),
    criarKpi('MAPE (holdout)', validacao && validacao.mape !== null ? `${numero(validacao.mape)}%` : '—', validacao ? `${validacao.passagens} última(s) edição(ões)` : 'sem validação'),
    criarKpi('Ljung-Box (resíduos)', detalhes.ljung_box && detalhes.ljung_box.p !== null ? numero(detalhes.ljung_box.p) : '—', 'pValor; baixo indica autocorrelação residual'),
  );
}

function desenharAjuste() {
  const modelo = modeloAtual();
  const detalhes = detalheAtual();
  if (!modelo || !detalhes) {
    mostrarVazio('grafico-ajuste', 'Sem modelo ajustado para esta série e frequência.', 'ajuste-contexto');
    return;
  }
  if (typeof Chart === 'undefined') return;
  const previsao = detalhes.previsao || { media: [], li95: [], ls95: [] };
  const rotulos = [...modelo.periodos, ...previsao.periodos].map(String);
  const observados = Array(rotulos.length).fill(null);
  const ajustados = Array(rotulos.length).fill(null);
  const previstos = Array(rotulos.length).fill(null);
  modelo.valores.forEach((valor, indice) => {
    observados[indice] = valor;
    ajustados[indice] = detalhes.ajuste[indice] === undefined ? null : detalhes.ajuste[indice];
  });
  const inicio = modelo.periodos.length - 1;
  if (modelo.valores.length) previstos[inicio] = modelo.valores[modelo.valores.length - 1];
  previsao.media.forEach((valor, indice) => { previstos[inicio + 1 + indice] = valor; });

  const grafico = new Chart(porId('grafico-ajuste'), {
    type: 'line',
    data: {
      labels: rotulos,
      datasets: [
        { label: 'Observado', data: observados, borderColor: '#0b6e4f', backgroundColor: '#0b6e4f', tension: 0.15, pointRadius: 3, spanGaps: false },
        { label: 'Ajustado', data: ajustados, borderColor: '#274c9b', backgroundColor: '#274c9b', borderDash: [5, 4], tension: 0.15, pointRadius: 0, spanGaps: false },
        { label: 'Previsão', data: previstos, borderColor: '#b03a5b', backgroundColor: '#b03a5b', borderDash: [2, 3], tension: 0.15, pointRadius: 3, spanGaps: true },
      ],
    },
    options: opcoesComuns('Ano/semestre'),
    plugins: [pluginBandaIC],
  });
  grafico.$ic = { inicio, li: previsao.li95 || [], ls: previsao.ls95 || [] };
  estado.graficos.ajuste = grafico;
  porId('ajuste-contexto').textContent = `${formatarOrdem(detalhes)} · ic95% tracejado em vermelho · previsão de ${previsao.media.length} período(s).`;
  definirAriaGrafico('grafico-ajuste', `${rotuloSerie(serieAtual())} · observado, ajuste e previsão · ${periodoGrafico()}`);
}

function desenharCorrelograma(valores, canvasId, contextoId, titulo) {
  if (typeof Chart === 'undefined') return;
  const dados = E.depurados(valores);
  if (dados.length < 2) {
    mostrarVazio(canvasId, 'Sem observações suficientes para calcular ACF/PACF.', contextoId);
    return;
  }
  const limite = Math.min(10, Math.max(1, dados.length - 1));
  const funcao = E.acf;
  const funcaoParcial = E.pacf;
  const banda = E.banda(dados.length, 0.95);
  const rotulos = Array.from({ length: limite + 1 }, (_, indice) => `lag ${indice}`);
  const grafico = new Chart(porId(canvasId), {
    type: 'bar',
    data: {
      labels: rotulos,
      datasets: [
        { label: 'ACF', data: funcao(dados, limite), backgroundColor: 'rgba(11, 110, 79, .65)', borderRadius: 3 },
        { label: 'PACF', data: funcaoParcial(dados, limite), backgroundColor: 'rgba(39, 76, 155, .55)', borderRadius: 3 },
      ],
    },
    options: opcoesComuns('Defasagem', {
      yTitulo: 'Autocorrelação',
      tooltip: { callbacks: { label: (item) => `${item.dataset.label}: ${numero(item.parsed.y)}` } },
    }),
    plugins: [pluginBandas],
  });
  grafico.$banda = banda;
  estado.graficos[canvasId] = grafico;
  if (contextoId) {
    porId(contextoId).textContent = `${titulo} · n=${dados.length} · banda 95% ±${numero(banda)}.`;
  }
  definirAriaGrafico(canvasId, `${titulo} · ${rotuloSerie(serieAtual())} · ${periodoGrafico()}`);
}

function desenharDecomposicao() {
  const modelo = modeloAtual();
  if (!modelo) {
    mostrarVazio('grafico-decomposicao', 'Sem modelo para decompor nesta frequência.', 'decomposicao-contexto');
    return;
  }
  if (typeof Chart === 'undefined') return;
  const partes = modelo.decomposicao || { tendencia: [], sazonal: [] };
  const grafico = new Chart(porId('grafico-decomposicao'), {
    type: 'line',
    data: {
      labels: modelo.periodos.map(String),
      datasets: [
        { label: 'Observado', data: modelo.valores, borderColor: '#0b6e4f', backgroundColor: '#0b6e4f', pointRadius: 2, tension: 0.15 },
        { label: 'Tendência', data: partes.tendencia, borderColor: '#274c9b', backgroundColor: '#274c9b', pointRadius: 0, tension: 0.2, borderDash: [5, 4] },
        { label: 'Sazonal', data: partes.sazonal, borderColor: '#a15b20', backgroundColor: '#a15b20', pointRadius: 0, tension: 0.2 },
      ],
    },
    options: opcoesComuns('Ano/semestre'),
  });
  estado.graficos.decomposicao = grafico;
  const amplitude = E.depurados(partes.sazonal).map(Math.abs);
  porId('decomposicao-contexto').textContent = amplitude.length
    ? `Componente sazonal máximo: ${numero(Math.max(...amplitude))} ponto(s).`
    : 'Sem componente sazonal estimado.';
  definirAriaGrafico('grafico-decomposicao', `Tendência e sazonalidade · ${rotuloSerie(serieAtual())} · ${periodoGrafico()}`);
}

function desenharResiduos() {
  const detalhes = detalheAtual();
  const ids = ['grafico-residuos-hist', 'grafico-residuos-qq', 'grafico-residuos-acf'];
  if (!detalhes) {
    for (const id of ids) mostrarVazio(id, 'Selecione um modelo para visualizar os resíduos.');
    porId('residuos-contexto').textContent = '—';
    return;
  }
  const residuos = E.depurados(detalhes.residuos);
  if (!residuos.length) {
    for (const id of ids) mostrarVazio(id, 'Resíduos indisponíveis para este modelo.');
    porId('residuos-contexto').textContent = 'Resíduos indisponíveis.';
    return;
  }
  if (typeof Chart === 'undefined') return;
  const distribuicao = E.histograma(residuos, 12);
  const hist = new Chart(porId('grafico-residuos-hist'), {
    type: 'bar',
    data: {
      labels: distribuicao.limites.map((limite) => numero(limite.centro)),
      datasets: [{ label: 'Resíduos', data: distribuicao.contagens, backgroundColor: 'rgba(123, 59, 143, .6)', borderRadius: 3 }],
    },
    options: opcoesComuns('Resíduo', { legend: false, yTitulo: 'Frequência' }),
  });
  estado.graficos.histResiduos = hist;
  definirAriaGrafico('grafico-residuos-hist', `Histograma dos resíduos · ${formatarOrdem(detalhes)} · ${periodoGrafico()}`);
  porId('residuos-contexto').textContent = `Média ${numero(E.media(residuos))} · desvio ${numero(E.desvioPadrao(residuos))}.`;

  const ordenados = residuos.slice().sort((a, b) => a - b);
  const centro = E.media(residuos) || 0;
  const desvio = E.desvioPadrao(residuos) || 1;
  const pontos = ordenados.map((valor, indice) => ({
    x: E.normalQuantil((indice + 0.5) / ordenados.length),
    y: valor,
  })).filter((ponto) => ponto.x !== null);
  if (!pontos.length) {
    mostrarVazio('grafico-residuos-qq', 'Quantis normais indisponíveis para estes resíduos.');
  } else {
    const minimoX = Math.min(...pontos.map((ponto) => ponto.x));
    const maximoX = Math.max(...pontos.map((ponto) => ponto.x));
    const qq = new Chart(porId('grafico-residuos-qq'), {
      type: 'scatter',
      data: {
        datasets: [
          { label: 'Resíduos', data: pontos, backgroundColor: 'rgba(123, 59, 143, .7)', pointRadius: 3 },
          {
            label: 'Normal teórica',
            data: [{ x: minimoX, y: centro + desvio * minimoX }, { x: maximoX, y: centro + desvio * maximoX }],
            type: 'line',
            borderColor: '#b03a5b',
            borderDash: [5, 4],
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: opcoesComuns('Quantil normal teórico', { yTitulo: 'Resíduo' }),
    });
    estado.graficos.qq = qq;
    definirAriaGrafico('grafico-residuos-qq', `QQ-plot dos resíduos · ${formatarOrdem(detalhes)} · ${periodoGrafico()}`);
  }
  desenharCorrelograma(residuos, 'grafico-residuos-acf', null, 'ACF dos resíduos');
}

function gruposDistribuicao() {
  const campo = estado.modelos ? estado.modelos.campo_nota : 'nota_corte_chamada_regular';
  const inicio = Number(estado.anoInicio);
  const fim = Number(estado.anoFim);
  const selecionados = estado.registros.filter((registro) => {
    const ano = Number(registro.ano);
    if (ano < inicio || ano > fim) return false;
    if (!FiltrosAnalise.valorOk(estado.cursos, registro.curso)) return false;
    const nota = Number(registro[campo]);
    return Number.isFinite(nota);
  });
  const chave = estado.vista === 'ano' ? (registro) => String(registro.ano) : (registro) => registro.modalidade;
  const grupos = new Map();
  for (const registro of selecionados) {
    const rotulo = chave(registro);
    if (!grupos.has(rotulo)) grupos.set(rotulo, []);
    grupos.get(rotulo).push(Number(registro[campo]));
  }
  return [...grupos.entries()]
    .sort((a, b) => (estado.vista === 'ano' ? Number(a[0]) - Number(b[0]) : b[1].length - a[1].length))
    .map(([rotulo, valores]) => ({ rotulo, valores }));
}

function desenharBoxplot() {
  if (typeof Chart === 'undefined') return;
  const grupos = gruposDistribuicao();
  const caixas = grupos
    .map((grupo) => ({ rotulo: grupo.rotulo, ...E.caixaQuartis(grupo.valores) }))
    .filter((caixa) => caixa.q1 !== undefined && caixa.q1 !== null);
  if (!caixas.length) {
    mostrarVazio('grafico-boxplot', 'Sem notas válidas para o recorte selecionado.', 'boxplot-contexto');
    return;
  }
  const todos = caixas.flatMap((caixa) => [caixa.minimo, caixa.maximo, ...caixa.outliers]);
  const minimo = Math.min(...todos);
  const maximo = Math.max(...todos);
  const grafico = new Chart(porId('grafico-boxplot'), {
    type: 'bar',
    data: {
      labels: caixas.map((caixa) => caixa.rotulo),
      datasets: [{
        label: 'Quartil 1',
        data: caixas.map((caixa) => caixa.q1),
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        barPercentage: 0.6,
      }],
    },
    options: {
      ...opcoesComuns(estado.vista === 'ano' ? 'Ano' : 'Modalidade'),
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => {
              const caixa = caixas[item.dataIndex];
              return [
                `Q1 ${numero(caixa.q1)} · mediana ${numero(caixa.mediana)} · Q3 ${numero(caixa.q3)}`,
                `mín. ${numero(caixa.minimo)} · máx. ${numero(caixa.maximo)} · n=${caixa.n}`,
                `outliers: ${caixa.outliers.length}`,
              ];
            },
          },
        },
      },
      scales: {
        ...opcoesComuns('').scales,
        y: { ...opcoesComuns('').scales.y, suggestedMin: Math.floor((minimo - 10) / 10) * 10, suggestedMax: Math.ceil((maximo + 10) / 10) * 10 },
      },
    },
    plugins: [pluginCaixas],
  });
  grafico.$caixas = caixas;
  estado.graficos.boxplot = grafico;
  porId('boxplot-contexto').textContent = `${caixas.length} grupo(s) · linha = mediana · ponto vermelho = média · pontos pequenos = outliers.`;
  definirAriaGrafico('grafico-boxplot', `Boxplot das notas por ${estado.vista === 'ano' ? 'ano' : 'modalidade'} · ${periodoGrafico()}`);
}

function desenharViolino() {
  if (typeof Chart === 'undefined') return;
  const grupos = gruposDistribuicao();
  const violinos = grupos
    .map((grupo) => ({ rotulo: grupo.rotulo, valores: grupo.valores, densidade: E.kde(grupo.valores, 48) }))
    .filter((grupo) => grupo.densidade.length > 1);
  if (!violinos.length) {
    mostrarVazio('grafico-violino', 'Sem distribuições com densidade para o recorte selecionado.', 'violino-contexto');
    return;
  }
  const todos = violinos.flatMap((grupo) => grupo.valores);
  const minimo = Math.min(...todos);
  const maximo = Math.max(...todos);
  const grafico = new Chart(porId('grafico-violino'), {
    type: 'bar',
    data: {
      labels: violinos.map((grupo) => grupo.rotulo),
      datasets: [{
        label: 'Densidade',
        data: violinos.map((grupo) => E.mediana(grupo.valores)),
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        barPercentage: 0.6,
      }],
    },
    options: {
      ...opcoesComuns(estado.vista === 'ano' ? 'Ano' : 'Modalidade'),
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => `n=${violinos[item.dataIndex].valores.length} · mediana ${numero(E.mediana(violinos[item.dataIndex].valores))}`,
          },
        },
      },
      scales: {
        ...opcoesComuns('').scales,
        y: { ...opcoesComuns('').scales.y, suggestedMin: Math.floor((minimo - 10) / 10) * 10, suggestedMax: Math.ceil((maximo + 10) / 10) * 10 },
      },
    },
    plugins: [pluginViolinos],
  });
  grafico.$violinos = violinos;
  estado.graficos.violino = grafico;
  porId('violino-contexto').textContent = `${violinos.length} distribuição(ões) com densidade KDE e pontos jitter determinísticos.`;
  definirAriaGrafico('grafico-violino', `Violino e raincloud por ${estado.vista === 'ano' ? 'ano' : 'modalidade'} · ${periodoGrafico()}`);
}

function corRelacao(valor) {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return { fundo: '#fbfdfc', texto: '#96a49f' };
  const alvo = valor > 0 ? [11, 110, 79] : valor < 0 ? [43, 108, 176] : [244, 247, 246];
  const base = [244, 247, 246];
  const intensidade = Math.abs(valor);
  const canais = base.map((canal, indice) => Math.round(canal + (alvo[indice] - canal) * intensidade));
  const luminancia = 0.299 * canais[0] + 0.587 * canais[1] + 0.114 * canais[2];
  return {
    fundo: `rgb(${canais.join(',')})`,
    texto: luminancia < 150 ? '#ffffff' : '#16231f',
  };
}

function selecionarSeriesCorrelacao() {
  const termo = estado.busca.trim().toLocaleLowerCase('pt-BR');
  return FiltrosAnalise.filtrarSeries(estado, estado.series)
    .filter((serie) => {
      if (!termo) return true;
      return rotuloSerie(serie).toLocaleLowerCase('pt-BR').includes(termo);
    })
    .slice(0, estado.quantidade);
}

function alinharSeries(series) {
  const anos = estado.anos.filter((ano) => Number(ano) >= Number(estado.anoInicio) && Number(ano) <= Number(estado.anoFim));
  return series.map((serie) => {
    const porAno = new Map(serie.anos.map((ano, indice) => [ano, serie.valores[indice]]));
    return {
      id: serie.id,
      rotulo: rotuloSerie(serie),
      valores: anos.map((ano) => (porAno.has(ano) ? porAno.get(ano) : null)),
    };
  });
}

function desenharCalor() {
  const selecionadas = selecionarSeriesCorrelacao();
  const alinhadas = alinharSeries(selecionadas);
  const matriz = E.correlacionarSeries(alinhadas, { metodo: estado.metodo, minimo: estado.minimo });
  if (!alinhadas.length || !matriz.pares.length) {
    const area = porId('calor-matrix');
    area.innerHTML = '';
    const vazio = document.createElement('p');
    vazio.className = 'grafico-vazio calor-vazio';
    vazio.setAttribute('role', 'status');
    vazio.textContent = 'Sem pares com overlap mínimo para o recorte e o critério selecionados.';
    area.appendChild(vazio);
    porId('calor-contexto').textContent =
      `${estado.metodo === 'spearman' ? 'Spearman' : 'Pearson'} · ${alinhadas.length} série(s) · mínimo ${estado.minimo} ano(s) em comum · nenhum par calculado.`;
    const lista = porId('calor-pares');
    lista.innerHTML = '';
    const paragrafo = document.createElement('p');
    paragrafo.className = 'nota-rodape';
    paragrafo.textContent = 'Nenhuma correlação atinge o overlap mínimo. Aumente o período ou reduza o mínimo.';
    lista.appendChild(paragrafo);
    return;
  }
  const tabela = document.createElement('table');
  tabela.className = 'calor-tabela';
  const cabecalho = document.createElement('thead');
  const linhaCabecalho = document.createElement('tr');
  const canto = document.createElement('th');
  canto.className = 'calor-eixo';
  canto.textContent = 'Séries';
  linhaCabecalho.appendChild(canto);
  matriz.rotulos.forEach((rotulo) => {
    const celula = document.createElement('th');
    celula.scope = 'col';
    celula.textContent = rotulo;
    linhaCabecalho.appendChild(celula);
  });
  cabecalho.appendChild(linhaCabecalho);
  const corpo = document.createElement('tbody');
  matriz.rotulos.forEach((rotulo, indiceLinha) => {
    const linha = document.createElement('tr');
    const titulo = document.createElement('th');
    titulo.className = 'calor-eixo';
    titulo.scope = 'row';
    titulo.textContent = rotulo;
    linha.appendChild(titulo);
    matriz.matriz[indiceLinha].forEach((resultado, indiceColuna) => {
      const celula = document.createElement('td');
      celula.className = 'calor-celula';
      if (!resultado) {
        celula.classList.add('vazio');
        celula.textContent = '—';
        celula.title = 'Dados insuficientes';
        celula.setAttribute('aria-label', `${matriz.rotulos[indiceLinha]} × ${matriz.rotulos[indiceColuna]} · dados insuficientes`);
      } else {
        const cor = corRelacao(resultado.r);
        celula.style.background = cor.fundo;
        celula.style.color = cor.texto;
        celula.textContent = resultado.r.toFixed(2);
        celula.title = `${matriz.rotulos[indiceLinha]} × ${matriz.rotulos[indiceColuna]} · r=${numero(resultado.r)} · n=${resultado.n}`;
        celula.setAttribute('aria-label', celula.title);
      }
      linha.appendChild(celula);
    });
    corpo.appendChild(linha);
  });
  tabela.append(cabecalho, corpo);
  const area = porId('calor-matrix');
  area.innerHTML = '';
  area.appendChild(tabela);
  porId('calor-contexto').textContent =
    `${estado.metodo === 'spearman' ? 'Spearman' : 'Pearson'} · ${alinhadas.length} série(s) · mínimo ${estado.minimo} ano(s) em comum · ${matriz.pares.length} par(es) calculado(s).`;

  const lista = porId('calor-pares');
  lista.innerHTML = '';
  const paragrafo = document.createElement('p');
  paragrafo.className = 'nota-rodape';
  paragrafo.textContent = 'Maiores correlações absolutas:';
  const itens = document.createElement('ul');
  itens.className = 'calor-pares-lista';
  for (const par of matriz.pares.slice(0, 5)) {
    const item = document.createElement('li');
    item.textContent = `${matriz.rotulos[par.i]} × ${matriz.rotulos[par.j]} — r=${numero(par.r)} (n=${par.n})`;
    itens.appendChild(item);
  }
  lista.append(paragrafo, itens);
}

function mesmoModelo(um, outro) {
  if (!um || !outro) return false;
  return JSON.stringify({
    ordem: um.ordem,
    sazonal: um.sazonal,
    aicc: um.aicc,
  }) === JSON.stringify({
    ordem: outro.ordem,
    sazonal: outro.sazonal,
    aicc: outro.aicc,
  });
}

function renderTabelaModelos() {
  const modelo = modeloAtual();
  const corpo = porId('tabela-modelos-corpo');
  corpo.innerHTML = '';
  if (!modelo) return;
  const selecionado = detalheAtual();
  const indiceMelhor = E.indiceMelhorAicc(modelo.melhores);
  const resumo = indiceMelhor >= 0
    ? `${modelo.quantidade_candidatos} ordens testadas; verde = menor AICc; borda = modelo selecionado.`
    : `${modelo.quantidade_candidatos} ordens testadas; AICc indisponível nesta série.`;
  porId('tabela-modelos-resumo').textContent = resumo;
  modelo.melhores.forEach((detalhes, indice) => {
    const linha = document.createElement('tr');
    const classes = [];
    if (indice === indiceMelhor) classes.push('linha-melhor-aicc');
    if (mesmoModelo(detalhes, selecionado)) classes.push('linha-selecionada');
    if (classes.length) linha.className = classes.join(' ');
    const valores = [
      formatarOrdem(detalhes),
      detalhes.sazonal.slice(0, 3).some(Boolean) ? `m=${detalhes.sazonal[3]}` : '—',
      numero(detalhes.aicc),
      numero(detalhes.aic),
      numero(detalhes.bic),
      detalhes.validacao ? numero(detalhes.validacao.rmse) : '—',
      detalhes.validacao ? `${numero(detalhes.validacao.mape)}%` : '—',
    ];
    valores.forEach((valor, posicao) => {
      const celula = document.createElement('td');
      celula.textContent = valor;
      if (posicao >= 2) celula.className = 'numero';
      linha.appendChild(celula);
    });
    if (indice === indiceMelhor) linha.title = 'Menor AICc entre os candidatos';
    corpo.appendChild(linha);
  });
}

function render() {
  if (!estado.carregado) return;
  atualizarFiltroCursos();
  sincronizarUrl();
  registrarAvisosRender();
  renderKpis();
  desenharCalor();
  renderTabelaModelos();
  destruirGraficos();
  prepararGraficos();
  if (typeof Chart === 'undefined') {
    const mensagem = 'Chart.js indisponível: os dados seguem acessíveis na tabela e nos indicadores.';
    for (const id of IDS_GRAFICOS) mostrarVazio(id, mensagem, CONTEXTOS_GRAFICOS[id]);
    return;
  }
  desenharAjuste();
  const modelo = modeloAtual();
  if (modelo) {
    desenharCorrelograma(modelo.valores, 'grafico-acf', 'acf-contexto', 'ACF/PACF da série');
    desenharDecomposicao();
  }
  desenharResiduos();
  desenharBoxplot();
  desenharViolino();
}

function download(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportarSerie() {
  const modelo = modeloAtual();
  if (!modelo) return;
  const linhas = ['periodo;valor'];
  modelo.periodos.forEach((periodo, indice) => linhas.push(`${periodo};${modelo.valores[indice]}`));
  download(`serie_${serieAtual().id.replace(/\|/g, '_')}.csv`, `\ufeff${linhas.join('\r\n')}\r\n`, 'text/csv;charset=utf-8');
  anunciar('Série exportada em CSV.');
}

function exportarModelo() {
  const detalhes = detalheAtual();
  if (!detalhes) return;
  const conteudo = JSON.stringify({
    serie: serieAtual().id,
    frequencia: estado.frequencia,
    ordem: detalhes.ordem,
    sazonal: detalhes.sazonal,
    aic: detalhes.aic,
    aicc: detalhes.aicc,
    bic: detalhes.bic,
    validacao: detalhes.validacao || null,
    previsao: detalhes.previsao,
  }, null, 2);
  download(`modelo_${serieAtual().id.replace(/\|/g, '_')}.json`, conteudo, 'application/json');
  anunciar('Modelo exportado em JSON.');
}

function instalEventos() {
  if (eventosInstalados) return;
  eventosInstalados = true;
  porId('serie').addEventListener('change', (evento) => {
    estado.serieId = evento.target.value;
    estado.modeloIndex = 0;
    atualizarFrequencia();
    montarModelos();
    render();
    anunciar('Série alterada.');
  });
  porId('frequencia').addEventListener('change', (evento) => {
    estado.frequencia = evento.target.value;
    estado.modeloIndex = 0;
    montarModelos();
    render();
    anunciar('Frequência alterada.');
  });
  porId('modelo').addEventListener('change', (evento) => {
    estado.modeloIndex = Number(evento.target.value);
    render();
    anunciar('Modelo alterado.');
  });
  porId('vista').addEventListener('change', (evento) => {
    estado.vista = evento.target.value;
    render();
    anunciar(estado.vista === 'ano' ? 'Distribuições agrupadas por ano.' : 'Distribuições agrupadas por modalidade.');
  });
  porId('todos-cursos').addEventListener('click', () => {
    estado.cursos = { modo: 'todos', valores: [] };
    render();
    anunciar('Todos os cursos selecionados.');
  });
  porId('opcoes-cursos').addEventListener('change', (evento) => {
    const caixa = evento.target.closest('input[type="checkbox"]');
    if (!caixa) return;
    estado.cursos = FiltrosAnalise.alternarCurso(estado.cursos, caixa.value, cursosDisponiveis(), caixa.checked);
    render();
    anunciar(estado.cursos.modo === 'todos'
      ? 'Todos os cursos selecionados.'
      : `${estado.cursos.valores.length} curso(s) selecionado(s).`);
  });
  porId('busca-cursos').addEventListener('input', (evento) => {
    aplicarBuscaCursos(evento.target.value);
  });
  porId('limpar-cursos').addEventListener('click', () => {
    estado.cursos = { modo: 'todos', valores: [] };
    porId('busca-cursos').value = '';
    aplicarBuscaCursos('');
    render();
    porId('filtro-cursos').querySelector('summary').focus();
    anunciar('Filtros de curso limpos.');
  });
  porId('ano-inicio').addEventListener('change', (evento) => {
    estado.anoInicio = evento.target.value;
    if (Number(estado.anoInicio) > Number(estado.anoFim)) estado.anoFim = estado.anoInicio;
    porId('ano-fim').value = estado.anoFim;
    render();
    anunciar(`Período inicial alterado para ${estado.anoInicio}.`);
  });
  porId('ano-fim').addEventListener('change', (evento) => {
    estado.anoFim = evento.target.value;
    if (Number(estado.anoFim) < Number(estado.anoInicio)) estado.anoInicio = estado.anoFim;
    porId('ano-inicio').value = estado.anoInicio;
    render();
    anunciar(`Período final alterado para ${estado.anoFim}.`);
  });
  porId('metodo').addEventListener('change', (evento) => {
    estado.metodo = evento.target.value;
    render();
    anunciar(estado.metodo === 'spearman' ? 'Correlação de Spearman selecionada.' : 'Correlação de Pearson selecionada.');
  });
  porId('minimo').addEventListener('change', (evento) => {
    estado.minimo = Number(evento.target.value);
    render();
    anunciar(`Overlap mínimo ajustado para ${estado.minimo} anos.`);
  });
  porId('quantidade').addEventListener('change', (evento) => {
    estado.quantidade = Number(evento.target.value);
    render();
    anunciar(`Matriz limitada a ${estado.quantidade} séries.`);
  });
  let temporizador = null;
  porId('busca-correlacao').addEventListener('input', (evento) => {
    estado.busca = evento.target.value;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      desenharCalor();
      sincronizarUrl();
      const encontradas = selecionarSeriesCorrelacao().length;
      anunciar(encontradas ? `${encontradas} série(s) encontrada(s) na busca.` : 'Nenhuma série corresponde à busca.');
    }, 150);
  });
  porId('resetar').addEventListener('click', () => {
    estado.serieId = estado.series[0].id;
    estado.frequencia = 'anual';
    estado.modeloIndex = 0;
    estado.vista = 'ano';
    estado.cursos = { modo: 'todos', valores: [] };
    estado.anoInicio = estado.anos[0];
    estado.anoFim = estado.anos[estado.anos.length - 1];
    estado.metodo = 'pearson';
    estado.minimo = 10;
    estado.quantidade = 12;
    estado.busca = '';
    aplicarValoresControles();
    atualizarFrequencia();
    montarModelos();
    render();
    anunciar('Controles restaurados ao padrão.');
  });
  porId('exportar-serie').addEventListener('click', exportarSerie);
  porId('exportar-modelo').addEventListener('click', exportarModelo);
}

function aplicarValoresControles() {
  porId('serie').value = estado.serieId;
  porId('frequencia').value = estado.frequencia;
  porId('vista').value = estado.vista;
  porId('busca-cursos').value = '';
  aplicarBuscaCursos('');
  atualizarFiltroCursos();
  porId('ano-inicio').value = estado.anoInicio;
  porId('ano-fim').value = estado.anoFim;
  porId('metodo').value = estado.metodo;
  porId('minimo').value = String(estado.minimo);
  porId('quantidade').value = String(estado.quantidade);
  porId('busca-correlacao').value = estado.busca;
}

function definirControles(desabilitados) {
  for (const id of IDS_CONTROLES) {
    const controle = porId(id);
    if (controle) controle.disabled = desabilitados;
  }
}

function definirCarregando(ativo) {
  const conteudo = porId('conteudo');
  conteudo.dataset.estado = ativo ? 'carregando' : 'pronto';
  conteudo.setAttribute('aria-busy', ativo ? 'true' : 'false');
  porId('carregando').hidden = !ativo;
  definirControles(ativo);
}

function instalarBasicos() {
  if (eventosBasicosInstalados) return;
  eventosBasicosInstalados = true;
  porId('tentar-novamente').addEventListener('click', () => carregar());
}

function mostrarErro(erro) {
  definirCarregando(false);
  definirControles(true);
  porId('conteudo').dataset.estado = 'erro';
  porId('erro').hidden = false;
  const mensagem = erro && erro.message ? erro.message : String(erro);
  const detalhe = /notas_corte|analise_avancada|Falha ao ler|Falha de rede/i.test(mensagem)
    ? 'Sirva o repositório por HTTP (python -m http.server 8000) e gere data/analise_avancada.json com python -m analise.modelos.'
    : 'Recarregue a página; se persistir, verifique o console do navegador.';
  porId('erro-mensagem').textContent = `${mensagem}. ${detalhe}`;
  porId('tentar-novamente').focus();
  anunciar('Falha ao carregar a análise avançada.');
}

async function buscarJson(caminho) {
  let resposta;
  try {
    resposta = await fetch(caminho, { cache: 'no-cache' });
  } catch (erro) {
    throw new Error(`Falha de rede ao ler ${caminho}: ${erro.message}`);
  }
  if (!resposta.ok) throw new Error(`Falha ao ler ${caminho} (${resposta.status})`);
  try {
    return await resposta.json();
  } catch (erro) {
    throw new Error(`Resposta inválida em ${caminho}: ${erro.message}`);
  }
}

async function carregar() {
  instalarBasicos();
  estado.carregado = false;
  definirCarregando(true);
  porId('erro').hidden = true;
  try {
    const [modelos, base] = await Promise.all([buscarJson(CAMINHO_MODELOS), buscarJson(CAMINHO_REGISTROS)]);
    if (!modelos || !Array.isArray(modelos.series) || !modelos.series.length) {
      throw new Error('Arquivo de modelos vazio ou inválido');
    }
    estado.modelos = modelos;
    estado.registros = Array.isArray(base.registros) ? base.registros : [];
    estado.series = modelos.series.slice().sort((a, b) => rotuloSerie(a).localeCompare(rotuloSerie(b), 'pt-BR'));
    estado.dominios = FiltrosAnalise.dominios(estado.series);
    estado.anos = estado.dominios.anos.slice();
    montarSeries();
    montarFiltroCursos();
    montarAnos();
    aplicarQueryString();
    porId('ano-rodape').textContent = String(new Date().getFullYear());
    porId('atualizado-em').textContent = `Base atualizada em ${modelos.gerado_em || base.atualizado_em || '—'} · modelos ${modelos.schema_version}`;
    instalEventos();
    estado.carregado = true;
    definirCarregando(false);
    render();
    anunciar(`Análise carregada com ${estado.series.length} séries temporais.`);
  } catch (erro) {
    mostrarErro(erro);
  }
}

carregar();

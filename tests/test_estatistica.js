const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../assets/estatistica.js');

test('medidas de posição ignoram nulos', () => {
  assert.equal(E.media([1, null, 3, undefined, 5]), 3);
  assert.equal(E.mediana([5, 1, 3]), 3);
  assert.equal(E.mediana([4, 2, 8, 6]), 5);
  assert.equal(E.quantil([1, 2, 3, 4, 5], 0.25), 2);
});

test('pearson e spearman detectam relações perfeitas e ignoram pares incompletos', () => {
  assert.deepEqual(E.pearson([1, 2, 3, 4], [2, 4, 6, 8]), { r: 1, n: 4 });
  assert.equal(E.spearman([1, 2, 3, 4], [40, 30, 20, 10]).r, -1);
  assert.equal(E.spearman([1, 2, 3, 4], [1, 1, 3, 4]).r > 0.9, true);
  assert.equal(E.pearson([1, null, 3], [2, 4, null]), null);
  assert.equal(E.pearson([1, 1, 1], [2, 3, 4]), null);
});

test('boxplot encontra quartis, mediana e outliers', () => {
  const caixa = E.caixaQuartis([1, 2, 3, 4, 5, 100]);
  assert.equal(caixa.q1, 2.25);
  assert.equal(caixa.mediana, 3.5);
  assert.equal(caixa.q3, 4.75);
  assert.deepEqual(caixa.outliers, [100]);
  assert.equal(caixa.maximo, 5);
  assert.equal(E.caixaQuartis([]), null);
});

test('ACF e PACF começam em 1 e respeitam o limite de defasagens', () => {
  const serie = [1, 2, 3, 4, 5, 6, 7, 8];
  const acf = E.acf(serie, 3);
  const pacf = E.pacf(serie, 3);
  assert.equal(acf.length, 4);
  assert.equal(acf[0], 1);
  assert.equal(acf[1] > 0 && acf[1] < 1, true);
  assert.equal(pacf[0], 1);
  assert.equal(pacf.every((valor) => valor >= -1 && valor <= 1), true);
});

test('banda de confiança e quantil normal', () => {
  assert.equal(Math.round(E.banda(100, 0.95) * 1000) / 1000, 0.196);
  assert.equal(Math.round(E.normalQuantil(0.975) * 100) / 100, 1.96);
  assert.equal(E.normalQuantil(0.5) < 0.001, true);
});

test('histograma e KDE produzem arrays alinhados', () => {
  const histograma = E.histograma([1, 2, 3, 4, 5], 5);
  assert.equal(histograma.contagens.reduce((a, b) => a + b, 0), 5);
  assert.equal(histograma.limites.length, 5);
  const densidade = E.kde([1, 2, 3, 4, 5], 16);
  assert.equal(densidade.length, 16);
  assert.equal(densidade[0].x, 1);
  assert.equal(densidade[15].x, 5);
  assert.equal(densidade.every((ponto) => ponto.y >= 0), true);
});

test('matriz de correlação respeita overlap mínimo e ordena pares', () => {
  const series = [
    { id: 'a', rotulo: 'A', valores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { id: 'b', rotulo: 'B', valores: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20] },
    { id: 'c', rotulo: 'C', valores: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
  ];
  const matriz = E.correlacionarSeries(series, { metodo: 'pearson', minimo: 10 });
  assert.equal(matriz.matriz[0][1].r, 1);
  assert.equal(matriz.matriz[0][2].r, -1);
  assert.equal(matriz.pares[0].r, 1);
  assert.equal(matriz.pares.length, 3);
  const restrita = E.correlacionarSeries(series, { metodo: 'pearson', minimo: 11 });
  assert.equal(restrita.pares.length, 0);
});

test('o navegador recebe Estatistica e estatistica mesmo com module global', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'assets', 'estatistica.js'), 'utf8');
  const contexto = {};
  contexto.globalThis = contexto;
  vm.runInNewContext(codigo, contexto);
  assert.equal(typeof contexto.Estatistica.correlacionarSeries, 'function');
  assert.equal(contexto.estatistica, contexto.Estatistica);

  const comModulo = { module: { exports: {} } };
  comModulo.globalThis = comModulo;
  vm.runInNewContext(codigo, comModulo);
  assert.equal(typeof comModulo.module.exports.correlacionarSeries, 'function');
  assert.equal(typeof comModulo.Estatistica.correlacionarSeries, 'function');
  assert.equal(comModulo.estatistica, comModulo.Estatistica);

  const anterior = globalThis.Estatistica;
  const anteriorMinusculo = globalThis.estatistica;
  try {
    new Function(codigo)();
    assert.equal(typeof globalThis.Estatistica.correlacionarSeries, 'function');
    assert.equal(globalThis.estatistica, globalThis.Estatistica);
  } finally {
    if (anterior === undefined) delete globalThis.Estatistica;
    else globalThis.Estatistica = anterior;
    if (anteriorMinusculo === undefined) delete globalThis.estatistica;
    else globalThis.estatistica = anteriorMinusculo;
  }
});

test('menor AICc é escolhido por valor e ignora candidatos inválidos', () => {
  const melhores = [
    { aicc: 12.5 },
    { aicc: 10.2 },
    { aicc: null },
    { aicc: 10.8 },
  ];
  assert.equal(E.indiceMelhorAicc(melhores), 1);
  assert.equal(E.indiceMelhorAicc([{ aicc: 3 }, { aicc: 3 }]), 0);
  assert.equal(E.indiceMelhorAicc([]), -1);
  assert.equal(E.indiceMelhorAicc([{ aicc: null }]), -1);
});

function extrairIIFE(codigo, marcador) {
  const inicio = codigo.indexOf('(function () {', codigo.indexOf(marcador));
  assert.ok(inicio >= 0, `IIFE não encontrada após ${marcador}`);
  let profundidade = 0;
  for (let posicao = inicio; posicao < codigo.length; posicao += 1) {
    if (codigo[posicao] === '{') profundidade += 1;
    if (codigo[posicao] !== '}') continue;
    profundidade -= 1;
    if (profundidade === 0) return `${codigo.slice(inicio, posicao + 1)}());`;
  }
  assert.fail('IIFE não foi fechada');
}

test('analise.js embute os mesmos helpers do arquivo testável', () => {
  const analise = fs.readFileSync(path.join(__dirname, '..', 'assets', 'analise.js'), 'utf8');
  const contexto = {};
  contexto.globalThis = contexto;
  vm.runInNewContext(`this.E = ${extrairIIFE(analise, 'const E = ')}`, contexto);
  assert.deepEqual(Object.keys(contexto.E).sort(), Object.keys(E).sort());

  const serie = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const duplicada = serie.map((valor) => valor * 2);
  const series = [
    { id: 'a', rotulo: 'A', valores: serie },
    { id: 'b', rotulo: 'B', valores: duplicada },
  ];
  const casos = {
    acf: [serie, 3],
    banda: [10, 0.95],
    caixaQuartis: [serie],
    correlacionarSeries: [series, { metodo: 'pearson', minimo: 10 }],
    depurados: [[1, null, 3, undefined, 5]],
    desvioPadrao: [serie],
    histograma: [serie, 5],
    indiceMelhorAicc: [[{ aicc: 9 }, { aicc: 7 }, { aicc: 8 }]],
    kde: [serie, 8],
    media: [serie],
    mediana: [serie],
    normalQuantil: [0.975],
    pacf: [serie, 3],
    pearson: [serie, duplicada],
    quantil: [serie, 0.25],
    spearman: [serie, serie.slice().reverse()],
  };
  assert.deepEqual(Object.keys(casos).sort(), Object.keys(E).sort());
  for (const [nome, argumentos] of Object.entries(casos)) {
    const esperado = JSON.stringify(E[nome](...argumentos));
    const obtido = JSON.stringify(contexto.E[nome](...argumentos));
    assert.equal(obtido, esperado, `helper ${nome} divergiu`);
  }
});

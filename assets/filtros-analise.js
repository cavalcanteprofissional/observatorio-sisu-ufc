(function (root, factory) {
  'use strict';
  const Filtros = typeof module === 'object' && module.exports
    ? require('./filtros.js')
    : root.Filtros;
  const api = factory(Filtros);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FiltrosAnalise = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Filtros) {
  'use strict';

  const PADRAO = {
    frequencia: 'anual',
    vista: 'ano',
    metodo: 'pearson',
    minimo: 10,
    quantidade: 12,
  };

  function novoEstado() {
    return {
      serieId: '',
      frequencia: PADRAO.frequencia,
      modeloIndex: 0,
      cursos: { modo: 'todos', valores: [] },
      vista: PADRAO.vista,
      anos: [],
      anoInicio: '',
      anoFim: '',
      metodo: PADRAO.metodo,
      minimo: PADRAO.minimo,
      quantidade: PADRAO.quantidade,
      busca: '',
    };
  }

  function dominios(series) {
    const itens = Array.isArray(series) ? series : [];
    const cursos = [...new Set(itens.map((serie) => serie.curso).filter((valor) => valor !== null && valor !== undefined && valor !== ''))]
      .sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
    const anos = [...new Set(itens.flatMap((serie) => Array.isArray(serie.anos) ? serie.anos.map(String) : []))]
      .sort((a, b) => Number(a) - Number(b));
    return {
      anos,
      cursos,
      series: itens.map((serie) => String(serie.id)),
      frequencias: ['anual', 'semestral'],
      vistas: ['ano', 'modalidade'],
      metodos: ['pearson', 'spearman'],
      minimos: [10, 12, 15],
      quantidades: [8, 12, 16, 20],
    };
  }

  function normalizarCursos(valores, cursos) {
    const permitidos = Array.isArray(valores) ? valores.map(String).filter((valor) => cursos.includes(valor)) : [];
    if (!permitidos.length || permitidos.length === cursos.length) return { modo: 'todos', valores: [] };
    return { modo: 'custom', valores: cursos.filter((valor) => permitidos.includes(valor)) };
  }

  function normalizar(estado, dominios) {
    dominios = dominios || {};
    estado.anos = Array.isArray(dominios.anos) ? dominios.anos.slice() : [];
    const series = Array.isArray(dominios.series) ? dominios.series : [];
    estado.serieId = series.includes(String(estado.serieId)) ? String(estado.serieId) : (series[0] || '');
    estado.frequencia = (dominios.frequencias || []).includes(estado.frequencia) ? estado.frequencia : PADRAO.frequencia;
    const modelo = Number(estado.modeloIndex);
    estado.modeloIndex = Number.isInteger(modelo) && modelo >= 0 ? modelo : 0;
    estado.cursos = normalizarCursos(estado.cursos ? estado.cursos.valores : [], dominios.cursos || []);
    estado.vista = (dominios.vistas || []).includes(estado.vista) ? estado.vista : PADRAO.vista;
    estado.metodo = (dominios.metodos || []).includes(estado.metodo) ? estado.metodo : PADRAO.metodo;
    estado.minimo = (dominios.minimos || []).includes(Number(estado.minimo)) ? Number(estado.minimo) : PADRAO.minimo;
    estado.quantidade = (dominios.quantidades || []).includes(Number(estado.quantidade)) ? Number(estado.quantidade) : PADRAO.quantidade;
    estado.anoInicio = estado.anos.includes(String(estado.anoInicio)) ? String(estado.anoInicio) : (estado.anos[0] || '');
    estado.anoFim = estado.anos.includes(String(estado.anoFim)) ? String(estado.anoFim) : (estado.anos[estado.anos.length - 1] || '');
    if (Number(estado.anoInicio) > Number(estado.anoFim)) {
      estado.anoInicio = estado.anos[0] || '';
      estado.anoFim = estado.anos[estado.anos.length - 1] || '';
    }
    estado.busca = typeof estado.busca === 'string' ? estado.busca : '';
    return estado;
  }

  function seriesNoPeriodo(estado, series) {
    const inicio = Number(estado.anoInicio);
    const fim = Number(estado.anoFim);
    return series.filter((serie) => Array.isArray(serie.anos) && serie.anos.some((ano) => {
      const numero = Number(ano);
      return Number.isFinite(numero) && numero >= inicio && numero <= fim;
    }));
  }

  function contagens(estado, series) {
    const resultado = new Map();
    for (const serie of seriesNoPeriodo(estado, series)) {
      resultado.set(serie.curso, (resultado.get(serie.curso) || 0) + 1);
    }
    return resultado;
  }

  function valorOk(filtro, valor) {
    return Filtros.valorOk(filtro, valor);
  }

  function filtrarSeries(estado, series) {
    return seriesNoPeriodo(estado, series).filter((serie) => Filtros.valorOk(estado.cursos, serie.curso));
  }

  function alternarCurso(filtro, curso, cursos, marcado) {
    return Filtros.alternarValor(filtro, curso, cursos, marcado);
  }

  function resumoCursos(filtro, limite) {
    return Filtros.resumoValores(filtro, limite);
  }

  function paraQueryString(estado, dominios, primeiraSerieId) {
    dominios = dominios || {};
    const params = new URLSearchParams();
    if (primeiraSerieId && estado.serieId && estado.serieId !== primeiraSerieId) params.set('serie', estado.serieId);
    if (estado.frequencia !== PADRAO.frequencia) params.set('frequencia', estado.frequencia);
    if (estado.modeloIndex !== 0) params.set('modelo', String(estado.modeloIndex));
    if (estado.cursos.modo === 'custom') {
      for (const curso of estado.cursos.valores) params.append('curso', curso);
    }
    if (estado.vista !== PADRAO.vista) params.set('vista', estado.vista);
    if (estado.anoInicio && estado.anoInicio !== dominios.anos[0]) params.set('inicio', estado.anoInicio);
    if (estado.anoFim && estado.anoFim !== dominios.anos[dominios.anos.length - 1]) params.set('fim', estado.anoFim);
    if (estado.metodo !== PADRAO.metodo) params.set('metodo', estado.metodo);
    if (estado.minimo !== PADRAO.minimo) params.set('minimo', String(estado.minimo));
    if (estado.quantidade !== PADRAO.quantidade) params.set('quantidade', String(estado.quantidade));
    if (estado.busca) params.set('busca', estado.busca);
    return params.toString();
  }

  function deQueryString(search, dominios, primeiraSerieId) {
    dominios = dominios || {};
    const params = new URLSearchParams(search);
    const estado = novoEstado();
    estado.serieId = params.get('serie') || primeiraSerieId || '';
    estado.frequencia = params.get('frequencia') || PADRAO.frequencia;
    const modelo = Number(params.get('modelo'));
    estado.modeloIndex = Number.isInteger(modelo) && modelo >= 0 ? modelo : 0;
    estado.cursos = normalizarCursos(params.getAll('curso'), dominios.cursos || []);
    estado.vista = params.get('vista') || PADRAO.vista;
    estado.anoInicio = params.get('inicio') || '';
    estado.anoFim = params.get('fim') || '';
    estado.metodo = params.get('metodo') || PADRAO.metodo;
    estado.minimo = Number(params.get('minimo')) || PADRAO.minimo;
    estado.quantidade = Number(params.get('quantidade')) || PADRAO.quantidade;
    estado.busca = params.get('busca') || '';
    return normalizar(estado, dominios);
  }

  function parametrosInvalidos(search, dominios) {
    dominios = dominios || {};
    const params = new URLSearchParams(search);
    const ignorados = [];
    const conhecidos = ['serie', 'frequencia', 'modelo', 'curso', 'vista', 'inicio', 'fim', 'metodo', 'minimo', 'quantidade', 'busca'];
    for (const chave of params.keys()) {
      if (!conhecidos.includes(chave)) ignorados.push(`Parâmetro desconhecido: ${chave}`);
    }
    const serie = params.get('serie');
    if (serie && !(dominios.series || []).includes(serie)) ignorados.push(`Série: ${serie}`);
    const frequencia = params.get('frequencia');
    if (frequencia && !(dominios.frequencias || []).includes(frequencia)) ignorados.push(`Frequência: ${frequencia}`);
    const modelo = params.get('modelo');
    if (modelo !== null && (!/^\d+$/.test(modelo))) ignorados.push(`Modelo: ${modelo}`);
    for (const curso of params.getAll('curso')) {
      if (!(dominios.cursos || []).includes(curso)) ignorados.push(`Curso: ${curso}`);
    }
    const vista = params.get('vista');
    if (vista && !(dominios.vistas || []).includes(vista)) ignorados.push(`Distribuição: ${vista}`);
    const inicio = params.get('inicio');
    if (inicio && !(dominios.anos || []).includes(inicio)) ignorados.push(`Ano inicial: ${inicio}`);
    const fim = params.get('fim');
    if (fim && !(dominios.anos || []).includes(fim)) ignorados.push(`Ano final: ${fim}`);
    if (inicio && fim && Number(inicio) > Number(fim)) ignorados.push('Período: início maior que fim');
    const metodo = params.get('metodo');
    if (metodo && !(dominios.metodos || []).includes(metodo)) ignorados.push(`Coeficiente: ${metodo}`);
    const minimo = params.get('minimo');
    if (minimo && !(dominios.minimos || []).includes(Number(minimo))) ignorados.push(`Overlap mínimo: ${minimo}`);
    const quantidade = params.get('quantidade');
    if (quantidade && !(dominios.quantidades || []).includes(Number(quantidade))) ignorados.push(`Séries no mapa: ${quantidade}`);
    return ignorados;
  }

  return {
    PADRAO,
    alternarCurso,
    contagens,
    deQueryString,
    dominios,
    filtrarSeries,
    normalizar,
    novoEstado,
    parametrosInvalidos,
    paraQueryString,
    resumoCursos,
    valorOk,
  };
});

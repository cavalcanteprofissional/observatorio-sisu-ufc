(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Filtros = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const NOTA_PADRAO = 'nota_corte_chamada_regular';
  const NOTAS = [NOTA_PADRAO, 'nota_corte_demais_chamadas'];

  const DEFINICOES = [
    { chave: 'ano', campo: 'ano', rotulo: 'Ano', resumo: 'anos', opcaoVazia: 'Todos' },
    { chave: 'modalidade', campo: 'modalidade', rotulo: 'Modalidade', resumo: 'modalidades', opcaoVazia: 'Todas' },
    { chave: 'turnoOficial', campo: 'turno_oficial', rotulo: 'Turno oficial', resumo: 'turnos oficiais', opcaoVazia: 'Todos' },
    { chave: 'curso', campo: 'curso', rotulo: 'Curso', resumo: 'cursos', opcaoVazia: 'Todos' },
    { chave: 'campus', campo: 'campus', rotulo: 'Campus', resumo: 'campi', opcaoVazia: 'Todos' },
    { chave: 'formacao', campo: 'formacao', rotulo: 'Formação', resumo: 'formações', opcaoVazia: 'Todas' },
    { chave: 'semestre', campo: 'semestre', rotulo: 'Semestre', resumo: 'semestres', opcaoVazia: 'Todos' },
  ];

  const COLUNAS_ORDENAVEIS = [
    'ano', 'semestre', 'edicao_sisu', 'curso', 'formacao', 'campus',
    'turno', 'turno_oficial', 'modalidade', 'nota_corte_chamada_regular',
    'nota_corte_demais_chamadas', 'fonte_tipo',
  ];

  const ORDEM_TURNOS = [
    'Integral',
    'Noturno',
    'Vespertino e Noturno',
    'Diurno',
    'Matutino e Vespertino',
  ];

  function ordenar(chave, valores) {
    if (chave === 'ano' || chave === 'semestre') {
      return valores.sort((a, b) => Number(a) - Number(b));
    }
    valores.sort((a, b) => a.localeCompare(b, 'pt-BR'));
    if (chave === 'turnoOficial') {
      return valores.sort((a, b) => {
        const indiceA = ORDEM_TURNOS.indexOf(a);
        const indiceB = ORDEM_TURNOS.indexOf(b);
        if (indiceA === -1 && indiceB === -1) return a.localeCompare(b, 'pt-BR');
        if (indiceA === -1) return 1;
        if (indiceB === -1) return -1;
        return indiceA - indiceB;
      });
    }
    return valores;
  }

  function compararValores(va, vb, direcao) {
    const aVazio = va === null || va === undefined || va === '';
    const bVazio = vb === null || vb === undefined || vb === '';
    if (aVazio && bVazio) return 0;
    if (aVazio) return 1;
    if (bVazio) return -1;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * direcao;
    return String(va).localeCompare(String(vb), 'pt-BR') * direcao;
  }

  function dominios(registros) {
    const resultado = {};
    for (const definicao of DEFINICOES) {
      const valores = [...new Set(
        registros
          .map((registro) => registro[definicao.campo])
          .filter((valor) => valor !== null && valor !== undefined && valor !== '')
          .map(String)
      )];
      resultado[definicao.chave] = ordenar(definicao.chave, valores);
    }
    return resultado;
  }

  function novoEstado() {
    const filtros = {};
    for (const definicao of DEFINICOES) {
      filtros[definicao.chave] = { modo: 'todos', valores: [] };
    }
    return { filtros, nota: NOTA_PADRAO, ordem: 'ano', direcao: -1 };
  }

  function valorOk(filtro, valor) {
    if (!filtro || filtro.modo === 'todos') return true;
    return filtro.valores.includes(String(valor));
  }

  function filtrarRegistros(registros, estado) {
    return registros.filter((registro) => DEFINICOES.every(
      (definicao) => valorOk(estado.filtros[definicao.chave], registro[definicao.campo])
    ));
  }

  function selecionarTodos() {
    return { modo: 'todos', valores: [] };
  }

  function alternarValor(filtro, valor, dominio, marcado) {
    const texto = String(valor);
    let valores;
    if (filtro.modo === 'todos') {
      valores = marcado === false ? dominio.filter((item) => item !== texto) : [texto];
    } else if (marcado === false) {
      valores = filtro.valores.filter((item) => item !== texto);
    } else {
      valores = filtro.valores.includes(texto) ? [...filtro.valores] : [...filtro.valores, texto];
    }
    if (!valores.length || valores.length === dominio.length) return selecionarTodos();
    return { modo: 'custom', valores: dominio.filter((item) => valores.includes(item)) };
  }

  function quantidadeSelecionada(filtro, dominio) {
    return filtro.modo === 'todos' ? dominio.length : filtro.valores.length;
  }

  function resumoValores(filtro, limite = 2) {
    if (filtro.modo === 'todos') return [];
    const visiveis = filtro.valores.slice(0, limite);
    const restantes = filtro.valores.length - visiveis.length;
    return restantes > 0 ? [...visiveis, `+${restantes}`] : visiveis;
  }

  function paraQueryString(estado) {
    const params = new URLSearchParams();
    for (const definicao of DEFINICOES) {
      const filtro = estado.filtros[definicao.chave];
      if (filtro.modo === 'custom') {
        for (const valor of filtro.valores) params.append(definicao.chave, valor);
      }
    }
    if (estado.nota !== NOTA_PADRAO && NOTAS.includes(estado.nota)) {
      params.set('nota', estado.nota);
    }
    if (estado.ordem && estado.ordem !== 'ano') params.set('ordem', estado.ordem);
    if (estado.direcao === 1) params.set('direcao', '1');
    return params.toString();
  }

  function parametrosInvalidos(search, dominiosPorChave) {
    const params = new URLSearchParams(search);
    const ignorados = [];
    for (const definicao of DEFINICOES) {
      const permitidos = dominiosPorChave[definicao.chave] || [];
      for (const valor of params.getAll(definicao.chave)) {
        if (!permitidos.includes(valor)) ignorados.push(`${definicao.rotulo}: ${valor}`);
      }
    }
    const nota = params.get('nota');
    if (nota && !NOTAS.includes(nota)) ignorados.push(`Nota exibida: ${nota}`);
    const ordem = params.get('ordem');
    if (ordem && !COLUNAS_ORDENAVEIS.includes(ordem)) ignorados.push(`Ordenação: ${ordem}`);
    const direcao = params.get('direcao');
    if (direcao && !['1', '-1'].includes(direcao)) ignorados.push(`Direção: ${direcao}`);
    return ignorados;
  }

  function deQueryString(search, dominiosPorChave) {
    const estado = novoEstado();
    const params = new URLSearchParams(search);
    for (const definicao of DEFINICOES) {
      const permitidos = dominiosPorChave[definicao.chave] || [];
      const valores = params.getAll(definicao.chave).filter((valor) => permitidos.includes(valor));
      if (valores.length && valores.length < permitidos.length) {
        estado.filtros[definicao.chave] = {
          modo: 'custom',
          valores: permitidos.filter((valor) => valores.includes(valor)),
        };
      }
    }
    const nota = params.get('nota');
    if (NOTAS.includes(nota)) estado.nota = nota;
    const ordem = params.get('ordem');
    if (COLUNAS_ORDENAVEIS.includes(ordem)) estado.ordem = ordem;
    const direcao = params.get('direcao');
    if (direcao === '1' || direcao === '-1') estado.direcao = Number(direcao);
    return estado;
  }

  return {
    COLUNAS_ORDENAVEIS,
    DEFINICOES,
    NOTA_PADRAO,
    NOTAS,
    ORDEM_TURNOS,
    alternarValor,
    compararValores,
    deQueryString,
    dominios,
    filtrarRegistros,
    novoEstado,
    paraQueryString,
    parametrosInvalidos,
    quantidadeSelecionada,
    resumoValores,
    selecionarTodos,
    valorOk,
  };
});

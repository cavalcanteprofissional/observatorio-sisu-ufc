const CAMINHO_DADOS = 'data/notas_corte.json';
const TAMANHO_PAGINA = 100;

const CORES_TURNOS = {
  Integral: '#0b6e4f',
  Noturno: '#274c9b',
  'Vespertino e Noturno': '#a15b20',
  Diurno: '#7a3b8f',
  'Matutino e Vespertino': '#b03a5b',
};
const CORES_GRAFICO = [
  '#0b6e4f', '#274c9b', '#a15b20', '#7a3b8f', '#b03a5b',
  '#0f7c8a', '#8a6d2f', '#3f6fae', '#a34444', '#4b7d52', '#6c4ba3', '#247d71', '#8a4f76',
];

const estado = Object.assign(Filtros.novoEstado(), {
  registros: [],
  dominios: {},
  avisosUrl: [],
  pagina: 1,
  graficos: {},
});

let eventosBasicosInstalados = false;
let eventosInstalados = false;

const porId = (id) => document.getElementById(id);
const numero = (valor) => valor === null || valor === undefined || valor === ''
  ? '—'
  : Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rotulo = (registro) => `${registro.ano}/${registro.semestre}`;

function anunciar(texto) {
  porId('anuncio').textContent = texto || '';
}

function valorNota(registro) {
  const valor = registro[estado.nota];
  return typeof valor === 'number' ? valor : null;
}

function registrosFiltrados() {
  return Filtros.filtrarRegistros(estado.registros, estado);
}

function turnosVisiveis() {
  const filtro = estado.filtros.turnoOficial;
  return filtro.modo === 'todos' ? estado.dominios.turnoOficial : filtro.valores;
}

function modalidadesVisiveis() {
  const filtro = estado.filtros.modalidade;
  return filtro.modo === 'todos' ? estado.dominios.modalidade : filtro.valores;
}

function definicaoPorChave(chave) {
  return Filtros.DEFINICOES.find((definicao) => definicao.chave === chave);
}

function rotuloModalidade(valor) {
  return valor === 'AC' ? 'AC · Ampla concorrência' : `${valor} (cota)`;
}

function registrarAvisos(itens) {
  const avisos = itens.filter(Boolean).map((item) => typeof item === 'string'
    ? { texto: item, nivel: 'atencao' }
    : item);
  const aviso = porId('aviso');
  aviso.replaceChildren();
  aviso.hidden = avisos.length === 0;
  if (!avisos.length) {
    delete aviso.dataset.nivel;
    return;
  }
  const nivel = avisos.some((item) => item.nivel === 'erro')
    ? 'erro'
    : avisos.some((item) => item.nivel === 'atencao') ? 'atencao' : 'info';
  aviso.dataset.nivel = nivel;
  const titulo = document.createElement('strong');
  titulo.textContent = nivel === 'erro' ? 'Não foi possível concluir a operação:' : 'Atenção ao interpretar os dados:';
  const lista = document.createElement('ul');
  for (const item of avisos) {
    const linha = document.createElement('li');
    linha.textContent = item.texto;
    lista.appendChild(linha);
  }
  aviso.append(titulo, lista);
}

function chaveSerie(registro) {
  return `${registro.ano}/${registro.semestre}/${registro.edicao_sisu}`;
}

function mediaNotas(registros) {
  const notas = registros.map(valorNota).filter((valor) => typeof valor === 'number');
  if (!notas.length) return null;
  return notas.reduce((soma, valor) => soma + valor, 0) / notas.length;
}

function contarNotas(registros) {
  return registros.filter((registro) => valorNota(registro) !== null).length;
}

function seriesOrdenadas(registros) {
  return [...new Set(registros.map(chaveSerie))].sort();
}

function mediaNaUltimaSerie(registros) {
  const series = seriesOrdenadas(registros);
  if (!series.length) return null;
  const atual = series[series.length - 1];
  return mediaNotas(registros.filter((registro) => chaveSerie(registro) === atual));
}

function seriesPorTurno(registros, turno) {
  return [...new Set(
    registros
      .filter((registro) => registro.turno_oficial === turno)
      .map(chaveSerie)
  )].sort();
}

function criarKpi(label, valor, meta, destaque) {
  const cartao = document.createElement('article');
  cartao.className = `card kpi${destaque ? ' kpi--destaque' : ''}`;
  const titulo = document.createElement('p');
  titulo.className = 'kpi-label';
  titulo.textContent = label;
  const numeroEl = document.createElement('p');
  numeroEl.className = 'kpi-valor';
  numeroEl.textContent = valor;
  const metaEl = document.createElement('p');
  metaEl.className = 'kpi-delta';
  metaEl.textContent = meta;
  cartao.append(titulo, numeroEl, metaEl);
  return cartao;
}

function criarLinhaKpi(turno, valor, delta, quantidade, classe) {
  const linha = document.createElement('div');
  linha.className = 'linha-kpi';
  const titulo = document.createElement('span');
  titulo.className = 'linha-kpi-label';
  titulo.textContent = turno;
  const numeroEl = document.createElement('span');
  numeroEl.className = 'linha-kpi-valor';
  numeroEl.textContent = valor;
  const deltaEl = document.createElement('span');
  deltaEl.className = `linha-kpi-delta${classe}`;
  deltaEl.textContent = delta;
  const nEl = document.createElement('span');
  nEl.className = 'linha-kpi-n';
  nEl.textContent = `n=${quantidade}`;
  linha.append(titulo, numeroEl, deltaEl, nEl);
  return linha;
}

function renderKpis(registros) {
  const totalNotas = contarNotas(registros);
  const series = seriesOrdenadas(registros);
  const notasRecente = registros.filter((registro) => (
    series.length > 0 && chaveSerie(registro) === series[series.length - 1]
  ));
  porId('kpis-principais').replaceChildren(
    criarKpi('Média no recorte', numero(mediaNotas(registros)), `nota de corte · n=${totalNotas} · todas as edições`, true),
    criarKpi('Média na edição recente', numero(mediaNaUltimaSerie(registros)), `nota de corte · n=${contarNotas(notasRecente)}`, true),
  );

  const turnos = turnosVisiveis();
  porId('kpis-turnos-resumo').textContent = `${turnos.length} ${turnos.length === 1 ? 'turno' : 'turnos'} no recorte`;
  const linhas = [];
  for (const turno of turnos) {
    const series = seriesPorTurno(registros, turno);
    if (!series.length) {
      linhas.push(criarLinhaKpi(turno, '—', 'sem dados no filtro', 0, ''));
      continue;
    }
    const serieAtual = series[series.length - 1];
    const grupoAtual = registros.filter((registro) => registro.turno_oficial === turno && chaveSerie(registro) === serieAtual);
    const notaAtual = mediaNotas(grupoAtual);
    let delta;
    let classe = '';
    if (notaAtual === null) {
      delta = `sem nota (${serieAtual})`;
    } else if (series.length < 2) {
      delta = `sem registro anterior (${serieAtual})`;
    } else {
      const serieAnterior = series[series.length - 2];
      const notaAnterior = mediaPorSerie(registros, turno, serieAnterior);
      if (notaAnterior === null) {
        delta = `sem nota (${serieAnterior})`;
      } else {
        const variacao = ((notaAtual - notaAnterior) / notaAnterior) * 100;
        delta = `${variacao >= 0 ? '+' : ''}${variacao.toFixed(1)}% vs. ${serieAnterior}`;
        classe = variacao >= 0 ? ' positivo' : ' negativo';
      }
    }
    linhas.push(criarLinhaKpi(turno, numero(notaAtual), delta, contarNotas(grupoAtual), classe));
  }
  porId('kpis-turnos-lista').replaceChildren(...linhas);
}

function rotulosOrdenados(registros) {
  return [...new Set(registros.map(rotulo))].sort((a, b) => {
    const [anoA, semA] = a.split('/').map(Number);
    const [anoB, semB] = b.split('/').map(Number);
    return anoA - anoB || semA - semB;
  });
}

function contextoGrafico() {
  const partes = Filtros.DEFINICOES
    .filter((definicao) => estado.filtros[definicao.chave].modo === 'custom')
    .map((definicao) => `${estado.filtros[definicao.chave].valores.length} ${definicao.resumo}`);
  return partes.length ? partes.join(' · ') : 'Todos os registros';
}

function detalhesGrupo(grupo) {
  if (!grupo || !grupo.length) return '';
  const modalidades = [...new Set(grupo.map((registro) => registro.modalidade))];
  const cursos = [...new Set(grupo.map((registro) => registro.curso))];
  const campi = [...new Set(grupo.map((registro) => registro.campus))];
  const descricao = modalidades.length === 1 ? rotuloModalidade(modalidades[0]) : `${modalidades.length} modalidades`;
  const escopo = cursos.length === 1 && campi.length === 1
    ? `${cursos[0]} · ${campi[0]}`
    : `${cursos.length} cursos · ${campi.length} campi (média)`;
  const fontes = [...new Set(grupo.map((registro) => registro.fonte_tipo))].join('/');
  return `${grupo[0].edicao_sisu} · ${descricao} · ${escopo} · ${fontes} · n=${grupo.length}`;
}

function escalaY(datasets) {
  const valores = datasets.flatMap((conjunto) => conjunto.data).filter((valor) => typeof valor === 'number');
  if (!valores.length) return { suggestedMin: 400, suggestedMax: 800 };
  let min = Math.floor((Math.min(...valores) - 20) / 50) * 50;
  let max = Math.ceil((Math.max(...valores) + 20) / 50) * 50;
  if (max <= min) max = min + 50;
  return { min, max };
}

const rotulosBarra = {
  id: 'rotulosBarra',
  afterDatasetsDraw(chart) {
    if (chart.canvas.id !== 'grafico-comparacao') return;
    const conjunto = chart.data.datasets[0];
    if (!conjunto || chart.width / conjunto.data.length < 44) return;
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#52645e';
    ctx.textAlign = 'center';
    chart.getDatasetMeta(0).data.forEach((barra, indice) => {
      const valor = conjunto.data[indice];
      if (typeof valor !== 'number') return;
      ctx.fillText(numero(valor), barra.x, barra.y - 6);
    });
    ctx.restore();
  },
};

function opcoesComuns(xTitulo, datasets) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, padding: 16 },
      },
      tooltip: {
        callbacks: {
          afterBody: (itens) => {
            const item = itens[0];
            const grupos = item.dataset.grupos || [];
            return detalhesGrupo(grupos[item.dataIndex]);
          },
        },
      },
    },
    scales: {
      x: { title: { display: true, text: xTitulo }, grid: { display: false } },
      y: { title: { display: true, text: 'Nota de corte' }, ...escalaY(datasets) },
    },
  };
}

function mediaPorSerie(registros, turno, serie) {
  return mediaNotas(
    registros.filter((registro) => registro.turno_oficial === turno && chaveSerie(registro) === serie)
  );
}

function desenharGraficos(registros) {
  if (typeof Chart === 'undefined') {
    return { texto: 'Biblioteca de gráficos indisponível (CDN). A tabela e os KPIs continuam funcionando.', nivel: 'info' };
  }

  const titulo = contextoGrafico();
  const rotulos = rotulosOrdenados(registros);
  const agrupados = new Map();
  for (const registro of registros) {
    const nota = valorNota(registro);
    if (nota === null) continue;
    const chave = `${rotulo(registro)}|${registro.turno_oficial}`;
    if (!agrupados.has(chave)) agrupados.set(chave, []);
    agrupados.get(chave).push(registro);
  }

  const conjuntosTurno = turnosVisiveis().map((turno, indice) => {
    const grupos = rotulos.map((rotuloAtual) => agrupados.get(`${rotuloAtual}|${turno}`) || []);
    const cor = CORES_TURNOS[turno] || CORES_GRAFICO[indice % CORES_GRAFICO.length];
    return {
      label: turno,
      data: grupos.map((grupo) => mediaNotas(grupo)),
      grupos,
      borderColor: cor,
      backgroundColor: cor,
      spanGaps: false,
      tension: 0.15,
    };
  }).filter((conjunto) => conjunto.data.some((valor) => valor !== null));

  const series = seriesOrdenadas(registros);
  const serieAtual = series[series.length - 1] || null;
  const serieLegivel = serieAtual ? serieAtual.replaceAll('/', ' · ') : 'sem dados';
  const barras = modalidadesVisiveis().map((modalidade, indice) => {
    const grupo = serieAtual
      ? registros.filter((registro) => String(registro.modalidade) === modalidade && chaveSerie(registro) === serieAtual)
      : [];
    return {
      label: modalidade === 'AC' ? 'AC · Ampla' : modalidade,
      valor: mediaNotas(grupo),
      grupo,
      cor: CORES_GRAFICO[indice % CORES_GRAFICO.length],
    };
  }).filter((barra) => barra.valor !== null);
  const conjuntoModalidade = {
    label: 'Nota de corte',
    data: barras.map((barra) => barra.valor),
    grupos: barras.map((barra) => barra.grupo),
    backgroundColor: barras.map((barra) => barra.cor),
    borderRadius: 6,
    borderWidth: 0,
  };

  porId('evolucao-contexto').textContent = `${titulo} · ${conjuntosTurno.length} turnos · n=${contarNotas(registros)}. Cada ponto é uma média.`;
  porId('comparacao-contexto').textContent = `${titulo} · edição ${serieLegivel} · ${barras.length} modalidades · n=${contarNotas(barras.flatMap((barra) => barra.grupo))}.`;
  porId('grafico-evolucao').setAttribute('aria-label', `Evolução da nota de corte por turno oficial. ${porId('evolucao-contexto').textContent}`);
  porId('grafico-comparacao').setAttribute('aria-label', `Média da nota de corte por modalidade. ${porId('comparacao-contexto').textContent}`);

  if (estado.graficos.evolucao) estado.graficos.evolucao.destroy();
  if (estado.graficos.comparacao) estado.graficos.comparacao.destroy();
  estado.graficos.evolucao = new Chart(porId('grafico-evolucao'), {
    type: 'line',
    data: { labels: rotulos, datasets: conjuntosTurno },
    options: opcoesComuns('Ano/semestre', conjuntosTurno),
  });
  estado.graficos.comparacao = new Chart(porId('grafico-comparacao'), {
    type: 'bar',
    data: { labels: barras.map((barra) => barra.label), datasets: [conjuntoModalidade] },
    options: opcoesComuns('Modalidade (cota ou ampla concorrência)', [conjuntoModalidade]),
    plugins: [rotulosBarra],
  });
  return null;
}

function criarSelo(texto, titulo, classe) {
  const selo = document.createElement('span');
  selo.className = `selo ${classe}`;
  selo.textContent = texto;
  selo.title = titulo;
  selo.setAttribute('aria-label', titulo);
  selo.setAttribute('role', 'img');
  return selo;
}

function renderTabela(registros) {
  const corpo = porId('tabela-corpo');
  const ordenados = [...registros].sort((a, b) => Filtros.compararValores(
    a[estado.ordem],
    b[estado.ordem],
    estado.direcao
  ));
  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / TAMANHO_PAGINA));
  estado.pagina = Math.min(Math.max(estado.pagina, 1), totalPaginas);
  const inicio = (estado.pagina - 1) * TAMANHO_PAGINA;
  const pagina = ordenados.slice(inicio, inicio + TAMANHO_PAGINA);

  corpo.replaceChildren();
  for (const registro of pagina) {
    const linha = document.createElement('tr');
    const modalidade = registro.modalidade_original === registro.modalidade
      ? registro.modalidade
      : `${registro.modalidade_original} → ${registro.modalidade}`;

    const valores = [
      { texto: String(registro.ano), classe: 'numero' },
      { texto: String(registro.semestre), classe: 'numero' },
      { texto: registro.edicao_sisu },
      { texto: registro.curso },
      { texto: registro.formacao, selo: registro.formacao === 'Não informado'
        ? criarSelo('?', 'Formação não informada na fonte', 'selo-neutro') : null },
      { texto: registro.campus },
      { texto: registro.turno },
      { texto: registro.turno_oficial, selo: registro.turno_oficial && registro.turno_oficial !== registro.turno
        ? criarSelo('orig.', 'Rótulo oficial preservado; agrupado em outra série', 'selo-neutro') : null },
      { texto: modalidade, selo: registro.equivalencia_legacy
        ? criarSelo('L', 'Equivalência histórica de cota', 'selo-legado') : null },
      { texto: numero(registro.nota_corte_chamada_regular), classe: 'numero' },
      { texto: numero(registro.nota_corte_demais_chamadas), classe: 'numero' },
      { texto: registro.fonte_tipo },
    ];

    for (const item of valores) {
      const celula = document.createElement('td');
      if (item.classe) celula.className = item.classe;
      celula.textContent = item.texto;
      if (item.selo) {
        celula.append(' ');
        celula.appendChild(item.selo);
      }
      linha.appendChild(celula);
    }

    const celulaFonte = document.createElement('td');
    const linkPdf = document.createElement('a');
    linkPdf.href = registro.fonte_pdf;
    linkPdf.target = '_blank';
    linkPdf.rel = 'noreferrer';
    linkPdf.textContent = 'PDF';
    linkPdf.setAttribute('aria-label', `PDF oficial de ${registro.curso}, ${registro.ano}/${registro.semestre} — abre em nova aba`);
    celulaFonte.appendChild(linkPdf);
    if (registro.fonte_xlsx) {
      celulaFonte.append(' · ');
      const linkXlsx = document.createElement('a');
      linkXlsx.href = registro.fonte_xlsx;
      linkXlsx.target = '_blank';
      linkXlsx.rel = 'noreferrer';
      linkXlsx.textContent = 'XLSX';
      linkXlsx.setAttribute('aria-label', `XLSX oficial de ${registro.curso}, ${registro.ano}/${registro.semestre} — abre em nova aba`);
      celulaFonte.appendChild(linkXlsx);
    }
    linha.appendChild(celulaFonte);
    corpo.appendChild(linha);
  }

  const vazia = porId('tabela-vazia');
  vazia.hidden = registros.length > 0;
  vazia.textContent = 'Sem dados para os filtros selecionados.';

  const fim = Math.min(inicio + TAMANHO_PAGINA, ordenados.length);
  porId('pagina-info').textContent = ordenados.length
    ? `${inicio + 1}–${fim} de ${ordenados.length} · página ${estado.pagina}/${totalPaginas}`
    : '0 registros';
  porId('pagina-anterior').disabled = estado.pagina <= 1;
  porId('pagina-proxima').disabled = estado.pagina >= totalPaginas;

  for (const cabecalho of document.querySelectorAll('#tabela th[data-chave]')) {
    const chave = cabecalho.dataset.chave;
    const botao = cabecalho.querySelector('button');
    if (!botao) continue;
    const nome = botao.textContent;
    if (estado.ordem === chave) {
      cabecalho.setAttribute('aria-sort', estado.direcao === 1 ? 'ascending' : 'descending');
      botao.setAttribute('aria-label', `Ordenar por ${nome} — atual ${estado.direcao === 1 ? 'crescente' : 'decrescente'}`);
    } else {
      cabecalho.setAttribute('aria-sort', 'none');
      botao.setAttribute('aria-label', `Ordenar por ${nome}`);
    }
  }
}

function contagensPara(chave) {
  const definicao = definicaoPorChave(chave);
  const outras = Filtros.DEFINICOES.filter((item) => item.chave !== chave);
  const base = estado.registros.filter((registro) => outras.every(
    (item) => Filtros.valorOk(estado.filtros[item.chave], registro[item.campo])
  ));
  const contagens = new Map();
  for (const registro of base) {
    const valor = String(registro[definicao.campo]);
    contagens.set(valor, (contagens.get(valor) || 0) + 1);
  }
  return contagens;
}

function montarFiltros() {
  const container = porId('filtros-grupos');
  container.replaceChildren();

  for (const definicao of Filtros.DEFINICOES) {
    const grupo = document.createElement('details');
    grupo.className = `filtro-grupo filtro-grupo--${definicao.chave}`;
    grupo.dataset.chave = definicao.chave;
    grupo.open = estado.filtros[definicao.chave].modo === 'custom';

    const resumo = document.createElement('summary');
    const titulo = document.createElement('span');
    titulo.className = 'filtro-titulo';
    titulo.textContent = definicao.rotulo;
    const selecao = document.createElement('span');
    selecao.className = 'filtro-selecao';
    selecao.dataset.resumo = '';
    resumo.append(titulo, selecao);

    const corpo = document.createElement('div');
    corpo.className = 'filtro-corpo';
    const acoes = document.createElement('div');
    acoes.className = 'filtro-acoes';
    const botaoTodos = document.createElement('button');
    botaoTodos.type = 'button';
    botaoTodos.dataset.acao = 'todos';
    botaoTodos.textContent = definicao.opcaoVazia;
    acoes.appendChild(botaoTodos);

    if (['curso', 'campus'].includes(definicao.chave)) {
      const busca = document.createElement('input');
      busca.type = 'search';
      busca.className = 'filtro-busca';
      busca.placeholder = `Buscar ${definicao.rotulo.toLowerCase()}`;
      busca.setAttribute('aria-label', `Buscar ${definicao.rotulo.toLowerCase()}`);
      acoes.appendChild(busca);
    }

    const opcoes = document.createElement('div');
    opcoes.className = ['ano', 'semestre'].includes(definicao.chave)
      ? 'filtro-opcoes filtro-opcoes--chips'
      : 'filtro-opcoes';
    for (const valor of estado.dominios[definicao.chave]) {
      const opcao = document.createElement('label');
      opcao.className = 'filtro-opcao';
      const caixa = document.createElement('input');
      caixa.type = 'checkbox';
      caixa.value = valor;
      caixa.dataset.valor = '';
      const texto = document.createElement('span');
      texto.className = 'filtro-opcao-texto';
      texto.textContent = definicao.chave === 'modalidade' && valor === 'AC'
        ? 'AC · Ampla concorrência'
        : valor;
      const contagem = document.createElement('small');
      contagem.className = 'filtro-contagem';
      contagem.dataset.contagem = '';
      opcao.append(caixa, texto, contagem);
      opcoes.appendChild(opcao);
    }

    corpo.append(acoes, opcoes);
    grupo.append(resumo, corpo);
    container.appendChild(grupo);
  }
}

function atualizarFiltros() {
  const container = porId('filtros-grupos');
  for (const definicao of Filtros.DEFINICOES) {
    const grupo = container.querySelector(`.filtro-grupo[data-chave="${definicao.chave}"]`);
    const filtro = estado.filtros[definicao.chave];
    const dominio = estado.dominios[definicao.chave];
    const todos = filtro.modo === 'todos';
    const selecao = grupo.querySelector('[data-resumo]');

    grupo.classList.toggle('ativo', !todos);
    selecao.replaceChildren();
    if (todos) {
      selecao.textContent = definicao.opcaoVazia;
      selecao.removeAttribute('title');
      selecao.removeAttribute('aria-label');
    } else {
      for (const valor of Filtros.resumoValores(filtro)) {
        const chip = document.createElement('span');
        chip.className = 'chip-resumo';
        chip.textContent = valor;
        selecao.appendChild(chip);
      }
      const completa = `Selecionados: ${filtro.valores.join(', ')}`;
      selecao.title = completa;
      selecao.setAttribute('aria-label', completa);
    }

    const botao = grupo.querySelector('button[data-acao="todos"]');
    botao.setAttribute('aria-pressed', String(todos));

    const contagens = contagensPara(definicao.chave);
    for (const opcao of grupo.querySelectorAll('.filtro-opcao')) {
      const caixa = opcao.querySelector('input');
      const selecionada = !todos && filtro.valores.includes(caixa.value);
      const quantidade = contagens.get(caixa.value) || 0;
      caixa.checked = selecionada;
      caixa.disabled = quantidade === 0 && !selecionada;
      opcao.classList.toggle('selecionada', selecionada);
      opcao.classList.toggle('sem-resultados', caixa.disabled);
      opcao.querySelector('[data-contagem]').textContent = String(quantidade);
    }
  }
  const temFiltros = Filtros.DEFINICOES.some((definicao) => estado.filtros[definicao.chave].modo === 'custom');
  const botaoLimpar = porId('limpar-filtros');
  botaoLimpar.disabled = !temFiltros;
  botaoLimpar.setAttribute('aria-disabled', String(!temFiltros));
}

function renderResumo(quantidade) {
  const partes = [`${quantidade} de ${estado.registros.length} registros`];
  for (const definicao of Filtros.DEFINICOES) {
    const filtro = estado.filtros[definicao.chave];
    if (filtro.modo === 'custom') partes.push(`${filtro.valores.length} ${definicao.resumo}`);
  }
  porId('resumo-filtros').textContent = partes.join(' · ');
}

function definirVazio(quantidade) {
  const vazio = quantidade === 0;
  porId('vazio-geral').hidden = !vazio;
  porId('graficos').hidden = vazio;
  porId('tabela-wrap').hidden = vazio;
  porId('paginacao').hidden = vazio;
  porId('exportar').disabled = vazio;
}

function sincronizarUrl() {
  const query = Filtros.paraQueryString(estado);
  const alvo = `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
  if (`${location.pathname}${location.search}${location.hash}` === alvo) return;
  try {
    history.replaceState(null, '', alvo);
  } catch {
    return;
  }
}

function render(opcoes = {}) {
  const { manterPagina = false, mensagem = null, somenteTabela = false } = opcoes;
  const registros = registrosFiltrados();
  if (!manterPagina) estado.pagina = 1;
  sincronizarUrl();
  if (mensagem) {
    anunciar(typeof mensagem === 'function' ? mensagem(registros) : mensagem);
  }
  definirVazio(registros.length);
  if (somenteTabela) {
    renderTabela(registros);
    return;
  }
  atualizarFiltros();
  renderResumo(registros.length);
  renderKpis(registros);
  const avisoGrafico = desenharGraficos(registros);
  registrarAvisos([...avisosPara(registros), avisoGrafico]);
  renderTabela(registros);
}

function avisosPara(registros) {
  const avisos = [];
  if (estado.avisosUrl.length) {
    const primeiros = estado.avisosUrl.slice(0, 3).join(', ');
    const restantes = estado.avisosUrl.length - 3;
    avisos.push({
      nivel: 'atencao',
      texto: `Parâmetros da URL ignorados por não existirem na base atual: ${primeiros}${restantes > 0 ? ` e +${restantes}` : ''}.`,
    });
  }
  if (registros.some((registro) => registro.equivalencia_legacy)) {
    avisos.push({ nivel: 'atencao', texto: 'Há códigos L históricos: as equivalências de cota seguem regras diferentes das atuais.' });
  }
  const turnosHistoricos = [...new Set(
    registros
      .filter((registro) => registro.turno_oficial && registro.turno_oficial !== registro.turno)
      .map((registro) => registro.turno_oficial)
  )];
  if (turnosHistoricos.length) {
    const verbos = turnosHistoricos.length === 1 ? 'está' : 'estão';
    avisos.push({ nivel: 'atencao', texto: `${turnosHistoricos.join(', ')} ${verbos} enquadrado(s) como Integral; o rótulo original está na tabela.` });
  }
  if (registros.some((registro) => registro.formacao === 'Não informado')) {
    avisos.push({ nivel: 'atencao', texto: 'Alguns registros não informam Formação na fonte; use o filtro para identificá-los.' });
  }
  if (estado.nota === 'nota_corte_demais_chamadas' && registros.some((registro) => !registro.nota_corte_demais_chamadas)) {
    avisos.push({ nivel: 'atencao', texto: 'Demais Chamadas não existe em todas as edições; essas linhas mostram “—”.' });
  }
  return avisos;
}

function limparBuscas() {
  for (const busca of document.querySelectorAll('.filtro-busca')) {
    busca.value = '';
    for (const opcao of busca.closest('.filtro-grupo').querySelectorAll('.filtro-opcao')) {
      opcao.hidden = false;
    }
  }
}

function limparFiltros() {
  if (!Filtros.DEFINICOES.some((definicao) => estado.filtros[definicao.chave].modo === 'custom')) return;
  estado.filtros = Filtros.novoEstado().filtros;
  estado.nota = Filtros.NOTA_PADRAO;
  estado.ordem = 'ano';
  estado.direcao = -1;
  estado.pagina = 1;
  porId('filtro-nota').value = estado.nota;
  limparBuscas();
  render({ mensagem: 'Filtros limpos.' });
  const primeiroResumo = porId('filtros-grupos').querySelector('summary');
  if (primeiroResumo) primeiroResumo.focus();
}

function instalarEventos() {
  if (eventosInstalados) return;
  eventosInstalados = true;
  const container = porId('filtros-grupos');
  const mensagemFiltro = (registros) => `${registros.length} ${registros.length === 1 ? 'registro' : 'registros'} no recorte.`;

  container.addEventListener('change', (evento) => {
    const caixa = evento.target.closest('input[data-valor]');
    if (!caixa) return;
    const chave = caixa.closest('.filtro-grupo').dataset.chave;
    estado.filtros[chave] = Filtros.alternarValor(
      estado.filtros[chave],
      caixa.value,
      estado.dominios[chave],
      caixa.checked
    );
    render({ mensagem: mensagemFiltro });
  });
  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao="todos"]');
    if (!botao) return;
    const chave = botao.closest('.filtro-grupo').dataset.chave;
    estado.filtros[chave] = Filtros.selecionarTodos();
    render({ mensagem: mensagemFiltro });
  });
  container.addEventListener('input', (evento) => {
    const busca = evento.target.closest('.filtro-busca');
    if (!busca) return;
    const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
    const opcoes = busca.closest('.filtro-grupo').querySelector('.filtro-opcoes');
    const itens = opcoes.querySelectorAll('.filtro-opcao');
    for (const opcao of itens) {
      opcao.hidden = !opcao.textContent.toLocaleLowerCase('pt-BR').includes(termo);
    }
    let aviso = opcoes.querySelector('.filtro-busca-vazio');
    if (![...itens].some((opcao) => !opcao.hidden)) {
      if (!aviso) {
        aviso = document.createElement('p');
        aviso.className = 'filtro-busca-vazio';
        aviso.setAttribute('role', 'status');
        opcoes.appendChild(aviso);
      }
      aviso.textContent = `Nenhum valor encontrado para “${busca.value.trim()}”.`;
    } else if (aviso) {
      aviso.remove();
    }
  });
  porId('limpar-filtros').addEventListener('click', limparFiltros);
  porId('vazio-limpar').addEventListener('click', limparFiltros);
  porId('filtro-nota').addEventListener('change', (evento) => {
    estado.nota = evento.target.value;
    render({ mensagem: mensagemFiltro });
  });
  for (const botao of document.querySelectorAll('#tabela th[data-chave] button')) {
    botao.addEventListener('click', () => {
      const chave = botao.closest('th').dataset.chave;
      estado.direcao = estado.ordem === chave ? -estado.direcao : 1;
      estado.ordem = chave;
      render({
        manterPagina: true,
        somenteTabela: true,
        mensagem: `Ordenado por ${botao.textContent}, ${estado.direcao === 1 ? 'crescente' : 'decrescente'}.`,
      });
    });
  }
  porId('pagina-anterior').addEventListener('click', () => {
    estado.pagina -= 1;
    render({ manterPagina: true, somenteTabela: true, mensagem: `Página ${estado.pagina}.` });
  });
  porId('pagina-proxima').addEventListener('click', () => {
    estado.pagina += 1;
    render({ manterPagina: true, somenteTabela: true, mensagem: `Página ${estado.pagina}.` });
  });
  porId('exportar').addEventListener('click', () => exportarCsv(registrosFiltrados()));
}

function exportarCsv(registros) {
  const colunas = [
    'ano', 'semestre', 'edicao_sisu', 'ies', 'ies_original', 'curso', 'curso_original',
    'formacao', 'formacao_original', 'campus', 'campus_original', 'municipio_campus',
    'turno', 'turno_oficial', 'turno_chave', 'turno_oficial_xlsx', 'modalidade', 'modalidade_original',
    'equivalencia_legacy', 'nota_corte_chamada_regular', 'nota_corte_demais_chamadas',
    'nota_corte', 'fonte_tipo', 'fonte_pdf', 'fonte_xlsx', 'data_coleta', 'observacao',
  ];
  const escapar = (valor) => `"${String(valor ?? '').replaceAll('"', '""')}"`;
  const ordenados = [...registros].sort((a, b) => Filtros.compararValores(
    a[estado.ordem],
    b[estado.ordem],
    estado.direcao
  ));
  const linhas = [
    colunas.join(';'),
    ...ordenados.map((registro) => colunas.map((coluna) => escapar(registro[coluna])).join(';')),
  ];
  const blob = new Blob(['\uFEFF' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'notas_corte_filtrado.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  anunciar(`CSV exportado com ${ordenados.length} registros.`);
}

function definirControles(desabilitados) {
  const controles = [
    ...document.querySelectorAll('#filtros-grupos input, #filtros-grupos button'),
    porId('filtro-nota'), porId('limpar-filtros'), porId('exportar'),
    porId('pagina-anterior'), porId('pagina-proxima'), porId('vazio-limpar'),
    ...document.querySelectorAll('#tabela th[data-chave] button'),
  ];
  for (const controle of controles) {
    if (controle) controle.disabled = desabilitados;
  }
}

function definirCarregando(ativo) {
  porId('carregando').hidden = !ativo;
  porId('conteudo').setAttribute('aria-busy', ativo ? 'true' : 'false');
  definirControles(ativo);
}

function mostrarErro(erro) {
  definirCarregando(false);
  definirControles(true);
  porId('conteudo').dataset.estado = 'erro';
  porId('erro').hidden = false;
  porId('erro-mensagem').textContent = `Não foi possível carregar data/notas_corte.json (${erro.message}). Verifique se o repositório está servido por HTTP.`;
  registrarAvisos([{ nivel: 'erro', texto: porId('erro-mensagem').textContent }]);
  porId('tentar-novamente').focus();
  anunciar('Falha ao carregar os dados.');
}

function instalarBasicos() {
  if (eventosBasicosInstalados) return;
  eventosBasicosInstalados = true;
  porId('tentar-novamente').addEventListener('click', () => carregar());
}

async function carregar() {
  instalarBasicos();
  definirCarregando(true);
  porId('erro').hidden = true;
  porId('conteudo').dataset.estado = 'carregando';
  try {
    const resposta = await fetch(CAMINHO_DADOS, { cache: 'no-cache' });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    estado.registros = Array.isArray(dados.registros) ? dados.registros : [];
    estado.dominios = Filtros.dominios(estado.registros);
    estado.avisosUrl = Filtros.parametrosInvalidos(location.search, estado.dominios);
    Object.assign(estado, Filtros.deQueryString(location.search, estado.dominios));

    porId('ano-rodape').textContent = String(new Date().getFullYear());
    porId('atualizado-em').textContent = dados.atualizado_em
      ? `Dados atualizados em ${dados.atualizado_em}`
      : 'Data de atualização indisponível.';
    porId('filtro-nota').value = estado.nota;
    montarFiltros();
    instalarEventos();
    porId('conteudo').dataset.estado = 'pronto';
    definirCarregando(false);
    render();
    anunciar(`${estado.registros.length} registros carregados.`);
  } catch (erro) {
    mostrarErro(erro);
  }
}

carregar();

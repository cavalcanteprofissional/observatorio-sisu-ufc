const CAMINHO_DADOS = 'data/notas_corte.json';
const TAMANHO_PAGINA = 100;
const TURNOS = [
  { valor: 'Integral', id: 'integral', cor: '#0b6e4f' },
  { valor: 'Noturno', id: 'noturno', cor: '#274c9b' },
  { valor: 'Vespertino e Noturno', id: 'vespertino', cor: '#a15b20' },
  { valor: 'Diurno', id: 'diurno', cor: '#7a3b8f' },
  { valor: 'Matutino e Vespertino', id: 'matutino-vespertino', cor: '#b03a5b' },
];

const estado = {
  registros: [],
  anosSelecionados: new Set(),
  curso: 'todos',
  formacao: 'todas',
  campus: 'todos',
  modalidade: 'todas',
  semestre: 'todos',
  turno: 'todos',
  nota: 'nota_corte_chamada_regular',
  ordem: 'ano',
  direcao: -1,
  pagina: 1,
  graficos: {},
};

const porId = (id) => document.getElementById(id);
const numero = (valor) => valor === null || valor === undefined || valor === ''
  ? '—'
  : Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rotulo = (registro) => `${registro.ano}/${registro.semestre}`;

function valorNota(registro) {
  const valor = registro[estado.nota];
  return typeof valor === 'number' ? valor : null;
}

function registrarAvisos(textos) {
  const aviso = porId('aviso');
  aviso.textContent = textos.filter(Boolean).join(' ');
  aviso.hidden = aviso.textContent.length === 0;
}

function filtrar() {
  return estado.registros.filter((registro) => {
    const anoOk = estado.anosSelecionados.has(registro.ano);
    const cursoOk = estado.curso === 'todos' || registro.curso === estado.curso;
    const formacaoOk = estado.formacao === 'todas' || registro.formacao === estado.formacao;
    const campusOk = estado.campus === 'todos' || registro.campus === estado.campus;
    const modalidadeOk = estado.modalidade === 'todas' || registro.modalidade === estado.modalidade;
    const semestreOk = estado.semestre === 'todos' || registro.semestre === estado.semestre;
    const turnoOk = estado.turno === 'todos' || registro.turno_oficial === estado.turno;
    return anoOk && cursoOk && formacaoOk && campusOk && modalidadeOk && semestreOk && turnoOk;
  });
}

function chaveSerie(registro) {
  return `${registro.ano}/${registro.semestre}/${registro.edicao_sisu}`;
}

function mediaNotas(registros) {
  const notas = registros.map(valorNota).filter((valor) => typeof valor === 'number');
  if (!notas.length) return null;
  return notas.reduce((soma, valor) => soma + valor, 0) / notas.length;
}

function seriesPorTurno(registros, turno) {
  return [...new Set(
    registros
      .filter((registro) => registro.turno_oficial === turno)
      .map(chaveSerie)
  )].sort();
}

function mediaPorSerie(registros, turno, serie) {
  return mediaNotas(
    registros.filter((registro) => registro.turno_oficial === turno && chaveSerie(registro) === serie)
  );
}

function renderKpis(registros) {
  for (const turno of TURNOS) {
    const valor = porId(`kpi-${turno.id}`);
    const delta = porId(`kpi-${turno.id}-delta`);
    const series = seriesPorTurno(registros, turno.valor);
    if (!series.length) {
      valor.textContent = '—';
      delta.textContent = 'sem dados no filtro';
      continue;
    }
    const serieAtual = series[series.length - 1];
    const notaAtual = mediaPorSerie(registros, turno.valor, serieAtual);
    valor.textContent = numero(notaAtual);
    if (notaAtual === null) {
      delta.textContent = `sem nota disponível (${serieAtual})`;
      delta.classList.remove('positivo', 'negativo');
      continue;
    }
    if (series.length < 2) {
      delta.textContent = `sem registro anterior (${serieAtual})`;
      delta.classList.remove('positivo', 'negativo');
      continue;
    }
    const serieAnterior = series[series.length - 2];
    const notaAnterior = mediaPorSerie(registros, turno.valor, serieAnterior);
    if (notaAnterior === null) {
      delta.textContent = `sem nota disponível (${serieAnterior})`;
      delta.classList.remove('positivo', 'negativo');
      continue;
    }
    const variacao = ((notaAtual - notaAnterior) / notaAnterior) * 100;
    delta.textContent = `${variacao >= 0 ? '+' : ''}${variacao.toFixed(1)}% vs. ${serieAnterior}`;
    delta.classList.toggle('positivo', variacao >= 0);
    delta.classList.toggle('negativo', variacao < 0);
  }
  porId('kpi-media').textContent = numero(mediaNotas(registros));
  porId('kpi-total').textContent = String(registros.length);
}

function rotulosOrdenados(registros) {
  return [...new Set(registros.map(rotulo))].sort((a, b) => {
    const [anoA, semA] = a.split('/').map(Number);
    const [anoB, semB] = b.split('/').map(Number);
    return anoA - anoB || semA - semB;
  });
}

function desenharGraficos(registros) {
  if (typeof Chart === 'undefined') {
    registrarAvisos(['Biblioteca de gráficos indisponível (CDN). A tabela e os KPIs continuam funcionando.']);
    return;
  }
  const rotulos = rotulosOrdenados(registros);
  const agrupados = new Map();
  for (const registro of registros) {
    const nota = valorNota(registro);
    if (nota === null) continue;
    const chave = `${rotulo(registro)}|${registro.turno_oficial}`;
    if (!agrupados.has(chave)) agrupados.set(chave, []);
    agrupados.get(chave).push(registro);
  }
  const conjuntos = TURNOS.map((turno) => {
    const grupos = rotulos.map((rotuloAtual) => agrupados.get(`${rotuloAtual}|${turno.valor}`) || []);
    return {
      label: turno.valor,
      data: grupos.map((grupo) => {
        if (!grupo.length) return null;
        const soma = grupo.reduce((total, registro) => total + valorNota(registro), 0);
        return soma / grupo.length;
      }),
      grupos,
      borderColor: turno.cor,
      backgroundColor: turno.cor,
      spanGaps: false,
      tension: 0.25,
    };
  }).filter((conjunto) => conjunto.data.some((valor) => valor !== null));

  const comum = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      tooltip: {
        callbacks: {
          afterBody: (itens) => {
            const item = itens[0];
            const grupo = (item.dataset.grupos || [])[item.dataIndex] || [];
            if (!grupo.length) return '';
            const modalidades = [...new Set(grupo.map((registro) => registro.modalidade))];
            const cursos = [...new Set(grupo.map((registro) => registro.curso))];
            const campi = [...new Set(grupo.map((registro) => registro.campus))];
            const descricao = modalidades.length === 1 ? modalidades[0] : `${modalidades.length} cotas`;
            const escopo = cursos.length === 1 && campi.length === 1
              ? `${cursos[0]} · ${campi[0]}`
              : `${cursos.length} cursos · ${campi.length} campi (média)`;
            const fontes = [...new Set(grupo.map((registro) => registro.fonte_tipo))].join('/');
            return `${grupo[0].edicao_sisu} · ${descricao} · ${escopo} · ${fontes}`;
          },
        },
      },
    },
    scales: { y: { suggestedMin: 400, suggestedMax: 800 } },
  };

  if (estado.graficos.evolucao) estado.graficos.evolucao.destroy();
  if (estado.graficos.comparacao) estado.graficos.comparacao.destroy();
  estado.graficos.evolucao = new Chart(porId('grafico-evolucao'), {
    type: 'line',
    data: { labels: rotulos, datasets: conjuntos },
    options: comum,
  });
  estado.graficos.comparacao = new Chart(porId('grafico-comparacao'), {
    type: 'bar',
    data: { labels: rotulos, datasets: conjuntos.map((conjunto) => ({ ...conjunto, borderWidth: 0 })) },
    options: comum,
  });
}

function renderTabela(registros) {
  const corpo = porId('tabela-corpo');
  const ordenados = [...registros].sort((a, b) => {
    const va = a[estado.ordem];
    const vb = b[estado.ordem];
    if (va === null || va === undefined) return 1;
    if (vb === null || vb === undefined) return -1;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * estado.direcao;
    return String(va).localeCompare(String(vb), 'pt-BR') * estado.direcao;
  });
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
    const celulas = [
      String(registro.ano),
      String(registro.semestre),
      registro.edicao_sisu,
      registro.curso,
      registro.formacao,
      registro.campus,
      registro.turno,
      registro.turno_oficial,
      modalidade,
      numero(registro.nota_corte_chamada_regular),
      numero(registro.nota_corte_demais_chamadas),
      registro.fonte_tipo,
    ];
    for (const texto of celulas) {
      const celula = document.createElement('td');
      celula.textContent = texto;
      linha.appendChild(celula);
    }
    const celulaFonte = document.createElement('td');
    const linkPdf = document.createElement('a');
    linkPdf.href = registro.fonte_pdf;
    linkPdf.target = '_blank';
    linkPdf.rel = 'noreferrer';
    linkPdf.textContent = 'PDF';
    celulaFonte.appendChild(linkPdf);
    if (registro.fonte_xlsx) {
      celulaFonte.append(' · ');
      const linkXlsx = document.createElement('a');
      linkXlsx.href = registro.fonte_xlsx;
      linkXlsx.target = '_blank';
      linkXlsx.rel = 'noreferrer';
      linkXlsx.textContent = 'XLSX';
      celulaFonte.appendChild(linkXlsx);
    }
    linha.appendChild(celulaFonte);
    corpo.appendChild(linha);
  }
  porId('tabela-vazia').hidden = registros.length > 0;
  porId('tabela-vazia').textContent = 'Sem dados para os filtros selecionados.';
  porId('pagina-info').textContent = registros.length
    ? `${estado.pagina}/${totalPaginas} · ${registros.length} registros`
    : '0 registros';
  porId('pagina-anterior').disabled = estado.pagina <= 1;
  porId('pagina-proxima').disabled = estado.pagina >= totalPaginas;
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
  const linhas = [
    colunas.join(';'),
    ...registros.map((registro) => colunas.map((coluna) => escapar(registro[coluna])).join(';')),
  ];
  const blob = new Blob(['\uFEFF' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'notas_corte_filtrado.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function avisosPara(registros) {
  const avisos = [];
  if (registros.some((r) => r.equivalencia_legacy)) {
    avisos.push('Atenção: há códigos L históricos (equivalências de cota com regras diferentes das atuais).');
  }
  const turnosHistoricos = [...new Set(
    registros
      .filter((r) => r.turno_oficial && r.turno_oficial !== r.turno)
      .map((r) => r.turno_oficial)
  )];
  if (turnosHistoricos.length) {
    const verbos = turnosHistoricos.length === 1 ? 'está' : 'estão';
    avisos.push(`Atenção: ${turnosHistoricos.join(', ')} ${verbos} enquadrado(s) como Integral; o rótulo original está na tabela.`);
  }
  if (registros.some((r) => r.formacao === 'Não informado')) {
    avisos.push('Alguns registros não informam Formação na fonte; use o filtro para identificá-los.');
  }
  if (estado.nota === 'nota_corte_demais_chamadas' && registros.some((r) => !r.nota_corte_demais_chamadas)) {
    avisos.push('Demais Chamadas não existe em todas as edições; essas linhas mostram “—”.');
  }
  return avisos;
}

function render() {
  const registros = filtrar();
  estado.pagina = 1;
  registrarAvisos(avisosPara(registros));
  renderKpis(registros);
  desenharGraficos(registros);
  renderTabela(registros);
}

function montarFiltros() {
  const anos = [...new Set(estado.registros.map((r) => r.ano))].sort((a, b) => a - b);
  estado.anosSelecionados = new Set(anos);
  const containerAnos = porId('filtro-anos');
  for (const ano of anos) {
    const rotuloAno = document.createElement('label');
    rotuloAno.className = 'chip';
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.value = String(ano);
    caixa.checked = true;
    caixa.addEventListener('change', () => {
      if (caixa.checked) estado.anosSelecionados.add(ano);
      else estado.anosSelecionados.delete(ano);
      render();
    });
    rotuloAno.append(caixa, document.createTextNode(` ${ano}`));
    containerAnos.appendChild(rotuloAno);
  }

  const popular = (id, campo, chaveEstado, padrao) => {
    const seletor = porId(id);
    const valores = [...new Set(estado.registros.map((registro) => registro[campo]))]
      .sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
    for (const valor of valores) {
      const opcao = document.createElement('option');
      opcao.value = valor;
      opcao.textContent = valor;
      seletor.appendChild(opcao);
    }
    seletor.value = padrao;
    seletor.addEventListener('change', (evento) => {
      estado[chaveEstado] = evento.target.value;
      render();
    });
  };

  popular('filtro-curso', 'curso', 'curso', 'todos');
  popular('filtro-formacao', 'formacao', 'formacao', 'todas');
  popular('filtro-campus', 'campus', 'campus', 'todos');

  const seletorModalidade = porId('filtro-modalidade');
  const modalidades = [...new Set(estado.registros.map((r) => r.modalidade))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  for (const modalidade of modalidades) {
    const opcao = document.createElement('option');
    opcao.value = modalidade;
    opcao.textContent = modalidade;
    seletorModalidade.appendChild(opcao);
  }
  seletorModalidade.value = 'todas';

  seletorModalidade.addEventListener('change', (evento) => {
    estado.modalidade = evento.target.value;
    render();
  });
  porId('filtro-semestre').addEventListener('change', (evento) => {
    estado.semestre = evento.target.value;
    render();
  });
  porId('filtro-turno').addEventListener('change', (evento) => {
    estado.turno = evento.target.value;
    render();
  });
  porId('filtro-nota').addEventListener('change', (evento) => {
    estado.nota = evento.target.value;
    render();
  });
  document.querySelectorAll('#tabela th[data-chave]').forEach((cabecalho) => {
    cabecalho.addEventListener('click', () => {
      const chave = cabecalho.dataset.chave;
      estado.direcao = estado.ordem === chave ? -estado.direcao : 1;
      estado.ordem = chave;
      renderTabela(filtrar());
    });
  });
  porId('pagina-anterior').addEventListener('click', () => {
    estado.pagina -= 1;
    renderTabela(filtrar());
  });
  porId('pagina-proxima').addEventListener('click', () => {
    estado.pagina += 1;
    renderTabela(filtrar());
  });
  porId('exportar').addEventListener('click', () => exportarCsv(filtrar()));
}

async function carregar() {
  try {
    const resposta = await fetch(`${CAMINHO_DADOS}?t=${Date.now()}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    estado.registros = Array.isArray(dados.registros) ? dados.registros : [];
    porId('atualizado-em').textContent = dados.atualizado_em
      ? `Dados atualizados em ${dados.atualizado_em}`
      : 'Data de atualização indisponível.';
    montarFiltros();
    render();
  } catch (erro) {
    registrarAvisos([`Não foi possível carregar data/notas_corte.json (${erro.message}). Sirva o diretório por HTTP: python -m http.server 8000`]);
    render();
  }
}

carregar();

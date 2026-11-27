const CAMINHO_DADOS = 'data/notas_corte.json';
const CORES = { Integral: '#0b6e4f', Noturno: '#274c9b', 'Vespertino e Noturno': '#a15b20' };
const TURNOS = ['Integral', 'Noturno', 'Vespertino e Noturno'];

const estado = {
  registros: [],
  anosSelecionados: new Set(),
  turno: 'todos',
  ordem: 'ano',
  direcao: -1,
  graficos: {},
};

const porId = (id) => document.getElementById(id);
const numero = (valor) => Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function registrarAviso(texto) {
  const aviso = porId('aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
}

function filtrar() {
  return estado.registros.filter((registro) => {
    const anoOk = estado.anosSelecionados.size === 0 || estado.anosSelecionados.has(registro.ano);
    const turnoOk = estado.turno === 'todos' || registro.turno === estado.turno;
    return anoOk && turnoOk;
  });
}

function ultimoPorTurno(registros, turno) {
  const candidatos = registros.filter((r) => r.turno === turno);
  if (!candidatos.length) return null;
  return candidatos.reduce((melhor, atual) => (atual.ano > melhor.ano ? atual : melhor));
}

function anterior(registros, registro) {
  const anos = [...new Set(registros.filter((r) => r.turno === registro.turno).map((r) => r.ano))].sort((a, b) => a - b);
  const indice = anos.indexOf(registro.ano);
  if (indice <= 0) return null;
  return registros.find((r) => r.turno === registro.turno && r.ano === anos[indice - 1]);
}

function renderKpis(registros) {
  for (const turno of ['Integral', 'Noturno']) {
    const atual = ultimoPorTurno(registros, turno);
    const valor = porId(`kpi-${turno.toLowerCase()}`);
    const delta = porId(`kpi-${turno.toLowerCase()}-delta`);
    if (!atual) {
      valor.textContent = '—';
      delta.textContent = 'sem dados no filtro';
      continue;
    }
    valor.textContent = numero(atual.nota_corte);
    const anteriorRegistro = anterior(registros, atual);
    if (!anteriorRegistro || !anteriorRegistro.nota_corte) {
      delta.textContent = `sem ano anterior (${atual.ano})`;
    } else {
      const variacao = ((atual.nota_corte - anteriorRegistro.nota_corte) / anteriorRegistro.nota_corte) * 100;
      delta.textContent = `${variacao >= 0 ? '+' : ''}${variacao.toFixed(1)}% vs. ${anteriorRegistro.ano}`;
      delta.classList.toggle('positivo', variacao >= 0);
      delta.classList.toggle('negativo', variacao < 0);
    }
  }
  const media = registros.length ? registros.reduce((soma, r) => soma + r.nota_corte, 0) / registros.length : null;
  porId('kpi-media').textContent = media === null ? '—' : numero(media);
  porId('kpi-total').textContent = String(registros.length);
}

function anosOrdenados(registros) {
  return [...new Set(registros.map((r) => r.ano))].sort((a, b) => a - b);
}

function desenharGraficos(registros) {
  if (typeof Chart === 'undefined') {
    registrarAviso('Biblioteca de gráficos indisponível (CDN). A tabela e os KPIs continuam funcionando.');
    return;
  }
  const anos = anosOrdenados(registros);
  const conjuntos = TURNOS.map((turno) => ({
    label: turno,
    data: anos.map((ano) => {
      const encontrado = registros.find((r) => r.ano === ano && r.turno === turno);
      return encontrado ? encontrado.nota_corte : null;
    }),
    borderColor: CORES[turno],
    backgroundColor: CORES[turno],
    spanGaps: false,
    tension: 0.25,
  })).filter((conjunto) => conjunto.data.some((valor) => valor !== null));

  const comum = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      tooltip: {
        callbacks: {
          afterBody: (itens) => {
            const item = itens[0];
            const registro = registros.find((r) => String(r.ano) === item.label && r.turno === item.dataset.label);
            return registro ? `${registro.edicao_sisu} · fonte: ${registro.fonte_tipo}` : '';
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
    data: { labels: anos, datasets: conjuntos },
    options: comum,
  });
  estado.graficos.comparacao = new Chart(porId('grafico-comparacao'), {
    type: 'bar',
    data: { labels: anos, datasets: conjuntos.map((c) => ({ ...c, borderWidth: 0 })) },
    options: comum,
  });
}

function renderTabela(registros) {
  const corpo = porId('tabela-corpo');
  const ordenados = [...registros].sort((a, b) => {
    const va = a[estado.ordem];
    const vb = b[estado.ordem];
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * estado.direcao;
    return String(va).localeCompare(String(vb), 'pt-BR') * estado.direcao;
  });
  corpo.replaceChildren();
  for (const registro of ordenados) {
    const linha = document.createElement('tr');
    const celulas = [
      String(registro.ano),
      registro.edicao_sisu,
      registro.turno,
      `${registro.modalidade_original}${registro.equivalencia_legacy ? ' (L1→LB_EP)' : ''}`,
      numero(registro.nota_corte),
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
  porId('tabela-vazia').textContent = 'Sem dados disponíveis para o ano/turno selecionado nesta modalidade.';
}

function exportarCsv(registros) {
  const colunas = ['ano', 'edicao_sisu', 'curso', 'campus', 'turno', 'modalidade', 'modalidade_original', 'equivalencia_legacy', 'nota_corte', 'fonte_tipo', 'fonte_pdf', 'fonte_xlsx', 'data_coleta'];
  const escapar = (valor) => `"${String(valor ?? '').replaceAll('"', '""')}"`;
  const linhas = [colunas.join(';'), ...registros.map((r) => colunas.map((c) => escapar(r[c])).join(';'))];
  const blob = new Blob(['\uFEFF' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'notas_corte_filtrado.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function render() {
  const registros = filtrar();
  renderKpis(registros);
  desenharGraficos(registros);
  renderTabela(registros);
}

function montarFiltros() {
  const anos = anosOrdenados(estado.registros);
  const container = porId('filtro-anos');
  for (const ano of anos) {
    const rotulo = document.createElement('label');
    rotulo.className = 'chip';
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.value = String(ano);
    caixa.checked = true;
    caixa.addEventListener('change', () => {
      if (caixa.checked) estado.anosSelecionados.add(ano);
      else estado.anosSelecionados.delete(ano);
      render();
    });
    rotulo.append(caixa, document.createTextNode(` ${ano}`));
    container.appendChild(rotulo);
  }
  porId('filtro-turno').addEventListener('change', (evento) => {
    estado.turno = evento.target.value;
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
  porId('exportar').addEventListener('click', () => exportarCsv(filtrar()));
}

async function carregar() {
  try {
    const resposta = await fetch(`${CAMINHO_DADOS}?t=${Date.now()}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    estado.registros = Array.isArray(dados.registros) ? dados.registros : [];
    if (estado.registros.some((r) => r.equivalencia_legacy)) {
      registrarAviso('Atenção: registros anteriores a 2024 usam o código L1 (equivalente histórico do LB_EP), com regras de renda diferentes.');
    }
    montarFiltros();
    render();
  } catch (erro) {
    registrarAviso(`Não foi possível carregar data/notas_corte.json (${erro.message}). Sirva o diretório por HTTP, por exemplo: python -m http.server 8000`);
    render();
  }
}

carregar();

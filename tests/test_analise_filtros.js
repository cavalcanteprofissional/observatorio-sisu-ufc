const test = require('node:test');
const assert = require('node:assert/strict');
const FiltrosAnalise = require('../assets/filtros-analise.js');

const series = [
  { id: 'A|AC|Integral', curso: 'Administração', anos: ['2023', '2024', '2025'] },
  { id: 'A|L9|Integral', curso: 'Administração', anos: ['2024', '2025'] },
  { id: 'B|AC|Noturno', curso: 'Ciências Sociais', anos: ['2023', '2024'] },
  { id: 'C|AC|Integral', curso: 'Direito', anos: ['2025'] },
];

const dominios = FiltrosAnalise.dominios(series);

test('domínios da análise vêm das séries e são ordenados', () => {
  assert.deepEqual(dominios.cursos, ['Administração', 'Ciências Sociais', 'Direito']);
  assert.deepEqual(dominios.anos, ['2023', '2024', '2025']);
  assert.deepEqual(dominios.series, ['A|AC|Integral', 'A|L9|Integral', 'B|AC|Noturno', 'C|AC|Integral']);
});

test('querystring aceita cursos repetidos e mantém compatibilidade com valor único', () => {
  const estado = FiltrosAnalise.deQueryString(
    '?curso=Administração&curso=Direito&vista=modalidade&metodo=spearman&minimo=15&quantidade=16&busca=AC',
    dominios
  );
  assert.deepEqual(estado.cursos, { modo: 'custom', valores: ['Administração', 'Direito'] });
  assert.equal(estado.vista, 'modalidade');
  assert.equal(estado.metodo, 'spearman');
  assert.equal(estado.minimo, 15);
  assert.equal(estado.quantidade, 16);
  assert.equal(estado.busca, 'AC');

  const unico = FiltrosAnalise.deQueryString('?curso=Direito', dominios);
  assert.deepEqual(unico.cursos, { modo: 'custom', valores: ['Direito'] });
});

test('selecionar todos os cursos equivale a nenhum filtro', () => {
  const estado = FiltrosAnalise.deQueryString(
    '?curso=Administração&curso=Ciências%20Sociais&curso=Direito',
    dominios
  );
  assert.deepEqual(estado.cursos, { modo: 'todos', valores: [] });
  assert.equal(FiltrosAnalise.paraQueryString(estado, dominios, dominios.series[0]), '');
});

test('alternar curso usa OU dentro da categoria e volta a todos no último desmarque', () => {
  let filtro = FiltrosAnalise.novoEstado().cursos;
  filtro = FiltrosAnalise.alternarCurso(filtro, 'Direito', dominios.cursos, true);
  filtro = FiltrosAnalise.alternarCurso(filtro, 'Administração', dominios.cursos, true);
  assert.deepEqual(filtro, { modo: 'custom', valores: ['Administração', 'Direito'] });
  assert.deepEqual(FiltrosAnalise.resumoCursos(filtro), ['Administração', 'Direito']);
  filtro = FiltrosAnalise.alternarCurso(filtro, 'Administração', dominios.cursos, false);
  filtro = FiltrosAnalise.alternarCurso(filtro, 'Direito', dominios.cursos, false);
  assert.deepEqual(filtro, { modo: 'todos', valores: [] });
  assert.deepEqual(FiltrosAnalise.resumoCursos(filtro), []);
});

test('contagens e filtragem respeitam período e cursos selecionados', () => {
  const estado = FiltrosAnalise.normalizar({
    ...FiltrosAnalise.novoEstado(),
    anoInicio: '2024',
    anoFim: '2025',
    cursos: { modo: 'custom', valores: ['Administração', 'Direito'] },
  }, dominios);
  const contagens = FiltrosAnalise.contagens(estado, series);
  assert.equal(contagens.get('Administração'), 2);
  assert.equal(contagens.get('Ciências Sociais'), 1);
  assert.equal(contagens.get('Direito'), 1);
  assert.deepEqual(
    FiltrosAnalise.filtrarSeries(estado, series).map((serie) => serie.id),
    ['A|AC|Integral', 'A|L9|Integral', 'C|AC|Integral']
  );
});

test('parâmetros inválidos da análise são listados e valores ruins caem no padrão', () => {
  const ignorados = FiltrosAnalise.parametrosInvalidos(
    '?curso=Inexistente&inicio=1999&fim=2030&metodo=kendall&modelo=x&obscuro=1',
    dominios
  );
  assert.deepEqual(ignorados, [
    'Parâmetro desconhecido: obscuro',
    'Modelo: x',
    'Curso: Inexistente',
    'Ano inicial: 1999',
    'Ano final: 2030',
    'Coeficiente: kendall',
  ]);

  const estado = FiltrosAnalise.deQueryString('?metodo=kendall&minimo=99&inicio=2030', dominios);
  assert.equal(estado.metodo, 'pearson');
  assert.equal(estado.minimo, 10);
  assert.equal(estado.anoInicio, '2023');
  assert.equal(estado.serieId, dominios.series[0]);
});

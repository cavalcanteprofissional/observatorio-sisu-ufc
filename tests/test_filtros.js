const test = require('node:test');
const assert = require('node:assert/strict');
const Filtros = require('../assets/filtros.js');

const registros = [
  { ano: 2024, curso: 'Administração', formacao: 'Bacharelado', campus: 'Fortaleza', modalidade: 'AC', semestre: '1', turno_oficial: 'Integral' },
  { ano: 2024, curso: 'Administração', formacao: 'Bacharelado', campus: 'Fortaleza', modalidade: 'LB_EP', semestre: '1', turno_oficial: 'Integral' },
  { ano: 2025, curso: 'Ciências Sociais', formacao: 'Licenciatura', campus: 'Sobral', modalidade: 'LI_PPI', semestre: '2', turno_oficial: 'Noturno' },
  { ano: 2025, curso: 'Ciências Sociais', formacao: 'Licenciatura', campus: 'Sobral', modalidade: 'L9', semestre: '2', turno_oficial: 'Diurno' },
];

test('domínios vêm dos registros e respeitam a ordem oficial dos turnos', () => {
  const dominios = Filtros.dominios(registros);
  assert.deepEqual(dominios.ano, ['2024', '2025']);
  assert.deepEqual(dominios.semestre, ['1', '2']);
  assert.deepEqual(dominios.turnoOficial, ['Integral', 'Noturno', 'Diurno']);
  assert.deepEqual(dominios.modalidade, ['AC', 'L9', 'LB_EP', 'LI_PPI']);
});

test('filtros seguem a ordem de impacto e expõem apenas colunas ordenáveis', () => {
  assert.deepEqual(
    Filtros.DEFINICOES.map((definicao) => definicao.chave),
    ['ano', 'modalidade', 'turnoOficial', 'curso', 'campus', 'formacao', 'semestre']
  );
  assert.equal(Filtros.COLUNAS_ORDENAVEIS.includes('ano'), true);
  assert.equal(Filtros.COLUNAS_ORDENAVEIS.includes('nota_corte_demais_chamadas'), true);
  assert.equal(Filtros.COLUNAS_ORDENAVEIS.includes('nao_existe'), false);
});

test('comparador mantém vazios no fim e respeita direção', () => {
  assert.equal(Filtros.compararValores(1, 2, 1) < 0, true);
  assert.equal(Filtros.compararValores(1, 2, -1) > 0, true);
  assert.equal(Filtros.compararValores('AC', 'LB_EP', 1) < 0, true);
  assert.equal(Filtros.compararValores(null, 10, -1) > 0, true);
  assert.equal(Filtros.compararValores(10, '', 1) < 0, true);
  assert.equal(Filtros.compararValores(null, '', -1), 0);
});

test('filtro usa OU dentro da categoria e E entre categorias', () => {
  const estado = Filtros.novoEstado();
  estado.filtros.ano = { modo: 'custom', valores: ['2024'] };
  estado.filtros.modalidade = { modo: 'custom', valores: ['AC', 'LB_EP'] };
  assert.equal(Filtros.filtrarRegistros(registros, estado).length, 2);

  estado.filtros.turnoOficial = { modo: 'custom', valores: ['Integral'] };
  assert.equal(Filtros.filtrarRegistros(registros, estado).length, 2);

  estado.filtros.formacao = { modo: 'custom', valores: ['Licenciatura'] };
  assert.equal(Filtros.filtrarRegistros(registros, estado).length, 0);
});

test('marcar cria seleção explícita; desmarcar o último valor volta para todos', () => {
  const dominio = ['AC', 'LB_EP', 'LI_PPI'];
  let filtro = Filtros.novoEstado().filtros.modalidade;

  filtro = Filtros.alternarValor(filtro, 'AC', dominio, true);
  assert.deepEqual(filtro, { modo: 'custom', valores: ['AC'] });

  filtro = Filtros.alternarValor(filtro, 'LI_PPI', dominio, true);
  assert.deepEqual(filtro, { modo: 'custom', valores: ['AC', 'LI_PPI'] });

  filtro = Filtros.alternarValor(filtro, 'AC', dominio, false);
  assert.deepEqual(filtro, { modo: 'custom', valores: ['LI_PPI'] });

  filtro = Filtros.alternarValor(filtro, 'LI_PPI', dominio, false);
  assert.deepEqual(filtro, { modo: 'todos', valores: [] });
});

test('selecionar todos os valores do domínio equivale a nenhum filtro', () => {
  const dominio = ['AC', 'LB_EP', 'LI_PPI'];
  let filtro = Filtros.novoEstado().filtros.modalidade;
  for (const valor of dominio) filtro = Filtros.alternarValor(filtro, valor, dominio, true);
  assert.deepEqual(filtro, { modo: 'todos', valores: [] });
});

test('resumo mostra até dois valores e agrupa o restante', () => {
  assert.deepEqual(Filtros.resumoValores({ modo: 'todos', valores: [] }), []);
  assert.deepEqual(
    Filtros.resumoValores({ modo: 'custom', valores: ['LB_EP', 'LI_PPI'] }),
    ['LB_EP', 'LI_PPI']
  );
  assert.deepEqual(
    Filtros.resumoValores({ modo: 'custom', valores: ['AC', 'LB_EP', 'LI_PPI', 'L9'] }),
    ['AC', 'LB_EP', '+2']
  );
  assert.deepEqual(
    Filtros.resumoValores({ modo: 'custom', valores: ['AC', 'LB_EP', 'LI_PPI'] }, 1),
    ['AC', '+2']
  );
});

test('querystring preserva seleções, nota e ordenação; ignora valores desconhecidos', () => {
  const dominios = Filtros.dominios(registros);
  const estado = Filtros.deQueryString(
    '?ano=2025&ano=2024&modalidade=LB_EP&modalidade=LI_PPI&turnoOficial=Noturno&nota=nota_corte_demais_chamadas&curso=Inexistente&ordem=curso&direcao=1',
    dominios
  );

  assert.deepEqual(estado.filtros.ano, { modo: 'todos', valores: [] });
  assert.deepEqual(estado.filtros.modalidade.valores, ['LB_EP', 'LI_PPI']);
  assert.deepEqual(estado.filtros.turnoOficial.valores, ['Noturno']);
  assert.equal(estado.filtros.curso.modo, 'todos');
  assert.equal(estado.nota, 'nota_corte_demais_chamadas');
  assert.equal(estado.ordem, 'curso');
  assert.equal(estado.direcao, 1);

  const query = Filtros.paraQueryString(estado);
  const params = new URLSearchParams(query);
  assert.deepEqual(params.getAll('modalidade'), ['LB_EP', 'LI_PPI']);
  assert.equal(params.get('ordem'), 'curso');
  assert.equal(params.get('direcao'), '1');
  assert.deepEqual(Filtros.deQueryString(`?${query}`, dominios).filtros, estado.filtros);
});

test('parâmetros inválidos da URL são listados para aviso', () => {
  const dominios = Filtros.dominios(registros);
  assert.deepEqual(
    Filtros.parametrosInvalidos(
      '?ano=2025&curso=Inexistente&nota=invalida&ordem=nao_existe&direcao=0',
      dominios
    ),
    ['Curso: Inexistente', 'Nota exibida: invalida', 'Ordenação: nao_existe', 'Direção: 0']
  );
  assert.deepEqual(
    Filtros.parametrosInvalidos('?ano=2025&modalidade=AC&ordem=curso&direcao=1', dominios),
    []
  );
});

test('ordenação e direção inválidas caem no padrão', () => {
  const dominios = Filtros.dominios(registros);
  const estado = Filtros.deQueryString('?ordem=invalida&direcao=0&nota=invalida', dominios);
  assert.equal(estado.ordem, 'ano');
  assert.equal(estado.direcao, -1);
  assert.equal(estado.nota, Filtros.NOTA_PADRAO);
});

test('estado padrão e nota padrão não geram querystring', () => {
  const estado = Filtros.novoEstado();
  assert.equal(Filtros.paraQueryString(estado), '');
  assert.equal(Filtros.valorOk(estado.filtros.modalidade, 'AC'), true);
  assert.equal(Filtros.quantidadeSelecionada(estado.filtros.modalidade, ['AC', 'LB_EP']), 2);
});

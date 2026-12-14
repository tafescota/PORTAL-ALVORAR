import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/i);
if (!match) throw new Error('Script principal não encontrado.');

const elemento = {
  addEventListener() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} },
  querySelector() { return null; }, querySelectorAll() { return []; }, remove() {},
  style: {}, value: '', textContent: '', innerHTML: '', className: '',
};
const contexto = vm.createContext({
  alert() {}, confirm() { return true; }, console, CSS: { escape: String },
  document: {
    addEventListener() {}, body: elemento, createElement() { return { ...elemento }; },
    getElementById() { return { ...elemento }; }, querySelector() { return null; }, querySelectorAll() { return []; },
  },
  fetch: async () => ({ ok: true, json: async () => ({ grupos: [], depara: {} }) }),
  localStorage: { getItem() { return null; }, removeItem() {}, setItem() {} },
  setInterval() {}, setTimeout(fn) { return fn(); }, window: { addEventListener() {} },
});
const alvorar = new URL('../alvorar.js', import.meta.url);
if (fs.existsSync(alvorar)) vm.runInContext(fs.readFileSync(alvorar, 'utf8'), contexto);
vm.runInContext(match[1].replace(/\n\/\/ Iniciar[\s\S]*$/u, ''), contexto);
vm.runInContext(`grupoAtivo = 'ALVORAR'; configGrupos = { ALVORAR: { modoImportacaoPagamentos: 'alvorar' } };`, contexto);

const resultado = vm.runInContext(`
  const executarLote = (pagamentos, saidas) => {
    const usados = new Set();
    const sugestoes = new Map();
    autoConciliarLotesPendentesPorContaData(
      pagamentos.map((valor, idx) => ({ idx, dataKey: '03/11/2026', conta: 'SERLOC - 8016 - ITAÚ', valor })),
      saidas.map((valor, idx) => ({
        mov: { data: new Date(2026, 10, 3), conta: 'SERLOC - 8016 - ITAÚ', valor: -valor },
        data: '03/11/2026',
        movTexto: 'sispag fornecedores'
      })),
      sugestoes,
      usados
    );
    return { sugestoes: [...sugestoes.values()], usados: [...usados] };
  };
  ({
    caju: executarLote([100, 1219, 24600], [25869, 50]),
    salarios: executarLote([1999.06, 99738.12], [101737.18]),
    divergente: executarLote([100, 1219, 24600], [25869, 49]),
    contasDiferentes: (() => {
      const usados = new Set();
      const sugestoes = new Map();
      autoConciliarLotesPendentesPorContaData(
        [{ idx: 1, dataKey: '03/11/2026', conta: 'CONTA A', valor: 100 }, { idx: 2, dataKey: '03/11/2026', conta: 'CONTA B', valor: 100 }],
        [{ mov: { data: new Date(2026, 10, 3), conta: 'CONTA A', valor: -200 }, data: '03/11/2026', movTexto: '' }],
        sugestoes,
        usados
      );
      return { sugestoes: [...sugestoes.values()], usados: [...usados] };
    })()
  });
`, contexto);

if (resultado.caju.sugestoes.length !== 3 || resultado.caju.usados.length !== 2) {
  throw new Error(`Lote Caju não foi conciliado: ${JSON.stringify(resultado.caju)}`);
}
if (!resultado.caju.sugestoes.every(s => s.regra === 'Lote fechado por conta e data' && s.status === 'agrupado')) {
  throw new Error('O lote Caju não recebeu a regra agrupada esperada.');
}
if (resultado.salarios.sugestoes.length !== 2 || resultado.salarios.usados.length !== 1) {
  throw new Error(`Lote de salários não foi conciliado: ${JSON.stringify(resultado.salarios)}`);
}
if (resultado.divergente.sugestoes.length || resultado.divergente.usados.length) {
  throw new Error('Um lote com diferença de valor foi conciliado automaticamente.');
}
if (resultado.contasDiferentes.sugestoes.length || resultado.contasDiferentes.usados.length) {
  throw new Error('Pagamentos de contas diferentes foram misturados.');
}

const caixaSemExtrato = vm.runInContext(`
  tipoContaAlvorar = () => 'Caixa';
  lancamentosPagamentosComNumerariosDesatualizados = () => false;
  lancamentosPagamentosComCodigosFinanceirosSalvos = () => false;
  pagamentosAlvorarComContasCorrentesDesatualizadas = () => false;
  pagamentosAlvorarComRegrasInternasDesatualizadas = () => false;
  const linhaCaixaTeste = Array(30).fill('');
  linhaCaixaTeste[COLS.TIPO] = 'Conta a Pagar';
  linhaCaixaTeste[COLS.EMPRESA] = '5312';
  linhaCaixaTeste[COLS.CONTA] = 'CAIXA LOJA - 5312';
  linhaCaixaTeste[COLS.STATUS] = 'Liquidado (Conciliado)';
  linhaCaixaTeste[COLS.VALOR_LIQ] = 16.99;
  linhasImportadas = [linhaCaixaTeste];
  recebimentosAlvorarTemp = [];
  extratoBancarioTemp = [];
  sugestoesParcelasExtratoTemp = [];
  lancamentosGerados = [{
    idx: 0, data: '04/11/2026', codDebito: '584', codCredito: 'CAIXA LOJA - 5312',
    valorLiq: 16.99, complemento: 'Compra de água', empresa: '5312', plano: 'Copa e Cozinha', semCodigo: false
  }];
  const linhasCaixaTeste = montarPagamentosConciliadosParcelas();
  ({ quantidade: linhasCaixaTeste.length, valor: linhasCaixaTeste[0]?.[3], credito: linhasCaixaTeste[0]?.[2], tipo: linhasCaixaTeste[0]?.movimentoExportacaoAlvorar });
`, contexto);

if (caixaSemExtrato.quantidade !== 1 || caixaSemExtrato.valor !== 16.99 || caixaSemExtrato.credito !== 'CAIXA LOJA - 5312') {
  throw new Error(`Título de caixa sem extrato foi excluído: ${JSON.stringify(caixaSemExtrato)}`);
}

console.log(JSON.stringify({
  caju: { pagamentos: resultado.caju.sugestoes.length, saidas: resultado.caju.usados.length },
  salarios: { pagamentos: resultado.salarios.sugestoes.length, saidas: resultado.salarios.usados.length },
  divergenteConciliado: resultado.divergente.sugestoes.length,
  contasDiferentesConciliadas: resultado.contasDiferentes.sugestoes.length,
  caixaSemExtrato
}, null, 2));

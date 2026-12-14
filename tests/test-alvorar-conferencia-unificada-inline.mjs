import fs from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../visual-refinements.css', import.meta.url), 'utf8');

assert.match(html, /function htmlConferenciaSimplificadaAlvorar\(/);
const labels = ['Banco', 'Aplicação', 'Caixa', 'Empréstimos', 'Coligadas'];
let last = -1;
for (const label of labels) {
  const pos = html.indexOf(`['${label}'`, last + 1);
  assert.ok(pos > last, `${label} deve aparecer na ordem combinada`);
  last = pos;
}
assert.match(html, /pendencias-extrato-inline-alvorar/);
assert.match(html, /renderPaginaConferenciaUnificadaAlvorar\(\);/);
assert.doesNotMatch(html.slice(html.indexOf('async function processarImportacaoUnificadaAlvorar'), html.indexOf('async function processarArquivosImportacao')), /setTimeout\(\(\) => abrirModalPendenciasConciliacao/);
assert.match(html, /conferencia-tecnica-alvorar/);
assert.match(html, /<details class="conferencia-tecnica-alvorar">/);
assert.match(css, /\.conferencia-status-grid/);
assert.match(css, /\.pendencias-inline-shell-alvorar/);
console.log('Conferência simplificada e pendências inline da ALVORAR validadas.');

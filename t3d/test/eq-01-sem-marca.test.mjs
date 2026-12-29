import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
// O dono pediu a retirada desta marca do jogo: ela não pode voltar ao código nem aos dados.
const raiz = new URL('../../', import.meta.url).pathname;
const lista = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? lista(path.join(d, e.name)) : [path.join(d, e.name)]);
test('a marca removida não aparece no código nem nos dados', () => {
  const ruins = [...['t3d/src', 't3d/dist', 'data'].flatMap(d => lista(path.join(raiz, d))), path.join(raiz, 'index.html')].filter(f => /\.(js|mjs|json|kml|html|svg)$/.test(f) && /(?<![a-zà-ú])urbia/i.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(ruins, []);
});

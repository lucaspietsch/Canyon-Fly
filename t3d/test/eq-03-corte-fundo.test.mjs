import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Group } from 'three';
import { criarDEM } from '../src/mundo/terreno/dem.js';
import { criarBordasItaimbezinho } from '../src/mundo/terreno/bordas-itaimbezinho.js';
import { criarParedoesBasalto } from '../src/mundo/terreno/paredao-basalto.js';
/* Do fundo da fenda, a mata do campo que a parede esconde não é desenhada; em cima, volta inteira. */
const U = 2.94, le = n => { const f = e => new URL('../../data/terrain/' + n + '.' + e, import.meta.url), b = fs.readFileSync(f('bin')); return { meta: JSON.parse(fs.readFileSync(f('json'))), g: new Int16Array(b.buffer, b.byteOffset, b.length / 2) }; };
const dem = criarDEM({}), base = le('fortaleza-itaimbezinho'); dem.S.meta = base.meta; dem.S.g = base.g; dem.S.regioes = [le('itaimbezinho-30m')]; dem.S.pronto = true;
test('árvores do campo: cortadas só com a câmera no fundo, e nunca as da beira', () => {
  const e = new Float32Array(16), M = { dem, H: {}, cam: { matrixWorld: { elements: e }, updateMatrixWorld(){} }, cen: { grupo: new Group(), chao: () => 0, relevo: () => 0, extraChao: { limite: null }, colisores: [], campo: { chao: 0, terraPoli: [], NORTE_POLI: [], emPoli: () => false } }, estrada: { S: { altRef: 1030 } } };
  M.paredoesBasalto = criarParedoesBasalto(M); const B = criarBordasItaimbezinho(M); B.prepara(); const q = B.S.quedas.lista[0], d = B.destino(), F = () => { let vistas = 0, total = 0, beira = 0; for(const a of B.S.vivos.values()) for(const o of a.children) if(/^floresta/.test(o.name)){ const R = o.userData.recuos; assert.equal(R.length, o.instanceMatrix.count); total += R.length; vistas += o.visible ? o.count : 0; beira += R.slice(o.visible ? o.count : 0).filter(r => r <= 30).length; } return { vistas, total, beira }; };
  const anda = (x, y, z) => { e[12] = x; e[13] = y; e[14] = z; for(let k = 0; k < 40; k++) B.tick(.4, { x, y, z }); };
  anda(q.x + q.nx * 60 * U, q.base + 8 * U, q.z + q.nz * 60 * U); const f = F(); assert.ok(f.vistas < f.total * .75, f.vistas + ' de ' + f.total); assert.equal(f.beira, 0); anda(d.x, q.topo + 60 * U, d.z); const c = F(); assert.equal(c.vistas, c.total);
});

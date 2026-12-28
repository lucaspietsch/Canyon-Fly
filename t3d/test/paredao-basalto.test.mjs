import test from 'node:test';
import assert from 'node:assert/strict';
import { criaGeologia, geraTrecho, talusM, criarParedoesBasalto } from '../src/mundo/terreno/paredao-basalto.js';
const U = 2.94, G = criaGeologia(7);
const linha = (op = {}) => ({ comp: 1200, s0: 0, op, amostra: (s) => ({ x: Math.min(1200, s) * U, z: 0, nx: 0, nz: 1, topo: 1000 * U, base: 500 * U, k: 0 }) });
test('paredão: determinístico, sem NaN e soldado no lábio', () => {
  const a = geraTrecho(G, linha({ neutroM: 5 }), 120, 240, 4, 5, true), b = geraTrecho(G, linha({ neutroM: 5 }), 120, 240, 4, 5, true);
  const P = a.attributes.position; assert.deepEqual(P.array, b.attributes.position.array); assert.ok(P.array.every(Number.isFinite));
  let topo = 0; for(let i = 0; i < P.count; i++) if(Math.abs(P.getY(i) - 1000 * U) < 1e-2){ topo++; assert.ok(Math.abs(P.getZ(i)) < .1, 'lábio fora da borda'); }
  assert.ok(topo >= 30);
});
test('paredão: relevo real, com avanços e recuos (não é cortina)', () => {
  const P = geraTrecho(G, linha(), 0, 480, 6, 6, true).attributes.position; let a = 1e9, b = -1e9; for(let i = 0; i < P.count; i++){ a = Math.min(a, P.getZ(i) / U); b = Math.max(b, P.getZ(i) / U); }
  assert.ok(b - a > 15 && b - a < 140, 'amplitude ' + (b - a));
});
test('paredão: faces olham para o vão', () => {
  const N = geraTrecho(G, linha(), 0, 120, 4, 5, true).attributes.normal; let s = 0; for(let i = 0; i < N.count; i++) s += N.getZ(i); assert.ok(s / N.count > .5);
});
test('tálus: só onde há queda, e limitado', () => { assert.equal(talusM(10, 10).H, 0); for(let s = 0; s < 3000; s += 50){ const t = talusM(s, 600); assert.ok(t.H > 0 && t.H <= 38); } });
test('paredão grande termina de montar mesmo com mais trechos que o cache', () => {
  const grupo = { filhos: [], add(){} }, M = { cen: { grupo } }, W = criarParedoesBasalto(M), pts = [];
  for(let i = 0; i <= 300; i++) pts.push({ x: i * 40 * U, z: 0, nx: 0, nz: 1, topo: 600 * U, base: 500 * U });
  for(let l = 0; l < 6; l++) W.adicionaLinha(pts.map(p => ({ ...p, z: l * 60 })), {});
  for(let i = 0; i < 4000; i++){ W.tick(1, { x: 6000 * U, y: 550 * U, z: 0 }); if(i && !W.S.fila.length) break; }
  assert.equal(W.S.fila.length, 0); assert.ok(W.grupo.children.length > 0);
});

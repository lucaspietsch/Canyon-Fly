import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshStandardMaterial } from 'three';
import { criarPoco } from '../src/mundo/terreno/itaim-poco.js';
const { aplicaVazao } = await import('../src/mundo/terreno/itaim-vazao.js').catch(() => ({}));
/* Riacho de saída do poço das Andorinhas. */
const U = 2.94, q = { x: 0, z: 0, nx: 0, nz: 1 }, P = criarPoco(q, 0, { x: 6 * U, z: 60 * U, y: -5 * U, rx: 1, rz: 0, largura: 6 }), chao = (x, z) => P.cava(x, z, .5 * U, 20), G = P.constroi(chao, new MeshStandardMaterial(), new MeshStandardMaterial(), true);
test('a espuma e o nível do riacho mudam nas três vazões', () => {
  const m = G.getObjectByName('agua-poco'), le = v => { aplicaVazao([G], v); const L = m.geometry.attributes.cfLeito, n = L.count; let e = 0, y = 0; for(let i = n - 100; i < n - 20; i++){ e += L.getY(i) / 80; y += m.geometry.attributes.position.getY(i) / 80 / U; } return [e, y]; };
  const [s, n, c] = [0, 1, 2].map(le); assert.ok(s[0] < n[0] * .3 && c[0] > n[0] * 1.5, 'espuma ' + [s[0], n[0], c[0]]); assert.ok(s[1] < n[1] - .1 && c[1] > n[1] + .1, 'nível'); assert.deepEqual(le(1), n);
});
test('matacões da saída: sem filas, com tamanhos e distâncias irregulares', () => {
  const R = G.userData.rochas.map(p => { const [u, v] = P.local(p.x, p.z); return { u: u - 6 * (v - 24.5) / 35.5, v, r: p.r / U }; }).filter(p => p.v > 32 && p.v < 58); assert.ok(R.length > 14, R.length);
  const d = R.map(p => Math.abs(p.u)), md = d.reduce((a, b) => a + b) / d.length, dp = Math.sqrt(d.reduce((a, b) => a + (b - md) ** 2, 0) / d.length); assert.ok(dp > 1.3, 'distância ao riacho quase igual: ' + dp.toFixed(2));
  const r = R.map(p => p.r).sort((a, b) => a - b); assert.ok(r.at(-1) / r[0] > 4, 'tamanhos ' + r[0] + ' a ' + r.at(-1)); assert.ok(R.some(p => Math.abs(p.u) < 2.2), 'algum na água');
});

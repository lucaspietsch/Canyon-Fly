import test from 'node:test';
import assert from 'node:assert/strict';
import { criarPerfilRio } from '../src/mundo/terreno/itaim-perfil.js';
import { tracaRio } from '../src/mundo/terreno/itaim-tracado.js';
const U = 2.94, P = []; for(let i = 0; i < 300; i++) P.push([Math.sin(i / 14) * 60 * U, i * 9 * U]);
const R = criarPerfilRio(P, (x, z) => 900 * U - z * .05 - (z > 1200 * U ? 90 * U : 0));
test('rio: sempre desce, com largura bem variada e sem degrau vertical', () => {
  let a = 1e9, b = 0; R.L.forEach((p, i) => { if(i){ assert.ok(p.y < R.L[i - 1].y); assert.ok((R.L[i - 1].y - p.y) / (p.s - R.L[i - 1].s) < 1.6); } const l = R.secao(p.s / U).largura / U; a = Math.min(a, l); b = Math.max(b, l); });
  assert.ok(a < 7 && b > 17, a + ' ' + b);
});
test('rio: margem de fora mais funda que a de dentro nas curvas', () => {
  let fora = 0, dentro = 0, n = 0; for(let i = 10; i < R.L.length - 10; i++){ const p = R.L[i], w = R.secao(p.s / U).largura / 2 * .45; if(Math.abs(p.k) < .15) continue;
    for(const l of [1, -1]){ const x = p.x + p.rx * w * l, z = p.z + p.rz * w * l, q = R.amostra(x, z), f = q.y - R.cava(x, z, 2000 * U); if(q.fora > 0) fora += f; else dentro += f; } n++; }
  assert.ok(n > 10 && fora > dentro * 1.15, fora + ' ' + dentro);
});
test('rio: o terreno não muda longe do vale do rio', () => { assert.equal(R.cava(5000 * U, 500 * U, 123), 123); });
test('traçado: curvas irregulares e afastadas da parede', () => {
  const indice = { proximo: (x, z) => ({ lado: 200 * U - Math.abs(x), t: 0, itaim: true, s: { a: { nx: -Math.sign(x), nz: 0 }, b: { nx: -Math.sign(x), nz: 0 } } }) };
  const T = tracaRio([[0, 0], [0, 3000 * U]], indice); let l = 0, m = 0; for(let i = 1; i < T.length; i++){ l += Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]); m = Math.max(m, Math.abs(T[i][0]) / U); }
  assert.ok(l > 3000 * U * 1.02, 'sinuosidade ' + l / 3000 / U); assert.ok(m > 12 && m < 172, 'desvio ' + m);
});

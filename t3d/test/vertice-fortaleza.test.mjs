import test from "node:test";
import assert from "node:assert/strict";
import { BORDA_VERTICE as B, ROTA_VERTICE as R } from "../src/mundo/dados/vertice-fortaleza.js";
import { encaixaContorno } from "../src/mundo/resgate/estrada.js";
import { tiraTriangulos } from "../src/mundo/terreno/planalto-vertice.js";
import { BufferGeometry, Float32BufferAttribute } from "three";

const M = 2.92723, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dentro = (L, x, z) => { let c = false; for(let i = 0, j = L.length - 1; i < L.length; j = i++) if((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const aoSegmento = (p, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t); };

test("vértice: a cada 5 m a estrada fica fora do cânion e a mais de 300 m da borda", () => {
  let n = 0, menor = Infinity; for(let i = 1; i < R.length; i++){ const a = R[i - 1], b = R[i], k = Math.max(1, Math.ceil(dist(a, b) / (5 * M))); for(let j = 0; j < k; j++){ const p = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]; n++; assert.ok(!dentro(B, ...p), "dentro do cânion em " + p); for(let q = 1; q < B.length; q++) menor = Math.min(menor, aoSegmento(p, B[q - 1], B[q])); } }
  assert.ok(n > 1200); assert.ok(menor / M > 300, "menor distância " + (menor / M).toFixed(0) + " m");
});
test("vértice: curvas com raio de 25 m ou mais", () => {
  for(let i = 2; i < R.length - 2; i++){ const a = R[i - 2], b = R[i], c = R[i + 2], x = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); assert.ok(dist(a, b) * dist(b, c) * dist(a, c) / Math.max(2 * x, 1e-6) / M >= 24.9, "curva fechada em " + b); }
});
test("contorno: a rota cresce só no trecho trocado, e pontas longe da rota não são aceitas", () => {
  const reta = Array.from({ length: 21 }, (_, i) => [i * 10, 0]), volta = [[50, 0], [50, 40], [150, 40], [150, 0]], r = encaixaContorno(reta, volta, 5);
  assert.deepEqual([r.s0, r.s1, r.ds], [50, 150, 80]); assert.deepEqual(r.pts[0], [0, 0]); assert.deepEqual(r.pts.at(-1), [200, 0]);
  assert.equal(encaixaContorno(reta, [[50, 90], [150, 90]], 60), null);
});
test("planalto: só saem os triângulos inteiros dentro da faixa da estrada", () => {
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 9, 0, 0, 0, 0, 1], 3));
  const o = tiraTriangulos(g, x => x < 2); assert.equal(o.attributes.position.count, 3); assert.equal(o.attributes.position.getX(1), 9);
});

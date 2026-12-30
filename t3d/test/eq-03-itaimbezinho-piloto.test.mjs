import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { Group } from 'three';
import { criarDEM } from '../src/mundo/terreno/dem.js';
import { criarBordasItaimbezinho } from '../src/mundo/terreno/bordas-itaimbezinho.js';
import { criarParedoesBasalto, criaGeologia, geraTrecho } from '../src/mundo/terreno/paredao-basalto.js';
import { ITAIM } from '../src/visual-config.js';
/* Piloto do Itaimbezinho (vértice ao km 0,8): medidas pedidas pelo dono. */
const U = 2.94, REF = 1030, le = n => { const f = e => new URL('../../data/terrain/' + n + '.' + e, import.meta.url), b = fs.readFileSync(f('bin')); return { meta: JSON.parse(fs.readFileSync(f('json'))), g: new Int16Array(b.buffer, b.byteOffset, b.length / 2) }; };
const dem = criarDEM({}), base = le('fortaleza-itaimbezinho'); dem.S.meta = base.meta; dem.S.g = base.g; dem.S.regioes = [le('itaimbezinho-30m')]; dem.S.pronto = true;
const M = { dem, H: {}, cen: { grupo: new Group(), chao: () => 0, relevo: () => 0, extraChao: { limite: null }, colisores: [], campo: { chao: 0, terraPoli: [], NORTE_POLI: [], emPoli: () => false } }, estrada: { S: { altRef: REF } } };
M.paredoesBasalto = criarParedoesBasalto(M); const B = criarBordasItaimbezinho(M); B.prepara();
const { EIXO, LABIO, eixoPerto, fundoM } = await import('../src/mundo/terreno/itaim-piloto.js').catch(() => ({}));
const alt = (x, z) => B.analitica(x, z) / U + REF, mediana = V => V.slice().sort((a, b) => a - b)[V.length >> 1];
test('Andorinhas: 300 m (±10) do campo ao fundo, com cerca de 200 m de queda livre', () => {
  const campo = mediana(B.S.linhas.flat().filter(p => { const d = Math.hypot(p.x - LABIO[0], p.z - LABIO[1]) / U; return d > 40 && d < 160; }).map(p => p.topo / U + REF)), p = EIXO.find(e => e.s === 340);
  assert.ok(Math.abs(campo - alt(p.x, p.z) - 300) <= 10, 'profundidade ' + (campo - alt(p.x, p.z)));
  const q = B.S.quedas.lista[0], P = q.mesh.geometry.attributes.position, h = (P.getY(0) - P.getY(P.count - 1)) / U; assert.equal(q.nome, 'Cachoeira das Andorinhas'); assert.ok(h > 185 && h < 230, 'queda ' + h);
  const a = B.S.arroio.L; assert.ok(Math.abs(a.at(-1).y - P.getY(0)) < 2 * U, 'arroio e queda se encontram'); assert.ok(a.every((p, i) => !i || p.y < a[i - 1].y));
});
test('o vértice já nasce como fenda profunda e o fundo sempre desce até a cota do cânion atual', () => {
  const F = EIXO.filter(p => p.s >= 60 && p.s <= 300).map(p => alt(p.x, p.z)); assert.ok(F[0] < 700, 'fundo no vértice ' + F[0]); F.forEach((h, i) => assert.ok(!i || h <= F[i - 1] + .8, i + ': ' + F[i - 1] + ' → ' + h));
  const R = B.S.rio.L; let ant = 1e9; for(const p of R){ assert.ok(p.y < ant); ant = p.y; assert.ok(B.analitica(p.x, p.z) < p.y); }
  assert.ok(Math.hypot(R[0].x - LABIO[0], R[0].z - LABIO[1]) < 70 * U, 'o rio nasce no pé da queda'); for(let s = 20; s < 3760; s += 20) assert.ok(fundoM(s) < fundoM(s - 20));
});
test('paredes do piloto: 80° a 90° em média e borda seca', () => {
  let n = 0, soma = 0, bons = 0; const G = M.paredoesBasalto.G;
  for(const L of M.paredoesBasalto.S.linhas) for(let s = 0; s < L.comp - 30; s += 30){ const m = L.amostra(s + 15); if(m.vert < 1 || m.cone > 0) continue; const g = geraTrecho(G, L, s, s + 25, 5, 6, true), P = g.attributes.position; let c = 0;
    const W = []; for(let i = 0; i < P.count; i++) W.push([P.getY(i), (P.getX(i) - m.x) * m.nx + (P.getZ(i) - m.z) * m.nz]);
    const H = m.topo - m.base, faixa = (a, b) => { const V = W.filter(w => w[0] < m.topo - a * H && w[0] > m.topo - b * H); return V.reduce((t, w) => t + w[1], 0) / V.length; }, ang = Math.atan2(H * .8, Math.abs(faixa(.85, .95) - faixa(.02, .12))) * 180 / Math.PI; n++; soma += ang; if(ang >= 80) bons++; }
  assert.ok(n > 40, n); assert.ok(soma / n >= 80 && soma / n <= 90, 'média ' + soma / n); assert.ok(bons / n > .9, 'trechos acima de 80°: ' + bons / n);
  for(const L of B.S.linhas) for(const p of L) if(p.vert === 1 && !p.cone){ assert.ok(B.analitica(p.x + p.nx * 5 * U, p.z + p.nz * 5 * U) < p.topo - 200 * U || B.S.indice.proximo(p.x + p.nx * 5 * U, p.z + p.nz * 5 * U).lado < 5 * U); }
});
test('mirantes, trilha e chegada: tudo no campo, apoiado e pisável; nada flutua', () => {
  const T = B.S.trilha, d = B.destino(), m = T.mirantes[0]; assert.equal(m.nome, 'Mirante do Vértice'); assert.ok(Math.hypot(d.x - m.x, d.z - m.z) < 3 * U);
  for(let k = 0; k < 40; k++) B.tick(.4, { x: d.x, z: d.z, y: 0 });
  assert.ok(Math.abs(M.cen.chao(d.x, d.z) - m.y) < .01); const ang = Math.atan2(LABIO[0] - d.x, LABIO[1] - d.z); assert.ok(Math.abs(ang - d.yaw) < .1, 'olha para a queda');
  /* a queda aparece: a linha de visão até 10 m abaixo do lábio não cruza o terreno */
  const q = B.S.quedas.lista[0], ax = q.x + q.nx * 6 * U, az = q.z + q.nz * 6 * U, ay = q.topo - 10 * U, oy = m.y + 1.7 * U; for(let t = .06; t < .97; t += .01) assert.ok(M.cen.relevo(m.x + (ax - m.x) * t, m.z + (az - m.z) * t) < oy + (ay - oy) * t, 'terreno na frente da queda em ' + t.toFixed(2));
  for(const P of T.linhas) for(let i = 1; i < P.length; i++){ const n = Math.ceil(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / U); let ant = null; for(let k = 0; k <= n; k++){ const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / n, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / n, e = B.S.indice.proximo(x, z), h = M.cen.chao(x, z); assert.ok(!e || e.lado < 0, 'trilha no vazio'); if(ant !== null) assert.ok(Math.abs(h - ant) < .9 * U, 'degrau ' + (h - ant) / U); ant = h; } }
  let arv = 0; for(const a of B.S.vivos.values()) for(const p of a.userData.arvores){ const e = B.S.indice.proximo(p.x, p.z); if(!(e?.vert > 0)) continue; arv++; assert.ok(e.lado < 0 || e.lado >= 15 * U, 'árvore na parede'); assert.ok(Math.abs(a.userData.dados.piso(p.x, p.z) - p.y) < .01); if(e.lado > 0) assert.ok(p.y < e.topo - 150 * U); } assert.ok(arv > 50, arv);
});
test('líquen tem um parâmetro só, entre 35 e 50%, e o Fortaleza não muda', () => {
  assert.ok(ITAIM.liquen >= .35 && ITAIM.liquen <= .5);
  const L = { comp: 1200, s0: 50000, op: { talusGeo: true, extensaoM: 30 }, amostra: s => ({ x: Math.min(1200, s) * U, z: 0, nx: 0, nz: 1, topo: 1000 * U, base: 400 * U, k: 0 }) }, g = geraTrecho(criaGeologia(7), L, 120, 360, 6, 7, true), h = createHash('sha1'); for(const n of ['position', 'cfRocha', 'cfVeg']) h.update(Buffer.from(g.attributes[n].array.buffer));
  assert.equal(h.digest('hex'), '45dc9ee3093e904c6ed7a29f11442a0ba42058bb'); assert.ok(!g.attributes.cfLiq);
});

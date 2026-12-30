import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Group } from 'three';
import { criarDEM } from '../src/mundo/terreno/dem.js';
import { criarBordasItaimbezinho } from '../src/mundo/terreno/bordas-itaimbezinho.js';
import { criarParedoesBasalto, geraTrecho } from '../src/mundo/terreno/paredao-basalto.js';
import { PAREDOES } from '../src/visual-config.js';
/* Quem anda no fundo para antes do paredão desenhado; a água das quedas fica na frente da rocha. */
const U = 2.94, REF = 1030, le = n => { const f = e => new URL('../../data/terrain/' + n + '.' + e, import.meta.url), b = fs.readFileSync(f('bin')); return { meta: JSON.parse(fs.readFileSync(f('json'))), g: new Int16Array(b.buffer, b.byteOffset, b.length / 2) }; };
const dem = criarDEM({}), base = le('fortaleza-itaimbezinho'); dem.S.meta = base.meta; dem.S.g = base.g; dem.S.regioes = [le('itaimbezinho-30m')]; dem.S.pronto = true;
let J = null;
const M = { dem, H: {}, jogador: () => J, cen: { grupo: new Group(), chao: () => 0, relevo: () => 0, extraChao: { limite: null }, colisores: [], campo: { chao: 0, terraPoli: [], NORTE_POLI: [], emPoli: () => false } }, estrada: { S: { altRef: REF } } };
M.paredoesBasalto = criarParedoesBasalto(M); const B = criarBordasItaimbezinho(M); B.prepara();
const W = M.paredoesBasalto, passos = PAREDOES.passo.media, malhas = new Map();
/* triângulos da rocha de perto, trecho a trecho (os mesmos nós do jogo) */
function malha(L, s){ const a = Math.floor(s / PAREDOES.noM) * PAREDOES.noM, k = L.id + ':' + a; if(!malhas.has(k)) malhas.set(k, geraTrecho(W.G, L, a, Math.min(L.comp, a + PAREDOES.noM), ...passos[0], true, PAREDOES)); return malhas.get(k); }
/* maior distância (u) em que o raio horizontal o + d*t bate na rocha, até max; 0 = livre. saindo = só conta face vista de dentro da rocha (a parede oposta de uma fenda estreita não é "rocha à frente") */
function bate(geos, o, d, max, saindo = true){ let m = 0; for(const g of geos){ if(!g) continue; const p = g.attributes.position.array, N = g.attributes.normal.array, ix = g.index.array;
  for(let i = 0; i < ix.length; i += 3){ const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; const y0 = Math.min(p[a + 1], p[b + 1], p[c + 1]), y1 = Math.max(p[a + 1], p[b + 1], p[c + 1]); if(o.y < y0 || o.y > y1 || saindo && N[a] * d.x + N[a + 2] * d.z < 0) continue;
    const e1 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], e2 = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], h = [-d.z * e2[1], d.z * e2[0] - d.x * e2[2], d.x * e2[1]], de = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if(Math.abs(de) < 1e-9) continue;
    const s = [o.x - p[a], o.y - p[a + 1], o.z - p[a + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / de; if(u < 0 || u > 1) continue; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d.x * q[0] + d.z * q[2]) / de; if(v < 0 || u + v > 1) continue;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / de; if(t > 0 && t < max) m = Math.max(m, t); } } return m; }
test('no fundo, a pé, não se chega a nenhum ponto com rocha à frente (piloto e resto do cânion)', () => {
  let n = 0, dentro = 0, pior = 0, longe = 0; for(const L of W.S.linhas) for(let s = 40; s < L.comp - 40; s += L.op.refina ? 23 : 310){ const a = L.amostra(s); if(a.topo - a.base < 60 * U) continue;
    /* anda do meio do vão contra a parede, em passos de 20 cm */
    let x = a.x + a.nx * 22 * U, z = a.z + a.nz * 22 * U; const q0 = B.S.indice.proximo(x, z); if(Math.abs(q0.lado / U - 22) > 1.5) continue;
    for(let k = 0; k < 110; k++){ const nx = x - a.nx * .2 * U, nz = z - a.nz * .2 * U, h = M.cen.relevo(x, z); if((M.cen.relevo(nx, nz) - h) / (.2 * U) > 1.2) break; J = { x, y: h, z }; [x, z] = M.cen.extraChao.limite(nx, nz); }
    const t = bate([-60, 0, 60].map(e => malha(L, Math.max(0, Math.min(L.comp - 1, s + e)))), { x, y: M.cen.relevo(x, z) + 1.2 * U, z }, { x: a.nx, z: a.nz }, 14 * U) / U; n++; if(t){ dentro++; pior = Math.max(pior, t); }
    longe = Math.max(longe, B.S.indice.proximo(x, z).lado / U); }
  J = null; assert.ok(n > 80, n); assert.equal(dentro, 0, dentro + ' de ' + n + ' dentro da rocha, até ' + pior.toFixed(1) + ' m');
});
test('a parede sólida não mexe em quem está no campo, no rio, no poço, na trilha ou nos mirantes', () => {
  const quieto = (x, z, nome) => { J = { x, y: M.cen.relevo(x, z), z }; const q = M.cen.extraChao.limite(x, z); J = null; assert.ok(Math.hypot(q[0] - x, q[1] - z) < .01, nome + ' empurrado ' + (Math.hypot(q[0] - x, q[1] - z) / U).toFixed(2) + ' m'); };
  for(const P of B.S.trilha.linhas) for(const p of P) quieto(...p, 'trilha'); for(const m of B.S.trilha.mirantes) quieto(m.x, m.z, 'mirante ' + m.nome);
  for(const p of B.S.rio.L) quieto(p.x, p.z, 'rio'); const c = B.S.poco.centro; quieto(c[0], c[1], 'poço');
  for(const L of B.S.linhas) for(let i = 0; i < L.length; i += 7) quieto(L[i].x - L[i].nx * 1.5 * U, L[i].z - L[i].nz * 1.5 * U, 'campo');
});
test('quem cai do lábio desce por fora da rocha, sem salto para o fundo', () => {
  const L = W.S.linhas.find(l => l.op.refina); let n = 0; for(let s = 60; s < L.comp - 60; s += 90){ const a = L.amostra(s); if(a.topo - a.base < 60 * U) continue; let x = a.x + a.nx * .4 * U, z = a.z + a.nz * .4 * U, y = a.topo - 4 * U, maior = 0;
  for(let k = 0; k < 2500; k++){ J = { x, y, z }; const q = M.cen.extraChao.limite(x, z); maior = Math.max(maior, Math.hypot(q[0] - x, q[1] - z) / U); [x, z] = q; const h = M.cen.relevo(x, z); if(y <= h + 7 * U) break; y -= .4 * U; }
    for(let k = 0; k < 20; k++){ J = { x, y: M.cen.relevo(x, z), z }; [x, z] = M.cen.extraChao.limite(x, z); } y = M.cen.relevo(x, z); J = null; n++; assert.ok(maior < .6, maior); assert.equal(bate([s, s - 60, s + 60].map(e => malha(L, e)), { x, y: y + 1.4 * U, z }, { x: a.nx, z: a.nz }, 14 * U), 0, 'dentro em ' + s); } assert.ok(n > 10);
});
test('lâmina das quedas: nenhuma linha coberta pela rocha, em toda a largura, do lábio ao poço', () => {
  const Q = B.S.quedas.lista; assert.ok(Q.length > 1); let total = 0; const ruins = [];
  for(const q of Q){ const p = q.mesh.geometry.attributes.position, y0 = p.getY(0); let nl = 1; while(Math.abs(p.getY(nl) - y0) < 1e-6) nl++; const linhas = p.count / nl; let cob = 0, pior = 0, onde = 0;
    const L = W.S.linhas.filter(l => l.pts.some(e => Math.hypot(e.x - q.x, e.z - q.z) < 40 * U)), g = []; for(const l of L){ let s = 0, m = 1e18, sm = 0; for(let i = 0; i < l.pts.length; i++){ if(i) s += Math.hypot(l.pts[i].x - l.pts[i - 1].x, l.pts[i].z - l.pts[i - 1].z) / U; const d = Math.hypot(l.pts[i].x - q.x, l.pts[i].z - q.z); if(d < m){ m = d; sm = s; } } for(const e of new Set([-40, 0, 40].map(e => malha(l, Math.max(0, Math.min(l.comp - 1, sm + e)))))) g.push(e); }
    for(let j = 0; j < linhas; j++) for(let k = 0; k < nl; k++) for(const f of k < nl - 1 ? [0, .5] : [0]){ const a = j * nl + k, x = p.getX(a) * (1 - f) + p.getX(a + (f ? 1 : 0)) * f, z = p.getZ(a) * (1 - f) + p.getZ(a + (f ? 1 : 0)) * f, t = bate(g, { x, y: p.getY(a) - (j ? 0 : .3 * U), z }, { x: q.nx, z: q.nz }, 14 * U) / U; if(t){ cob++; if(t > pior){ pior = t; onde = (p.getY(a) - p.getY(p.count - 1)) / U; } } }
    total += cob; if(cob) ruins.push((q.nome || q.s.toFixed(0)) + ': ' + cob + ' pontos, até ' + pior.toFixed(1) + ' m a ' + onde.toFixed(0) + ' m do poço'); }
  assert.equal(total, 0, ruins.join(' | '));
});

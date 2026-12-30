import test from "node:test";
import assert from "node:assert/strict";
import { M, C, U, A, B, LL, montaCelulas } from "./helpers/mundo-canions.mjs";
/* Gerador de paredões: regra do relevo da serra. Tudo é medido na malha e na colisão de verdade, em todos os cânions, contra o DEM. */
const dem = (x, z) => M.dem.altReal(x, z), T = B.tamanho, cel = B.S.celulas;

test("moldura: o lado de fora das células fica no DEM (no máximo 2 m acima), na malha e na colisão", (t) => {
  let vert = 0, lados = 0; const paredes = new Set(), acima = [];
  const n = montaCelulas((c, g, a) => { const p = g.attributes.position.array;
    for(let q = 0; q < p.length; q += 3) for(const [lado, fora, dx, dz] of [["leste", p[q] > (c.ix + 1) * T - .5, 1, 0], ["oeste", p[q] < c.ix * T + .5, -1, 0], ["sul", p[q + 2] > (c.iz + 1) * T - .5, 0, 1], ["norte", p[q + 2] < c.iz * T + .5, 0, -1]]){
      const x = p[q], z = p[q + 2]; if(!fora || cel.has((c.ix + dx) + "," + (c.iz + dz)) || C.janela(x + dx, z + dz) || C.janela(x, z) || C.emPoli(C.terraPoli, x, z) || C.emPoli(C.NORTE_POLI, x, z)) continue;
      if(B.S.indice.proximo(x, z)) continue;                                                          // canto a menos de 750 m da borda: é do perfil da escarpa
      vert++; const h = A.alt(p[q + 1]), d = dem(x, z); if(h > d + 2){ acima.push(h - d); if(h > d + 30) paredes.add(c.k + lado); }
      const v = a.userData.dados?.piso(x - dx * .2, z - dz * .2); if(v !== undefined && A.alt(v) > dem(x - dx * .2, z - dz * .2) + 6) acima.push(A.alt(v) - d); } });
  t.diagnostic(`${n} células, ${vert} vértices de divisa sem vizinha, paredes de mais de 30 m: ${paredes.size}`);
  assert.ok(n > 150 && vert > 500, n + " " + vert); assert.equal(paredes.size, 0); assert.equal(acima.length, 0, "pior " + Math.max(...acima));
});

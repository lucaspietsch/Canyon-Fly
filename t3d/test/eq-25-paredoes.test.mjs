import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { M, C, U, A, B, LL, montaCelulas, protegidos } from "./helpers/mundo-canions.mjs";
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

/* ---------- etapa 2: a parede segue o DEM ---------- */
const { eixoPerto } = await import("../src/mundo/terreno/itaim-piloto.js");
const piloto = (x, z) => { const e = eixoPerto(x, z); return e.d < 700 && e.s < 1650; };          // piloto aprovado (km 1,3) e os 300 m de passagem
/* um ponto a cada 12 m de borda com parede desenhada (queda de mais de 8 m) */
const PONTOS = B.S.linhas.flatMap(L => { let u = 99; return L.filter((p, i) => { if(i) u += Math.hypot(p.x - L[i - 1].x, p.z - L[i - 1].z) / U; if(u < 12) return false; u = 0; return p.topo - p.base > 8 * U && !piloto(p.x, p.z); }); });
const pct = (n, t) => (100 * n / t).toFixed(1) + "%", em = (p) => LL(p.x, p.z).map(v => v.toFixed(5)).join(", ");

test("topo colado na borda e base colada no terreno: menos de 2 m, e nenhuma base no ar", (t) => {
  const alt = (p, d) => A.alt(B.analitica(p.x + p.nx * d * U, p.z + p.nz * d * U) ?? M.cen.relevo(p.x + p.nx * d * U, p.z + p.nz * d * U)); let topo = 0, base = 0; const ar = [], n = PONTOS.length;
  for(const p of PONTOS){ if(Math.abs(A.alt(p.topo) - alt(p, -1)) < 2) topo++; const f = A.alt(p.base) - alt(p, 5.5); if(Math.abs(f) < 2) base++; if(f > 4) ar.push(em(p)); }
  t.diagnostic(`${n} pontos de parede: topo a menos de 2 m ${pct(topo, n)}, base a menos de 2 m ${pct(base, n)}`);
  assert.ok(n > 1500); assert.ok(topo / n >= .99); assert.ok(base / n >= .99); assert.deepEqual(ar, []);
});
test("parede só onde o DEM tem escarpa: 35° ou mais em 60 m, a menos de 90 m da linha, com o vão do lado baixo", (t) => {
  let ok = 0, lado = 0; const n = PONTOS.length;
  for(const p of PONTOS){ const D = d => dem(p.x + p.nx * d * U, p.z + p.nz * d * U); let m = -9; for(let d = -120; d <= 60; d += 15) m = Math.max(m, (D(d) - D(d + 60)) / 60); if(m >= Math.tan(35 * Math.PI / 180)) ok++;
    if((D(45) + D(90) + D(150) - D(-45) - D(-90) - D(-150)) / 3 <= 10) lado++; }
  t.diagnostic(`com escarpa no DEM: ${pct(ok, n)}; lado certo do vão: ${pct(lado, n)}`); assert.ok(ok / n >= .9); assert.ok(lado / n >= .99);
});
test("depois da borda nada volta à altura do planalto: o chão à frente da parede não passa do DEM", (t) => {
  let n = 0, acima = 0, muito = 0; for(const c of cel.values()) for(let i = 0; i < 9; i++) for(let j = 0; j < 9; j++){ const x = (c.ix + (i + .5) / 9) * T, z = (c.iz + (j + .5) / 9) * T, q = B.S.indice.proximo(x, z); if(!q || q.lado < 8 * U || C.janela(x, z) || piloto(x, z)) continue;
    const e = eixoPerto(x, z); if(e.s < 2300 && e.d < 700) continue; n++; const d = A.alt(B.analitica(x, z)) - dem(x, z); if(d > 2) acima++; if(d > 40) muito++; }
  t.diagnostic(`${n} pontos à frente das bordas: ${pct(n - acima, n)} no máximo 2 m acima do DEM`); assert.ok(n > 9000); assert.ok(acima / n < .02); assert.equal(muito, 0);
});
test("pontos protegidos iguais aos de antes: piloto do Itaimbezinho até o km 1,3 e a área do Fortaleza", async () => {
  const antes = JSON.parse(fs.readFileSync(new URL("./eq-25-protegidos.json", import.meta.url))), agora = await protegidos(); assert.equal(agora.length, antes.length);
  antes.forEach((a, i) => { const b = agora[i]; assert.equal(b[0], a[0]); for(let k = 1; k < a.length; k++) assert.ok(Math.abs(a[k] - b[k]) <= (a[0] === "rio" && k < 3 ? .5 * U : .1), a + " → " + b); });
});

/* ---------- etapa 3: parede e terreno juntos, cor clara só na rocha ---------- */
test("nenhuma parede desenhada sem o terreno montado embaixo, voando pelas bordas", (t) => {
  const W = M.paredoesBasalto, L = B.S.linhas.flat(); let n = 0, soltas = 0, vistas = 0;
  for(let k = 0; k < 14; k++){ const p = L[Math.floor((k + .5) / 14 * L.length)], J = { x: p.x, z: p.z, y: p.topo + 60 * U };
    for(let v = 0; v < 260; v++){ B.tick(.4, J); if(v % 10 === 9 || v % 65 === 64) W.tick(.4, J); if(v % 65 === 64){ vistas++; for(const o of W.S.cache.values()) if(o.mesh?.parent) for(let i = 0, q = Math.ceil((o.sB - o.sA) / 60); i <= q; i++){ const m = o.L.amostra(o.sA + (o.sB - o.sA) * i / q); if(C.janela(m.x, m.z)) continue; n++; const c = Math.floor((m.x + m.nx * 8 * U) / T) + "," + Math.floor((m.z + m.nz * 8 * U) / T); if(!B.S.vivos.has(c) && !B.S.distantes.has(c)) soltas++; } } } }
  t.diagnostic(`${n} pontos de parede desenhada em ${vistas} momentos, ${soltas} sem terreno`); assert.ok(n > 3000); assert.equal(soltas, 0);
});
test("cor clara só na rocha: nenhum triângulo do terreno leva a cor da parede para o campo", (t) => {
  let tri = 0, pontas = 0; montaCelulas((c, g) => { const p = g.attributes.position.array, cor = g.attributes.color.array, I = g.index.array;
    for(let i = 0; i < I.length; i += 3){ const v = [I[i], I[i + 1], I[i + 2]]; tri++; if(!v.some(k => cor[k * 3] >= cor[k * 3 + 1] * .98 && cor[k * 3] > .3)) continue; if(piloto(p[v[0] * 3], p[v[0] * 3 + 2])) continue; if(v.some(k => { const q = B.S.indice.proximo(p[k * 3], p[k * 3 + 2]); return !q || q.lado < -6 * U; })) pontas++; } });
  t.diagnostic(`${tri} triângulos, ${pontas} pontas claras no campo`); assert.ok(tri > 100000); assert.equal(pontas, 0);
});

test("Fortaleza (paredes de mundo/index.js, não alteradas): topo colado e nenhuma base no ar; o que discorda do DEM fica só registrado", (t) => {
  let n = 0, topo = 0, escarpa = 0; const ar = [];
  for(const L of M.fortaleza){ let u = 99; L.forEach((p, i) => { if(i) u += Math.hypot(p.x - L[i - 1].x, p.z - L[i - 1].z) / U; if(u < 12 || p.topo - p.base < 8 * U) return; u = 0; n++;
    const at = d => [p.x + p.nx * d * U, p.z + p.nz * d * U], h = d => A.alt(M.cen.relevo(...at(d))), D = d => dem(...at(d)); if(Math.abs(A.alt(p.topo) - h(-1)) < 2) topo++; if(A.alt(p.base) > Math.max(h(16), h(30)) + 2) ar.push(em(p));
    let m = -9; for(let d = -120; d <= 60; d += 15) m = Math.max(m, (D(d) - D(d + 60)) / 60); if(m >= Math.tan(35 * Math.PI / 180)) escarpa++; }); }
  t.diagnostic(`${n} pontos: topo a menos de 2 m ${pct(topo, n)}; base no ar ${ar.length}; com escarpa no DEM ${pct(escarpa, n)}`); assert.ok(topo / n > .99); assert.ok(ar.length / n < .01, ar.length + " " + ar.slice(0, 5).join(" | "));
});

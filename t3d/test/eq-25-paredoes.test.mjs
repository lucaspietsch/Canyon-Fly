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
  t.diagnostic(`com escarpa no DEM: ${pct(ok, n)}; lado certo do vão: ${pct(lado, n)}`); assert.ok(ok / n >= .97); assert.ok(lado / n >= .99);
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

/* ---------- etapa 4: nunca abertura sem parede ---------- */
test("o corte por distância não esconde parede, forro nem terreno distante das bordas", async (t) => {
  const { criarCorteDistancia } = await import("../src/mundo/corte-distancia.js"), { PerspectiveCamera } = await import("three"), W = M.paredoesBasalto, p = B.S.linhas.flat()[1500], J = { x: p.x, z: p.z, y: p.topo + 60 * U };
  for(let v = 0; v < 300; v++){ B.tick(.4, J); W.tick(.4, J); } const cam = M.cam; M.cam = new PerspectiveCamera(); M.cam.position.set(p.x + 9000 * U, p.topo, p.z); M.cam.updateMatrixWorld(); const corte = criarCorteDistancia(M);
  for(let i = 0; i < 400; i++) corte.tick(3); const L = W.grupo.children.concat(B.g.children.filter(o => /^(borda-distante|paredao-basalto-forro)/.test(o.name))), some = L.filter(o => !o.visible); corte.desliga(); M.cam = cam;
  t.diagnostic(`${L.length} malhas, ${some.length} escondidas`); assert.ok(L.length > 20); assert.equal(some.length, 0);
});
test("o terreno só fica aberto onde há parede desenhada: em voo, parado e na troca de nível", (t) => {
  const W = M.paredoesBasalto, L = B.S.linhas.flat(), K = (x, z) => Math.floor(x / (20 * U)) + "," + Math.floor(z / (20 * U)); let abertos = 0, ruins = 0; const onde = new Set();
  const confere = () => { const rocha = new Set(), marca = (x, z) => { for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) rocha.add(K(x + i * 20 * U, z + j * 20 * U)); };
    const ve = n => { if(n.mesh?.parent) for(let s = n.sA; ; s = Math.min(n.sB, s + 12)){ const p = n.L.amostra(s); marca(p.x, p.z); if(s >= n.sB) break; } (n.filhos || []).forEach(ve); }; W.S.nos.forEach(ve);
    const forro = new Set(), chave = (P, v) => v.map(k => P[k * 3].toFixed(1) + "," + P[k * 3 + 2].toFixed(1)).sort().join("|"), F = B.g.getObjectByName("paredao-basalto-forro"); if(F){ const P = F.geometry.attributes.position.array; for(let i = 0; i < P.length / 3; i += 3) forro.add(chave(P, [i, i + 1, i + 2])); }
    for(const a of new Set([...B.S.distantes].filter(([k]) => !B.S.vivos.has(k)).map(v => v[1]).concat([...B.S.vivos.values()]))){ const d = a.userData.dados, P = d.pos, I = a.children[0].geometry.index.array, tem = new Set(); for(let i = 0; i < I.length; i += 3) tem.add(I[i] + "," + I[i + 1] + "," + I[i + 2]);
      for(let i = 0; i < d.tris.length; i += 3){ const v = [d.tris[i], d.tris[i + 1], d.tris[i + 2]]; if(tem.has(v.join())) continue; const x = (P[v[0] * 3] + P[v[1] * 3] + P[v[2] * 3]) / 3, z = (P[v[0] * 3 + 2] + P[v[1] * 3 + 2] + P[v[2] * 3 + 2]) / 3; abertos++; if(!rocha.has(K(x, z)) && !forro.has(chave(P, v))){ ruins++; onde.add(LL(x, z).map(n => n.toFixed(3)).join()); } } } };
  for(let k = 0; k < 10; k++){ const p = L[Math.floor((k + .5) / 10 * L.length)], J = { x: p.x, z: p.z, y: p.topo + 60 * U }; for(let v = 1; v <= 240; v++){ if(v < 60) J.x += 4 * U; if(v % 8 === 0) W.tick(.4, J); B.tick(.05, J); if(v === 40 || v === 120 || v === 240) confere(); } }
  t.diagnostic(`${abertos} triângulos abertos conferidos, ${ruins} sem parede nem forro, em ${onde.size} lugares: ${[...onde].slice(0, 6).join(" | ")}`); assert.ok(abertos > 3000); assert.equal(ruins, 0);
});

/* ---------- etapa 5: topo na quebra superior do planalto, medido no DEM (nunca no perfil do gerador) ---------- */
const q = (a, f) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)];
test("topo colado na borda do planalto do DEM; rocha em cima e tálus embaixo, com proporção variável", (t) => {
  const falta = [], altura = [], rocha = [], graus = []; let acima = 0, n = 0;
  for(const p of PONTOS){ if(p.topo - p.base < 20 * U) continue; n++; const D = d => dem(p.x + p.nx * d * U, p.z + p.nz * d * U), topo = A.alt(p.topo); let alto = -1e9, fundo = 1e9; for(let d = 0; d <= 150; d += 10) alto = Math.max(alto, D(-d)); for(let d = 0; d <= 300; d += 15) fundo = Math.min(fundo, D(d));
    falta.push(alto - topo); altura.push((p.topo - p.base) / U); if(topo > alto + 2) acima++; if(alto - fundo < 180) continue;
    const h = d => A.alt(B.analitica(p.x + p.nx * d * U, p.z + p.nz * d * U) ?? NaN); rocha.push((p.topo - p.base) / U / (topo - fundo)); const g = Math.atan((h(8) - h(48)) / 40) * 180 / Math.PI; if(Number.isFinite(g)) graus.push(g); }
  t.diagnostic(`${n} pontos: planalto do DEM menos topo ${q(falta, .5).toFixed(1)} m (mediana), ${q(falta, .9).toFixed(1)} (p90); acima do planalto ${acima}; parede ${q(altura, .5).toFixed(0)} m; rocha ${q(rocha, .1).toFixed(2)}/${q(rocha, .5).toFixed(2)}/${q(rocha, .9).toFixed(2)} do desnível; tálus ${q(graus, .1).toFixed(0)}/${q(graus, .5).toFixed(0)}/${q(graus, .9).toFixed(0)} graus`);
  assert.ok(n > 1200); assert.ok(q(falta, .5) <= 10); assert.ok(acima / n < .02, acima + ""); assert.ok(q(altura, .5) > 140); assert.ok(q(rocha, .5) > .55 && q(rocha, .5) < .72); assert.ok(q(rocha, .9) - q(rocha, .1) > .12); assert.ok(q(graus, .5) >= 28 && q(graus, .5) <= 45);
});
test("topo sem ondas curtas: a cota muda pouco em 100 m de borda", (t) => {
  const o = []; for(const L of B.S.linhas){ let u = 0; const s = L.map((p, i) => i ? u += Math.hypot(p.x - L[i - 1].x, p.z - L[i - 1].z) / U : 0); L.forEach((p, i) => { if(p.topo - p.base < 40 * U || piloto(p.x, p.z)) return; let a = i, b = i; while(a > 0 && s[i] - s[a] < 50) a--; while(b < L.length - 1 && s[b] - s[i] < 50) b++; o.push(Math.abs(p.topo - (L[a].topo + L[b].topo) / 2) / U); }); }
  t.diagnostic(`${q(o, .5).toFixed(1)} m (mediana), ${q(o, .9).toFixed(1)} (p90)`); assert.ok(q(o, .5) < 3); assert.ok(q(o, .9) < 8);
});
test("Itaimbezinho do km 1,3 ao 2,3 (passagem do piloto para o DEM): topo e base no lugar", (t) => {
  let n = 0, topo = 0, base = 0; const ar = []; for(const p of B.S.linhas.flat()){ const e = eixoPerto(p.x, p.z); if(!(e.d < 700 && e.s >= 1300 && e.s < 2300) || p.topo - p.base < 8 * U) continue; n++; const h = d => A.alt(B.analitica(p.x + p.nx * d * U, p.z + p.nz * d * U));
    if(Math.abs(A.alt(p.topo) - h(-1)) < 2) topo++; const f = A.alt(p.base) - h(5.5), tal = p.velho > 0 ? 15 * p.velho + 2 : 2; if(f < 2 && f > -tal) base++; if(f > 4) ar.push(em(p)); }   // até o km 1,6 o tálus aprovado do piloto cobre o pé
  t.diagnostic(`${n} pontos: topo ${pct(topo, n)}, base ${pct(base, n)}`); assert.ok(n > 100); assert.ok(topo / n >= .99); assert.ok(base / n >= .97); assert.deepEqual(ar, []);
});
test("as quatro quedas de borda continuam, cada uma num paredão de 100 m ou mais", (t) => {
  const Q = B.S.quedas.lista; t.diagnostic(Q.map(l => (l.nome || "sem nome") + " " + em(l) + " " + ((l.topo - l.base) / U).toFixed(0) + " m").join(" | ")); assert.equal(Q.length, 4); assert.equal(Q[0].nome, "Cachoeira das Andorinhas"); for(const l of Q) assert.ok(l.topo - l.base >= 100 * U);
});

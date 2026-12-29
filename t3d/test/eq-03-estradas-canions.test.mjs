import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Group } from "three";
import { preparaDOM } from "./helpers/raia.mjs";

/* ============================================================================================================
   TODAS AS ESTRADAS × CÂNIONS. Monta o mundo de verdade fora do navegador (KMLs, DEM, estrada, cidades, bordas) e mede cada via a cada 5 m:
   • nenhum ponto dentro de cânion (Fortaleza: fora dos dois polígonos de terra firme; Itaimbezinho e demais bordas do KML: do lado do vão);
   • a pista desenhada encosta no terreno;
   • distância da estrada à borda no trecho do vértice (impressa). Vias íngremes são só listadas.
   ============================================================================================================ */

/* mini leitor de XML: só o que o leitor de KML do jogo usa (nome da marca, filhos, atributo) */
class No {
  constructor(nome, attrs = {}, pai = null){ this.nome = nome; this.attrs = attrs; this.parentElement = pai; this.filhos = []; this.texto = ""; }
  get textContent(){ return this.texto + this.filhos.map(f => f.textContent).join(""); }
  todos(){ return this.filhos.flatMap(f => [f, ...f.todos()]); }
  querySelectorAll(sel){
    const casa = (n, p) => { const m = p.match(/^([\w:]+)(?:\[(\w+)="([^"]*)"\])?$/); return n.nome === m[1] && (!m[2] || n.attrs[m[2]] === m[3]); };
    if(sel.startsWith(":scope > ")) return this.filhos.filter(f => casa(f, sel.slice(9)));
    const P = sel.trim().split(/\s+/); return this.todos().filter(n => { if(!casa(n, P[P.length - 1])) return false; let i = P.length - 2, q = n.parentElement; while(i >= 0 && q){ if(casa(q, P[i])) i--; q = q.parentElement; } return i < 0; });
  }
  querySelector(sel){ return this.querySelectorAll(sel)[0] || null; }
}
class LeitorXML { parseFromString(t){
  const raiz = new No("#doc"); let atual = raiz; const ent = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  for(const m of t.matchAll(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/)?([\w:.-]+)([^>]*?)(\/)?>|([^<]+)/g)){
    if(m[1] !== undefined) atual.texto += m[1]; else if(m[6]) atual.texto += ent(m[6]);
    else if(m[3]){ if(m[2]) atual = atual.parentElement || raiz; else { const a = {}; for(const q of m[4].matchAll(/([\w:]+)="([^"]*)"/g)) a[q[1]] = q[2]; const n = new No(m[3], a, atual); atual.filhos.push(n); if(!m[5]) atual = n; } } }
  return raiz;
} }
const calado = { log: console.log, info: console.info, warn: console.warn }; console.log = console.info = console.warn = () => {};
preparaDOM(); globalThis.DOMParser = LeitorXML; globalThis.window ??= globalThis; globalThis.location = { protocol: "http:" };
const dados = (n) => fs.readFileSync(new URL("../../data/" + n, import.meta.url));
globalThis.fetch = async (u) => { const b = dados(String(u).replace(/^.*data\//, "")); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const S = "../src/mundo/", [{ criarCenario }, { criarKML }, { criarEstrada }, { criarCenaEstrada }, { criarZonas }, { criarCidade }, { criarDEM }, { criarBordasItaimbezinho }, { criarCampos }, { criarEntornoRaia }, { criarRota, PATIO }, { indicePiso }, { KML_CIDADE }, { KML_PRAIA_GRANDE }, { KML_JACINTO_MACHADO }, { KML_JAQUIRANA }] = await Promise.all(
  ["../cenario.js", "resgate/kml.js", "resgate/estrada.js", "resgate/estradaCena.js", "zonas.js", "cidade/cidade.js", "terreno/dem.js", "terreno/bordas-itaimbezinho.js", "terreno/campos.js", "lugares/entorno-raia.js", "rota.js", "superficie.js", "dados/kml-cidade.js", "dados/kml-praia-grande.js", "dados/kml-jacinto-machado.js", "dados/kml-jaquirana.js"].map(f => import(S + f)));

/* ---------- o mundo, na mesma ordem de mundo/index.js ---------- */
const M = { partes: [], H: { desempenho: { leve: true } }, ctx: { mostraAviso(){} }, registra: p => p, jogador: () => null, ciclo: { hora: () => 12 } };
M.cen = criarCenario({ ag: new Group(), cena: { fog: null, background: null }, M, luzes: null });
M.kml = criarKML(M); M.estrada = criarEstrada(M); M.cenaEstrada = criarCenaEstrada(M); M.zonas = criarZonas(M); M.cidade = criarCidade(M); M.zonas.liga(); M.kml.aoCarregar(() => M.zonas.carregaKML());
M.dem = criarDEM(M); M.dem.aoCarregar(() => { M.cidade.refaz(); M.estrada.aplicaDEM(); M.cidade.refaz(); });
M.kml.carrega([dados("kml/parque.kml").toString(), dados("kml/parque-detalhes.kml").toString(), KML_CIDADE, KML_PRAIA_GRANDE, KML_JACINTO_MACHADO, KML_JAQUIRANA]);
M.bordasItaimbezinho = criarBordasItaimbezinho(M); M.campos = criarCampos(M); await M.dem.carrega(); M.bordasItaimbezinho.prepara();
M.vegetacao = { base: { excluir: [] }, solicitaRegeneracao(){} }; M.entornoRaia = criarEntornoRaia(M);
for(const u of M.zonas.urbano) M.cidade.tick(9, { x: u.centro[0], z: u.centro[1] });                    // chega perto de cada cidade e vila: as ruas são montadas
Object.assign(console, calado);

const EST = M.estrada, C = M.cen.campo, UM = 2.92723, PASSO = 5 * UM, U = 2.94;                          // UM = unidades por metro na horizontal
const vias = [["Estrada do parque a Cambará (KML)", EST.pts], ["Entorno da Raia", M.entornoRaia.estrada], ...M.zonas.urbano.flatMap(u => (u.ruas || []).map((r, i) => [u.nome + " · rua " + (i + 1), r]))];
function* aCada(L, passo){ for(let i = 1; i < L.length; i++){ const [ax, az] = L[i - 1], [bx, bz] = L[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / passo)); for(let j = 0; j < n; j++) yield [ax + (bx - ax) * j / n, az + (bz - az) * j / n]; } yield L[L.length - 1]; }
const canion = (x, z) => {
  if(C.janela(x, z)) return !C.emPoli(C.terraPoli, x, z) && !C.emPoli(C.NORTE_POLI, x, z);
  const q = M.bordasItaimbezinho.S.indice.proximo(x, z); return !!q && q.lado > 0 && q.topo - q.base > 8 * U && M.cen.relevo(x, z) < q.topo - 8 * U; };
const aoSegmento = (x, z, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t); };

test("todas as estradas, a cada 5 m: nenhum ponto dentro de cânion", (t) => {
  let n = 0; const ruins = [], ingremes = [], T = M.cen.relevo;
  for(const [nome, L] of vias){ let dentro = 0, ing = 0, pior = 0, onde = null;
    for(const [x, z] of aCada(L, PASSO)){ n++; if(canion(x, z)){ dentro++; onde ||= [x, z].map(Math.round); }
      const h = T(x, z), g = Math.max(...[[22, 0], [-22, 0], [0, 22], [0, -22]].map(([a, b]) => Math.abs(T(x + a, z + b) - h) / 22)); if(g > 1) ing++; pior = Math.max(pior, g); }
    if(dentro) ruins.push(`${nome}: ${dentro} pontos, o primeiro em ${onde}`); if(ing) ingremes.push(`${nome}: ${ing} pontos com terreno acima de 45° ao lado (até ${pior.toFixed(1)} de altura por 1 de distância)`); }
  t.diagnostic(`${vias.length} vias, ${n} pontos`); ingremes.forEach(q => t.diagnostic("íngreme (só aviso) · " + q));
  assert.ok(vias.length > 700 && n > 14000, "nem todas as vias foram montadas: " + vias.length); assert.deepEqual(ruins, []);
});
test("controle: a rota antiga, sem o contorno do vértice, é reprovada pela mesma medida", () => { let n = 0; for(const [x, z] of aCada(EST.S.base.pts, PASSO)) if(canion(x, z)) n++; assert.ok(n > 50, "pontos dentro do cânion: " + n); });
test("pista desenhada colada ao terreno, a cada 5 m, no meio e nos dois lados", (t) => {
  /* critério: toda a área do Fortaleza, do estacionamento ao limite oeste. No resto da estrada os pontos com folga são só listados. */
  const piso = indicePiso(EST.malha), fora = []; let n = 0, pior = 0, onde = null, soma = 0, semMalha = 0;
  for(let s = 0; s < EST.len; s += PASSO) for(const lat of [-EST.W * .9, 0, EST.W * .9]){
    const q = EST.amostra(s), x = q.x - q.tz * lat, z = q.z + q.tx * lat, h = piso.altura(x, z), onde1 = `${(s / UM / 1000).toFixed(2)} km (${Math.round(x)}, ${Math.round(z)})`; if(h === null){ semMalha++; fora.push(onde1 + ": dobra da pista, sem face para cima"); continue; }
    const d = Math.abs(h - M.cen.relevo(x, z) - EST.liftEm(EST.proximo(x, z))) / U; if(!C.janela(x, z)){ if(d > .3) fora.push(`${onde1}: ${d.toFixed(2)} m`); continue; }
    n++; soma += d; if(d > pior){ pior = d; onde = onde1; } }
  t.diagnostic(`área do Fortaleza, ${n} pontos: folga média ${(soma / n * 100).toFixed(1)} cm, máxima ${(pior * 100).toFixed(1)} cm em ${onde}`); fora.forEach(f => t.diagnostic("só aviso · " + f));
  assert.ok(n > 4500); assert.ok(pior < .2, "folga de " + pior.toFixed(2) + " m em " + onde); assert.equal(semMalha, 0, "pista dobrada sobre si mesma");
});
test("trecho do vértice: distância da estrada à borda", (t) => {
  const V = EST.S.volta, bordas = [C.NORTE_RIM, C.BORDA_PTS], D = []; assert.ok(V, "o contorno do vértice não entrou na rota");
  for(let s = V.s0; s <= V.s1 + V.ds; s += PASSO){ const q = EST.amostra(s); let m = Infinity; for(const B of bordas) for(let i = 1; i < B.length; i++) m = Math.min(m, aoSegmento(q.x, q.z, B[i - 1], B[i])); D.push(m / UM); }
  const min = Math.min(...D), max = Math.max(...D), med = D.reduce((a, b) => a + b, 0) / D.length;
  t.diagnostic(`${((V.s1 + V.ds - V.s0) / UM / 1000).toFixed(2)} km, ${D.length} pontos: mínima ${min.toFixed(0)} m, média ${med.toFixed(0)} m, máxima ${max.toFixed(0)} m`);
  assert.ok(min > 100, "estrada a " + min.toFixed(0) + " m da borda");                                    // o traçado é o do KML (decisão do dono): aqui só se garante a folga mínima
});
test("moitas e placa fora da pista", () => {
  const moitas = M.cen.grupo.children.filter(o => o.isInstancedMesh && !o.name && o.geometry.type === "SphereGeometry"); assert.ok(moitas.length); let n = 0;
  for(const o of moitas) for(let i = 0; i < o.count; i++){ const m = o.instanceMatrix.array, k = i * 16, r = Math.hypot(m[k], m[k + 1], m[k + 2]); if(r < .01) continue; n++; assert.ok(EST.dist(m[k + 12], m[k + 14]) >= EST.BED + r, "moita na pista em " + m[k + 12] + ", " + m[k + 14]); }
  assert.ok(n > 400); const p = M.cenaEstrada.placa.position; assert.ok(EST.dist(p.x, p.z) > EST.BED + 3, "placa na pista");
});
test("caminho livre: nenhum obstáculo de colisão atravessa a pista na área do Fortaleza", () => {
  const R = 1.2, L = M.cen.colisores; for(let s = 0; s < EST.len; s += 3){ const q = EST.amostra(s); if(!C.janela(q.x, q.z)) break; for(const lat of [-EST.W, 0, EST.W]){ const x = q.x - q.tz * lat, z = q.z + q.tx * lat, k = L.find(c => x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R); assert.ok(!k, `obstáculo no km ${(s / UM / 1000).toFixed(2)}: ` + JSON.stringify(k)); } }
  assert.ok(L.some(c => c.x0 === -1300 && c.x1 === -1284 && c.z0 === -900), "o resto do limite continua fechado");
});
test("planalto do vértice: quem anda não é levado de volta ao parque e para na borda", () => {
  const f = M.cen.extraChao.limite; for(const [x, z] of [[-12000, -4500], [-8000, -4600], [-11500, -2000], [-9000, 400]]) assert.deepEqual(f(x, z), [x, z]);
  const [bx, bz] = C.NORTE_RIM.reduce((a, b) => (b[0] < a[0] ? b : a)); let p = [bx - 60, bz], parou = false;           // anda para leste, da ponta do vértice para dentro do vão
  for(let i = 0; i < 100; i++){ const n = f(p[0] + 2, p[1]); assert.ok(!canion(...n), "entrou no vão em " + n); assert.ok(Math.hypot(n[0] - p[0], n[1] - p[1]) < 3, "salto"); parou = n[0] === p[0]; p = n; } assert.ok(parou);
});
test("rota a pé: da estrada ao mirante pelo estacionamento e pela trilha, sem cortar o vão", (t) => {
  const R = criarRota(M), fim = M.cen.trilhas.TM.at(-1);
  for(const km of [1, 3, 5, 8]){ const q = EST.amostra(km * 1000 * UM), L = R.calcula(q.x, q.z, ...fim); let d = 0, vao = 0; for(let i = 1; i < L.length; i++) d += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) / UM; for(const [x, z] of aCada(L, PASSO)) if(canion(x, z)) vao++;
    t.diagnostic(`do km ${km} ao mirante: ${(d / 1000).toFixed(2)} km`); assert.equal(vao, 0, "a rota do km " + km + " passa pelo vão"); assert.ok(PATIO.every(p => L.some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < 60)), "não passou pelo pátio"); }
  for(const [x, z] of aCada([EST.pts[0], ...PATIO, M.cen.trilhas.TM[0]], 2)) assert.ok(!M.cen.colisores.some(c => x > c.x0 - 1 && x < c.x1 + 1 && z > c.z0 - 1 && z < c.z1 + 1), "obstáculo no caminho do pátio em " + [x, z]);
});
test("saída do pátio: curva suave, sem zigue-zague, pela âncora do bombeiro", (t) => {
  const v = EST.S.saida; assert.ok(v, "a saída não foi arrumada"); let pior = 0, raio = Infinity;
  for(let i = 1; i <= v.n + 1; i++){ const [a, b, c] = [EST.pts[i - 1], EST.pts[i], EST.pts[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), g = Math.acos(Math.min(1, ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / l1 / l2)); pior = Math.max(pior, g * 180 / Math.PI); raio = Math.min(raio, (l1 + l2) / 2 / (g || 1e-9) / UM); }
  t.diagnostic(`trecho de ${(v.s / UM).toFixed(1)} m na contagem, ${(v.fis / UM).toFixed(1)} m de pista; maior quina ${pior.toFixed(1)}°, menor raio ${raio.toFixed(0)} m`); assert.ok(pior < 10, "quina de " + pior.toFixed(0) + "°"); assert.ok(raio > 10);
  for(let i = 1; i < EST.cum.length; i++) assert.ok(EST.cum[i] > EST.cum[i - 1], "distância fora de ordem no ponto " + i);
  for(let s = 0; s < 300; s += 2){ const q = EST.amostra(s), p = EST.proximo(q.x, q.z); assert.ok(Math.abs(Math.hypot(q.tx, q.tz) - 1) < 1e-6); assert.ok(p.d < .01 && Math.abs(p.s - s) < .05, "ida e volta da distância em " + s); }
});
test("nada saiu do lugar: posições que dependem da distância na rota, antes e depois da saída arrumada (0,5 m)", (t) => {
  const A = JSON.parse(fs.readFileSync(new URL("./eq-03-posicoes-rota.json", import.meta.url))); let n = 0, pior = 0; assert.ok(Math.abs(EST.len - A.len) < .01);
  const igual = (oque, a, b) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]) / UM; n++; pior = Math.max(pior, d); assert.ok(d < .5, `${oque} andou ${d.toFixed(2)} m`); };
  for(const [s, x, z] of A.amostra){ const q = EST.amostra(s); igual("km " + (s / UM / 1000).toFixed(2), [q.x, q.z], [x, z]); }
  for(const [s, x, z] of A.jogoEm){ const q = EST.jogoEm(s); igual("distância do KML " + s, [q.x, q.z], [x, z]); }
  for(const [i, x, z] of A.pontos) igual("ponto " + i, EST.pts[i], [x, z]);
  const p = M.cenaEstrada.placa.position; igual("placa", [p.x, p.z], [A.placa[0], A.placa[2]]);
  for(const u of M.zonas.urbano){ const z = A.zonas[u.nome]; assert.ok(z, "zona nova: " + u.nome); igual(u.nome, u.centro, z[0]); igual(u.nome + " · praça", u.praca, z[1]); assert.equal((u.ruas || []).length, z[2]); if(z[3]) igual(u.nome + " · rua 1", u.ruas[0][0], z[3]); }
  t.diagnostic(`${n} posições, maior diferença ${pior.toFixed(3)} m`);
});
test("nenhuma malha de terreno por cima da pista, no eixo e nos dois lados", (t) => {
  /* todos os blocos do corredor (cada um é carregado e guardado), mais os planaltos, o vale e a faixa moldada do Fortaleza */
  const malhas = [], ja = new Set(), junta = (o, k) => { o.geometry.computeBoundingBox(); malhas.push({ nome: o.name || "corredor, bloco " + k, b: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), i: indicePiso(o) }); };
  M.cen.grupo.updateMatrixWorld(true); M.cen.grupo.traverse(o => { if(o.isMesh && o.name && o.material.userData?.terreno === "solo") junta(o); });
  for(let s = 0; s < EST.len; s += 600){ const q = EST.amostra(s); M.cenaEstrada.atualiza({ x: q.x, z: q.z }); for(const [k, g] of M.cenaEstrada.chunks) if(!ja.has(k)){ ja.add(k); g.updateMatrixWorld(true); junta(g.children[0], k); } }
  assert.ok(ja.size > 100 && malhas.length > ja.size + 3); const piso = indicePiso(EST.malha), fortaleza = [], resto = [], degraus = [], chao = M.cen.relevo; let n = 0;
  for(let s = 0; s < EST.len; s += PASSO) for(const lat of [-EST.W * .9, 0, EST.W * .9]){ const q = EST.amostra(s), x = q.x - q.tz * lat, z = q.z + q.tx * lat, h = piso.altura(x, z); if(h === null) continue; n++;
    for(const m of malhas){ if(x < m.b.min.x || x > m.b.max.x || z < m.b.min.z || z > m.b.max.z) continue; const y = m.i.altura(x, z); if(y === null) continue; const d = (y - h) / U, onde = `km ${(s / UM / 1000).toFixed(2)}, ${lat ? (lat < 0 ? "esquerda" : "direita") : "eixo"}: ${m.nome} ${(d * 100).toFixed(0)} cm acima`;
      if(C.janela(x, z)){ if(d > .02) fortaleza.push(onde); } else if(d > .1){
        let salto = 0; for(let e = -PASSO * 3; e < PASSO * 3; e++){ const a = EST.amostra(s + e), b = EST.amostra(s + e + 1); salto = Math.max(salto, Math.abs(chao(a.x - a.tz * lat, a.z + a.tx * lat) - chao(b.x - b.tz * lat, b.z + b.tx * lat))); }
        (salto > .5 * U ? degraus : resto).push(onde); } } }                                                  // degrau do próprio relevo (troca de zona urbana, Vila Santana): defeito conhecido, listado à parte
  t.diagnostic(`${n} pontos, ${malhas.length} malhas, ${ja.size} blocos`); degraus.forEach(d => t.diagnostic("degrau do relevo · " + d));
  assert.deepEqual(fortaleza.slice(0, 12), [], fortaleza.length + " pontos na área do Fortaleza"); assert.deepEqual(resto.slice(0, 12), [], resto.length + " pontos no resto da estrada"); assert.ok(degraus.length <= 6, "degraus: " + degraus.length);
  /* e o corredor continua inteiro: nenhum buraco no terreno em volta da estrada */
  const vazios = []; for(let s = 0; s < EST.len; s += 97) for(const f of [-.95, -.75, -.5, -.33, -.2, -.1, .1, .2, .33, .5, .75, .95]){ const q = EST.amostra(s), x = q.x - q.tz * f * EST.CW, z = q.z + q.tx * f * EST.CW; if(C.janela(x, z)) continue; if(!malhas.some(m => x >= m.b.min.x && x <= m.b.max.x && z >= m.b.min.z && z <= m.b.max.z && m.i.altura(x, z) !== null)) vazios.push([s, f]); }
  assert.deepEqual(vazios, []);
});

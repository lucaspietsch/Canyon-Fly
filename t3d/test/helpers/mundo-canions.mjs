import fs from "node:fs";
import { Group } from "three";
import { preparaDOM } from "./raia.mjs";

/* O mundo de verdade fora do navegador (KMLs, DEM, estrada, cidades, bordas), para medir o relevo dos cânions. CF_RAIZ aponta para outra cópia do jogo (medir a base). */
const RAIZ = process.env.CF_RAIZ ? new URL("file://" + process.env.CF_RAIZ + "/") : new URL("../../../", import.meta.url);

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
const dados = (n) => fs.readFileSync(new URL("data/" + n, RAIZ));
globalThis.fetch = async (u) => { const b = dados(String(u).replace(/^.*data\//, "")); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const S = new URL("t3d/src/mundo/", RAIZ).href, [{ criarCenario }, { criarKML }, { criarEstrada }, { criarCenaEstrada }, { criarZonas }, { criarCidade }, { criarDEM }, { criarBordasItaimbezinho }, { criarCampos }, { criarEntornoRaia }, { criarRota, PATIO }, { indicePiso }, { KML_CIDADE }, { KML_PRAIA_GRANDE }, { KML_JACINTO_MACHADO }, { KML_JAQUIRANA }] = await Promise.all(
  ["../cenario.js", "resgate/kml.js", "resgate/estrada.js", "resgate/estradaCena.js", "zonas.js", "cidade/cidade.js", "terreno/dem.js", "terreno/bordas-itaimbezinho.js", "terreno/campos.js", "lugares/entorno-raia.js", "rota.js", "superficie.js", "dados/kml-cidade.js", "dados/kml-praia-grande.js", "dados/kml-jacinto-machado.js", "dados/kml-jaquirana.js"].map(f => import(S + f)));

const PB = await import(S + "terreno/paredao-basalto.js");
/* ---------- o mundo, na mesma ordem de mundo/index.js ---------- */
const M = { partes: [], H: { desempenho: { leve: true } }, ctx: { mostraAviso(){} }, registra: p => p, jogador: () => null, ciclo: { hora: () => 12 } };
M.cen = criarCenario({ ag: new Group(), cena: { fog: null, background: null }, M, luzes: null });
M.kml = criarKML(M); M.estrada = criarEstrada(M); M.cenaEstrada = criarCenaEstrada(M); M.zonas = criarZonas(M); M.cidade = criarCidade(M); M.zonas.liga(); M.kml.aoCarregar(() => M.zonas.carregaKML());
M.dem = criarDEM(M); M.dem.aoCarregar(() => { M.cidade.refaz(); M.estrada.aplicaDEM(); M.cidade.refaz(); });
M.kml.carrega([dados("kml/parque.kml").toString(), dados("kml/parque-detalhes.kml").toString(), KML_CIDADE, KML_PRAIA_GRANDE, KML_JACINTO_MACHADO, KML_JAQUIRANA]);
M.paredoesBasalto = PB.criarParedoesBasalto(M); { const C = M.cen.campo, sinal = (rim, dentro) => rim.map((p, i) => { const a = rim[Math.max(0, i - 2)], b = rim[Math.min(rim.length - 1, i + 2)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; let nx = tz / l, nz = -tx / l; if(dentro(p[0] + nx * 5, p[1] + nz * 5)){ nx = -nx; nz = -nz; } return { x: p[0], z: p[1], nx, nz, topo: C.chao + C.planalto(p[0], p[1]), base: C.chao + Math.min(C.vale(p[0], p[1]), C.vale(p[0] + nx * 60, p[1] + nz * 60)) }; });
  M.fortaleza = [sinal(C.BORDA_PTS, (x, z) => C.emPoli(C.terraPoli, x, z)), sinal(C.NORTE_RIM, (x, z) => C.emPoli(C.NORTE_POLI, x, z))]; }
M.bordasItaimbezinho = criarBordasItaimbezinho(M); M.campos = criarCampos(M); await M.dem.carrega(); M.bordasItaimbezinho.prepara();
M.vegetacao = { base: { excluir: [] }, solicitaRegeneracao(){} }; M.entornoRaia = criarEntornoRaia(M);
for(const u of M.zonas.urbano) M.cidade.tick(9, { x: u.centro[0], z: u.centro[1] });                    // chega perto de cada cidade e vila: as ruas são montadas
Object.assign(console, calado);

const EST = M.estrada, C = M.cen.campo, UM = 2.92723, U = 2.94;
const A={alt:h=>(h-C.chao)/U+M.estrada.S.altRef};const {latLonParaMundo,mundoParaLatLon}=await import(S+"resgate/kml.js");
const {DRENAGEM_QUEDAS}=await import(S+"dados/drenagem-itaimbezinho.js");const B=M.bordasItaimbezinho,I=B.S.indice;
const LL=(x,z)=>mundoParaLatLon(x,z);
const VC=await import(S+"../visual-config.js"),RFm=await import(S+"terreno/relevo-fortaleza.js"),THREE=await import("three");
export {M,EST,C,UM,U,A,B,I,LL,latLonParaMundo,mundoParaLatLon,PB,VC,RFm,THREE,calado};

/** monta todas as células de borda (malha de verdade) e chama `visita(célula, malha)` uma vez para cada */
export function montaCelulas(visita){ const feito = new Set();
  for(const c of B.S.celulas.values()){ if(feito.has(c.k)) continue; for(let i = 0; i < 400; i++){ B.tick(.4, { x: c.x, z: c.z, y: 0 });
    for(const S of [B.S.vivos, B.S.distantes]) for(const [k, a] of S) if(!feito.has(k)){ feito.add(k); visita(a.userData.c, a.children.find(m => m.name === "paredao-e-piso-itaimbezinho").geometry, a); }
    if(i > 6 && !B.S.fila.length && !B.S.filaLonge.length) break; } }
  return feito.size; }
/** pontos protegidos (dono): piloto do Itaimbezinho até o km 1,3 e a área inteira do Fortaleza (mirante, tirolesa, lançamento, recebimento, Pico da Jararaca, Tigre Preto) */
export async function protegidos(){ const { eixoPerto, LABIO } = await import(S + "terreno/itaim-piloto.js"), r = (v) => +v.toFixed(2), P = [];
  const linha = B.S.linhas.flat().filter(p => { const e = eixoPerto(p.x, p.z); return e.s < 1290 && e.d <= 400; });
  for(const p of linha.filter((_, i) => i % 6 === 0)){ P.push(["borda", r(p.x), r(p.z), r(A.alt(p.topo)), r(A.alt(p.base)), r(p.nx), r(p.nz), r(p.s)]); for(const d of [-160, -40, -4, 2, 12, 60]){ const x = p.x + p.nx * d * U, z = p.z + p.nz * d * U; if(eixoPerto(x, z).s < 1290) P.push(["terreno", r(x), r(z), r(A.alt(B.analitica(x, z) ?? M.cen.relevo(x, z)))]); } }
  for(const m of B.S.trilha.mirantes) P.push(["mirante", r(m.x), r(m.z), r(A.alt(m.y))]);
  for(const L of B.S.trilha.linhas) L.forEach(([x, z], i) => i % 5 || P.push(["trilha", r(x), r(z), r(A.alt(M.cen.relevo(x, z)))]));
  const q = B.S.quedas.lista[0]; P.push(["queda", r(q.x), r(q.z), r(A.alt(q.topo)), r(A.alt(q.base))]); for(const p of B.S.rio.L) if(eixoPerto(p.x, p.z).s < 1290) P.push(["rio", r(p.x), r(p.z), r(A.alt(p.y))]);
  for(const [x0, x1, z0, z1] of C.janelas) for(let i = 0; i <= 24; i++) for(let j = 0; j <= 16; j++){ const x = x0 + (x1 - x0) * (i + .5) / 25, z = z0 + (z1 - z0) * (j + .5) / 17; P.push(["fortaleza", r(x), r(z), r(A.alt(M.cen.relevo(x, z)))]); }
  const K = M.kml.S, J = M.cen.campo; for(const k of K.poligonos) for(const [x, z] of k.pts || []) if(J.janela(x, z)) P.push(["kml", r(x), r(z), r(A.alt(M.cen.relevo(x, z)))]);
  return P; }

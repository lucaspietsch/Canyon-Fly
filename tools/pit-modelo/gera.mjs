/* Gera assets/personagens/pit.glb: corpo e roupa em superfície contínua, esqueleto e animações.
   Tudo é código deste repositório (sem modelo, foto ou textura de terceiros).  Uso: npm install && npm run gera */
import * as T from "three"; import fs from "node:fs"; import zlib from "node:zlib";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Document, NodeIO, Logger } from "@gltf-transform/core"; import { ALL_EXTENSIONS, KHRTextureTransform } from "@gltf-transform/extensions"; import { meshopt, dedup } from "@gltf-transform/functions"; import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { malha, simplifica, projeta, grad, ruido, ss, clamp, mix } from "./campo.mjs"; import * as A from "./anatomia.mjs"; import { OSSOS, IDX, pesos, hierarquia, animacoes } from "./esqueleto.mjs";
const RAPIDO = process.argv.includes("--rapido"), q = RAPIDO ? 1.7 : 1, SAIDA = new URL("../../assets/personagens/pit.glb", import.meta.url);

/* ---------- materiais ---------- cor vem por vértice (linear); a textura é só relevo fino que repete */
const MATS = { Pele: { r: .56, tex: "poro", tam: .035, ne: .35 }, Cabelo: { nome: "Cabelo_barba", r: .62, tex: "fio", tam: .035, ne: .9 }, Tecido: { nome: "Roupa_tecido", r: .86, tex: "trama", tam: .020, ne: .55 },
  Couro: { r: .66, tex: "couro", tam: .045, ne: .7 }, Borracha: { r: .8, tex: "trama", tam: .009, ne: .6 }, Casco: { r: .36, m: 0 }, Metal: { r: .34, m: 1 }, Lente: { r: .10, m: .25 } };
const cor = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const VERDE = cor(0x2a443c), CALCA = cor(0x25352f), LARANJA = cor(0xbd6a26), PELE = cor(0xb88c6d), PELO = cor(0x2a201a), COURO = cor(0x23282a), BOTA = cor(0x2c2723), PRETO = cor(0x15191b), CASCO = cor(0xdf7d1e), ACO = cor(0x9ba2a8), CORDA = cor(0xa69878);

const pecas = [];
function poe(M, mat, corF, { so, tri, fora } = {}){ pecas.push({ M, mat, corF: Array.isArray(corF) ? () => corF : corF, so, tri, fora }); }
function campo(nome, f, L, h, tri, mat, corF, o = {}){ const t = Date.now(), M0 = malha(f, L, h * q), M = simplifica(M0, tri, o.peso); console.log(nome.padEnd(14), (M0.i.length / 3 | 0) + " → " + (M.i.length / 3 | 0) + " triângulos", (Date.now() - t) + " ms"); poe(M, mat, corF, { ...o, tri }); return M; }

/* ---------- corpo e roupa ---------- */
const vario = (c, a, e) => (x, y, z) => { const n = 1 + (ruido(x * e, y * e, z * e) - .5) * a + (ruido(x * e * 6, y * e * 6, z * e * 6) - .5) * a * .6; return [c[0] * n, c[1] * n, c[2] * n]; };
const poeira = (c, x, y, z) => { const k = .42 * ss(.42, .03, y) * (.4 + .9 * ruido(x * 16, y * 16, z * 16)); const t = [.20, .13, .08]; return c.map((v, i) => mix(v, t[i], k)); };
const vj = vario(VERDE, .22, 9), vc = vario(CALCA, .26, 9);
campo("jaqueta", A.jaqueta, [-.62, .94, -.19, .62, 1.61, .19], .0048, 8000, "Tecido", vj);
campo("forro gola", A.forroGola, [-.10, 1.47, -.12, .10, 1.60, .09], .0024, 900, "Tecido", vario(LARANJA, .1, 14));
campo("calça", A.calca, [-.24, .10, -.17, .24, 1.05, .17], .0046, 6000, "Tecido", (x, y, z) => { const c = vc(x, y, z), a = Math.abs(x), jo = ss(.004, -.004, Math.max(Math.abs(a - .107) - .05, Math.abs(y - .525) - .083, .03 - z)); return poeira(c.map(v => v * (1 - .25 * jo)), x, y, z); });
campo("painel", A.painel, [-.15, 1.0, .02, .15, 1.51, .19], .0030, 1900, "Tecido", vario(LARANJA, .14, 14), { fora: true });
campo("punhos", A.punhoLaranja, [-.62, 1.02, -.08, .62, 1.16, .09], .0030, 1000, "Tecido", LARANJA);
campo("luvas", A.luva, [-.72, .84, -.07, .72, 1.12, .10], .0022, 3800, "Couro", (x, y, z) => { const k = .8 + .5 * ruido(x * 40, y * 40, z * 40); return COURO.map(v => v * k); });
campo("botas", A.bota, [-.19, .02, -.11, .19, .28, .20], .0030, 2400, "Couro", (x, y, z) => poeira(BOTA, x, y, z));
campo("solas", A.sola, [-.19, -.002, -.11, .19, .04, .20], .0030, 1100, "Borracha", (x, y, z) => poeira(PRETO, x, y + .08, z));
campo("cinto", A.cinto, [-.23, .96, -.18, .23, 1.04, .18], .0032, 1400, "Borracha", PRETO, { fora: true });
/* ---------- cabeça ---------- */
const corPele = (x, y, z) => { const a = Math.abs(x); let [r, g, b] = PELE; const verm = Math.max(Math.exp(-(((a - .043) / .018) ** 2 + ((y - 1.667) / .016) ** 2)) * ss(.02, .05, z) * .55, Math.exp(-((a / .016) ** 2 + ((y - 1.659) / .014) ** 2)) * ss(.08, .1, z) * .7, ss(.072, .082, a) * .55);
  const labio = ss(1.35, .85, Math.hypot(a / .024, (y - 1.6278) / .0098)) * ss(.06, .075, z), sombra = ss(.03, .008, Math.hypot(a - .0315, (y - 1.692) * 1.2)) * ss(.05, .065, z) * .25, n = 1 + (ruido(x * 160, y * 160, z * 160) - .5) * .12;
  g *= 1 - .16 * verm; b *= 1 - .20 * verm; r = mix(r, 0.33, labio * .55); g = mix(g, .13, labio * .55); b = mix(b, .10, labio * .55); const s = n * (1 - sombra); return [r * s, g * s, b * s]; };
campo("cabeça", A.cabeca, [-.11, 1.47, -.13, .11, 1.83, .13], .0019, 5200, "Pele", corPele, { peso: .9 });
campo("barba/cabelo", A.pelo, [-.105, 1.53, -.13, .105, 1.76, .13], .0016, 5200, "Cabelo", (x, y, z) => { const k = .65 + .9 * ruido(x * 260, y * 50, z * 260); return PELO.map(v => v * k); }, { so: "Head", peso: .35 });
campo("capacete", A.casco, [-.12, 1.69, -.15, .12, 1.86, .14], .0024, 2600, "Casco", (x, y, z) => { const k = .96 + .08 * ruido(x * 30, y * 30, z * 30); return CASCO.map(v => v * k); }, { so: "Head", peso: .9 });
campo("forro", A.forro, [-.12, 1.69, -.15, .12, 1.86, .14], .0045, 500, "Borracha", PRETO, { so: "Head" });
campo("aro", A.aroCasco, [-.13, 1.68, -.15, .13, 1.78, .15], .0026, 900, "Borracha", PRETO, { so: "Head" });
campo("marcas verm.", A.marcaVerm, [-.10, 1.74, .02, .10, 1.79, .13], .0013, 260, "Casco", cor(0xa72c2b), { so: "Head" });
campo("marcas br.", A.marcaBranca, [-.03, 1.74, .06, .03, 1.79, .13], .0011, 300, "Casco", cor(0xd8d9d0), { so: "Head" });
campo("lentes", A.lente, [-.08, 1.66, .04, .08, 1.72, .12], .0011, 500, "Lente", cor(0x101417), { so: "Head" });
campo("armação", A.armacao, [-.095, 1.66, -.01, .095, 1.72, .12], .0010, 1100, "Metal", cor(0x2c3236), { so: "Head" });
campo("hastes", A.hastes, [-.095, 1.68, -.04, .095, 1.71, .01], .0014, 260, "Metal", cor(0x2c3236), { so: "Head" });
{ for(const s of [-1, 1]){ const g = new T.SphereGeometry(.0124, 14, 10); g.translate(s * .0315, 1.694, .0705); deGeo(g, "Lente", (x, y, z) => { const d = Math.hypot(x - s * .0315, y - 1.694); return z < .075 || d > .0062 ? [.62, .58, .54] : d > .0028 ? cor(0x493c2c) : [.01, .01, .01]; }, { so: "Head" }); } }

/* ---------- fitas (tirantes) assentadas no tecido ---------- */
const base = (x, y, z) => Math.min(A.jaqueta(x, y, z), A.calca(x, y, z), A.painel(x, y, z));
function fita(pts, larg, esp, mat, c, { f = base, fecha = false, n = 60, alto = .0015, so } = {}){
  const curva = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), fecha, "centripetal"), m = fecha ? n : n + 1, eixo = [], nor = [];
  for(let i = 0; i < m; i++){ const p = curva.getPointAt(i / n).toArray(), e = projeta(f, p, alto), g = grad(f, ...e, .008); eixo.push(new T.Vector3(...e)); nor.push(new T.Vector3(g[0], g[1], g[2])); }
  const idx = (i) => fecha ? (i + m) % m : clamp(i, 0, m - 1); for(let r = 0; r < 3; r++){ const c2 = eixo.map((v, i) => v.clone().multiplyScalar(2).add(eixo[idx(i - 1)]).add(eixo[idx(i + 1)]).multiplyScalar(.25)), n2 = nor.map((v, i) => v.clone().multiplyScalar(2).add(nor[idx(i - 1)]).add(nor[idx(i + 1)]).normalize()); c2.forEach((v, i) => { const d = f(v.x, v.y, v.z); if(d < alto) v.addScaledVector(n2[i], alto - d); eixo[i].copy(v); nor[i].copy(n2[i]); }); }
  const P = [], I = [], S = 5, tira = 2 * S + 2;
  for(let i = 0; i < m; i++){ const t = eixo[idx(i + 1)].clone().sub(eixo[idx(i - 1)]).normalize(), lado = t.clone().cross(nor[i]).normalize(), up = lado.clone().cross(t).normalize(), topo = [], fundo = [];
    for(let k = 0; k <= S; k++){ const u = (k / S - .5) * larg, p = eixo[i].clone().addScaledVector(lado, u), d = f(p.x, p.y, p.z), pd = p.clone().addScaledVector(up, clamp(alto - d, -.012, .012)); const bo = Math.abs(k / S - .5) > .45 ? .55 : 1; topo.push(pd.clone().addScaledVector(up, esp * bo)); fundo.push(pd.clone().addScaledVector(up, -.002)); }
    for(const v of [...topo, ...fundo.reverse()]) P.push(v.x, v.y, v.z); }
  for(let i = 0; i < (fecha ? m : m - 1); i++) for(let k = 0; k < tira; k++){ const a = i * tira + k, b = i * tira + (k + 1) % tira, c1 = ((i + 1) % m) * tira + k, d = ((i + 1) % m) * tira + (k + 1) % tira; I.push(a, b, c1, b, d, c1); }
  if(!fecha) for(const [o, inv] of [[0, 1], [(m - 1) * tira, 0]]) for(let k = 1; k < tira - 1; k++) inv ? I.push(o, o + k + 1, o + k) : I.push(o, o + k, o + k + 1);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); orienta(g, base); deGeo(g, mat, c, { so, fora: true }); }
function orienta(g){ /* garante faces para fora: volume com sinal positivo */ const p = g.attributes.position, i = g.index.array; let v = 0; const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for(let k = 0; k < i.length; k += 3){ a.fromBufferAttribute(p, i[k]); b.fromBufferAttribute(p, i[k + 1]); c.fromBufferAttribute(p, i[k + 2]); v += a.dot(b.cross(c)); } if(v < 0) for(let k = 0; k < i.length; k += 3){ const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } g.computeVertexNormals(); }
function deGeo(g, mat, c, o = {}){ g = g.clone(); g.deleteAttribute("uv"); if(!g.index) g = mergeVertices(g, 1e-6); if(!g.attributes.normal) g.computeVertexNormals(); let M = { p: new Float32Array(g.attributes.position.array), n: new Float32Array(g.attributes.normal.array), i: new Uint32Array(g.index.array) }; if(M.i.length / 3 > 200) M = simplifica(M, M.i.length / 3 * .52, .5); poe(M, mat, c, o); }
/* tirantes do cadeirinha: ombros, pernas e ligação */
for(const s of [-1, 1]){
  fita([[s * .060, 1.02, .16], [s * .078, 1.16, .17], [s * .100, 1.32, .16], [s * .108, 1.42, .11], [s * .100, 1.495, .02], [s * .088, 1.46, -.08], [s * .060, 1.33, -.15], [s * .034, 1.18, -.15], [s * .030, 1.02, -.15]], .036, .0040, "Borracha", PRETO, { n: 64, alto: .0022 });
  const c = [s * .108, .85, .0], r = .125, P = []; for(let k = 0; k < 10; k++){ const a = k / 10 * Math.PI * 2; P.push([c[0] + Math.cos(a) * r * s, c[1] + .035 * Math.cos(a), c[2] + Math.sin(a) * r]); }
  fita(P, .040, .0048, "Borracha", PRETO, { f: (x, y, z) => A.calca(x * s < .012 ? s * .012 : x, y, z), fecha: true, n: 44, alto: .0025 });
  fita([[s * .10, .86, .13], [s * .085, .93, .14], [s * .055, 1.0, .15]], .026, .0036, "Borracha", PRETO, { n: 12, alto: .003 });
  fita([[s * .115, .87, -.12], [s * .110, .93, -.15], [s * .095, .99, -.15]], .022, .0034, "Borracha", PRETO, { n: 12, alto: .003 });
  /* jugular do capacete */
  fita([[s * .092, 1.735, .030], [s * .088, 1.700, .034], [s * .080, 1.655, .038], [s * .058, 1.612, .046], [s * .026, 1.585, .055], [0, 1.578, .058]], .012, .0018, "Borracha", PRETO, { f: (x, y, z) => Math.min(A.cabeca(x, y, z), A.pelo(x, y, z)), n: 26, alto: .0012, so: "Head" });
  fita([[s * .096, 1.72, -.035], [s * .090, 1.69, -.020], [s * .083, 1.655, .030]], .010, .0018, "Borracha", PRETO, { f: (x, y, z) => Math.min(A.cabeca(x, y, z), A.pelo(x, y, z)), n: 12, alto: .0012, so: "Head" });
}
fita([[0, 1.03, .16], [0, 1.2, .16], [0, 1.36, .16], [0, 1.485, .11]], .011, .0022, "Borracha", PRETO, { n: 40, alto: .0006 });
fita([[-.10, 1.355, -.15], [0, 1.35, -.16], [.10, 1.355, -.15]], .030, .004, "Borracha", PRETO, { n: 16, alto: .003 });
/* cadarços */
for(const s of [-1, 1]) for(let k = 0; k < 6; k++){ const t = k / 5, y = mix(.108, .238, t), z = mix(.083, .036, Math.min(1, t * 1.25)); fita([[s * .112 - .024, y - .004, z - .006], [s * .112, y + .003, z + .02], [s * .112 + .024, y - .004, z - .006]], .0052, .0024, "Borracha", cor(0x6a6655), { f: A.bota, n: 8, alto: .0008 }); }

/* ---------- ferragens (rígidas, presas a um osso) ---------- */
function solto(geo, mat, c, pos, { nor, rolo = 0, so = "Spine2", f = base, fora = 0 } = {}){ const p = f ? projeta(f, pos, fora) : pos, n = nor ? new T.Vector3(...nor).normalize() : (() => { const g = grad(f, ...p, .012); return new T.Vector3(g[0], g[1], g[2]); })();
  const cima = new T.Vector3(0, 1, 0), x = cima.clone().cross(n).normalize(), y = n.clone().cross(x), m = new T.Matrix4().makeBasis(x, y, n).multiply(new T.Matrix4().makeRotationZ(rolo)); m.setPosition(...p);
  for(const [g0, mm, cc] of Array.isArray(geo) ? geo : [[geo, mat, c]]){ const g = g0.clone().applyMatrix4(m); deGeo(g, mm, cc, { so }); } }
const RB = (w, h, d, r = .002, x = 0, y = 0, z = 0) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(x, y, z), tubo = (pts, r, n = 40, fecha = false, l = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), fecha), n, r, l, fecha);
for(const s of [-1, 1]){
  solto([[RB(.046, .012, .006, .002, 0, .016, .003), "Metal", ACO], [RB(.046, .012, .006, .002, 0, -.016, .003), "Metal", ACO], [RB(.009, .042, .006, .002, .0205, 0, .003), "Metal", ACO], [RB(.009, .042, .006, .002, -.0205, 0, .003), "Metal", ACO], [RB(.036, .010, .007, .002, 0, 0, .004), "Metal", ACO]], 0, 0, [s * .094, 1.275, .17], { fora: .006, rolo: s * .10 });
  solto([[RB(.050, .030, .008, .003, 0, 0, .004), "Metal", ACO], [RB(.030, .014, .010, .002, 0, 0, .005), "Borracha", PRETO]], 0, 0, [s * .110, .868, .13], { so: (s > 0 ? "Left" : "Right") + "UpLeg", fora: .007 });
}
solto([[RB(.060, .036, .008, .003, 0, 0, .004), "Metal", ACO], [RB(.036, .018, .011, .002, 0, 0, .005), "Metal", cor(0x6d747a)]], 0, 0, [0, 1.0, .16], { so: "Hips", f: A.cinto, fora: .001 });
{ const g = new T.TorusGeometry(.030, .0048, 10, 30).scale(1, 1.32, 1); solto(g, "Metal", ACO, [0, 1.095, .17], { so: "Spine", fora: .009 }); solto(RB(.026, .060, .005), "Borracha", PRETO, [0, 1.045, .16], { so: "Hips", fora: .005 }); }
/* rádio no peito esquerdo */
solto([[RB(.048, .098, .028, .006, 0, 0, .014), "Borracha", cor(0x1a1f21)], [RB(.032, .024, .004, .001, 0, .022, .029), "Lente", cor(0x5c796d)], [RB(.034, .003, .003, .001, 0, -.006, .029), "Borracha", cor(0x3b4246)], [RB(.034, .003, .003, .001, 0, -.014, .029), "Borracha", cor(0x3b4246)], [RB(.034, .003, .003, .001, 0, -.022, .029), "Borracha", cor(0x3b4246)],
  [new T.CylinderGeometry(.0055, .0055, .012, 12).translate(.014, .054, .014), "Borracha", PRETO], [new T.CylinderGeometry(.0032, .0046, .105, 10).translate(-.014, .100, .014), "Borracha", PRETO], [RB(.054, .020, .032, .004, 0, -.030, .014), "Borracha", PRETO]], 0, 0, [.110, 1.385, .13], { fora: .004, rolo: -.06 });
/* mosquetões e cordins no cinto: balançam (ossos "alca") */
const mosq = (r = .0042) => { const P = []; for(let k = 0; k < 24; k++){ const a = k / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push([.019 * Math.sign(c) * Math.pow(Math.abs(c), .75) * (1 + s * .16), .040 * Math.sign(s) * Math.pow(Math.abs(s), .85) - .034, 0]); } return tubo(P, r, 48, true); };
for(const s of [-1, 1]){ const L = (s > 0 ? "Left" : "Right") + "Alca_1", o = [s * .172, .985, .050];
  solto([[new T.TorusGeometry(.010, .0032, 8, 18), "Metal", ACO]], 0, 0, o, { so: "Hips", f: A.cinto, fora: .003 });
  const n = [s * .85, 0, .5], pr = projeta(base, [o[0], .93, .055], .012); solto([[mosq(), "Metal", ACO], [new T.CylinderGeometry(.0066, .0066, .026, 12).translate(.0195, -.030, 0), "Metal", s > 0 ? cor(0xc9742c) : cor(0x8a9198)]], 0, 0, [pr[0], .975, pr[2]], { so: L, nor: n, f: null });
  const c = projeta(base, [s * .15, .86, .10], .010), P = [[0, 0, 0], [.004, -.05, .004], [.010, -.105, .006], [.030, -.140, .008], [.052, -.120, .008], [.050, -.065, .006], [.026, -.030, .004], [.004, -.004, .003]].map(([x, y, z]) => [x * -1, y, z]);
  solto(tubo(P, .0048, 44, false, 7), "Tecido", (x, y, z) => { const k = .75 + .5 * ruido(x * 300, y * 300, z * 300); return CORDA.map(v => v * k); }, [c[0], .925, c[2] + .004], { so: L, nor: n, f: null }); }
{ const g = new T.TorusGeometry(.0052, .0014, 8, 18).rotateY(Math.PI / 2); g.translate(.0815, 1.6555, -.004); deGeo(g, "Metal", cor(0x33383b), { so: "Head" }); }

/* ---------- montagem: cor com oclusão, UV por projeção, pesos ---------- */
function monta(P, fator){ let M = P.M; if(fator < 1){ const t = P.M.i.length / 3; M = t > 60 ? simplifica(P.M, Math.max(24, t * fator), .35) : P.M; }
  const infla = fator < 1 && P.fora ? (fator < .2 ? .009 : .0035) : 0;   // LOD simples: a camada de cima sai um pouco para não furar
  if(infla) M = { ...M, p: M.p.map((v, i) => v + M.n[i] * infla) };
  const n = M.p.length / 3, mt = MATS[P.mat], C = new Float32Array(n * 3);
  for(let v = 0; v < n; v++){ const x = M.p[v * 3], y = M.p[v * 3 + 1], z = M.p[v * 3 + 2], nx = M.n[v * 3], ny = M.n[v * 3 + 1], nz = M.n[v * 3 + 2]; let oc = 0, pt = 0; for(const [d, w] of [[.006, .8], [.015, 1], [.035, .9], [.075, .6]]){ oc += w * clamp((d - A.tudo(x + nx * d, y + ny * d, z + nz * d)) / d, 0, 1); pt += w; }
    const ao = Math.pow(clamp(1 - oc / pt * .92, .16, 1), 1.15), c = P.corF(x, y, z); for(let k = 0; k < 3; k++) C[v * 3 + k] = clamp(c[k] * (P.mat === "Pele" ? mix(1, ao, [.6, .85, .9][k]) : ao), 0, 1); }
  /* UV: cada face é projetada no eixo dominante; o vértice só se divide nas trocas de eixo */
  const mapa = new Map(), out = { p: [], n: [], c: [], uv: [], j: [], w: [], i: [] }, tam = mt.tam || .05;
  for(let f = 0; f < M.i.length; f += 3){ const t = [M.i[f], M.i[f + 1], M.i[f + 2]], s = [0, 0, 0]; for(const v of t) for(let k = 0; k < 3; k++) s[k] += M.n[v * 3 + k]; const a = s.map(Math.abs), e = mt.tex ? (a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2) : 0;
    for(const v of t){ const k = v * 3 + e; let o = mapa.get(k); if(o === undefined){ o = out.p.length / 3; mapa.set(k, o); const x = M.p[v * 3], y = M.p[v * 3 + 1], z = M.p[v * 3 + 2]; out.p.push(x, y, z); out.n.push(M.n[v * 3], M.n[v * 3 + 1], M.n[v * 3 + 2]); out.c.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); const uv = e === 0 ? [z, y] : e === 1 ? [x, z] : [x, y]; out.uv.push(uv[0] / 2.2 + .5, uv[1] / 2.2 + .1);
      const w = pesos(x, y, z, P.so); for(let q2 = 0; q2 < 4; q2++){ out.j.push(w[q2] ? w[q2][0] : 0); out.w.push(w[q2] ? w[q2][1] : 0); } } out.i.push(o); } }
  return out; }

/* ---------- texturas de relevo (normal map repetido) ---------- */
function png(w, h, rgb){ const crcT = Array.from({ length: 256 }, (_, n) => { for(let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = ~0; for(const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), r = Buffer.alloc(8 + b.length); r.writeUInt32BE(d.length, 0); b.copy(r, 4); r.writeUInt32BE(crc(b), 4 + b.length); return r; }, raw = Buffer.alloc(h * (w * 3 + 1)); for(let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const I = Buffer.alloc(13); I.writeUInt32BE(w, 0); I.writeUInt32BE(h, 4); I[8] = 8; I[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", I), ch("IDAT", zlib.deflateSync(raw, { level: 9 })), ch("IEND", Buffer.alloc(0))]); }
const rep = (u, v, f, g = f, s = 0) => { /* ruído que emenda nas bordas */ const x = u * f, y = v * g, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, A2 = a * a * (3 - 2 * a), B2 = b * b * (3 - 2 * b), r = (p, q2) => ruido(((p % f) + f) % f, ((q2 % g) + g) % g, s); return mix(mix(r(i, j), r(i + 1, j), A2), mix(r(i, j + 1), r(i + 1, j + 1), A2), B2); };
const celula = (u, v, f, s) => { let d = 9, d2 = 9; const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y); for(let a = -1; a < 2; a++) for(let b = -1; b < 2; b++){ const p = ((i + a) % f + f) % f, r = ((j + b) % f + f) % f, e = Math.hypot(i + a + ruido(p, r, s) - x, j + b + ruido(p, r, s + 9) - y); if(e < d){ d2 = d; d = e; } else if(e < d2) d2 = e; } return clamp((d2 - d) * 2.2, 0, 1); };
const ALT = { trama: (u, v) => { const n = 14, a = u * n, b = v * n, s = (Math.floor(a) + Math.floor(b)) & 1, p = (t) => Math.sin((t % 1) * Math.PI); return (s ? p(a) * .75 + p(b) * .25 : p(b) * .75 + p(a) * .25) * .8 + rep(u, v, 40) * .15; },
  couro: (u, v) => Math.pow(celula(u, v, 18, 3), .55) * .8 + rep(u, v, 60) * .2, poro: (u, v) => Math.pow(celula(u, v, 30, 7), .4) * .5 + rep(u, v, 12) * .4 + rep(u, v, 64) * .2, fio: (u, v) => rep(u + .02 * Math.sin(v * Math.PI * 2), v, 44, 4, 1) * .7 + rep(u + .03 * Math.sin(v * Math.PI * 2 + 1), v, 20, 2, 5) * .6 };
function normalMap(nome, N = 128){ const f = ALT[nome], H = new Float32Array(N * N), o = new Uint8Array(N * N * 3), F = nome === "trama" ? 3.2 : nome === "fio" ? 3 : 3.4; for(let j = 0; j < N; j++) for(let i = 0; i < N; i++) H[j * N + i] = f((i + .5) / N, (j + .5) / N);
  for(let j = 0; j < N; j++) for(let i = 0; i < N; i++){ const dx = (H[j * N + (i + 1) % N] - H[j * N + (i + N - 1) % N]) * F, dy = (H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i]) * F, l = Math.hypot(dx, dy, 1), k = (j * N + i) * 3; o[k] = 127.5 - 127.5 * dx / l; o[k + 1] = 127.5 - 127.5 * dy / l; o[k + 2] = 127.5 + 127.5 / l; } return png(N, N, o); }

/* ---------- GLB ---------- */
const doc = new Document(); doc.setLogger(new Logger(Logger.Verbosity.WARN)); const buf = doc.createBuffer(), cena = doc.createScene("Pit"), nos = OSSOS.map(([n]) => doc.createNode(n)), hier = hierarquia();
OSSOS.forEach(([n, p], i) => { nos[i].setTranslation(hier[n].position.toArray()); if(p) nos[IDX[p]].addChild(nos[i]); }); cena.addChild(nos[0]);
const ibm = new Float32Array(OSSOS.length * 16); OSSOS.forEach(([, , w], i) => ibm.set(new T.Matrix4().makeTranslation(-w[0], -w[1], -w[2]).elements, i * 16));
const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), pele = doc.createSkin("Pit").setSkeleton(nos[0]).setInverseBindMatrices(acc("MAT4", ibm)); nos.forEach(n => pele.addJoint(n));
const TEX = {}; for(const n of Object.keys(ALT)) TEX[n] = doc.createTexture("relevo_" + n).setMimeType("image/png").setImage(normalMap(n));
const TT = doc.createExtension(KHRTextureTransform);
const GM = Object.fromEntries(Object.entries(MATS).map(([k, m]) => { const g = doc.createMaterial(m.nome || k).setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(m.r).setMetallicFactor(m.m || 0); if(m.tex) g.setNormalTexture(TEX[m.tex]).setNormalScale(m.ne), g.getNormalTextureInfo().setExtension("KHR_texture_transform", TT.createTransform().setScale([2.2 / m.tam, 2.2 / m.tam])); return [k, g]; }));
for(const [lod, fator] of [[0, 1], [1, .30], [2, .10]]){ const me = doc.createMesh("pit_LOD" + lod); let tri = 0, ver = 0;
  for(const k of Object.keys(MATS)){ const J2 = { p: [], n: [], c: [], uv: [], j: [], w: [], i: [] }; for(const P of pecas.filter(p => p.mat === k)){ const o = monta(P, fator), b = J2.p.length / 3; for(const c of ["p", "n", "c", "uv", "j", "w"]) for(const v of o[c]) J2[c].push(v); for(const v of o.i) J2.i.push(v + b); }
    if(!J2.i.length) continue; tri += J2.i.length / 3; ver += J2.p.length / 3;
    me.addPrimitive(doc.createPrimitive().setMaterial(GM[k]).setIndices(acc("SCALAR", J2.p.length / 3 > 65535 ? new Uint32Array(J2.i) : new Uint16Array(J2.i))).setAttribute("POSITION", acc("VEC3", new Float32Array(J2.p))).setAttribute("NORMAL", acc("VEC3", new Float32Array(J2.n))).setAttribute("TEXCOORD_0", acc("VEC2", new Float32Array(J2.uv))).setAttribute("COLOR_0", acc("VEC4", (() => { const n = J2.c.length / 3, a = new Uint16Array(n * 4); for(let v = 0; v < n; v++){ for(let q2 = 0; q2 < 3; q2++) a[v * 4 + q2] = Math.round(J2.c[v * 3 + q2] * 65535); a[v * 4 + 3] = 65535; } return a; })()).setNormalized(true)).setAttribute("JOINTS_0", acc("VEC4", new Uint8Array(J2.j))).setAttribute("WEIGHTS_0", acc("VEC4", new Float32Array(J2.w)))); }
  cena.addChild(doc.createNode("pit_LOD" + lod).setMesh(me).setSkin(pele)); console.log("LOD" + lod, tri, "triângulos,", ver, "vértices"); }
for(const { nome, tempos, faixas, pos } of animacoes()){ const an = doc.createAnimation(nome), t = acc("SCALAR", new Float32Array(tempos)), liga = (n, c, tipo, v) => { const s = doc.createAnimationSampler().setInput(t).setOutput(acc(tipo, new Float32Array(v))); an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nos[IDX[n]]).setTargetPath(c).setSampler(s)); };
  for(const [n, v] of Object.entries(faixas)) liga(n, "rotation", "VEC4", v); liga("Hips", "translation", "VEC3", pos); }
await MeshoptEncoder.ready; await doc.transform(dedup(), meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 16, quantizeColor: 8 }));
const bin = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder }).writeBinary(doc); fs.writeFileSync(SAIDA, bin); console.log("pit.glb", (bin.length / 1024).toFixed(0), "KB");

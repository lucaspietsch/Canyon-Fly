/* FÁBRICA DE PERSONAGENS: junta campos de distância, fitas e ferragens em um GLB com esqueleto, 3 níveis de detalhe e animações.
   Reutilizável: cada personagem entrega as próprias formas, cores, ossos e pesos. */
import * as T from "three"; import fs from "node:fs"; import zlib from "node:zlib";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Document, NodeIO, Logger } from "@gltf-transform/core"; import { ALL_EXTENSIONS, KHRTextureTransform } from "@gltf-transform/extensions"; import { meshopt, dedup } from "@gltf-transform/functions"; import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { malha, simplifica, projeta, grad, ruido, ss, clamp, mix } from "./campo.mjs";
export const cor = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
export const vario = (c, a, e) => (x, y, z) => { const n = 1 + (ruido(x * e, y * e, z * e) - .5) * a + (ruido(x * e * 6, y * e * 6, z * e * 6) - .5) * a * .6; return [c[0] * n, c[1] * n, c[2] * n]; };
export const RB = (w, h, d, r = .002, x = 0, y = 0, z = 0) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(x, y, z), tubo = (pts, r, n = 40, fecha = false, l = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), fecha), n, r, l, fecha);

/** dados por vértice (atributo _FX, 0–1): [brilho recebido da luz vizinha, distância do peito, 1 = cabeça (0,8 = capacete e jugular), sorteio] */
export const fxPadrao = (x, y, z, P) => [0, clamp(Math.hypot(x, y - 1.37, z * .6) / 1.45, 0, 1), P?.so === "Head" && /Casco|Borracha|Metal/.test(P.mat) ? .8 : y > 1.56 ? 1 : 0, ruido(x * 90, y * 90, z * 90)];
/** nome da cena; MATS; OSSOS [[nome, pai, posição]]; pesos(x,y,z,so) → [[índice, peso]]; tudo = campo usado na oclusão; base = superfície onde fitas e ferragens se apoiam */
export function criaFabrica({ nome, MATS, OSSOS, IDX, pesos, hierarquia, tudo, base, q = 1, lods = [[0, 1], [1, .30], [2, .10]], fx = fxPadrao }){
const pecas = [];
function poe(M, mat, corF, { so, tri, fora, detalhe } = {}){ pecas.push({ M, mat, corF: Array.isArray(corF) ? () => corF : corF, so, tri, fora, detalhe }); }
function campo(nome, f, L, h, tri, mat, corF, o = {}){ const t = Date.now(), M0 = malha(f, L, h * q), M = simplifica(M0, tri, o.peso); console.log(nome.padEnd(14), (M0.i.length / 3 | 0) + " → " + (M.i.length / 3 | 0) + " triângulos", (Date.now() - t) + " ms"); poe(M, mat, corF, { ...o, tri }); return M; }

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
function solto(geo, mat, c, pos, { nor, rolo = 0, so = "Spine2", f = base, fora = 0, detalhe } = {}){ const p = f ? projeta(f, pos, fora) : pos, n = nor ? new T.Vector3(...nor).normalize() : (() => { const g = grad(f, ...p, .012); return new T.Vector3(g[0], g[1], g[2]); })();
  const cima = new T.Vector3(0, 1, 0), x = cima.clone().cross(n).normalize(), y = n.clone().cross(x), m = new T.Matrix4().makeBasis(x, y, n).multiply(new T.Matrix4().makeRotationZ(rolo)); m.setPosition(...p);
  for(const [g0, mm, cc] of Array.isArray(geo) ? geo : [[geo, mat, c]]){ const g = g0.clone().applyMatrix4(m); deGeo(g, mm, cc, { so, detalhe }); } }
/* ---------- montagem: cor com oclusão, UV por projeção, pesos ---------- */
function monta(P, fator){ let M = P.M; if(fator < 1){ const t = P.M.i.length / 3; M = t > 60 ? simplifica(P.M, Math.max(24, t * fator), .35) : P.M; }
  const infla = fator < 1 && P.fora ? (fator < .2 ? .009 : .0035) : 0;   // LOD simples: a camada de cima sai um pouco para não furar
  if(infla) M = { ...M, p: M.p.map((v, i) => v + M.n[i] * infla) };
  const n = M.p.length / 3, mt = MATS[P.mat], C = new Float32Array(n * 4);
  for(let v = 0; v < n; v++){ const x = M.p[v * 3], y = M.p[v * 3 + 1], z = M.p[v * 3 + 2], nx = M.n[v * 3], ny = M.n[v * 3 + 1], nz = M.n[v * 3 + 2]; let oc = 0, pt = 0; for(const [d, w] of [[.006, .8], [.015, 1], [.035, .9], [.075, .6]]){ oc += w * clamp((d - tudo(x + nx * d, y + ny * d, z + nz * d)) / d, 0, 1); pt += w; }
    const ao = Math.pow(clamp(1 - oc / pt * .92, .16, 1), 1.15), c = P.corF(x, y, z, nx, ny, nz); for(let k = 0; k < 3; k++) C[v * 4 + k] = clamp(c[k] * (mt.semAO ? 1 : P.mat === "Pele" ? mix(1, ao, [.6, .85, .9][k]) : ao), 0, 1); C[v * 4 + 3] = c[3] ?? 1; }
  /* UV: cada face é projetada no eixo dominante; o vértice só se divide nas trocas de eixo */
  const mapa = new Map(), out = { p: [], n: [], c: [], uv: [], j: [], w: [], x: [], i: [] }, tam = mt.tam || .05;
  for(let f = 0; f < M.i.length; f += 3){ const t = [M.i[f], M.i[f + 1], M.i[f + 2]], s = [0, 0, 0]; for(const v of t) for(let k = 0; k < 3; k++) s[k] += M.n[v * 3 + k]; const a = s.map(Math.abs), e = mt.tex ? (a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2) : 0;
    for(const v of t){ const k = v * 3 + e; let o = mapa.get(k); if(o === undefined){ o = out.p.length / 3; mapa.set(k, o); const x = M.p[v * 3], y = M.p[v * 3 + 1], z = M.p[v * 3 + 2]; out.p.push(x, y, z); out.n.push(M.n[v * 3], M.n[v * 3 + 1], M.n[v * 3 + 2]); out.c.push(C[v * 4], C[v * 4 + 1], C[v * 4 + 2], C[v * 4 + 3]); const uv = e === 0 ? [z, y] : e === 1 ? [x, z] : [x, y]; out.uv.push(uv[0] / 2.2 + .5, uv[1] / 2.2 + .1);
      for(const v of fx(x, y, z, P)) out.x.push(v); const w = pesos(x, y, z, P.so); for(let q2 = 0; q2 < 4; q2++){ out.j.push(w[q2] ? w[q2][0] : 0); out.w.push(w[q2] ? w[q2][1] : 0); } } out.i.push(o); } }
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


async function grava(saida, animacoes = []){
/* ---------- GLB ---------- */
const doc = new Document(); doc.setLogger(new Logger(Logger.Verbosity.WARN)); const buf = doc.createBuffer(), cena = doc.createScene(nome), nos = OSSOS.map(([n]) => doc.createNode(n)), hier = hierarquia();
OSSOS.forEach(([n, p], i) => { nos[i].setTranslation(hier[n].position.toArray()); if(p) nos[IDX[p]].addChild(nos[i]); }); cena.addChild(nos[0]);
const ibm = new Float32Array(OSSOS.length * 16); OSSOS.forEach(([, , w], i) => ibm.set(new T.Matrix4().makeTranslation(-w[0], -w[1], -w[2]).elements, i * 16));
const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), pele = doc.createSkin(nome).setSkeleton(nos[0]).setInverseBindMatrices(acc("MAT4", ibm)); nos.forEach(n => pele.addJoint(n));
const TEX = {}; for(const n of Object.keys(ALT).filter(n => Object.values(MATS).some(m => m.tex === n))) TEX[n] = doc.createTexture("relevo_" + n).setMimeType("image/png").setImage(normalMap(n));
const TT = doc.createExtension(KHRTextureTransform);
const GM = Object.fromEntries(Object.entries(MATS).map(([k, m]) => { const g = doc.createMaterial(m.nome || k).setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(m.r).setMetallicFactor(m.m || 0); if(m.tex) g.setNormalTexture(TEX[m.tex]).setNormalScale(m.ne), g.getNormalTextureInfo().setExtension("KHR_texture_transform", TT.createTransform().setScale([2.2 / m.tam, 2.2 / m.tam])); return [k, g]; }));
for(const [lod, fator] of lods){ const me = doc.createMesh(nome.toLowerCase() + "_LOD" + lod); let tri = 0, ver = 0;
  for(const k of Object.keys(MATS)){ const J2 = { p: [], n: [], c: [], uv: [], j: [], w: [], x: [], i: [] }; for(const P of pecas.filter(p => p.mat === k && !(p.detalhe && fator < 1))){ const o = monta(P, fator), b = J2.p.length / 3; for(const c of ["p", "n", "c", "uv", "j", "w", "x"]) for(const v of o[c]) J2[c].push(v); for(const v of o.i) J2.i.push(v + b); }
    if(!J2.i.length) continue; tri += J2.i.length / 3; ver += J2.p.length / 3;
    me.addPrimitive(doc.createPrimitive().setMaterial(GM[k]).setIndices(acc("SCALAR", J2.p.length / 3 > 65535 ? new Uint32Array(J2.i) : new Uint16Array(J2.i))).setAttribute("POSITION", acc("VEC3", new Float32Array(J2.p))).setAttribute("NORMAL", acc("VEC3", new Float32Array(J2.n))).setAttribute("TEXCOORD_0", acc("VEC2", new Float32Array(J2.uv))).setAttribute("COLOR_0", acc("VEC4", (() => { const a = new Uint16Array(J2.c.length); for(let v = 0; v < a.length; v++) a[v] = Math.round(clamp(J2.c[v], 0, 1) * 65535); return a; })()).setNormalized(true)).setAttribute("JOINTS_0", acc("VEC4", new Uint8Array(J2.j))).setAttribute("WEIGHTS_0", acc("VEC4", new Float32Array(J2.w))).setAttribute("_FX", acc("VEC4", new Uint8Array(J2.x.map(v => Math.round(clamp(v, 0, 1) * 255)))).setNormalized(true))); }
  cena.addChild(doc.createNode(nome.toLowerCase() + "_LOD" + lod).setMesh(me).setSkin(pele)); console.log("LOD" + lod, tri, "triângulos,", ver, "vértices"); }
for(const { nome: nomeA, tempos, faixas, pos } of animacoes){ const an = doc.createAnimation(nomeA), t = acc("SCALAR", new Float32Array(tempos)), liga = (n, c, tipo, v) => { const s = doc.createAnimationSampler().setInput(t).setOutput(acc(tipo, new Float32Array(v))); an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nos[IDX[n]]).setTargetPath(c).setSampler(s)); };
  for(const [n, v] of Object.entries(faixas)) liga(n, "rotation", "VEC4", v); liga("Hips", "translation", "VEC3", pos); }
await MeshoptEncoder.ready; await doc.transform(dedup(), meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 16, quantizeColor: 8 }));
const bin = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder }).writeBinary(doc); fs.writeFileSync(saida, bin); console.log(String(saida).split("/").pop(), (bin.length / 1024).toFixed(0), "KB");
}
return { poe, campo, fita, solto, deGeo, grava, pecas, base };
}

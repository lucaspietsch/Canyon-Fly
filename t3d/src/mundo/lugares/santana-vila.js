import {consome} from '../portal/trabalho.js';
import {encaixaLote,loteNaRua} from '../cidade/ruas.js';
import {idaEVolta,giraPara} from '../historico/percursos.js';
import {apoiaPes} from '../superficie.js';
import { Group, Mesh, BoxGeometry, CylinderGeometry, ConeGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Matrix4, Quaternion, Euler, Vector3, RepeatWrapping } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, placaLegivel, texPlacaHD } from "../../lib.js";
import { U } from "../config.js";
import { dentroPoli, inset } from "./util.js";
import { latLonParaMundo } from "../resgate/kml.js";
import { ENTORNO_KML } from "../dados/entorno-raia.js";
import { prepararGaucho,PILCHAS } from "../historico/gauchos.js";
import { quadrupede } from "./hipica.js";

/* ============================================================================================================
   VILA SANTANA (1950) — ruas ALEATÓRIAS no estilo FAROESTE com uma pitada GAÚCHA (pedido do Lucas), dentro da área da Raia, longe da pista da hípica.
   • Rua principal de terra paralela à raia, passando perto do centro da área; travessas a cada 55–85 m com um leve desvio (nada é reto demais).
   • Rua principal: prédios de madeira com FACHADA FALSA (alta e reta, típica do faroeste), varanda com calçada de tábuas, palanque de amarrar cavalo
     e placas gaúchas: Bolicho, Armazém de Secos e Molhados, Selaria, Ferraria, Hotel do Tropeiro, Erva-Mate, Barbearia, Farmácia, Correio, Delegacia…
   • No meio da rua principal: poço com sarilho; numa ponta, a igrejinha branca com sino; na outra, a porteira "VILA SANTANA" com cabeça de boi.
   • Galpão Crioulo de pedra, cancha de bocha, carroças, barris, cata-vento. Travessas com casinhas de tábua e chaminé.
   • Semente fixa: as "ruas aleatórias" saem sempre iguais (mude SANTANA.semente para sortear outra vila).
   ============================================================================================================ */
/* contorno real da Vila Santana / Raia (KML do Lucas, docs/vilas/vila-santana-raia.kml), [lat, lon] */
export const VILA_POLI = [[-28.97317417, -50.05858192], [-28.97317418, -50.05812022], [-28.9729049, -50.05725453], [-28.9726188, -50.05692749], [-28.97324151, -50.05573478], [-28.97386422, -50.05434967], [-28.97367908, -50.0540034], [-28.97243366, -50.05402267], [-28.97107043, -50.05284924], [-28.9710031, -50.052099], [-28.97012795, -50.05188743], [-28.9688321, -50.05338794], [-28.96778866, -50.05371497], [-28.96859653, -50.05500381], [-28.97033002, -50.05819707], [-28.97177734, -50.06065942], [-28.97383056, -50.06179452], [-28.97438597, -50.06133284]];
export const SANTANA = { semente: 1950, larguraRuaM: 9, distRaiaMinM: 48, passoTravessaM: [55, 85], compTravessaM: [70, 130] };
const PLACAS = ["BOLICHO", "ARMAZÉM · SECOS E MOLHADOS", "SELARIA", "FERRARIA", "HOTEL DO TROPEIRO", "ERVA-MATE · FUMO EM CORDA", "BARBEARIA", "FARMÁCIA", "CORREIO", "DELEGACIA", "ALFAIATARIA", "SAPATARIA", "PADARIA", "BOTEQUIM", "ARREIOS · ESPORAS", "CHARQUEADA"];
/* comércio da rua de cima: a rusticidade gaúcha (nomes genéricos, sem pessoas ou empresas reais) */
const COMERCIO = ["BOTECO", "BODEGA", "BOLICHO DO CAMPO", "SECOS E MOLHADOS", "CASA DE PASTO", "VENDA · ERVA E FUMO", "BAR DA ESQUINA", "BODEGA DA TROPA", "ARMAZÉM GERAL", "SELARIA", "CHAPÉUS · BOMBACHAS", "BOLICHO", "CANTINA", "FERRAGENS", "BILHAR · BOCHA", "COURO E LÃ", "QUITANDA", "BOTECO DO GALPÃO", "PENSÃO", "CUTELARIA · FACAS"];
const MADEIRAS = [0x8a6a48, 0x7a5a3a, 0x9a7f5e, 0xb8a080, 0xc9b38a, 0xa04a3a, 0x6f8a7a, 0xd8cfb8, 0x7d6b55];

export function criarVilaSantana(M,opts){return consome(prepararVilaSantana(M,opts));}
export function* prepararVilaSantana(M, { poli, raia }){
  const { cen } = M, G = new Group(), Y = (x, z) => cen.relevo(x, z);
  M.preparacao?.grupos.push(G);
  let sem = SANTANA.semente; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, ent = (a, b) => a + rnd() * (b - a), pick = (L) => L[Math.floor(rnd() * L.length)];
  /* área: o contorno real do KML do Lucas (mesmo deslocamento do polígono antigo "vila santana"); sem ele, o polígono antigo */
  const K = M.kml && M.kml.S, ev = K && K.poligonos.find(q => /santana/i.test(q.nome || "")), T = (ev && ev.T) || [0, 0];
  const real = VILA_POLI.map(([la, lo]) => { const w = latLonParaMundo(la, lo); return [w[0] + T[0], w[1] + T[1]]; });
  const P = inset(real.length > 2 ? real : poli, 8 * U), cx0 = P.reduce((s, p) => s + p[0], 0) / P.length, cz0 = P.reduce((s, p) => s + p[1], 0) / P.length;
  /* referencial da raia: u = ao longo da pista, n = perpendicular */
  const [A, B] = raia, Lr = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / Lr, uz = (B[1] - A[1]) / Lr, nx = -uz, nz = ux;
  const oDe = (x, z) => (x - A[0]) * nx + (z - A[1]) * nz;                                                     // distância com sinal até a linha da raia
  const longeRaia = (x, z, m) => { const s = (x - A[0]) * ux + (z - A[1]) * uz; return Math.abs(oDe(x, z)) > m * U || s < -40 * U || s > Lr + 40 * U; };
  /* rua principal: paralela à raia, do lado com mais espaço, passando perto do centro da área */
  let lado = Math.sign(oDe(cx0, cz0)) || 1; let oMain = Math.max(Math.abs(oDe(cx0, cz0)), SANTANA.distRaiaMinM * U) * lado;
  const ponto = (s, o) => [A[0] + ux * s + nx * o, A[1] + uz * s + nz * o];
  const sC = (cx0 - A[0]) * ux + (cz0 - A[1]) * uz;
  let s0 = sC, s1 = sC; for(let k = 0; k < 120; k++){ const p = ponto(s0 - 5 * U, oMain); if(!dentroPoli(P, p[0], p[1])) break; s0 -= 5 * U; } for(let k = 0; k < 120; k++){ const p = ponto(s1 + 5 * U, oMain); if(!dentroPoli(P, p[0], p[1])) break; s1 += 5 * U; }
  if(s1 - s0 < 120 * U){ lado = -lado; oMain = SANTANA.distRaiaMinM * U * lado; s0 = sC - 150 * U; s1 = sC + 150 * U; }
  const s0m = s0 + 10 * U, s1m = Math.min(s1, s0m + 420 * U);                                                   // no máximo ~420 m de rua principal
  const ruas = [], meia = SANTANA.larguraRuaM * U / 2;
  { const L = []; for(let s = s0m; s <= s1m; s += 6 * U){ const ond = Math.sin(s / (90 * U)) * 4 * U; L.push(ponto(s, oMain + ond)); } ruas.push({ pts: L, principal: true }); }
  /* RUA DE CIMA (pedido do Lucas, como a Av. Quinze de Novembro): paralela à principal, do lado contrário à raia, bem povoada como um centro —
     lojas, botecos, bodegas e bolichos colados uns nos outros, com cavalos amarrados nos palanques e gaúchos nas portas. */
  const oCima = oMain + lado * 62 * U; let c0 = sC, c1 = sC;
  for(let k = 0; k < 120; k++){ const p = ponto(c0 - 5 * U, oCima); if(!dentroPoli(P, p[0], p[1])) break; c0 -= 5 * U; } for(let k = 0; k < 120; k++){ const p = ponto(c1 + 5 * U, oCima); if(!dentroPoli(P, p[0], p[1])) break; c1 += 5 * U; }
  /* ruas REAIS do KML do Lucas (Av. 15 de Novembro = rua de cima do comércio · Rua 7 de Setembro) — se existirem, substituem a rua de cima sorteada */
  const realRua = (L) => { const W = L.map(([la, lo]) => { const w = latLonParaMundo(la, lo); return [w[0] + T[0], w[1] + T[1]]; }), o = [W[0]]; for(let i = 1; i < W.length; i++){ const a = W[i - 1], b = W[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for(let t = 6 * U; t < l; t += 6 * U) o.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); o.push(b); } return o; };
  if(ENTORNO_KML.rua15 && ENTORNO_KML.rua15.length > 1){ ruas.push({ pts: realRua(ENTORNO_KML.rua15), cima: true, nome: "Av. 15 de Novembro" }); }
  if(ENTORNO_KML.rua7 && ENTORNO_KML.rua7.length > 1){ ruas.push({ pts: realRua(ENTORNO_KML.rua7), cima2: true, nome: "Rua 7 de Setembro" }); }
  if(!ruas.some(r => r.cima) && c1 - c0 > 90 * U){ const L = []; for(let s = c0 + 8 * U; s <= Math.min(c1 - 8 * U, c0 + 380 * U); s += 6 * U){ L.push(ponto(s, oCima + Math.sin(s / (70 * U) + 1.3) * 3 * U)); } if(L.length > 10) ruas.push({ pts: L, cima: true }); }
  /* travessas: saem da principal com um leve desvio; só para o lado contrário à raia (ou para os dois, se couber) */
  const trav = []; for(let s = s0m + ent(30, 50) * U; s < s1m - 30 * U; s += ent(...SANTANA.passoTravessaM) * U){
    for(const sinal of [lado, -lado]){ const comp = ent(...SANTANA.compTravessaM) * U, ang = ent(-.15, .15), L = [];
      for(let t = 0; t <= comp; t += 6 * U){ const o = oMain + Math.sin(s / (90 * U)) * 4 * U + sinal * t, ss = s + Math.tan(ang) * t, p = ponto(ss, o); if(!dentroPoli(P, p[0], p[1]) || !longeRaia(p[0], p[1], 30)) break; L.push(p); }
      if(L.length > 4){ trav.push({ pts: L, s, sinal }); ruas.push({ pts: L }); } } }
  /* fita de terra que acompanha o relevo */
  function fita(L, w, cor, dy){ const pos = [], idx = []; for(let i = 0; i < L.length; i++){ const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, px = -tz / l, pz = tx / l;
      for(const s of [-1, 1]){ const x = L[i][0] + px * w * s, z = L[i][1] + pz * w * s; pos.push(x, Y(x, z) + dy, z); } if(i){ const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  const terra = new MeshStandardMaterial({ color: 0x9b7b55, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), sulco = new MeshStandardMaterial({ color: 0x7e6142, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for(const r of ruas){yield {fase:'ruas-vila'}; const pisoRua=new Mesh(fita(r.pts,meia,0,.14),terra);pisoRua.userData.pisoCaminhavel=true;G.add(pisoRua); for(const o of [-1.1, 1.1]){ const L = r.pts.map((p, i) => { const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(r.pts.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [p[0] - tz / l * o * U, p[1] + tx / l * o * U]; }); G.add(new Mesh(fita(L, .25 * U, 0, .17), sulco)); } }
  /* ---------- montagem dos prédios (geometrias juntadas por cor) ---------- */
  const tab = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); for(let y = 0; y < h; y += 16){ c.fillStyle = "rgba(0,0,0," + (.06 + Math.random() * .1) + ")"; c.fillRect(0, y, w, 16); c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, y + 15, w, 1); for(let k = 0; k < 3; k++){ c.fillStyle = "rgba(60,30,10,.18)"; c.fillRect(Math.random() * w, y + 3 + Math.random() * 10, 10 + Math.random() * 20, 1); } } }, { repeat: [1, 1] });
  tab.wrapS = tab.wrapT = RepeatWrapping;
  const geos = new Map(), add = (cor, g, comTab = false) => { const k = cor + (comTab ? "t" : ""); if(!geos.has(k)) geos.set(k, []); geos.get(k).push(g); };
  const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), v = new Vector3(), sc = new Vector3(1, 1, 1);
  const uvTab = (g, w, h) => { const uv = g.attributes.uv; for(let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, w / (3 * U)), uv.getY(i) * Math.max(1, h / (2 * U))); uv.needsUpdate = true; };
  /* caixa no referencial do prédio: (cx, cz) centro, yaw, y0 base; lx/lz deslocamentos locais (lz>0 = para a rua) */
  function bx(cor, cx, cz, yaw, y0, lx, ly, lz, w, h, d, comTab = false, rx = 0){ const g = new BoxGeometry(w, h, d); if(comTab) uvTab(g, Math.max(w, d), h); e.set(rx, yaw, 0); q.setFromEuler(e); const sx = Math.cos(yaw), sz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
    v.set(cx + sx * lx + fx * lz, y0 + ly + h / 2, cz + sz * lx + fz * lz); m4.compose(v, q, sc); g.applyMatrix4(m4); add(cor, g, comTab); }
  function cil(cor, x, y, z, r, h, seg = 8){ const g = new CylinderGeometry(r, r, h, seg); g.translate(x, y + h / 2, z); add(cor, g); }
  const colisores = [], ocup = [], placas = [], marcos = {},ruasL=[...ruas.map(r=>r.pts),...(M.estrada?.pts?.length?[M.estrada.pts]:[])];
  const livre = (x, z, r) => dentroPoli(P, x, z) && longeRaia(x, z, 28) && !ocup.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r);
  const livreReal = (x, z, r) => longeRaia(x, z, 28) && !ocup.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r);   // ruas reais podem sair do contorno
  const distRua = (x, z) => { let m = 1e18; for(const r of ruas) for(let i = 1; i < r.pts.length; i++){ const [ax, az] = r.pts[i - 1], [bx2, bz] = r.pts[i], vx = bx2 - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)); m = Math.min(m, Math.hypot(ax + vx * t - x, az + vz * t - z)); } return m; };
  function baseY(cx, cz, yaw, w, d){ let y = -1e9; const sx = Math.cos(yaw), sz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw); for(const [i, j] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) y = Math.max(y, Y(cx + sx * w / 2 * i + fx * d / 2 * j, cz + sz * w / 2 * i + fz * d / 2 * j)); return y; }
  function colide(cx, cz, w, d){ const r = Math.max(w, d) * .5; colisores.push({ x0: cx - r * .8, x1: cx + r * .8, z0: cz - r * .8, z1: cz + r * .8, peca: "Vila Santana" }); }
  /* prédio de faroeste: corpo de tábuas, telhado de duas águas, FACHADA FALSA na frente, varanda com calçada de tábuas e palanque */
  function faroeste(cx, cz, yaw, w, d, h, nome){
    const lote=encaixaLote(ruasL,{x:cx,z:cz,w:w+U,d:d+6*U,yaw},meia+1.5*U,{passo:U,max:30*U,livre:q=>livreReal(q.x,q.z,Math.max(w,d)*.45)});if(!lote)return false;cx=lote.x;cz=lote.z;yaw=lote.yaw;
    const cor = pick(MADEIRAS), y0 = baseY(cx, cz, yaw, w, d + 5 * U) + .05;
    bx(0x6b6258, cx, cz, yaw, y0 - 1.2 * U, 0, 0, 0, w + .3 * U, 1.2 * U, d + .3 * U);                            // base de pedra
    bx(cor, cx, cz, yaw, y0, 0, 0, 0, w, h, d, true);
    for(const s of [-1, 1]) bx(0x5c5a56, cx, cz, yaw, y0, s * w / 4, h + .55 * U * 0, 0, w / 2 + .5 * U, .18 * U, d + .8 * U, false, 0);   // telhado (chapas): duas águas simplificadas
    bx(0x5c5a56, cx, cz, yaw, y0 + h, 0, 0, 0, w + .6 * U, .25 * U, d + .8 * U);
    const ff = h + ent(2, 3.2) * U; bx(cor, cx, cz, yaw, y0, 0, 0, d / 2 + .1 * U, w + .2 * U, ff, .3 * U, true);   // fachada falsa
    bx(0x4a3a28, cx, cz, yaw, y0 + ff, 0, 0, d / 2 + .15 * U, w + .5 * U, .3 * U, .5 * U);                     // cornija
    bx(0x2a2622, cx, cz, yaw, y0, 0, 0, d / 2 + .3 * U, 1.6 * U, 2.6 * U, .1 * U);                              // porta
    for(const s of [-1, 1]) bx(0x2f3a40, cx, cz, yaw, y0 + 1 * U, s * w * .3, 0, d / 2 + .3 * U, 1.6 * U, 1.5 * U, .08 * U);   // vitrines
    bx(0x7a5f40, cx, cz, yaw, y0 + .35 * U, 0, 0, d / 2 + 1.5 * U, w + .4 * U, .15 * U, 3 * U, true);           // calçada de tábuas
    for(const s of [-1, -.33, .33, 1]) bx(0x4a3a28, cx, cz, yaw, y0 + .5 * U, s * (w / 2), 0, d / 2 + 2.85 * U, .2 * U, 2.7 * U, .2 * U);   // postes da varanda
    bx(0x5c5a56, cx, cz, yaw, y0 + 3.2 * U, 0, 0, d / 2 + 1.6 * U, w + .6 * U, .15 * U, 3.3 * U, false, -.12);   // telhado da varanda
    for(const s of [-.3, .3]) bx(0x3d2e1e, cx, cz, yaw, y0 - .4 * U, s * w, 0, d / 2 + 4.6 * U, .2 * U, 1.3 * U, .2 * U);   // palanque de amarrar cavalo
    bx(0x3d2e1e, cx, cz, yaw, y0 + .8 * U, 0, 0, d / 2 + 4.6 * U, w * .6 + .2 * U, .15 * U, .15 * U);
    if(nome){ const sx = Math.cos(yaw), sz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw); placas.push({ nome, x: cx + fx * (d / 2 + .3 * U), z: cz + fz * (d / 2 + .3 * U), y: y0 + h + (ff - h) * .5, yaw, w: Math.min(w * .9, 9 * U) }); void sx; void sz; }
    colide(cx, cz, w, d); ocup.push([cx, cz, Math.max(w, d) * .62]);
  }
  /* casinha de tábuas com chaminé (travessas) */
  function casinha(cx, cz, yaw, w, d){
    const lote=encaixaLote(ruasL,{x:cx,z:cz,w:w+U,d:d+U,yaw},meia+1.5*U,{passo:U,max:30*U,livre:q=>livre(q.x,q.z,Math.max(w,d)*.45)});if(!lote)return false;cx=lote.x;cz=lote.z;yaw=lote.yaw;
    const cor = pick(MADEIRAS), y0 = baseY(cx, cz, yaw, w, d) + .05, h = 3.2 * U;
    bx(0x6b6258, cx, cz, yaw, y0 - 1 * U, 0, 0, 0, w + .2 * U, 1 * U, d + .2 * U); bx(cor, cx, cz, yaw, y0, 0, 0, 0, w, h, d, true);
    const ang = .55, lado2 = w / 2 / Math.cos(ang) + .3 * U; for(const s of [-1, 1]){ const g = new BoxGeometry(lado2, .15 * U, d + .7 * U); g.rotateZ(s * -ang); g.translate(s * w / 4, y0 + h + Math.tan(ang) * w / 4, 0); e.set(0, yaw, 0); q.setFromEuler(e); m4.compose(v.set(cx, 0, cz), q, sc); g.applyMatrix4(m4); add(pick([0x8a3a2a, 0x5c5a56, 0x6a4a30]), g); }
    bx(0x2a2622, cx, cz, yaw, y0, 0, 0, d / 2 + .05 * U, 1.2 * U, 2.3 * U, .08 * U); bx(0x2f3a40, cx, cz, yaw, y0 + 1.1 * U, w * .28, 0, d / 2 + .05 * U, 1 * U, 1 * U, .08 * U);
    bx(0x6b6258, cx, cz, yaw, y0 + h * .6, -w * .32, 0, -d * .2, .7 * U, h * .9, .7 * U);                         // chaminé de pedra
    colide(cx, cz, w, d); ocup.push([cx, cz, Math.max(w, d) * .62]);
  }
  /* SALÃO PAROQUIAL (Street View do Lucas, R. São João × Av. Primeiro de Maio): salão comprido branco com barrado vinho, telhado de duas águas,
     janelas escuras e portas marrons; colada nele a capelinha com fachada de frontão e a torre de sino de concreto (armação aberta). Fica ao lado da raia. */
  { const la = -28.971544, lo = -50.058564, w0 = latLonParaMundo(la, lo); let cx = w0[0] + T[0], cz = w0[1] + T[1];
    const o = oDe(cx, cz), sg = Math.sign(o) || 1; if(Math.abs(o) < 26 * U){ cx += nx * sg * (26 * U - Math.abs(o)); cz += nz * sg * (26 * U - Math.abs(o)); }
    const yaw = Math.atan2(-nx * sg, -nz * sg), Lh = 34 * U, Wh = 13 * U, Hh = 5 * U, y0 = baseY(cx, cz, yaw, Lh, Wh) + .05;     // frente (lz>0) virada para a raia
    const branco = 0xf1ede3, vinho = 0x7a2a22, telha = 0x9a9890;
    bx(0x6b6258, cx, cz, yaw, y0 - 1 * U, 0, 0, 0, Lh + .3 * U, 1 * U, Wh + .3 * U); bx(branco, cx, cz, yaw, y0, 0, 0, 0, Lh, Hh, Wh); bx(vinho, cx, cz, yaw, y0, 0, 0, 0, Lh + .06 * U, .9 * U, Wh + .06 * U);
    for(const s of [-1, 1]){ const g = new BoxGeometry(Lh + 1 * U, .2 * U, Wh / 2 / Math.cos(.38) + .8 * U); g.rotateX(s * .38); g.translate(0, y0 + Hh + Math.tan(.38) * Wh / 4, s * Wh / 4); e.set(0, yaw + Math.PI / 2, 0); q.setFromEuler(e); m4.compose(v.set(cx, 0, cz), q, sc); g.applyMatrix4(m4); add(telha, g); }
    for(let k = -3; k <= 3; k++){ if(k === 0 || k === 2) { bx(0x5a3a22, cx, cz, yaw, y0, k * 4.6 * U, 0, Wh / 2 + .06 * U, 1.8 * U, 2.8 * U, .1 * U); continue; } bx(0x2f3438, cx, cz, yaw, y0 + 1.5 * U, k * 4.6 * U, 0, Wh / 2 + .06 * U, 1.7 * U, 1.4 * U, .08 * U); }
    /* CAPELA SANTA ANA (pedido do Lucas): ampliada em GÓTICO — pedra basáltica escura, madeira nobre com detalhes dourados, torre ALTA e ESTREITA de
       3 andares com o sino e flecha, vitrais altos em arco ogival com desenhos católicos coloridos: a única coisa realmente colorida em 1950. */
    const ex = Lh / 2 + 6.5 * U, Wc = 10 * U, Dc = 17 * U, Hc = 9 * U, bas = 0x34302c, bas2 = 0x403a34, madeira = 0x5a3418, ouro = 0xc09a3a;
    const pedra = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#3a3632"; c.fillRect(0, 0, w, h); for(let r = 0; r < 8; r++){ let x = -(r % 2) * 10; while(x < w){ const bw = 14 + Math.random() * 16; c.fillStyle = ["#44403a", "#2e2b28", "#4c4741", "#383430"][Math.floor(Math.random() * 4)]; c.fillRect(x + 1, r * 16 + 1, bw - 2, 14); x += bw; } } }, { repeat: [1, 1] }); pedra.wrapS = pedra.wrapT = RepeatWrapping;
    const capela = new Group(), yc = baseY(cx - Math.cos(yaw) * ex, cz + Math.sin(yaw) * ex, yaw, Wc, Dc) + .05; capela.position.set(cx - Math.cos(yaw) * ex, yc, cz + Math.sin(yaw) * ex); capela.rotation.y = yaw; G.add(capela);
    const mPedra = new MeshStandardMaterial({ map: pedra, color: 0xffffff, roughness: .95 }), mTelh = new MeshStandardMaterial({ color: 0x24272b, roughness: .7, metalness: .2 }), mMad = new MeshStandardMaterial({ color: madeira, roughness: .5 }), mOuro = new MeshStandardMaterial({ color: ouro, roughness: .35, metalness: .7 });
    const caixaC = (m, w, h, d, x, y, z, rx = 0, rz = 0) => { const o = new Mesh(new BoxGeometry(w, h, d), m); if(m === mPedra) uvTab(o.geometry, Math.max(w, d), h); o.position.set(x, y + h / 2, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; capela.add(o); return o; };
    caixaC(mPedra, Wc + .6 * U, 1.2 * U, Dc + .6 * U, 0, -1.2 * U, 0); caixaC(mPedra, Wc, Hc, Dc, 0, 0, 0);
    const ang = 1.0, lt = Wc / 2 / Math.cos(ang) + .5 * U; for(const sg of [-1, 1]) { const t = caixaC(mTelh, lt, .3 * U, Dc + 1 * U, sg * Wc / 4, Hc + Math.tan(ang) * Wc / 4 - .15 * U, 0, 0, -sg * ang); void t; }   // telhado íngreme
    const frontao = new Mesh(new ConeGeometry(Wc / 2 * 1.08, Math.tan(ang) * Wc / 2 * 1.04, 3, 1), mPedra); frontao.scale.z = .08; frontao.position.set(0, Hc + Math.tan(ang) * Wc / 4, Dc / 2 + .05 * U); capela.add(frontao);
    for(const sg of [-1, 1]) for(let k = 0; k < 4; k++) caixaC(mPedra, .9 * U, Hc * .8, 1 * U, sg * (Wc / 2 + .4 * U), 0, -Dc / 2 + (k + .5) * Dc / 4);   // contrafortes
    /* vitrais: arco ogival com santos, cruz, cálice e pombas em cores fortes (emissivos para brilharem mesmo no sépia de 1950) */
    const vitral = (seed) => canvasTex(128, 320, (c, w, h) => { const cores = ["#ff2a2a", "#2a5aff", "#ffd21a", "#1ab84a", "#a21aff", "#ff7a1a", "#1ad0ff"]; c.clearRect(0, 0, w, h);
        c.save(); c.beginPath(); c.moveTo(0, h); c.lineTo(0, 110); c.quadraticCurveTo(0, 0, w / 2, 0); c.quadraticCurveTo(w, 0, w, 110); c.lineTo(w, h); c.closePath(); c.clip();
        for(let y = 0; y < h; y += 20) for(let x = 0; x < w; x += 20){ c.fillStyle = cores[(x / 20 + y / 20 * 3 + seed) % cores.length]; c.fillRect(x, y, 20, 20); }
        c.fillStyle = "#fff6c8"; c.beginPath(); c.arc(w / 2, 120, 26, 0, 7); c.fill(); c.fillStyle = cores[(seed + 2) % 7]; c.fillRect(w / 2 - 22, 150, 44, 110); c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(w / 2, 120, 16, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.fillRect(w / 2 - 4, 40, 8, 40); c.fillRect(w / 2 - 14, 52, 28, 7);
        c.strokeStyle = "#1a1410"; c.lineWidth = 4; for(let y = 0; y < h; y += 20){ c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for(let x = 0; x < w; x += 20){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.restore();
        c.strokeStyle = "#5a3418"; c.lineWidth = 8; c.beginPath(); c.moveTo(4, h); c.lineTo(4, 110); c.quadraticCurveTo(4, 4, w / 2, 4); c.quadraticCurveTo(w - 4, 4, w - 4, 110); c.lineTo(w - 4, h); c.stroke(); }, { repeat: [1, 1] });
    for(const sg of [-1, 1]) for(let k = 0; k < 3; k++){ const tx = vitral(k * 2 + (sg > 0 ? 1 : 0)), m = new MeshStandardMaterial({ userData: { semSepia: true }, map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .9, transparent: true, alphaTest: .3, side: 2 });
      const pl = new Mesh(new PlaneGeometry(1.5 * U, 5.2 * U), m); pl.position.set(sg * (Wc / 2 + .06 * U), 1.6 * U + 2.6 * U, -Dc / 2 + (k + 1) * Dc / 4); pl.rotation.y = sg * Math.PI / 2; capela.add(pl); }
    { const tx = vitral(5), m = new MeshStandardMaterial({ userData: { semSepia: true }, map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .9, transparent: true, alphaTest: .3, side: 2 }); const pl = new Mesh(new PlaneGeometry(2 * U, 4.2 * U), m); pl.position.set(0, Hc + .4 * U, Dc / 2 + .12 * U); capela.add(pl); }   // vitral do frontão
    /* porta ogival de madeira nobre com moldura dourada */
    caixaC(mMad, 2.6 * U, 4.2 * U, .25 * U, 0, 0, Dc / 2 + .1 * U); caixaC(mOuro, 3 * U, .2 * U, .3 * U, 0, 4.2 * U, Dc / 2 + .12 * U); for(const sg of [-1, 1]) caixaC(mOuro, .18 * U, 4.2 * U, .3 * U, sg * 1.4 * U, 0, Dc / 2 + .12 * U);
    { const ap = new Mesh(new ConeGeometry(1.5 * U, 1.6 * U, 3, 1), mMad); ap.scale.z = .1; ap.position.set(0, 5.0 * U, Dc / 2 + .12 * U); capela.add(ap); }
    caixaC(mOuro, .25 * U, 2.6 * U, .25 * U, 0, Hc + Math.tan(ang) * Wc / 2, Dc / 2); caixaC(mOuro, 1.4 * U, .25 * U, .25 * U, 0, Hc + Math.tan(ang) * Wc / 2 + 1.7 * U, Dc / 2);   // cruz do frontão
    /* TORRE alta e estreita, 3 andares, no canto da frente (lado oeste, como na foto) */
    const Tw = 3.6 * U, txx = -Wc / 2 - Tw / 2 + .2 * U, tzz = Dc / 2 - Tw / 2, andar = 6.5 * U;
    for(let a = 0; a < 3; a++){ caixaC(mPedra, Tw, andar, Tw, txx, a * andar, tzz); caixaC(a === 2 ? mOuro : mMad, Tw + .4 * U, .35 * U, Tw + .4 * U, txx, (a + 1) * andar - .2 * U, tzz); }
    for(let a = 0; a < 2; a++){ const tx = vitral(a + 3), m = new MeshStandardMaterial({ userData: { semSepia: true }, map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .9, transparent: true, alphaTest: .3, side: 2 }); const pl = new Mesh(new PlaneGeometry(1 * U, 3.2 * U), m); pl.position.set(txx, a * andar + 1.6 * U + 1.4 * U, tzz + Tw / 2 + .06 * U); capela.add(pl); }
    for(const [ox, oz, ry] of [[0, Tw / 2 + .05 * U, 0], [0, -Tw / 2 - .05 * U, Math.PI], [Tw / 2 + .05 * U, 0, Math.PI / 2], [-Tw / 2 - .05 * U, 0, -Math.PI / 2]]){ const ab = new Mesh(new PlaneGeometry(1.5 * U, 3.4 * U), new MeshStandardMaterial({ color: 0x0c0a08 })); ab.position.set(txx + ox, 2 * andar + 2.6 * U, tzz + oz); ab.rotation.y = ry; capela.add(ab); }   // vãos do sino
    { const sino = new Mesh(new CylinderGeometry(.35 * U, .8 * U, 1.1 * U, 12), mOuro); sino.position.set(txx, 2 * andar + 3.4 * U, tzz); capela.add(sino); }
    { const fl = new Mesh(new ConeGeometry(Tw * .75, 7 * U, 4), mTelh); fl.rotation.y = Math.PI / 4; fl.position.set(txx, 3 * andar + 3.5 * U, tzz); capela.add(fl); caixaC(mOuro, .2 * U, 2.2 * U, .2 * U, txx, 3 * andar + 7 * U, tzz); caixaC(mOuro, 1.1 * U, .2 * U, .2 * U, txx, 3 * andar + 8.4 * U, tzz); }
    const ccx = capela.position.x, ccz = capela.position.z; marcos.capela = [ccx, ccz]; marcos.salao = [cx, cz]; colide(ccx, ccz, Wc + 3 * U, Dc); ocup.push([ccx, ccz, 13 * U]);
    placas.push({ nome: "CAPELA SANTA ANA", x: ccx + Math.sin(yaw) * (Dc / 2 + .3 * U), z: ccz + Math.cos(yaw) * (Dc / 2 + .3 * U), y: yc + 6.3 * U, yaw, w: 6.5 * U });
    colide(cx, cz, Lh, Wh); ocup.push([cx, cz, 20 * U]); 
    placas.push({ nome: "SALÃO PAROQUIAL", x: cx + Math.sin(yaw) * (Wh / 2 + .1 * U), z: cz + Math.cos(yaw) * (Wh / 2 + .1 * U), y: y0 + Hh - .8 * U, yaw, w: 8 * U }); }
  /* ---------- rua principal: fachadas dos dois lados ---------- */
  const R0 = ruas[0].pts, nomes = PLACAS.slice(); let ni = 0;
  for(const sinal of [1, -1]){ for(let i = 3; i < R0.length - 3; i += 0){yield {fase:'fachadas-vila'};
      const a = R0[i - 1], b = R0[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, px = -tz / l * sinal, pz = tx / l * sinal;
      const w = ent(9, 13) * U, d = ent(11, 15) * U, off = meia + 4.8 * U + d / 2, cx = R0[i][0] + px * off, cz = R0[i][1] + pz * off, yaw = Math.atan2(-px, -pz);
      if(livre(cx, cz, Math.max(w, d) * .55) && distRua(cx, cz) > off - 1 * U && rnd() > .12) faroeste(cx, cz, yaw, w, d, ent(4.6, 6) * U, nomes[ni++ % nomes.length]);
      i += Math.max(2, Math.round((w + ent(1.5, 5) * U) / (6 * U))); } }
  /* rua de cima: comércio colado, dos dois lados (quase sem vãos) */
  const cavalosAmarrados = []; let nc = 0;
  for(const RC of ruas.filter(r => r.cima || r.cima2)){ const L = RC.pts;
    for(const sinal of [1, -1]){ for(let i = 2; i < L.length - 2; i += 0){yield {fase:'comercios-vila'};
      const a = L[i - 1], b = L[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, px = -tz / l * sinal, pz = tx / l * sinal;
      const w = ent(7.5, 10.5) * U, d = ent(10, 13) * U, off = meia + 4.8 * U + d / 2, cx = L[i][0] + px * off, cz = L[i][1] + pz * off, yaw = Math.atan2(-px, -pz);
      if((RC.nome ? livreReal(cx, cz, Math.max(w, d) * .45) : livre(cx, cz, Math.max(w, d) * .45)) && distRua(cx, cz) > off - 1 * U){ faroeste(cx, cz, yaw, w, d, ent(4.4, 6.4) * U, RC.cima2 && nc % 2 ? PLACAS[nc++ % PLACAS.length] : COMERCIO[nc++ % COMERCIO.length]);
        if(rnd() < .45) cavalosAmarrados.push({ x: cx + Math.sin(yaw) * (d / 2 + 5.6 * U) + Math.cos(yaw) * ent(-1.5, 1.5) * U, z: cz + Math.cos(yaw) * (d / 2 + 5.6 * U) - Math.sin(yaw) * ent(-1.5, 1.5) * U, yaw: yaw + Math.PI / 2 * (rnd() < .5 ? 1 : -1) }); }
      i += Math.max(1, Math.round((w + ent(.3, 1.2) * U) / (6 * U))); } } }
  /* travessas: casinhas */
  for(const t of trav){ const L = t.pts; for(let i = 2; i < L.length - 1; i += 2){ for(const sinal of [1, -1]){ yield {fase:'casas-vila'};if(rnd() < .3) continue;
      const a = L[i - 1], b = L[Math.min(L.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, px = -tz / l * sinal, pz = tx / l * sinal, w = ent(6.5, 8.5) * U, d = ent(6.5, 8) * U, off = meia + 3 * U + d / 2;
      const cx = L[i][0] + px * off + tx / l * ent(-2, 2) * U, cz = L[i][1] + pz * off + tz / l * ent(-2, 2) * U; if(livre(cx, cz, Math.max(w, d) * .55) && distRua(cx, cz) > off - 1 * U) casinha(cx, cz, Math.atan2(-px, -pz), w, d); } } }
  /* marcos: poço no meio da principal, igrejinha numa ponta, porteira na outra, galpão crioulo, cancha de bocha, carroças, cata-vento */
  const meio = R0[Math.floor(R0.length / 2)], fim = R0[R0.length - 1], ini = R0[0], dirP = Math.atan2(fim[0] - ini[0], fim[1] - ini[1]);
  { const [x, z] = meio, y = Y(x, z); cil(0x6b6258, x, y, z, 1.2 * U, 1 * U, 12); for(const s of [-1, 1]) bx(0x4a3a28, x, z, dirP, y, s * 1.1 * U, 0, 0, .2 * U, 2.6 * U, .2 * U); bx(0x4a3a28, x, z, dirP, y + 2.4 * U, 0, 0, 0, 2.5 * U, .15 * U, .15 * U); bx(0x5c5a56, x, z, dirP, y + 2.6 * U, 0, 0, 0, 2.8 * U, .1 * U, 2 * U); colisores.push({ x0: x - 1.3 * U, x1: x + 1.3 * U, z0: z - 1.3 * U, z1: z + 1.3 * U, peca: "poço" }); }
  { const ox = ini[0] - Math.sin(dirP) * 6 * U, oz = ini[1] - Math.cos(dirP) * 6 * U, y = Y(ox, oz); for(const s of [-1, 1]) bx(0x3d2e1e, ox, oz, dirP, y, s * (meia + .6 * U), 0, 0, .5 * U, 5.5 * U, .5 * U); bx(0x3d2e1e, ox, oz, dirP, y + 5.3 * U, 0, 0, 0, meia * 2 + 2 * U, .5 * U, .5 * U);
    bx(0xd8cfb8, ox, oz, dirP, y + 5.9 * U, 0, 0, 0, 1 * U, .8 * U, .4 * U); for(const s of [-1, 1]) bx(0xd8cfb8, ox, oz, dirP, y + 6.3 * U, s * .7 * U, 0, 0, .9 * U, .15 * U, .15 * U, false, 0);   // cabeça de boi (caveira com chifres)
    placas.push({ nome: "VILA SANTANA", x: ox, z: oz, y: y + 4.4 * U, yaw: dirP + Math.PI, w: 7 * U, porteira: true }); }
  { const ex = fim[0] + Math.sin(dirP) * 12 * U, ez = fim[1] + Math.cos(dirP) * 12 * U; if(dentroPoli(P, ex, ez)){ const y0 = baseY(ex, ez, dirP, 7 * U, 12 * U) + .05; bx(0xf2efe6, ex, ez, dirP + Math.PI, y0, 0, 0, 0, 7 * U, 4.5 * U, 12 * U); bx(0x8a3a2a, ex, ez, dirP + Math.PI, y0 + 4.5 * U, 0, 0, 0, 7.6 * U, .3 * U, 12.6 * U); bx(0xf2efe6, ex, ez, dirP + Math.PI, y0, 0, 0, 6 * U, 2.6 * U, 8 * U, 2.6 * U);
      bx(0x8a3a2a, ex, ez, dirP + Math.PI, y0 + 8 * U, 0, 0, 6 * U, 3 * U, .3 * U, 3 * U); bx(0x2a2622, ex, ez, dirP + Math.PI, y0 + 8.3 * U, 0, 0, 6 * U, .25 * U, 1.6 * U, .25 * U); bx(0x2a2622, ex, ez, dirP + Math.PI, y0 + 8.9 * U, 0, 0, 6 * U, 1 * U, .25 * U, .25 * U); bx(0x8a6a2a, ex, ez, dirP + Math.PI, y0 + 5.6 * U, 0, 0, 7.31 * U, .9 * U, .9 * U, .2 * U);
      colide(ex, ez, 7 * U, 12 * U); ocup.push([ex, ez, 9 * U]); placas.push({ nome: "CAPELA", x: ex - Math.sin(dirP) * 7.4 * U, z: ez - Math.cos(dirP) * 7.4 * U, y: y0 + 3.2 * U, yaw: dirP + Math.PI, w: 3.5 * U }); } }
  /* galpão crioulo de pedra (num terreno livre perto do poço) e cancha de bocha */
  for(let k = 0; k < 60; k++){yield {fase:'marcos-vila'}; const sgn = k % 2 ? 1 : -1, o = meia + ent(14, 30) * U, i = Math.floor(R0.length * ent(.3, .7)), a = R0[i - 1], b = R0[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, px = -tz / l * sgn, pz = tx / l * sgn, cx = R0[i][0] + px * o, cz = R0[i][1] + pz * o;
    if(!livre(cx, cz, 12 * U) || distRua(cx, cz) < 12 * U) continue; const yaw = Math.atan2(-px, -pz), y0 = baseY(cx, cz, yaw, 18 * U, 11 * U) + .05;
    bx(0x857c70, cx, cz, yaw, y0 - .8 * U, 0, 0, 0, 18 * U, 4.2 * U, 11 * U); for(const s of [-1, 1]){ const g = new BoxGeometry(18.8 * U, .25 * U, 7 * U); g.rotateX(s * .5); g.translate(0, y0 + 3.4 * U + 1.6 * U, s * 2.8 * U); e.set(0, yaw, 0); q.setFromEuler(e); m4.compose(v.set(cx, 0, cz), q, sc); g.applyMatrix4(m4); add(0x6a4a30, g); }
    bx(0x2a2622, cx, cz, yaw, y0, 0, 0, 5.55 * U, 3 * U, 2.8 * U, .1 * U); placas.push({ nome: "GALPÃO CRIOULO", x: cx + Math.sin(yaw) * 5.6 * U, z: cz + Math.cos(yaw) * 5.6 * U, y: y0 + 3.3 * U, yaw, w: 7 * U });
    colide(cx, cz, 18 * U, 11 * U); ocup.push([cx, cz, 12 * U]);
    const bxp = cx + Math.cos(yaw) * 16 * U, bzp = cz - Math.sin(yaw) * 16 * U; if(livre(bxp, bzp, 6 * U)){ const yb = Y(bxp, bzp); bx(0xb8a27a, bxp, bzp, yaw, yb, 0, 0, 0, 3 * U, .12 * U, 14 * U); for(const s of [-1, 1]) bx(0x4a3a28, bxp, bzp, yaw, yb, s * 1.6 * U, 0, 0, .2 * U, .4 * U, 14.4 * U); ocup.push([bxp, bzp, 7 * U]); }
    break; }
  /* carroças, barris e cata-vento */
  for(let k = 0, n = 0; k < 40 && n < 5; k++){ const i = 2 + Math.floor(rnd() * (R0.length - 4)), sgn = rnd() < .5 ? 1 : -1, a = R0[i - 1], b = R0[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, x = R0[i][0] - tz / l * sgn * (meia - 1.5 * U), z = R0[i][1] + tx / l * sgn * (meia - 1.5 * U);
    if(ocup.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] * .7)) continue; n++; const yaw = Math.atan2(tx, tz), y = Y(x, z);
    bx(0x7a5a3a, x, z, yaw, y + 1 * U, 0, 0, 0, 1.6 * U, .7 * U, 3 * U, true); for(const s of [-1, 1]){ const g = new CylinderGeometry(.9 * U, .9 * U, .15 * U, 12); g.rotateZ(Math.PI / 2); g.translate(s * .95 * U, .9 * U, 0); e.set(0, yaw, 0); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc); g.applyMatrix4(m4); add(0x3d2e1e, g); }
    bx(0x5a4028, x, z, yaw, y + .9 * U, 0, 0, 2.6 * U, .15 * U, .15 * U, 2.4 * U); cil(0x6a4a30, x + Math.cos(yaw) * 1.6 * U, y, z - Math.sin(yaw) * 1.6 * U, .45 * U, 1 * U, 10); colisores.push({ x0: x - 1.6 * U, x1: x + 1.6 * U, z0: z - 1.6 * U, z1: z + 1.6 * U, peca: "carroça" }); }
  for(let k = 0; k < 30; k++){ const p = [cx0 + ent(-120, 120) * U, cz0 + ent(-120, 120) * U]; if(!livre(p[0], p[1], 4 * U) || distRua(p[0], p[1]) < 10 * U) continue; const y = Y(p[0], p[1]);
    for(const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){ const g = new CylinderGeometry(.08 * U, .14 * U, 9 * U, 4); g.rotateZ(a * .08); g.rotateX(b * .08); g.translate(p[0] + a * .9 * U, y + 4.5 * U, p[1] + b * .9 * U); add(0x5a5650, g); }
    for(let i = 0; i < 12; i++){ const g = new BoxGeometry(.25 * U, 1.4 * U, .05 * U); g.translate(0, .9 * U, 0); g.rotateZ(i * Math.PI / 6); g.translate(p[0], y + 9.3 * U, p[1] + .5 * U); add(0xb8b2a6, g); } ocup.push([p[0], p[1], 3 * U]); break; }
  for(const [k,lista]of geos){yield {fase:'malhas-vila'}; const tem = k.endsWith("t"), cor = parseInt(k); const g = mergeGeometries(lista); lista.forEach(x => x.dispose()); const m = new Mesh(g, new MeshStandardMaterial({ color: cor, roughness: .92, map: tem ? tab : null })); m.castShadow = true; m.receiveShadow = true; G.add(m); }
  /* placas (letreiros pintados à mão) */
  for(const p of placas){yield {fase:'letreiros-vila'}; const tex = texPlacaHD(512, 112, (c, w, h) => { c.fillStyle = p.porteira ? "#3d2a17" : "#e9dcc0"; c.fillRect(0, 0, w, h); c.strokeStyle = p.porteira ? "#d9c08a" : "#5a3a1a"; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = p.porteira ? "#f0dca8" : "#4a2a12"; c.textAlign = "center"; c.font = "bold " + (p.nome.length > 18 ? 34 : 50) + "px Georgia"; c.fillText(p.nome, w / 2, h / 2 + 16); });
    const pl = placaLegivel(tex, p.w, p.w * .22, { verso: tex, cor: 0x3a2a1a }); pl.position.set(p.x, p.y, p.z); pl.rotation.y = p.yaw; G.add(pl); }
  /* sem mato nas ruas e terrenos: células de 4 m (ruas ±(meia+8 m), prédios) */
  const VB = M.vegetacao && M.vegetacao.base, CS = 4 * U, occ = new Set(), marca = (x, z) => occ.add(Math.floor(x / CS) + "," + Math.floor(z / CS));
  for(const r of ruas)for(const [x,z] of r.pts){yield {fase:'limpeza-ruas-vila'}; for(let a = -(meia + 8 * U); a <= meia + 8 * U; a += CS * .5) for(let b = -(meia + 8 * U); b <= meia + 8 * U; b += CS * .5) marca(x + a, z + b); }
  for(const [x,z,r] of ocup){yield {fase:'limpeza-terrenos-vila'}; for(let a = -r - 4 * U; a <= r + 4 * U; a += CS * .5) for(let b = -r - 4 * U; b <= r + 4 * U; b += CS * .5) marca(x + a, z + b); }
  const semMato = (x, z) => occ.has(Math.floor(x / CS) + "," + Math.floor(z / CS)); if(VB && VB.excluir){ VB.excluir.push(semMato);if(M.vegetacao.solicitaRegeneracao)M.vegetacao.solicitaRegeneracao();else try{ ["capim", "samambaias", "arvores"].forEach(k => M.vegetacao[k] && M.vegetacao[k].regenera && M.vegetacao[k].regenera()); }catch(_){ /* mato regenera depois */ } }
  /* ---------- GAÚCHOS da vila (no estilo do Seu Anselmo) e TROPEIROS com 3 mulas ---------- */
  const GENTE = [
    { id: "v-honorio", nome: "Seu Honório", papel: "Bolicheiro", camisa: 0xd8cdb6, bombacha: 0x4a4038, chapeu: 0x2e2822, lenco: 0x8b2a22, poncho: null, barba: true, pele: 0xc69872 },
    { id: "v-tiao", nome: "Tião", papel: "Domador", camisa: 0x9a8a70, bombacha: 0xc2b49a, chapeu: 0x3a2e24, lenco: 0xe8dcc0, poncho: 0x6a3a2a, pele: 0xa07050 },
    { id: "v-lauro", nome: "Lauro", papel: "Ferreiro", camisa: 0x6f6458, bombacha: 0x3b3c39, chapeu: 0x55463a, lenco: 0xd2c9ae, poncho: null, pele: 0xb58a67 },
    { id: "v-bento", nome: "Bento", papel: "Peão de estância", camisa: 0xc5bda4, bombacha: 0x756651, chapeu: 0x302a24, lenco: 0xe0d8bd, poncho: 0x4a5a6a, pele: 0x9d7050 },
    { id: "v-otacilio", nome: "Seu Otacílio", papel: "Seleiro", camisa: 0xe2d8c2, bombacha: 0x5a4a3a, chapeu: 0x6a5a44, lenco: 0x2a3a5a, poncho: null, barba: true, pele: 0xd1a17d },
    { id: "v-genaro", nome: "Genaro", papel: "Carreteiro", camisa: 0x827462, bombacha: 0xc4b595, chapeu: 0x322e29, lenco: 0xe9ddc0, poncho: 0x7a6a4a, pele: 0xc69872 },
    { id: "v-arlindo", nome: "Arlindo", papel: "Morador", camisa: 0xddd3bd, bombacha: 0x3b4342, chapeu: 0x75634b, lenco: 0x8b3c32, poncho: null, pele: 0x93654d },
    { id: "v-silvino", nome: "Silvino", papel: "Tocador de gaita", camisa: 0xa4977e, bombacha: 0xd7c8a7, chapeu: 0x55432f, lenco: 0xf0e4c8, poncho: 0x5a2a2a, pele: 0xbe8a64 } ];
  const TROPEIROS = [
    { id: "t-zeca", nome: "Zeca", papel: "Tropeiro", camisa: 0xc8bea8, bombacha: 0x5a4c3c, chapeu: 0x2a241e, lenco: 0xe0d6bc, poncho: 0x7c6a52, barba: true, pele: 0xb07a52 },
    { id: "t-mano", nome: "Mano Velho", papel: "Tropeiro", camisa: 0x8a7c66, bombacha: 0xbcae90, chapeu: 0x3a3028, lenco: 0x8a2a20, poncho: 0x5c4c3c, barba: true, pele: 0x9a6a48 } ];
  const FALAS = ["Buenas, vivente! Chegue e se aprochegue.", "Bah, que sol lindo pra uma carreira na raia, tchê.", "Mate tá pronto, quer uma cuia?", "Cuidado com a mula lunanca da tropa do Zeca.", "Domingo tem carreira de cancha reta. Aposta é no tordilho!", "Aqui na Santana todo mundo se conhece pelo cavalo."];
  const pessoas = [], hots = [];
  function* poeGaucho(d, x, z, rumo, anda){ d={...d,camisa:PILCHAS[pessoas.length%3],poncho:d.poncho?PILCHAS[(pessoas.length+1)%3]:null};let p; try{ p = yield* prepararGaucho(M.H, d); }catch(err){ return null; } p.g.position.set(x, Y(x, z) + .05, z); p.g.rotation.y = rumo; G.add(p.g);
    const o = { p, d, x, z, rumo, anda, t: rnd() * 10, dir: 1, ini: null, fim: null }; pessoas.push(o);
    { const h = { id: "vs-" + d.id, x, z, r: 3 * U, rotulo: () => d.nome + " · " + d.papel, acao: () => {o.conversa=o.t+5;if(o.tropa)tropa.pausa=5; if(M.terminal) M.terminal.msg("info", d.nome + ": “" + pick(FALAS) + "”"); if(M.ctx) M.ctx.mostraAviso(d.nome + " · " + d.papel); } }; o.hotspot=h;cen.hotspots.push(h); hots.push(h); }
    return o; }
  /* parados nas varandas (na frente das placas) e alguns andando pela rua principal */
  for(const [i,q] of placas.filter(q => !q.porteira).slice(0,5).entries()){yield {fase:'gauchos-vila'}; const d = GENTE[i]; const x = q.x + Math.sin(q.yaw) * 3.2 * U + Math.cos(q.yaw) * ent(-2, 2) * U, z = q.z + Math.cos(q.yaw) * 3.2 * U - Math.sin(q.yaw) * ent(-2, 2) * U; yield* poeGaucho(d, x, z, q.yaw, false); }
  for(const [i,d] of GENTE.slice(5).entries()){yield {fase:'moradores-vila'}; const k = Math.floor(R0.length * (.2 + i * .25)), o = yield* poeGaucho(d, R0[k][0], R0[k][1], 0, true); if(o){ o.idx = k; o.vel = ent(1.0, 1.4) * U; o.lado = (i % 2 ? 1 : -1) * (meia - 1.6 * U); } }
  /* rua de cima: gaúchos nas portas (os 3 primeiros de GENTE com outro nome) e cavalos amarrados nos palanques */
  const CIMA = [
    { id: "c-dorval", nome: "Dorval", papel: "Bodegueiro", camisa: 0xe2d8c2, bombacha: 0x3b3c39, chapeu: 0x2e2822, lenco: 0x8b2a22, poncho: null, barba: true, pele: 0xc69872 },
    { id: "c-nico", nome: "Nico", papel: "Freguês do boteco", camisa: 0x8a7c66, bombacha: 0xc2b49a, chapeu: 0x55463a, lenco: 0xe8dcc0, poncho: 0x3a4a3a, pele: 0xa07050 },
    { id: "c-ziza", nome: "Seu Ziza", papel: "Dono da venda", camisa: 0xd8cdb6, bombacha: 0x5a4a3a, chapeu: 0x6a5a44, lenco: 0x2a3a5a, poncho: null, barba: true, pele: 0xd1a17d },
    { id: "c-tonho", nome: "Tonho", papel: "Peão de passagem", camisa: 0xa4977e, bombacha: 0x4a4038, chapeu: 0x302a24, lenco: 0xf0e4c8, poncho: 0x6a3a2a, pele: 0x9d7050 } ];
  for(const [i,q] of placas.filter(q=>!q.porteira&&COMERCIO.includes(q.nome)).slice(0,CIMA.length).entries()){yield {fase:'publico-vila'}; const x = q.x + Math.sin(q.yaw) * 3.2 * U, z = q.z + Math.cos(q.yaw) * 3.2 * U; yield* poeGaucho(CIMA[i], x, z, q.yaw, false); }
  const PELOS_C = [0x6b3a1e, 0x2a1a10, 0x8a5a2a, 0xd8d0c0, 0x4a3022, 0x9a7a5a]; const amarrados=[];for(const [k,c] of cavalosAmarrados.slice(0,8).entries()){yield {fase:'cavalos-vila'}; const q = quadrupede({ pelo: PELOS_C[k % PELOS_C.length], mancha: k % 3 === 1 }); q.g.position.set(c.x, Y(c.x, c.z) + .05, c.z); q.g.rotation.y = c.yaw; G.add(q.g); amarrados.push(q); }
  /* TROPA: 2 tropeiros e 3 mulas cargueiras em fila, indo e voltando pela rua principal */
  const tropa = { idx: 4, dir: 1, vel: 1.1 * U, s: 0, membros: [] };
  for(const d of TROPEIROS){yield {fase:'tropeiros-vila'}; const o = yield* poeGaucho(d, R0[4][0], R0[4][1], 0, true); if(o){ o.tropa = true; tropa.membros.push({ tipo: "g", o }); } }
  for(let k = 0; k < 3; k++){yield {fase:'mulas-vila'}; const q = quadrupede({ mula: true, carga: true, pelo: [0x6a5a4a, 0x5a4a3c, 0x7a6a58][k], crina: 0x3a3028 }); G.add(q.g); tropa.membros.splice(1, 0, { tipo: "m", q }); }
  const comprimento = (() => { let L = 0; for(let i = 1; i < R0.length; i++) L += Math.hypot(R0[i][0] - R0[i - 1][0], R0[i][1] - R0[i - 1][1]); return L; })();
  function noCaminho(s, lateral){ s = Math.max(0, Math.min(comprimento - .01, s)); let acc = 0; for(let i = 1; i < R0.length; i++){ const a = R0[i - 1], b = R0[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if(acc + l >= s){ const t = (s - acc) / l, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * t - tz * lateral, z: a[1] + (b[1] - a[1]) * t + tx * lateral, yaw: Math.atan2(tx, tz) }; } acc += l; } const z = R0[R0.length - 1]; return { x: z[0], z: z[1], yaw: 0 }; }
  const percurso=idaEVolta(R0,Math.max(U,meia-2.2*U));
  pessoas.filter(o=>o.anda&&!o.tropa).forEach((o,i)=>o.s=percurso.comprimento*(.22+i*.27));
  tropa.s=percurso.comprimento*.12;
  function ator(o,p,dt,anda){o.p.g.position.set(p.x,cen.chao(p.x,p.z,1e9)+.05,p.z);o.p.g.rotation.y=giraPara(o.p.g.rotation.y,p.yaw,dt,5);o.p.tick(o.t,anda,{conversa:o.t<(o.conversa||0)});apoiaPes(o.p.rig,cen.chao);if(o.hotspot){o.hotspot.x=p.x;o.hotspot.z=p.z;}}
  function tick(dt,J){
    if(!J||Math.hypot(J.x-cx0,J.z-cz0)>700*U)return;dt=Math.min(dt,.25);
    for(const o of pessoas){o.t+=dt;if(o.tropa)continue;
      if(o.anda){const anda=o.t>=(o.conversa||0);if(anda)o.s+=o.vel*dt;ator(o,percurso.ponto(o.s),dt,anda);}
      else ator(o,{x:o.x,z:o.z,yaw:o.t<(o.conversa||0)?Math.atan2(J.x-o.x,J.z-o.z):o.rumo},dt,false);
    }
    amarrados.forEach(q=>{q.g.position.y=cen.chao(q.g.position.x,q.g.position.z,1e9)+.05;q.anima(dt,0);});
    tropa.pausa=Math.max(0,(tropa.pausa||0)-dt);if(!tropa.pausa)tropa.s+=tropa.vel*dt;
    tropa.membros.forEach((m,i)=>{const p=percurso.ponto(tropa.s-i*4*U);if(m.tipo==='g'){ator(m.o,p,dt,!tropa.pausa);}else{m.q.g.position.set(p.x,cen.chao(p.x,p.z,1e9)+.05,p.z);m.q.g.rotation.y=giraPara(m.q.g.rotation.y,p.yaw,dt,4);m.q.anima(dt,tropa.pausa?0:tropa.vel);}});
  }

  colisores.forEach(k => cen.colisores.push(k));
  const dispose = () => { hots.forEach(h => { const i = cen.hotspots.indexOf(h); if(i >= 0) cen.hotspots.splice(i, 1); }); pessoas.forEach(o => o.p.dispose && o.p.dispose()); colisores.forEach(k => { const i = cen.colisores.indexOf(k); if(i >= 0) cen.colisores.splice(i, 1); }); if(VB && VB.excluir){ const i = VB.excluir.indexOf(semMato); if(i >= 0) VB.excluir.splice(i, 1); } G.traverse(o => { if(o.geometry&&!o.geometry.userData.compartilhada) o.geometry.dispose(); }); };
  return { g: G, dispose, tick, ruas, marcos, ruasReais: ruas.filter(r => r.nome).map(r => ({ nome: r.nome, n: r.pts.length, pts: r.pts })), pessoas, tropa,percurso, comercios:placas.filter(p=>!p.porteira).map(p=>({...p,x:p.x+Math.sin(p.yaw)*3.2*U,z:p.z+Math.cos(p.yaw)*3.2*U})), info: () => "Vila Santana: " + ruas.length + " ruas, " + ocup.length + " construções", centro: meio };
}

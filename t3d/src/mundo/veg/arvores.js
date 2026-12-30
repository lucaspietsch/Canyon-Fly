import {consome} from '../portal/trabalho.js';
import { InstancedMesh, MeshStandardMaterial, BufferGeometry, Float32BufferAttribute, CylinderGeometry, IcosahedronGeometry, ConeGeometry, PlaneGeometry, DynamicDrawUsage, Color, Matrix4, Quaternion, Vector3, Euler, TubeGeometry, CatmullRomCurve3, DoubleSide, CanvasTexture, SRGBColorSpace } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { U, qualidade } from "../config.js";
import { MATA_FORTALEZA } from "../../visual-config.js";
import { dentroDaMataM } from "../terreno/mascara-fortaleza.js";
import { PICO_XZ } from "../terreno/pico-jararaca.js";
import { BORDA_VERTICE } from "../dados/vertice-fortaleza.js";
import { GLSL_VENTO } from "../vento.js";
import { dentroPoli, distPoli } from "./base.js";

/* ============================================================================================================
   ÁRVORES EM CAMADAS, SÓ DENTRO DAS ÁREAS DE MATA DO KML
   • mata (alta): do centro para a borda do polígono — GRANDES no centro (araucárias de tronco reto e copa em taça/candelabro acima das outras, folhosas de copa larga),
     MÉDIAS na faixa intermediária (copas arredondadas, alguns podocarpos/pinheiros-bravos) e PEQUENAS/arbustos na periferia, fazendo a transição para o campo.
   • mata mediana/baixa: um degrau abaixo (centro = médias, borda = pequenas e arbustos).
   • Distribuição orgânica: grade jitterada + ruído de manchas (clareiras), tamanho, giro, inclinação e cor variando em cada porte. Nenhuma árvore fora dos polígonos
     (nem dentro de turfeira, água, trilha, cercado, estacionamento ou fora do platô).
   • Desempenho: UM InstancedMesh por espécie × nível de detalhe (LOD0 perto, LOD1 médio, LOD2 = cruzeta com silhueta para o resto), remontados a cada ~1 s quando o jogador anda.
   • Vento: o balanço cresce com a altura (mais nas araucárias) e é ondulado, como no capim.
   ============================================================================================================ */

const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const vn = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s), sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; };

/* ---------- geometrias (altura 1 = escala da instância; base em y = 0) ---------- */
const paint = (g, r, gg, b, jit = .06) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3); for(let i = 0; i < n; i += 3){ const k = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * jit; for(let j = 0; j < 3; j++){ c[(i + j) * 3] = r * k; c[(i + j) * 3 + 1] = gg * k; c[(i + j) * 3 + 2] = b * k; } } g.setAttribute("color", new Float32BufferAttribute(c, 3)); g.deleteAttribute("uv"); return g; };
const mv = (g, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { g.scale(sx, sy, sz); if(rx) g.rotateX(rx); if(rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
const tronco = (r0, r1, h, seg, cor) => paint(mv(new CylinderGeometry(r1, r0, h, seg, 1), 0, h / 2, 0), ...cor, .1);
const blob = (r, det, x, y, z, sx, sy, sz, cor) => paint(mv(new IcosahedronGeometry(r, det), x, y, z, sx, sy, sz), ...cor, .04);

const GEO = {
  /* araucária: tronco reto e alto; copa em taça/candelabro (galhos que sobem e terminam em tufos achatados) */
  araucaria: (lod) => {const L=[tronco(.018,.010,.87,lod?7:12,[.24,.19,.15])],verde=[[.09,.23,.13],[.12,.28,.15],[.08,.20,.12]],n=lod?7:11;
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(i%2)*.18,r=.21+(i%3)*.026,y=.69+(i%3)*.035;const pts=[new Vector3(0,y,0),new Vector3(Math.cos(a)*r*.40,y-.025,Math.sin(a)*r*.40),new Vector3(Math.cos(a)*r*.87,y+.10,Math.sin(a)*r*.87),new Vector3(Math.cos(a)*r,y+.18,Math.sin(a)*r)];L.push(paint(new TubeGeometry(new CatmullRomCurve3(pts),lod?5:10,lod?.004:.005,5,false),.24,.18,.13,.03));L.push(blob(.085,1,Math.cos(a)*r,y+.18,Math.sin(a)*r,1.25,.38,1.15,verde[i%3]));}
    L.push(blob(.12,1,0,.965,0,1.45,.34,1.35,verde[1]));return mergeGeometries(L);},
  folhosa: (lod) => { const L = [tronco(.03, .045, .45, lod ? 5 : 7, [.34, .26, .2])]; const v = [[.17, .40, .15], [.21, .46, .17], [.14, .34, .14]]; [[0, .62, 0, .32], [.16, .56, .08, .26], [-.14, .58, -.1, .25], [.04, .78, -.06, .22]].forEach(([x, y, z, r], i) => L.push(blob(r, 1, x, y, z, 1, .78, 1, v[i % 3]))); return mergeGeometries(L); },
  medio: (lod) => { const L = [tronco(.03, .05, .38, lod ? 5 : 6, [.36, .28, .2])]; const v = [[.19, .42, .16], [.24, .48, .18]]; L.push(blob(.34, 1, 0, .66, 0, 1, .85, 1, v[0])); if(!lod) L.push(blob(.22, 1, .14, .78, .06, 1, .8, 1, v[1])); return mergeGeometries(L); },
  podocarpo: (lod) => { const L = [tronco(.028, .04, .32, lod ? 5 : 6, [.34, .26, .2])]; const v = [[.13, .33, .15], [.16, .38, .17]]; L.push(paint(mv(new ConeGeometry(.24, .75, lod ? 5 : 8, 1), 0, .62, 0), ...v[0], .1)); if(!lod) L.push(paint(mv(new ConeGeometry(.17, .5, 8, 1), 0, .88, 0), ...v[1], .1)); return mergeGeometries(L); },
  pequeno: (lod) => { const L = [tronco(.03, .05, .4, lod ? 4 : 5, [.38, .3, .22])]; L.push(blob(.4, 1, 0, .68, 0, 1, .8, 1, [.23, .46, .18])); return mergeGeometries(L); },
  arbusto: (lod) => { const L = [blob(.4, 1, 0, .38, 0, 1.2, .9, 1.2, [.26, .46, .2])]; if(!lod){ L.push(blob(.3, 1, .28, .3, .1, 1.1, .8, 1.1, [.3, .5, .22])); L.push(blob(.28, 1, -.24, .26, -.12, 1.1, .8, 1.1, [.22, .42, .18])); } return mergeGeometries(L); }
};
/* silhuetas dos impostores (cruzeta de 2 planos com alfa) */
function texSilhueta(esp){
  const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d"); x.clearRect(0, 0, 64, 128);
  const verde = (a) => { x.fillStyle = a; };
  if(esp === "araucaria"){ x.fillStyle = "#4a3828"; x.fillRect(30, 40, 4, 88); verde("#1f4a23"); [[32, 28, 24, 7], [14, 36, 12, 5], [50, 36, 12, 5], [22, 24, 14, 5], [42, 24, 14, 5], [32, 16, 14, 5]].forEach(([cx, cy, rx, ry]) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); }); }
  else if(esp === "podocarpo"){ x.fillStyle = "#4a3828"; x.fillRect(30, 96, 4, 32); verde("#1f4a26"); x.beginPath(); x.moveTo(32, 6); x.lineTo(50, 100); x.lineTo(14, 100); x.closePath(); x.fill(); }
  else { x.fillStyle = "#4a3828"; x.fillRect(30, 76, 4, 52); verde(esp === "folhosa" ? "#27592a" : "#2f6431"); x.beginPath(); x.ellipse(32, esp === "arbusto" ? 100 : 52, esp === "folhosa" ? 30 : 26, esp === "arbusto" ? 26 : 38, 0, 0, 7); x.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
const cruzeta = () => { const a = new PlaneGeometry(1, 1), b = new PlaneGeometry(1, 1); b.rotateY(Math.PI / 2); const g = mergeGeometries([a, b]); g.translate(0, .5, 0); return g; };

/* espécies: altura m [min,max], largura relativa (largura = H × k), distâncias de colisão (raio do tronco em m) */
const ESP = {
  araucaria: { h: [24, 36], k: 1.10, tronco: .5, copa: [.1, .2, .12] }, folhosa: { h: [12, 19], k: 1.05, tronco: .45 }, medio: { h: [8, 12], k: .8, tronco: .3 },
  podocarpo: { h: [10, 16], k: .62, tronco: .28 }, pequeno: { h: [4, 7], k: .8, tronco: .2 }, arbusto: { h: [2, 3.5], k: 1, tronco: 0 }
};

export function criarArvores(M, base, vento){
  const Q = qualidade(), { cen } = M, FATOR = Q.arvores;
  const L0 = (Q.nome === "baixa" ? 30 : Q.nome === "alta" ? 55 : 42) * U, L1 = (Q.nome === "baixa" ? 110 : Q.nome === "alta" ? 220 : 160) * U, L2 = 2800 * U;
  /* material de árvore (cores no vértice × tinta da instância) com vento nas copas */
  const matArv = (alfa) => { const m = new MeshStandardMaterial({ vertexColors: !alfa, roughness: 1, metalness: 0, side: DoubleSide, flatShading: false, alphaTest: alfa ? .5 : 0, map: alfa || null });
    m.onBeforeCompile = (sh) => { sh.uniforms.uVento = vento.U.uVento; sh.uniforms.uVentoMata = vento.U.uVentoMata;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + GLSL_VENTO).replace("#include <begin_vertex>", `#include <begin_vertex>
        { mat3 m3 = mat3(instanceMatrix); float s = length(m3[1]); vec3 wb = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float hf = clamp(position.y, 0.0, 1.2); hf *= hf;
          vec2 dir = normalize(uVento.xy + 1e-4); vec2 wo = dir * ondaVento(wb.xz * 0.35, 1.0) * hf * s * 0.045;
          vec3 l = transpose(m3) * vec3(wo.x, 0.0, wo.y); l /= (s * s); transformed.xz += l.xz; }`); };
    m.userData.folhagem = true; m.customProgramCacheKey = () => "arvore-v1" + (alfa ? "a" : ""); return m; };
  const mats = { solido: matArv(null) }; const impMat = {}; Object.keys(ESP).forEach(k => { impMat[k] = matArv(texSilhueta(k)); });
  /* meshes por espécie × LOD */
  const grupo = {}; const dummyColor = new Color(1, 1, 1);
  function criaMesh(geo, mat, cap){ const im = new InstancedMesh(geo, mat, cap); im.instanceMatrix.setUsage(DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.setColorAt(0, dummyColor); im.instanceColor.setUsage(DynamicDrawUsage); im.castShadow = false; im.receiveShadow = false; cen.grupo.add(im); return im; }
  /* árvores geradas: por espécie */
  const T = {}; Object.keys(ESP).forEach(k => { T[k] = { n: 0, m: [], x: [], z: [], c: [], h: [], r: [] }; });
  let todas = 0, colisores = [], poolCol = [];
  const distTurf = (x, z) => { let d = 1e9; for(const o of base.A.turfeira){ if(x < o.bb[0] - 60 || x > o.bb[1] + 60 || z < o.bb[2] - 60 || z > o.bb[3] + 60) continue; d = Math.min(d, distPoli(o.pts, x, z)); } return d; };
  // Somente dados de distribuição ficam no cache; meshes, materiais e geometrias são únicos.
  const cache = new Map(), ids = new WeakMap(); let serial = 0, geracoes = 0, acertos = 0;
  const geometrias = {};
  const chave = () => [base.antigoCfg.lista ? '1950' : '2026', ...(base.antigoCfg.foco || []), ...base.excluir.map(f => {if(!ids.has(f))ids.set(f,++serial);return ids.get(f);})].join(':');
  function aplica(dados){Object.assign(T,dados);todas=Object.values(T).reduce((n,t)=>n+t.n,0);ultC=[1e9,1e9];ultT=0;}
  /* MATA DO FORTALEZA pela máscara de 10 m: malha fina perto dos lugares visitados, uma copa por clareira no resto do planalto */
  function* plantaFortaleza(next){
    const K = MATA_FORTALEZA, C = cen.campo, J = C.janelas; if(!J) return;
    const v0 = BORDA_VERTICE.reduce((m, p) => p[0] < m[0] ? p : m), focos = [[0, 20], [cen.lancamento.x, 20], PICO_XZ, v0], R2 = (K.pertoM * U) ** 2, cel = K.celulaLongeM * U, n = Math.round(K.celulaLongeM / K.celulaPertoM), fino = cel / n;
    const perto = (x, z) => focos.some(f => (f[0] - x) ** 2 + (f[1] - z) ** 2 < R2) || base.distTrilha(x, z) < K.pertoEstradaM * U;
    const M4 = new Matrix4(), Qn = new Quaternion(), V = new Vector3(), S = new Vector3(), E = new Euler(); let passo = 0;
    const planta = (x, z, a, b, sal, longe) => {
      if(!base.mataFortaleza(x, z) || !base.livreBase(x, z, 6) || base.tipoEm(x, z) !== "mata") return;
      const d = dentroDaMataM(x, z), manchas = vn(x / (70 * U / 2.94), z / (70 * U / 2.94), 5); if(hash(a, b, sal) > (longe ? K.chanceLonge * Math.sqrt(FATOR) : K.chancePerto * (.65 + .9 * manchas) * FATOR)) return;
      const dT = base.distTrilha(x, z); if(dT < 7 * U / 2.94 * 2 || base.naAgua(x, z) || base.excluir.some(f => f(x, z))) return;
      const r = hash(a, b, sal + 1); let esp = d > 32 ? (r < .22 ? "araucaria" : r < .70 ? "folhosa" : r < .82 ? "medio" : r < .94 ? "podocarpo" : "pequeno") : d > 14 ? (r < .10 ? "araucaria" : r < .36 ? "folhosa" : r < .6 ? "medio" : r < .84 ? "pequeno" : "arbusto") : r < .06 ? "folhosa" : r < .28 ? "medio" : r < .62 ? "pequeno" : "arbusto";
      if(longe && (esp === "pequeno" || esp === "arbusto")) esp = "medio"; if(dT < 13 * U / 2.94 * 2 && (esp === "araucaria" || esp === "folhosa")) esp = "medio";
      const e = ESP[esp], H = (e.h[0] + (e.h[1] - e.h[0]) * Math.pow(hash(a, b, sal + 2), .8) * (d > 32 ? 1 : .8)) * U, W = H * e.k * (.9 + .25 * hash(a, b, sal + 3)) * (longe ? 1.35 : 1), tilt = (esp === "araucaria" ? .04 : .14) * (hash(a, b, sal + 4) - .5);
      E.set(tilt, hash(a, b, sal + 5) * 6.283, tilt * .6); Qn.setFromEuler(E); V.set(x, base.alturaNo(x, z) - .15, z); S.set(W / 1.55, H, W / 1.55); M4.compose(V, Qn, S);
      const t = next[esp], c = .86 + .28 * hash(a, b, sal + 6), q = hash(a, b, sal + 7) > .9 ? 1.15 : 1; t.m.push(...M4.elements); t.x.push(x); t.z.push(z); t.h.push(H); t.r.push(e.tronco * U); t.c.push(c * q, c, c * .96); t.n++;
    };
    for(const [k, [x0, x1, z0, z1]] of J.entries()) for(let j = Math.floor(z0 / cel); j * cel < z1; j++) for(let i = Math.floor(x0 / cel); i * cel < x1; i++){
      if((passo++ & 255) === 0) yield { fase: "mata-fortaleza" }; const cx = (i + .5) * cel, cz = (j + .5) * cel; if(cx < x0 || cx >= x1 || cz < z0 || cz >= z1) continue;
      if(perto(cx, cz)){ for(let b = 0; b < n; b++) for(let a = 0; a < n; a++) planta(i * cel + (a + .15 + .7 * hash(i * n + a, j * n + b, 401)) * fino, j * cel + (b + .15 + .7 * hash(i * n + a, j * n + b, 402)) * fino, i * n + a, j * n + b, 410, false); }
      else for(let s = 0; s < 3; s++){ const x = (i + .1 + .8 * hash(i, j, 420 + s)) * cel, z = (j + .1 + .8 * hash(i, j, 430 + s)) * cel; if(base.mataFortaleza(x, z)){ planta(x, z, i, j, 440, true); break; } }      // três tentativas: capão estreito não some
    }
  }
  function* preparar(){
    const id=chave(), pronto=cache.get(id);
    if(pronto){acertos++;aplica(pronto);yield {fase:'floresta-cache'};return;}
    const next={};Object.keys(ESP).forEach(k => {next[k]={n:0,m:[],x:[],z:[],c:[],h:[],r:[]};});let candidatos=0;
    const cel = 5.6 * U, M4 = new Matrix4(), Qn = new Quaternion(), V = new Vector3(), S = new Vector3(), E = new Euler();
    const polis = [...base.A.mata.map(o => ({ o, baixa: false })), ...base.A.mataBaixa.map(o => ({ o, baixa: true }))];
    for(const [pi,{o,baixa}] of polis.entries()){
      const rin = base.raioInterno(o), fo = o.denso ? base.antigoCfg.foco : null, RD = 450 * U; let [x0, x1, z0, z1] = o.bb; const celP = o.denso ? 3.4 * U : cel;
      if(fo){ x0 = Math.max(x0, fo[0] - RD); x1 = Math.min(x1, fo[0] + RD); z0 = Math.max(z0, fo[1] - RD); z1 = Math.min(z1, fo[1] + RD); }       // mata do passado: só em volta do jogador (senão seriam centenas de milhares)
      for(let cz = Math.floor(z0 / celP); cz <= Math.floor(z1 / celP); cz++) for(let cx = Math.floor(x0 / celP); cx <= Math.floor(x1 / celP); cx++){
        if((candidatos++ & 31)===0)yield {fase:'distribuicao-floresta'};
        const r1 = hash(cx, cz, pi + 3), x = (cx + .15 + .7 * hash(cx, cz, 11 + pi)) * celP, z = (cz + .15 + .7 * hash(cx, cz, 23 + pi)) * celP;
        if(x < x0 || x > x1 || z < z0 || z > z1 || !dentroPoli(o.pts, x, z)) continue;
        if(!o.denso && base.fortaleza(x, z)) continue;                                                    // no Fortaleza planta a máscara, logo abaixo
        if(base.semArvores(x, z)) continue;                                                              // recebimento e corredor dos cabos: campo aberto
        if(base.tipoEm(x, z) === "turfeira") continue;                                                    // a turfeira tem prioridade: nada de árvore dentro dela
        if(polis.some((q, qi) => qi < pi && !q.baixa === !baixa && x >= q.o.bb[0] && x <= q.o.bb[1] && z >= q.o.bb[2] && z <= q.o.bb[3] && dentroPoli(q.o.pts, x, z))) continue;      // polígonos sobrepostos = UMA mata só (a árvore nasce uma vez)
        let d = distPoli(o.pts, x, z), rinU = rin; polis.forEach((q, qi) => { if(qi !== pi && !q.baixa === !baixa && x >= q.o.bb[0] && x <= q.o.bb[1] && z >= q.o.bb[2] && z <= q.o.bb[3] && dentroPoli(q.o.pts, x, z)){ const dq = distPoli(q.o.pts, x, z); if(dq / base.raioInterno(q.o) > d / rinU){ d = dq; rinU = base.raioInterno(q.o); } } });
        const dTf = distTurf(x, z), t = Math.min(1, d / rinU), manchas = vn(x / (70 * U / 2.94), z / (70 * U / 2.94), 5), clareira = vn(x / (28 * U), z / (28 * U), 9) < .17;
        if(clareira && !o.denso) continue; if(fo && (Math.hypot(x - fo[0], z - fo[1]) > RD || Math.hypot(x - fo[0], z - fo[1]) < 16 * U)) continue;                // clareira de 16 m onde o jogador chega (e onde fica o portal de volta)
        let p = (baixa ? .5 : .62) * (.65 + .9 * manchas) * (t < .12 ? .55 : 1) * FATOR; if(o.denso) p = Math.min(.95, p * 1.3 + .25); if(r1 > p) continue;
        if(!o.denso && !base.livreBase(x, z, 6)) continue; if((M.cen.folgaCabo?.(x, z) ?? 1e9) < 36 * U) continue; const dT = base.distTrilha(x, z); if(dT < 7 * U / 2.94 * 2.0) continue; if(base.naAgua(x, z) || base.excluir.some(f => f(x, z))) continue;
        /* porte por camada: do centro (t alto) para a borda (t baixo) */
        const r = hash(cx, cz, 41 + pi); let esp;
        if(!baixa){ if(t > .6) esp = r < .25 ? "araucaria" : r < .70 ? "folhosa" : r < .94 ? (r < .82 ? "medio" : "podocarpo") : "pequeno"; else if(t > .28) esp = r < .12 ? "araucaria" : r < .36 ? "folhosa" : r < .55 ? "medio" : r < .6 ? "podocarpo" : r < .84 ? "pequeno" : "arbusto"; else esp = r < .02 ? "folhosa" : r < .12 ? "medio" : r < .32 ? "pequeno" : "arbusto"; }
        else { if(t > .5) esp = r < .08 ? "folhosa" : r < .5 ? "medio" : r < .62 ? "podocarpo" : r < .9 ? "pequeno" : "arbusto"; else esp = r < .12 ? "medio" : r < .52 ? "pequeno" : "arbusto"; }
        if(dT < 13 * U / 2.94 * 2 && (esp === "araucaria" || esp === "folhosa")) esp = "medio";
        if(dTf < 12 * U){ esp = dTf < 5 * U ? "arbusto" : (r < .6 ? "arbusto" : "pequeno"); }                 // transição natural até a turfeira: arbustos e árvores pequenas (as samambaias já engrossam aqui)
        const e = ESP[esp], hM = e.h[0] + (e.h[1] - e.h[0]) * Math.pow(hash(cx, cz, 61 + pi), .8) * (t > .6 ? 1 : .88), H = hM * U, W = H * e.k * (.9 + .25 * hash(cx, cz, 71)), tilt = (esp === "araucaria" ? .02 : .07) * (hash(cx, cz, 81) - .5) * 2;
        const y = base.alturaNo(x, z); E.set(tilt, hash(cx, cz, 91) * 6.283, tilt * .6); Qn.setFromEuler(E); V.set(x, y - .15, z); S.set(W / (esp === "araucaria" ? 1.55 : 1.55), H, W / 1.55); M4.compose(V, Qn, S);
        const tg = next[esp]; tg.m.push(...M4.elements); tg.x.push(x); tg.z.push(z); tg.h.push(H); tg.r.push(e.tronco * U); const tint = .86 + .28 * hash(cx, cz, 101), seas = hash(cx, cz, 111) > .9 ? 1.15 : 1; tg.c.push(tint * seas, tint, tint * .96); tg.n++;
      }
    }
    if(!base.antigoCfg.lista) yield* plantaFortaleza(next);
    /* Geometrias reutilizadas: mudar de época não recompila árvores idênticas. */
    for(const k of Object.keys(ESP)){
      yield {fase:'instancias-floresta',especie:k};
      const g=grupo[k]||(grupo[k]={}),n=next[k].n;
      if(!geometrias[k])geometrias[k]=[GEO[k](0),GEO[k](1),cruzeta()];
      const caps=[Math.min(n,k==='araucaria'?160:260),Math.min(n,1600),Math.min(n,12000)];
      ['l0','l1','l2'].forEach((lod,i)=>{const cap=Math.max(1,caps[i]);if(g[lod]&&g[lod].instanceMatrix.count>=cap)return;if(g[lod]){cen.grupo.remove(g[lod]);g[lod].dispose();}g[lod]=criaMesh(geometrias[k][i],i===2?impMat[k]:mats.solido,cap);});
    }
    // No máximo duas distribuições leves (presente/passado), limitadas a 12 MiB.
    cache.set(id,next);let bytes=0;for(const d of cache.values())for(const t of Object.values(d))bytes+=(t.m.length+t.x.length+t.z.length+t.c.length+t.h.length+t.r.length)*8;
    while(cache.size>2||bytes>12*1024*1024&&cache.size>1){const k=cache.keys().next().value,d=cache.get(k);cache.delete(k);for(const t of Object.values(d))bytes-=(t.m.length+t.x.length+t.z.length+t.c.length+t.h.length+t.r.length)*8;}
    geracoes++;aplica(next);
  }
  function gera(){cache.clear();return consome(preparar());}
  /* LOD: reparte as árvores nos três meshes por distância ao jogador */
  let ultC = [1e9, 1e9], ultT = 0; const tmpC = new Color();
  function lod(J){
    Object.keys(ESP).forEach(k => { const t = T[k], g = grupo[k], n = t.n; if(!g) return; let a = 0, b = 0, c = 0; const c0 = g.l0.instanceMatrix.count, c1 = g.l1.instanceMatrix.count, c2 = g.l2.instanceMatrix.count;
      for(let i = 0; i < n; i++){ const dx = t.x[i] - J.x, dz = t.z[i] - J.z, d2 = dx * dx + dz * dz; let dst, idx;
        if(d2 < L0 * L0 && a < c0){ dst = g.l0; idx = a++; } else if(d2 < L1 * L1 && b < c1){ dst = g.l1; idx = b++; } else if(d2 < L2 * L2 && c < c2){ dst = g.l2; idx = c++; } else continue;
        const o = i * 16, ar = dst.instanceMatrix.array; for(let q = 0; q < 16; q++) ar[idx * 16 + q] = t.m[o + q];
        if(dst === g.l2){ /* cruzeta: largura/altura reais (escala x,z já embutida) */ }
        const ac = dst.instanceColor.array; ac[idx * 3] = t.c[i * 3]; ac[idx * 3 + 1] = t.c[i * 3 + 1]; ac[idx * 3 + 2] = t.c[i * 3 + 2]; }
      g.l0.count = a; g.l1.count = b; g.l2.count = c; [g.l0, g.l1, g.l2].forEach(m => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); });
  }
  /* colisão: troncos das árvores grandes e médias mais próximas viram retângulos no array de colisores (pool fixo) */
  const POOLN = 48; for(let i = 0; i < POOLN; i++){ const c = { x0: 0, x1: 0, z0: 0, z1: 0, ativo: () => false, _on: false }; c.ativo = () => c._on; poolCol.push(c); cen.colisores.push(c); }
  function colide(J){
    const cand = []; ["araucaria", "folhosa", "medio", "podocarpo", "pequeno"].forEach(k => { const t = T[k]; for(let i = 0; i < t.n; i++){ const dx = t.x[i] - J.x, dz = t.z[i] - J.z, d2 = dx * dx + dz * dz; if(d2 < (16 * U) * (16 * U)) cand.push([d2, t.x[i], t.z[i], t.r[i]]); } });
    cand.sort((a, b) => a[0] - b[0]); for(let i = 0; i < POOLN; i++){ const c = poolCol[i], q = cand[i]; if(!q){ c._on = false; continue; } c.x0 = q[1] - q[3]; c.x1 = q[1] + q[3]; c.z0 = q[2] - q[3]; c.z1 = q[2] + q[3]; c._on = true; }
  }
  function tick(dt, J){
    if(!J) return; ultT += dt;
    if((ultT > .9 && Math.hypot(J.x - ultC[0], J.z - ultC[1]) > 10 * U) || ultC[0] > 1e8){ ultC = [J.x, J.z]; ultT = 0; lod(J); colide(J); }
  }
  /* árvore mais próxima (para o planejamento do quadriciclo/comboio e dos animais) */
  function perto(x, z, r){ for(const k of Object.keys(T)){ const t = T[k]; for(let i = 0; i < t.n; i++){ if(Math.abs(t.x[i] - x) < r && Math.abs(t.z[i] - z) < r) return true; } } return false; }
  gera();
  return { grupos:grupo, especies:ESP, tick, preparar, diagnostico:()=>({geracoes,acertos,distribuicoes:cache.size}), regenera(){ gera(); }, perto, info: () => "Árvores: " + todas + " (" + Object.keys(ESP).map(k => k[0] + T[k].n).join(" ") + ")", T };
}

export { GEO as GEOMETRIAS_FLORESTA, ESP as ESPECIES_FLORESTA };

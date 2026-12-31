import { BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute, Mesh, Group, MeshStandardMaterial, DataTexture, RGBAFormat, UnsignedByteType,
  RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, DoubleSide, Vector2, InstancedMesh, IcosahedronGeometry, Matrix4, Quaternion, Euler, Vector3, Color } from "three";
import { ruido1, ruido2, fbm1, ridged1 } from "../../paredoes.js";
import { texRuido } from "../ruido.js";
import { qualidade, U } from "../config.js";
import { PAREDOES, ITAIM } from "../../visual-config.js";

/* ============================================================================================================
   PAREDÕES DE BASALTO (Etapa 1 do plano "paredões, rio e personagens")
   Por que existe: o DEM guarda UMA altura por ponto; num paredão de 300–700 m quase vertical isso vira uma faixa de
   triângulos esticados (a "cortina" lisa). Aqui a parede ganha uma malha própria, presa à linha da borda do KML e às
   altitudes de topo/base que já vinham do DEM/perfil — a forma geral e o contorno não mudam.

   Coordenadas de cada coluna da malha: s = metros ao longo da borda, y = altitude. O relevo é um deslocamento `o`
   (metros) na direção da normal horizontal da parede (+ = para o vão):
     • GRANDE   contrafortes e reentrâncias (fBm ao longo da borda) e ravinas em V que descem do topo;
     • MÉDIA    derrames de basalto empilhados por ALTITUDE ABSOLUTA (as mesmas camadas dos dois lados do cânion),
                com espessuras sorteadas, topo vesicular recuado, base brechada, degraus/platôs estreitos e pequenos
                tetos onde um derrame avança sobre o de baixo; fraturas verticais, blocos e cicatrizes de queda;
     • FINA     no shader: microfissuras (mapa de normais) e juntas colunares só nos derrames colunares.
   Os contatos entre derrames são levemente inclinados/ondulados (domain warp ao longo da borda) e as linhas da malha
   seguem esses contatos, então os degraus saem horizontais e nítidos, sem "escada" de triângulos.

   Solda: a 1ª linha de cada coluna é exatamente o lábio (deslocamento 0 na altitude do topo); embaixo a parede
   desce além da base (fica enterrada no chão/tálus) e nunca recua para trás da borda do piso.
   Nível de detalhe: árvore 1D por linha de borda (trechos de 120 m → 480 m → 1,9 km → 7,7 km), com orçamento de
   tempo por quadro, cache dos trechos montados e sobreposição de uma coluna entre trechos (sem frestas).
   ============================================================================================================ */

const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* ---------- geologia: derrames por altitude absoluta (m) ---------- */
export function criaGeologia(seed = 1, cfg = PAREDOES){
  const F = [], B = []; let y = -3000, k = 0;
  while(y < 2500){
    const [e0, e1] = cfg.derrameM, r = hash(k, seed, 1), esp = e0 + (e1 - e0) * r * r * (hash(k, seed, 9) > .8 ? 1.5 : 1);
    const colunar = hash(k, seed, 2) < cfg.colunarFracao;
    F.push({ y0: y, y1: y + esp, esp, O: (hash(k, seed, 3) * 2 - 1) * cfg.recuoDerrameM, recTopo: 1.2 + hash(k, seed, 4) * 3.2, recBase: hash(k, seed, 5) * 2.2,
      colunar, oxido: hash(k, seed, 6) < .3 ? .4 + .6 * hash(k, seed, 7) : 0, tom: .88 + .24 * hash(k, seed, 8), frat: .35 + .5 * hash(k, seed, 10) });
    B.push(y); y += esp; k++;
  }
  const camada = (yy) => { let lo = 0, hi = F.length - 1; while(lo < hi){ const m = (lo + hi + 1) >> 1; if(F[m].y0 <= yy) lo = m; else hi = m - 1; } return lo; };
  return { F, camada, contatos: B };
}

/* inclinação/ondulação suave dos contatos ao longo da borda (m) */
export const empena = (s) => 5 * fbm1(s / 420, 21, 3) + 1.6 * fbm1(s / 80, 22, 2);

/* tálus no pé da parede: altura e comprimento (m) em função da posição e da altura da queda */
export function talusM(s, quedaM, cfg = PAREDOES, local = null){
  const T = cfg.talus, base = Math.min(T.maxM, quedaM * T.fracaoQueda), v = .3 + .7 * (fbm1(s / 290, 31, 3) * .5 + .5);
  const H = quedaM < 25 ? 0 : Math.max(quedaM > 60 ? T.minM : 0, base * v);
  if(local?.vert || local?.cone){ const v2 = local.vert || 0, H2 = Math.max(mix(H, H * ITAIM.talus.fracao, v2), ITAIM.andorinhas.coneM * (local.cone || 0)); return { H: H2, L: H2 * mix(T.comprimento, ITAIM.talus.comprimento, v2) + 6 }; }   // Itaimbezinho: tálus curto, cone de blocos no pé das Andorinhas
  return { H, L: H * T.comprimento + 6 };
}

/* ---------- deslocamento da rocha (m) e atributos de material ----------
   Separado em três partes para ser rápido: o que depende só da posição ao longo da borda (coluna), só da altitude
   (linha) e o que é de cada vértice. */
export function perfilColuna(s, cfg = PAREDOES, quedas = null){
  let agua = 0; if(quedas) for(const q of quedas){ const d = (s - q.s) / q.largM; if(d > -4 && d < 4) agua = Math.max(agua, Math.exp(-d * d * .5)); }
  return { s, agua, grande: cfg.contrafortesM * (fbm1(s / 260, 5, 3) * .75 + fbm1(s / 75, 6, 2) * .35), ravS: .6 * fbm1(s / 640, 9, 2), cicS: fbm1(s / 55 + 300, 50, 2) * .6,
    esc0: .45 + .55 * (ruido1(s / 300, 62) * .5 + .5), porFlow: new Map() };
}
export function perfilLinha(yM){ return { yM, warpS: 22 * fbm1(yM / 95, 3, 2), escY: .25 * ruido1(yM / 50, 3) }; }
function porFlow(C, k, c){ let f = C.porFlow.get(k); if(!f){ const s = C.s; f = { am: .55 + .45 * ruido1(s / 170 + k * 3.7, 11), col: c.colunar ? .55 * ridged1(s / 5.5 + k * 7.3, 40 + k % 5, 2) : 0, vaza: sst(.3, .7, ruido1(s / 40 + k, 63) * .5 + .5) * .7,
  larg: 6 + 6 * hash(k, 77) }; C.porFlow.set(k, f); } return f; }
export function deslocamentoRapido(G, C, Lr, yM, w, hRel, H, op, cfg = PAREDOES){
  const s = C.s, A = cfg.amplitude * (op.escala || 1), k = G.camada(w), c = G.F[k], u = (w - c.y0) / c.esp, f = porFlow(C, k, c), sW = s + Lr.warpS;
  const topoK = sst(0, 7, hRel);
  const grande = C.grande * (.45 + .55 * sst(0, 140, hRel));
  const rv = 1 - Math.abs(ruido1(sW / 190 + C.ravS, 8)), rav = rv > 0 ? -cfg.ravinasM * Math.pow(rv, 7) * (1 - .55 * sst(0, H, hRel)) : 0;
  let band = c.O * f.am - c.recTopo * sst(.76, .97, u) - c.recBase * (1 - sst(0, .09, u));
  const col = c.colunar ? sst(.1, .2, u) * (1 - sst(.7, .8, u)) : 0; band += col * f.col;
  const fv = 1 - Math.abs(ruido1(sW / 21, 41 + k % 3)), fr = fv > .55 && hash(k, Math.floor(sW / 45)) < c.frat ? Math.pow(fv, 12) : 0;
  const cel = (s + 37 * k) / f.larg, ci = Math.floor(cel), fe = cel - ci, bloco = (hash(ci, k, 3) * 2 - 1) * cfg.blocosM * sst(0, .14, fe) * sst(1, .86, fe);
  const cic = sst(.42, .62, C.cicS + ruido2(s / 48, w / 33, 51) * .4) * (1 - sst(.9, 1, u));
  const micro = .9 * ruido2(s / 3.4, w / 2.6, 52);
  let o = (grande + rav + band - cfg.fraturasM * fr + bloco - cfg.cicatrizesM * cic + micro + cfg.recuoMedioM) * A - C.agua * 5;
  if(op.protecao) o = mix(o, -2, op.protecao);
  o *= topoK;
  o -= 1.4 * sst(0, 1.2, hRel) * (1 - sst(1.2, 4.5, hRel));                                 // quina do lábio quebrada (0 exatamente no lábio: solda)
  const ate = (op.talusH || 0) + 10, pe = 1 - sst(ate, ate + 14, H - hRel);                  // pé: nunca recua para trás da borda do piso
  if(pe > 0) o = mix(o, Math.max(o, 1.5), pe);
  let tal = 0; if(op.talusGeo && op.talusH > 0){ const t = 1 - Math.min(1, Math.max(0, (yM - (op.baseM || 0)) / op.talusH)); if(t > 0){ tal = t; o += 2.2 * ruido2(s / 5.5, yM / 4, 55) * Math.min(1, t * 4); } if(t > 0) o += op.talusL * Math.pow(t, 1.6) * (.85 + .3 * ruido2(s / 9, yM / 7, 53)); }
  const ev = ruido1(s / 7.5 + Lr.escY, 61) * .5 + .5, escorre = ev > .5 ? Math.pow(sst(.5, .95, ev), 1.3) * (.25 + .75 * sst(0, 80, hRel)) * C.esc0 : 0;
  const umido = Math.min(1, escorre + (1 - sst(0, .1, u)) * f.vaza + fr * .35 + C.agua * 1.1);
  const oxido = c.oxido ? c.oxido * sst(.35, .75, ruido2(s / 90, w / 22, 70) * .5 + .5) : 0;
  return { o, umido, cic, oxido, col: tal > 0 ? 0 : col, tom: c.tom, fr, tal };
}
/* parede quase vertical do Itaimbezinho: os mesmos derrames, fraturas e cicatrizes com pouco avanço e leve negativo */
const CFG_VERTICAL = { ...PAREDOES, ...ITAIM.parede };
export function deslocamentoVertical(G, s, quedas, LR, yM, w, hRel, H, op, vert, PC, PV){
  const v = deslocamentoRapido(G, PV, LR, yM, w, hRel, H, op, CFG_VERTICAL); v.o += ITAIM.parede.negativoM * sst(3, H * .16, hRel) * (1 - sst(H * .2, H * .62, hRel)) * (.6 + .4 * ruido1(s / 60, 64));
  if(vert > .999) return v; const a = deslocamentoRapido(G, PC, LR, yM, w, hRel, H, op); for(const k of ["o", "umido", "cic", "oxido"]) v[k] = mix(a[k], v[k], vert); return v;
}
export const colunaVertical = (s, quedas) => perfilColuna(s, CFG_VERTICAL, quedas);
/* versão direta (testes e ferramentas) */
export function deslocamento(G, s, yM, hRel, H, op = {}, cfg = PAREDOES){ return deslocamentoRapido(G, perfilColuna(s, cfg), perfilLinha(yM), yM, yM + empena(s), hRel, H, op, cfg); }

/* ---------- mapa de normais fino: microfissuras e rugosidade (periódico, sem colunas/estratos) ---------- */
let texMicro = null;
export function texNormalMicro(N = 256){
  if(texMicro) return texMicro;
  const per = (x, y, P, seed) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, h = (a, b) => hash(((a % P) + P) % P, ((b % P) + P) % P, seed), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * 2 - 1; };
  /* distância à borda da célula (F2 − F1): fraturas em blocos angulosos, como basalto quebrado */
  const vor = (u, v, P, seed) => { const x = u * P, y = v * P, i = Math.floor(x), j = Math.floor(y); let f1 = 9, f2 = 9;
    for(let b = -1; b <= 1; b++) for(let a = -1; a <= 1; a++){ const ci = (((i + a) % P) + P) % P, cj = (((j + b) % P) + P) % P, d = Math.hypot(i + a + hash(ci, cj, seed) - x, j + b + hash(ci, cj, seed + 50) - y); if(d < f1){ f2 = f1; f1 = d; } else if(d < f2) f2 = d; }
    return f2 - f1; };
  const h = new Float32Array(N * N);
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){
    const u = x / N, v = y / N; let a = 0;
    a += .5 * per(u * 6, v * 6, 6, 1) + .28 * per(u * 16, v * 16, 16, 2) + .14 * per(u * 40, v * 40, 40, 3) + .08 * per(u * 96, v * 96, 96, 4);
    const du = .05 * per(u * 8, v * 8, 8, 9), dv = .05 * per(u * 8, v * 8, 8, 8), cr = (1 - sst(0, .09, vor(u + du, v + dv, 4, 11))) + .55 * (1 - sst(0, .12, vor(u + dv, v - du, 11, 12)));
    h[y * N + x] = a - cr * .3;
  }
  const d = new Uint8Array(N * N * 4), s = 2.2;
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){
    const L = h[y * N + (x + N - 1) % N], R = h[y * N + (x + 1) % N], Up = h[((y + N - 1) % N) * N + x], Dn = h[((y + 1) % N) * N + x];
    let nx = (L - R) * s, ny = (Up - Dn) * s, nz = 1; const l = Math.hypot(nx, ny, nz); const k = (y * N + x) * 4;
    d[k] = (nx / l * .5 + .5) * 255; d[k + 1] = (ny / l * .5 + .5) * 255; d[k + 2] = (nz / l * .5 + .5) * 255; d[k + 3] = 255; }
  const t = new DataTexture(d, N, N, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (texMicro = t);
}

/* ---------- material: basalto triplanar no espaço da parede, umidade, líquen, musgo, óxido e juntas colunares ---------- */
export function materialBasalto(cfg = PAREDOES, liquen = 0){
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, normalMap: texNormalMicro(), normalScale: new Vector2(.5, .5), side: DoubleSide });
  m.userData.semDetalhe = true;   // o detalhe PBR genérico (luz-cinema) somava outro relevo fino por cima: aqui as microfissuras são próprias
  const UNI = { pbRuido: { value: texRuido() }, pbCor: { value: cfg.corBasalto.slice() }, pbU: { value: U } };
  m.userData.paredaoBasalto = true;
  if(liquen){ UNI.pbLiq = { value: new Vector2(limiarLiquen(liquen), ITAIM.liquenForca) }; m.customProgramCacheKey = () => "basalto-liquen-v1"; }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, UNI);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 cfRocha; attribute float cfVeg; varying vec4 vPbR; varying float vPbV; varying vec3 vPbW; varying vec3 vPbN; varying float vPbS;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vPbR = cfRocha; vPbV = cfVeg; vPbW = (modelMatrix * vec4(transformed, 1.0)).xyz; vPbN = normalize(mat3(modelMatrix) * objectNormal); vPbS = uv.x * 7.0;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec4 vPbR; varying float vPbV; varying vec3 vPbW; varying vec3 vPbN; varying float vPbS; uniform sampler2D pbRuido; uniform vec3 pbCor; uniform float pbU;
      float pbMolhado = 0.0;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      {
        vec3 P = vPbW / pbU, N = normalize(vPbN);
        float hz = vPbS;                                                                             // metros ao longo da borda (vem da malha; calcular pela normal distorcia o desenho)
        vec4 nA = texture2D(pbRuido, vec2(hz / 170.0, P.y / 95.0)), nB = texture2D(pbRuido, vec2(hz / 33.0 + .31, P.y / 19.0)), nC = texture2D(pbRuido, vec2(hz / 7.3, P.y / 5.1) + .57);
        float dist = length(cameraPosition - vPbW) / pbU, perto = 1.0 - smoothstep(60.0, 220.0, dist);
        vec3 bas = pbCor * diffuseColor.rgb * (0.74 + 0.42 * nA.b + 0.2 * (nB.a - 0.5));
        float plano = smoothstep(0.45, 0.85, N.y);
        bas = mix(bas, bas * vec3(1.5, 1.02, 0.6), vPbR.z * (0.55 + 0.45 * nB.g));                   // manchas de oxidação
        bas = mix(bas, vec3(0.235, 0.215, 0.195) * (0.85 + 0.3 * nC.b), vPbR.y * 0.75);                  // cicatriz: rocha fresca, mais clara e quente
        float jx = hz / 1.5 + (texture2D(pbRuido, vec2(hz / 41.0, 0.37)).r - 0.5) * 5.0 + (nB.r - 0.5) * 0.35, jc = floor(jx), jf = jx - jc;                  // colunas de larguras diferentes (posição da junta sorteada)
        float j0 = fract(sin(jc * 12.9898) * 43758.5453) * 0.6 + 0.2;
        float traco = 1.0 - smoothstep(0.0, 0.05 + fwidth(jx), abs(jf - j0));
        float ty = P.y / 3.4 + j0 * 7.0, trav = 1.0 - smoothstep(0.0, 0.03 + fwidth(ty), abs(fract(ty) - 0.5));       // quebras horizontais das colunas, desencontradas
        float junta = vPbR.w * max(traco * (0.45 + 0.75 * nC.b), trav * 0.45 * step(0.45, nB.b)) * (0.35 + 0.65 * perto);
        bas *= 1.0 - 0.42 * clamp(junta, 0.0, 1.0);                                                                   // juntas da disjunção colunar
        float seco = (1.0 - vPbR.x) * (1.0 - vPbR.y);
        float liq = smoothstep(0.55, 0.75, nB.b * 0.6 + nA.r * 0.3 + nC.a * 0.1) * seco * (1.0 - plano * 0.5);
        bas = mix(bas, vec3(0.4, 0.41, 0.375) * (0.88 + 0.22 * nC.r), liq * 0.38);                      // líquens claros (crostosos) na rocha seca
        float liqA = smoothstep(0.68, 0.82, nB.g * 0.7 + nC.g * 0.3) * seco * 0.3;
        bas = mix(bas, vec3(0.4, 0.33, 0.16), liqA);                                                // líquen amarelo-ferrugem, pontual
        float esc = clamp(vPbR.x * smoothstep(0.3, 0.62, nB.r * 0.5 + nC.g * 0.3 + nA.a * 0.2) * 1.15, 0.0, 1.0);   // borda do escorrido quebrada pelo ruído
        bas *= 1.0 - 0.5 * esc;                                                                      // rocha molhada: escorridos escuros
        float musgo = smoothstep(0.5, 0.95, esc * 0.6 + nB.a * 0.35 + nC.b * 0.2 + plano * 0.3) * (0.6 + 0.4 * nC.b);
        bas = mix(bas, vec3(0.06, 0.1, 0.045) * (0.8 + 0.4 * nB.r), musgo * 0.62);                   // musgo nas partes úmidas
        bas = mix(bas, mix(vec3(0.07, 0.12, 0.045), vec3(0.15, 0.16, 0.07), nC.b), clamp(vPbV * smoothstep(0.25, 0.6, nC.r * 0.6 + nB.g * 0.4) * 1.1, 0.0, 1.0));   // mato nos platôs e fendas
        diffuseColor.rgb = bas;
        pbMolhado = esc * (1.0 - vPbV);
      }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.42, pbMolhado * 0.85);");
    if(liquen) aplicaLiquen(sh);
  };
  return m;
}
/* LÍQUEN DO ITAIMBEZINHO: manchas grandes na rocha seca, presas à umidade, à orientação e às fraturas (peso cfLiq.x por vértice;
   cfLiq.y = água da queda). O campo tem distribuição conhecida: `limiarLiquen` acha o corte que dá a cobertura pedida. */
export const campoLiquen = (nA, nB, nC) => nA[0] * .5 + nA[2] * .16 + nB[2] * .24 + nC[1] * .1;
export function limiarLiquen(cob){
  const d = texRuido().image.data, N = texRuido().image.width, V = [], px = (u, v) => { const i = ((Math.floor(((u % 1) + 1) % 1 * N)) + N * Math.floor(((v % 1) + 1) % 1 * N)) * 4; return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]; };
  for(let i = 0; i < 6000; i++){ const h = (i * 137.31) % 5200, y = 600 + (i * 71.7) % 330; V.push(campoLiquen(px(h / 170, y / 95), px(h / 33 + .31, y / 19), px(h / 7.3 + .57, y / 5.1 + .57))); }
  V.sort((a, b) => a - b); return V[Math.max(0, Math.min(V.length - 1, Math.floor((1 - cob) * V.length)))];
}
function aplicaLiquen(sh){
  sh.vertexShader = sh.vertexShader.replace("attribute float cfVeg;", "attribute float cfVeg; attribute vec2 cfLiq; varying vec2 vPbL;").replace("vPbV = cfVeg;", "vPbV = cfVeg; vPbL = cfLiq;");
  sh.fragmentShader = sh.fragmentShader.replace("varying vec4 vPbR;", "varying vec4 vPbR; varying vec2 vPbL; uniform vec2 pbLiq;")
    .replace("float musgo = smoothstep(0.5", `{
          float campo = nA.r * 0.5 + nA.b * 0.16 + nB.b * 0.24 + nC.g * 0.1;
          campo += 0.03 * N.z - 0.16 * smoothstep(0.15, 0.7, vPbR.x) - 0.06 * junta - 0.05 * vPbR.y;           // face mais clara e úmida de ar; some no escorrido, na junta e na cicatriz nova
          float lq = smoothstep(pbLiq.x - 0.02, pbLiq.x + 0.035, campo) * (1.0 - esc) * (1.0 - vPbL.y) * vPbL.x;
          float crosta = 0.72 + 0.28 * smoothstep(0.3, 0.6, nC.a * 0.6 + nB.g * 0.4);
          vec3 corL = mix(vec3(0.43, 0.435, 0.405), vec3(0.33, 0.385, 0.265), smoothstep(0.42, 0.6, nB.r * 0.5 + nA.g * 0.5)) * (0.72 + 0.5 * nC.r);
          bas = mix(bas, corL * (0.8 + 0.2 * diffuseColor.r), lq * crosta * pbLiq.y);
          bas *= 1.0 - 0.35 * esc * vPbL.x;                                                                   // escorrimento preto
          float oc = smoothstep(0.58, 0.72, nB.a * 0.55 + nA.g * 0.45) * (1.0 - lq) * vPbL.x;
          bas = mix(bas, vec3(0.30, 0.19, 0.095) * (0.7 + 0.5 * nC.b), oc * 0.45);                             // ocre e ferrugem
        }
        float musgo = smoothstep(0.5`)
    .replace("musgo * 0.62);", `musgo * mix(0.62, 0.3, vPbL.x));
        bas = mix(bas, vec3(0.075, 0.17, 0.035) * (0.7 + 0.6 * nC.r), vPbL.y * vPbL.x * smoothstep(0.42, 0.62, nB.g * 0.5 + nC.a * 0.5) * 0.8);   // musgo vivo só onde a queda molha`)
}

/* ---------- uma linha de borda: colunas interpoladas ---------- */
function preparaLinha(pts, op){
  const n = pts.length, sU = new Float64Array(n);
  for(let i = 1; i < n; i++) sU[i] = sU[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  /* normais suavizadas (as pontas não rasgam a malha) */
  let nx = pts.map(p => p.nx), nz = pts.map(p => p.nz);
  for(let it = 0; it < 3; it++){ const ax = nx.slice(), az = nz.slice(); for(let i = 1; i < n - 1; i++){ const x = ax[i - 1] + 2 * ax[i] + ax[i + 1], z = az[i - 1] + 2 * az[i] + az[i + 1], l = Math.hypot(x, z) || 1; nx[i] = x / l; nz[i] = z / l; } }
  const comp = sU[n - 1] / U;
  /* curvatura da borda (1/m): limita o relevo nos cantos fechados para a parede não dobrar sobre si mesma */
  const kur = new Float64Array(n); for(let i = 0; i < n; i++){ const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), ds = (sU[b] - sU[a]) / U || 1, tx = (pts[b].x - pts[a].x), tz = (pts[b].z - pts[a].z), l = Math.hypot(tx, tz) || 1; kur[i] = ((nx[b] - nx[a]) * tx + (nz[b] - nz[a]) * tz) / l / ds; }
  function amostra(sM){                                                                       // s em metros → ponto, normal, topo, base (u)
    const su = Math.max(0, Math.min(sU[n - 1], sM * U)); let lo = 0, hi = n - 1; while(hi - lo > 1){ const m = (lo + hi) >> 1; if(sU[m] <= su) lo = m; else hi = m; }
    const L = sU[hi] - sU[lo] || 1, t = (su - sU[lo]) / L, a = pts[lo], b = pts[hi];
    let x = mix(nx[lo], nx[hi], t), z = mix(nz[lo], nz[hi], t); const l = Math.hypot(x, z) || 1;
    return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), nx: x / l, nz: z / l, topo: mix(a.topo, b.topo, t), base: mix(a.base, b.base, t), k: mix(kur[lo], kur[hi], t), vert: mix(a.vert || 0, b.vert || 0, t), cone: mix(a.cone || 0, b.cone || 0, t), sg: op.sPontos ? mix(a.s, b.s, t) : undefined, tx: (b.x - a.x) / L, tz: (b.z - a.z) / L };
  }
  return { pts, comp, amostra, op, s0: op.s0 || 0 };
}

/* ---------- geometria de um trecho [sA, sB] com passos (ds, dv) em metros ---------- */
export function geraTrecho(G, linha, sA, sB, ds, dv, contatos, cfg = PAREDOES){
  const op = linha.op, ext = op.extensaoM ?? 22, neutro = op.neutroM || 0, cols = [];
  const n = Math.max(1, Math.ceil((sB - sA) / ds)), s0 = Math.max(0, sA - ds), s1 = Math.min(linha.comp, sB + ds);  // uma coluna de sobra em cada ponta (sem fresta entre trechos)
  for(let i = 0; ; i++){ const s = Math.min(s1, s0 + i * (s1 - s0) / (n + 2)); cols.push(s); if(s >= s1) break; }
  const C = cols.map(s => { const a = linha.amostra(s), sg = a.sg ?? s + linha.s0, topoM = a.topo / U, baseM = a.base / U, queda = topoM - baseM, tal = talusM(sg, queda, cfg, a);
    return { s, sg, a, topoM, baseM, queda, tal, w0: topoM + empena(sg), w1: baseM - ext - (op.talusGeo ? tal.H : 0) + empena(sg) }; }).filter(c => c.queda > 4);
  if(C.length < 2) return null;
  /* linhas no espaço "altitude corrigida" w: espaçamento dv + contatos dos derrames (degraus nítidos) */
  let wTop = -1e9, wBot = 1e9; for(const c of C){ wTop = Math.max(wTop, c.w0); wBot = Math.min(wBot, c.w1); }
  const W = []; for(let w = wTop; w > wBot; w -= dv) W.push(w); W.push(wBot);
  if(contatos) for(const y of G.contatos) if(y < wTop && y > wBot){ W.push(y + .45, y - .45); }
  W.sort((a, b) => b - a); const R = [W[0]]; for(const w of W) if(R[R.length - 1] - w > Math.min(.35, dv * .2)) R.push(w);
  const nc = C.length, nr = R.length, pos = new Float32Array(nc * nr * 3), uv = new Float32Array(nc * nr * 2), cor = new Float32Array(nc * nr * 3), roc = new Float32Array(nc * nr * 4), veg = new Float32Array(nc * nr), frs = new Float32Array(nc * nr), tals = new Float32Array(nc * nr), lados = new Float32Array(nc * nr), liq = op.liquen ? new Float32Array(nc * nr * 2) : null;
  const LR = R.map(w => perfilLinha(w)), dop = { escala: op.escala, talusGeo: op.talusGeo };
  for(let i = 0; i < nc; i++){ const c = C[i], e = empena(c.sg), prot = op.protege ? op.protege(c.a.x, c.a.z) : 0, PC = perfilColuna(c.sg, cfg, G.quedas), vert = c.a.vert || 0, PV = vert > 0 ? colunaVertical(c.sg, G.quedas) : null, fundo = c.baseM - ext - (op.talusGeo ? c.tal.H : 0);
    dop.talusH = c.tal.H; dop.talusL = c.tal.L; dop.baseM = c.baseM; dop.protecao = prot;
    const limP = c.a.k < -1e-4 ? .65 / -c.a.k : 1e9, limN = c.a.k > 1e-4 ? .65 / c.a.k : 1e9;
    for(let j = 0; j < nr; j++){
      let yM = R[j] - e; if(yM > c.topoM) yM = c.topoM; if(yM < fundo) yM = fundo;
      const hRel = c.topoM - yM, d = vert > 0 ? deslocamentoVertical(G, c.sg, G.quedas, LR[j], yM, yM + e, hRel, c.queda, dop, vert, PC, PV) : deslocamentoRapido(G, PC, LR[j], yM, yM + e, hRel, c.queda, dop, cfg);
      let lado = neutro * Math.min(1, hRel / Math.max(1, c.queda)) + d.o; if(lado > 0){ if(limP < 200) lado = limP * Math.tanh(lado / limP); } else if(limN < 200) lado = -limN * Math.tanh(-lado / limN);
      const k = i * nr + j; lados[k] = lado;
      pos[k * 3] = c.a.x + c.a.nx * lado * U; pos[k * 3 + 1] = yM * U; pos[k * 3 + 2] = c.a.z + c.a.nz * lado * U;
      uv[k * 2] = c.sg / 7; uv[k * 2 + 1] = yM / 7;
      cor[k * 3] = cor[k * 3 + 1] = cor[k * 3 + 2] = d.tom;
      roc[k * 4] = d.umido; roc[k * 4 + 1] = d.cic; roc[k * 4 + 2] = d.oxido; roc[k * 4 + 3] = d.col; frs[k] = d.fr; tals[k] = d.tal; if(liq){ liq[k * 2] = vert; liq[k * 2 + 1] = Math.min(1, PC.agua * 1.1); }
    } }
  /* triângulos: orientação para fora do vão */
  const t0 = C[1].a, f = (C[1].a.x - C[0].a.x) * C[0].a.nz - (C[1].a.z - C[0].a.z) * C[0].a.nx, inv = f < 0;
  const idx = new Uint32Array((nc - 1) * (nr - 1) * 6); let q = 0;
  for(let i = 0; i < nc - 1; i++) for(let j = 0; j < nr - 1; j++){ const a = i * nr + j, b = (i + 1) * nr + j, c = i * nr + j + 1, d = (i + 1) * nr + j + 1;
    if(inv){ idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c; } else { idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; } }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setAttribute("color", new Float32BufferAttribute(cor, 3));
  g.setAttribute("cfRocha", new Float32BufferAttribute(roc, 4)); g.setIndex(new Uint32BufferAttribute(idx, 1)); g.computeVertexNormals();
  /* vegetação só em platôs, fendas e pontos úmidos */
  const N = g.attributes.normal.array;
  for(let i = 0; i < nc; i++) for(let j = 0; j < nr; j++){ const k = i * nr + j, ny = N[k * 3 + 1], sg = C[i].sg, y = pos[k * 3 + 1] / U;
    const plat = sst(.5, .85, ny), umid = roc[k * 4], ruido = ruido2(sg / 6, y / 4, 90) * .5 + .5, mancha = sst(.35, .7, ruido2(sg / 38, y / 16, 91) * .5 + .5);   // moitas em manchas, não um fio verde contínuo
    veg[k] = Math.min(.95, plat * mancha * (.45 + .55 * ruido) + frs[k] * umid * .5 * ruido + sst(.75, 1, umid) * .25 * ruido + sst(.12, .6, tals[k]) * (.25 + .75 * ruido)); }
  g.setAttribute("cfVeg", new Float32BufferAttribute(veg, 1));
  if(liq) g.setAttribute("cfLiq", new Float32BufferAttribute(liq, 2));
  if(op.talusGeo) g.userData.talus = tals;
  g.userData.malha = { s: C.map(c => c.s), nr, lados, pos };                                 // a mesma rocha desenhada, para a colisão e para a lâmina das quedas
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/* ---------- tufos: folhas arqueadas em roseta (samambaia/gravatá), presas nos platôs, fendas e pontos úmidos ---------- */
let geoTufo = null, matTufo = null;
function pecasTufo(){
  if(geoTufo) return;
  const pos = [], cor = [], idx = [];
  for(let f = 0; f < 9; f++){ const an = f / 9 * 6.283 + hash(f, 1) * .5, L = .8 + .5 * hash(f, 2), cx = Math.cos(an), cz = Math.sin(an), base = pos.length / 3;
    for(let i = 0; i <= 3; i++){ const t = i / 3, r = L * t, y = .75 * L * Math.sin(t * 2.3) * .8, w = .13 * Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI) + .012;
      pos.push(cx * r - cz * w, y, cz * r + cx * w, cx * r + cz * w, y, cz * r - cx * w); const c = .55 + .45 * t; cor.push(c, c, c, c, c, c); }
    for(let i = 0; i < 3; i++){ const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  geoTufo = new BufferGeometry(); geoTufo.setAttribute("position", new Float32BufferAttribute(pos, 3)); geoTufo.setAttribute("color", new Float32BufferAttribute(cor, 3)); geoTufo.setIndex(idx); geoTufo.computeVertexNormals();
  matTufo = new MeshStandardMaterial({ vertexColors: true, roughness: .85, side: DoubleSide }); matTufo.userData.semDetalhe = true;
}
function plantaTufos(geo, max, semente){
  const V = geo.attributes.cfVeg.array, P = geo.attributes.position.array, N = geo.attributes.normal.array, n = V.length, lista = [];
  for(let k = 0; k < n; k++) if(V[k] > .3 && hash(k, semente, 5) < V[k]) lista.push(k);
  if(!lista.length) return null; pecasTufo();
  const passo = Math.max(1, lista.length / max), q = Math.min(max, lista.length), I = new InstancedMesh(geoTufo, matTufo, q), m = new Matrix4(), r = new Quaternion(), e = new Euler(), p = new Vector3(), esc = new Vector3(), c = new Color();
  for(let i = 0; i < q; i++){ const k = lista[Math.floor(i * passo)], t = (.7 + 1.3 * hash(k, semente, 6)) * U; p.set(P[k * 3] + N[k * 3] * .1, P[k * 3 + 1] - .1, P[k * 3 + 2] + N[k * 3 + 2] * .1);
    e.set(N[k * 3 + 2] * .6, hash(k, semente, 7) * 6.283, -N[k * 3] * .6); esc.set(t, t * (.8 + .5 * hash(k, semente, 8)), t); I.setMatrixAt(i, m.compose(p, r.setFromEuler(e), esc));
    const h = hash(k, semente, 9); I.setColorAt(i, c.setRGB(.1 + .1 * h, .17 + .08 * h, .05 + .03 * h)); }
  I.name = "tufos-paredao"; I.receiveShadow = true; I.computeBoundingSphere(); return I;
}

/* ---------- bloco angular de basalto (tálus) e blocos sobre o tálus geométrico da Fortaleza ---------- */
const geoBlocoC = {};
export function geoBloco(detalhe = 1){                                                          // 0 = versão de longe (20 triângulos)
  if(geoBlocoC[detalhe]) return geoBlocoC[detalhe];
  const g = new IcosahedronGeometry(1, detalhe), p = g.attributes.position, n = p.count;
  for(let i = 0; i < n; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .74 + .42 * hash(Math.round(x * 97), Math.round(y * 89), Math.round(z * 83)); p.setXYZ(i, x * k * 1.15, y * k * .8, z * k); }
  g.computeVertexNormals(); const r = new Float32Array(n * 4); for(let i = 0; i < n; i++){ r[i * 4] = .12; r[i * 4 + 1] = .3; }
  const veg = new Float32Array(n), N = g.attributes.normal; for(let i = 0; i < n; i++) veg[i] = .7 * sst(.6, .95, N.getY(i));
  g.setAttribute("color", new Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute("cfRocha", new Float32BufferAttribute(r, 4)); g.setAttribute("cfVeg", new Float32BufferAttribute(veg, 1));
  return (geoBlocoC[detalhe] = g);
}
function plantaBlocos(geo, material, semente, max = 260){
  const T = geo.userData.talus; if(!T) return null; const P = geo.attributes.position.array, L = [];
  for(let k = 0; k < T.length; k++) if(T[k] > .05 && T[k] < .9 && hash(k, semente, 31) < .16) L.push(k);
  if(!L.length) return null; const passo = Math.max(1, L.length / max), q = Math.min(max, L.length), I = new InstancedMesh(geoBloco(), material, q), m = new Matrix4(), r = new Quaternion(), e = new Euler(), p = new Vector3(), v = new Vector3();
  for(let i = 0; i < q; i++){ const k = L[Math.floor(i * passo)], h = hash(k, semente, 32), t = (.4 + 3.6 * h * h * h) * (.6 + .7 * T[k]) * U; p.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]); e.set(hash(k, 1, 33) * 3, hash(k, 2, 33) * 6.28, hash(k, 3, 33) * 3); v.set(t, t * (.7 + .5 * hash(k, 4, 33)), t); I.setMatrixAt(i, m.compose(p, r.setFromEuler(e), v)); }
  I.name = "blocos-talus"; I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); return I;
}

/* ============================================================================================================
   GERENCIADOR: linhas de borda → árvore de trechos → malhas por distância
   ============================================================================================================ */
export function criarParedoesBasalto(M){
  const cfg = PAREDOES, Q = qualidade(), passos = cfg.passo[Q.nome] || cfg.passo.media, NIV = passos.length;
  const G = criaGeologia(7), material = materialBasalto(cfg), grupo = new Group(); grupo.name = "paredoes-basalto";
  const S = { linhas: [], nos: [], fila: [], cache: new Map(), alvoSet: new Set(), relogio: 0, montados: 0, msUltimo: 0, ativo: !!cfg.ligado, tris: 0, versao: 0 };
  if(S.ativo && M.cen?.grupo) M.cen.grupo.add(grupo);

  let materialLiquen = null;
  function adicionaLinha(pts, op = {}){
    if(!S.ativo || pts.length < 2) return null;
    const L = preparaLinha(pts, op); L.id = S.linhas.length; L.s0 = (op.s0 ?? L.id * 7919); S.linhas.push(L);
    /* raízes de 4^(NIV-1) × noM */
    const tam = (n) => cfg.noM * Math.pow(4, n);
    const cria = (nivel, sA, sB, raiz) => { const no = { L, nivel, sA, sB, filhos: null, mesh: null, raiz: null, chave: L.id + ":" + nivel + ":" + sA.toFixed(1) };
      const pp = [sA, (sA + sB) / 2, sB].map(s => L.amostra(s)); no.amostras = pp; no.yMin = Math.min(...pp.map(p => p.base)) - 40 * U; no.yMax = Math.max(...pp.map(p => p.topo)); no.raiz = raiz || no; if(op.temChao){ const n = Math.max(1, Math.ceil((sB - sA) / 10)), V = new Map(); for(let i = 0; i <= n; i++){ const p = L.amostra(sA + (sB - sA) * i / n); for(const d of [-4, 8]){ const x = p.x + p.nx * d * U, z = p.z + p.nz * d * U; V.set(Math.floor(x / (150 * U)) + "," + Math.floor(z / (150 * U)), [x, z]); } } no.chao = [...V.values()]; }
      if(nivel > 0){ no.filhos = []; const t = tam(nivel - 1); for(let s = sA; s < sB - 1e-6; s += t) no.filhos.push(cria(nivel - 1, s, Math.min(sB, s + t), no.raiz)); }
      return no; };
    /* linha curta: a raiz tem o tamanho dela (com a raiz de sempre, uma parede de 300 m ficava no nível mais grosso até bem perto) */
    let nr = NIV - 1; if(op.raizCurta){ nr = Math.min(nr, 2); while(nr > 0 && tam(nr - 1) >= L.comp) nr--; }
    const T = tam(nr); for(let s = 0; s < L.comp - 1e-6; s += T) S.nos.push(cria(nr, s, Math.min(L.comp, s + T)));
    S.relogio = 0; return L;
  }

  function distancia(no, J){
    let d = 1e18; for(const p of no.amostras){ const dx = p.x - J.x, dz = p.z - J.z; d = Math.min(d, dx * dx + dz * dz); }
    const s2 = (no.sB - no.sA) * U * .5, dh = Math.max(0, Math.sqrt(d) - s2), dy = J.y > no.yMax ? J.y - no.yMax : J.y < no.yMin ? no.yMin - J.y : 0;
    return Math.hypot(dh, dy) / U;
  }
  const temChao = (no) => !no.chao || no.chao.every(([x, z]) => no.L.op.temChao(x, z));
  /* escolhe os trechos a desenhar (raiz → filhos enquanto perto) */
  function seleciona(no, J, out){
    const maxM = no.L.op.maxDistM, d = distancia(no, J);
    if(maxM && d > maxM) return;
    if(no.chao && !temChao(no)){ if(no.filhos && no.nivel > 1) for(const f of no.filhos) seleciona(f, J, out); return; }   // sem terreno montado embaixo a parede não é desenhada
    if(no.filhos && d < (no.L.op.refina || cfg.refina) * (no.sB - no.sA)){ for(const f of no.filhos) seleciona(f, J, out); return; }
    out.push(no);
  }
  function monta(no){
    const [ds, dv] = passos[no.nivel]; const t0 = performance.now();
    const geo = geraTrecho(G, no.L, no.sA, no.sB, ds, dv, no.nivel <= 1, cfg);
    S.msUltimo = performance.now() - t0; S.montados++;
    if(!geo){ no.vazio = true; return; }
    const m = new Mesh(geo, no.L.op.liquen ? (materialLiquen ??= materialBasalto(cfg, ITAIM.liquen)) : material); m.name = "fortaleza-paredao-basalto-" + no.nivel; m.frustumCulled = true; m.receiveShadow = true; m.castShadow = cfg.sombras && no.nivel <= 1; m.matrixAutoUpdate = false; m.updateMatrix();
    if(no.L.op.temChao) m.userData.semCorte = true;                                          // o corte por distância (corte-distancia.js) escondia a parede além de 2,7 km e o terreno ficava aberto
    const nt = no.nivel === 0 ? cfg.tufos[Q.nome] || 0 : 0; if(nt){ const I = plantaTufos(geo, nt, no.L.id * 31 + Math.round(no.sA)); if(I) m.add(I); }
    if(no.nivel <= 1 && no.L.op.talusGeo && cfg.talus.blocos){ const B = plantaBlocos(geo, material, no.L.id * 17 + Math.round(no.sA)); if(B) m.add(B); }
    no.mesh = m; S.cache.set(no.chave, no);
    /* descarta os mais antigos, nunca os que estão desenhados nem os da seleção atual (senão uma parede grande nunca terminava de montar) */
    if(S.cache.size > cfg.cacheTrechos + S.alvoSet.size){ for(const [k, n] of S.cache){ if(S.cache.size <= cfg.cacheTrechos + S.alvoSet.size) break; if(n !== no && n.mesh && !n.mesh.parent && !S.alvoSet.has(n)){ n.mesh.geometry.dispose(); n.mesh.children.forEach(c => c.dispose()); n.mesh = null; S.cache.delete(k); } } }
  }
  /** folha da árvore (nível 0, a rocha vista de perto) da linha L no metro s, ou do nível pedido */
  function noEm(L, s, nivel = 0){ let n = S.nos.find(r => r.L === L && s >= r.sA && s <= r.sB); while(n && n.nivel > nivel) n = n.filhos.find(f => s <= f.sB) || n.filhos.at(-1); return n || null; }
  /** colunas da malha desse trecho: a que está na tela ou, antes de ela ser montada, a mesma calculada na hora */
  function malhaDe(no){ if(no.malha !== undefined) return no.malha; const g = no.mesh?.geometry || geraTrecho(G, no.L, no.sA, no.sB, ...passos[no.nivel], no.nivel <= 1, cfg); no.malha = g?.userData.malha || null; if(g && !no.mesh) g.dispose(); return no.malha; }
  /** trechos desenhados agora: linha → [[início, fim]] em metros, já emendados; o terreno fecha onde não há nenhum (forro) */
  function cobertura(){ const V = new Map(), ve = (n) => { if(n.mesh?.parent){ if(!V.has(n.L)) V.set(n.L, []); V.get(n.L).push([n.sA - .5, n.sB + .5]); } if(n.filhos) for(const f of n.filhos) ve(f); }; for(const n of S.nos) ve(n);
    for(const [L, T] of V){ T.sort((a, b) => a[0] - b[0]); const J = [T[0]]; for(const t of T) if(t[0] <= J.at(-1)[1]) J.at(-1)[1] = Math.max(J.at(-1)[1], t[1]); else J.push(t); V.set(L, J); } return V; }
  const desenhados = new Map();
  const camW = { x: 0, y: 0, z: 0 };
  function tick(dt, Jog){
    if(!S.ativo || !S.nos.length) return;
    let J = Jog; if(M.cam){ M.cam.updateMatrixWorld(); const e = M.cam.matrixWorld.elements; camW.x = e[12]; camW.y = e[13]; camW.z = e[14]; J = camW; }   // nível de detalhe pela câmera (voo e cenas)
    if(!J) return;
    S.relogio -= dt;
    if(S.relogio <= 0){ S.relogio = .3; const alvo = []; for(const r of S.nos) seleciona(r, J, alvo); S.alvo = alvo; S.alvoSet = new Set(alvo);
      /* raiz sem nada desenhado: primeiro a versão grossa dela inteira (aparece logo, sem buraco), depois o detalhe */
      const raizes = [...new Set(alvo.map(n => n.raiz))].filter(r => !desenhados.has(r) && !r.mesh && !r.vazio && temChao(r));
      S.fila = raizes.concat(alvo.filter(n => !n.mesh && !n.vazio && !raizes.includes(n)).map(n => ({ n, d: distancia(n, J) })).sort((a, b) => a.d - b.d).map(x => x.n)); }
    const t0 = performance.now(); while(S.fila.length && (performance.now() - t0 < cfg.orcamentoMs)){ const n = S.fila.shift(); if(!n.mesh && !n.vazio) monta(n); }
    if(!S.alvo) return;
    /* troca por raiz, só quando todos os trechos novos dela estão prontos: nunca abre buraco nem sobrepõe níveis */
    const porRaiz = new Map(); for(const n of S.alvo){ if(!porRaiz.has(n.raiz)) porRaiz.set(n.raiz, []); porRaiz.get(n.raiz).push(n); }
    for(const [r, ant] of desenhados) if(!porRaiz.has(r)){ for(const n of ant) if(n.mesh) grupo.remove(n.mesh); desenhados.delete(r); }
    for(const [r, lista] of porRaiz){ const ant = desenhados.get(r);
      if(!lista.every(n => n.mesh || n.vazio)){ if(ant) for(const n of ant) if(n.mesh && !temChao(n)){ grupo.remove(n.mesh); ant.delete(n); } if(!ant && r.mesh && temChao(r)){ grupo.add(r.mesh); desenhados.set(r, new Set([r])); } continue; }
      const novo = new Set(lista.filter(n => n.mesh)); if(ant) for(const n of ant) if(!novo.has(n) && n.mesh) grupo.remove(n.mesh);
      for(const n of novo) if(!n.mesh.parent) grupo.add(n.mesh); desenhados.set(r, novo); }
    for(const n of S.alvo) if(n.mesh && n.L.op.tufosM) for(const c of n.mesh.children) if(c.name === "tufos-paredao") c.visible = distancia(n, J) < n.L.op.tufosM;   // moitas de menos de ~3 pixels não são desenhadas
    let soma = 0; S.tris = 0; for(const m of grupo.children){ S.tris += m.geometry.index.count / 3; soma += m.id * 7 + m.geometry.id; } if(soma !== S.somaDesenho){ S.somaDesenho = soma; S.versao++; }
  }

  return { nome: "paredoes-basalto", S, G, material, grupo, adicionaLinha, noEm, malhaDe, cobertura, tick, semCongelar: true,
    get ativo(){ return S.ativo; },
    info: () => "paredões basalto: " + S.linhas.length + " linhas · " + grupo.children.length + " trechos · " + Math.round(S.tris / 1000) + "k tri · fila " + S.fila.length + " · " + S.msUltimo.toFixed(1) + " ms" };
}

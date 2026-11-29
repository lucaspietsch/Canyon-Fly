import { SEPIA } from "../sepia.js";
import { Mesh, BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute, ShaderMaterial, Vector3, Vector2, Color } from "three";
import { texRuido } from "../ruido.js";
import { HORIZONTE } from "../config.js";

/* Fundo distante só no setor norte/nordeste do Fortaleza, à cota do vale.
   A geometria do cânion e seus paredões permanecem independentes desta paisagem. */

function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177 | 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v; };
const fbm = (x, y, o = 5) => { let a = .5, s = 0, f = 1; for(let i = 0; i < o; i++){ s += a * vn(x * f, y * f); a *= .5; f *= 2.03; } return s; };
const ridged = (x, y, o = 5) => { let a = .5, s = 0, f = 1; for(let i = 0; i < o; i++){ const n = 1 - Math.abs(2 * vn(x * f, y * f) - 1); s += a * n * n; a *= .5; f *= 2.1; } return s; };

const VERT = `
uniform vec3 uCam; varying vec3 vP; varying float vD; varying vec3 vN; attribute vec3 normal2;
void main(){
  vec3 d = position - uCam; float D = length(d);
  float Dc = D < 6000.0 ? D : 6000.0 + 2400.0 * (1.0 - exp(-(D - 6000.0) / 90000.0));      // compressão da distância (mesma direção, mesma ordem de profundidade)
  vec3 Pc = uCam + d / max(D, 1e-3) * Dc;
  vP = position; vD = D; vN = normal2;
  gl_Position = projectionMatrix * viewMatrix * vec4(Pc, 1.0);
}`;
const FRAG = `uniform float cfSepia;

varying vec3 vP; varying float vD; varying vec3 vN;
uniform sampler2D uN; uniform vec3 uAmb, uSun, uSunDir, uMoon, uMoonDir, uHaze, uMist, uCam, uCRocha, uCMata, uCCampo; uniform float uFade0, uTopo, uMistK, uAtmos, uNoite, uTime, uChao, uHazeD, uLum; uniform vec2 uWind;
float h13(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main(){
  float fade = smoothstep(uFade0, uFade0 + 3200.0, vD);
  if(fade < h13(vec3(gl_FragCoord.xy, 1.0))) discard;                                 // entrada suave (dithering) sobre o cenário real
  vec3 N = normalize(vN); float slope = 1.0 - N.y, rel = vP.y - uChao;
  float n1 = texture2D(uN, vP.xz * .00012).r, n2 = texture2D(uN, vP.xz * .0007).g, n3 = texture2D(uN, vP.xz * .003).b;
  vec3 rocha = uCRocha * mix(.82, 1.12, n2) * (.88 + .22 * sin(rel * .012 + n1 * 6.0));       // faixas horizontais de derrames de basalto
  vec3 mata = uCMata * mix(.8, 1.2, n2) * mix(.62, 1.0, smoothstep(-2300.0, -500.0, rel));      // vales mais escuros
  vec3 campo = uCCampo * mix(.85, 1.1, n1);
  float rochoso = smoothstep(.26, .5, slope + .16 * (n1 - .5));
  float alto = smoothstep(-350.0, 0.0, rel) * (1.0 - smoothstep(380.0, 800.0, rel)) * smoothstep(.3, .05, slope);
  vec3 base = mix(mata, rocha, rochoso); base = mix(base, campo, alto * .8); base *= .9 + .22 * n3; base = mix(base, rocha * 1.05, smoothstep(1500.0, 2600.0, rel) * .7);   // cristas altas: rocha exposta
  float diff = max(dot(N, uSunDir), 0.0), diffL = max(dot(N, uMoonDir), 0.0);
  vec3 col = base * (uAmb + uSun * diff + uMoon * diffL);
  float cs = texture2D(uN, vP.xz * .00003 + uWind * uTime * 9.0).r;                      // sombras de nuvens que passam devagar
  col *= 1.0 - .3 * smoothstep(.5, .7, cs) * (1.0 - uNoite);
  float mm = smoothstep(uTopo + 150.0, uTopo - 420.0, vP.y) * uMistK;                    // neblina enchendo os vales (picos furando)
  col = mix(col, uMist, mm * .93);
  float f = 1.0 - exp(-pow(vD / uHazeD, 1.12));                                           // perspectiva atmosférica
  col = mix(col, uHaze, clamp(f * uAtmos, 0.0, 1.0) * .97);
  vec2 cel = floor(vP.xz / 1500.0); float cid = h13(vec3(cel, 3.0));
  if(vD > 52000.0 && rel < -1300.0 && cid > .985) col += vec3(1.0, .62, .25) * uNoite * .55 * smoothstep(.3, .0, length(fract(vP.xz / 1500.0) - .5) - .1);   // luzes de cidades muito distantes
  if(cfSepia > 0.001){ vec3 cfS = vec3(dot(col, vec3(.393, .769, .189)), dot(col, vec3(.349, .686, .168)), dot(col, vec3(.272, .534, .131))); cfS = mix(vec3(dot(cfS, vec3(.299, .587, .114))), cfS, .8); col = mix(col, (cfS - .5) * .95 + .5, cfSepia * .65); }   // sépia de 1950
  gl_FragColor = vec4(col, 1.0);
}`;

export function criarHorizonte(M, luzes){
  const { cen, ciclo } = M, C = HORIZONTE, chao = cen.campo.chao, centro = [1200, 0];
  const { terraPoli, norte, emPoli } = cen.campo;
  /* a paisagem distante usa versões ralas dos polígonos (a borda deformada é densa e o teste de pertinência rodaria ~100 mil vezes) */
  const rala = (P, n) => { const k = Math.max(1, Math.round(P.length / n)); return P.filter((p, i) => i % k === 0 || i === P.length - 1); }, terraR = rala(terraPoli, 160), norteR = rala(norte, 160);
  const terra = (x, z) => emPoli(terraR, x, z) || emPoli(norteR, x, z);

  /* picos cônicos (sorteio fixo) */
  const R = rng(C.seed), picos = [];
  for(let i = 0; i < C.picos; i++){ const a = R() * 6.283, dist = 9000 + Math.pow(R(), 1.7) * (C.distMaxKm * 2940 - 12000), h = C.alturaPicos[0] + R() * (C.alturaPicos[1] - C.alturaPicos[0]) * (.55 + .45 * Math.min(1, dist / 80000)), r = C.raioPicos[0] + R() * (C.raioPicos[1] - C.raioPicos[0]), ex = 1.05 + R() * .9, el = .7 + R() * .6, ro = R() * 3;
    picos.push({ x: centro[0] + Math.cos(a) * dist, z: centro[1] + Math.sin(a) * dist, h, r, ex, el, c: Math.cos(ro), s: Math.sin(ro) }); }
  const cones = (x, z) => { let m = 0; for(let i = 0; i < picos.length; i++){ const p = picos[i], dx = x - p.x, dz = z - p.z, u = (dx * p.c + dz * p.s) / (p.r * p.el), v = (-dx * p.s + dz * p.c) / p.r, d = Math.sqrt(u * u + v * v); if(d < 1){ const hh = p.h * Math.pow(1 - d, p.ex); if(hh > m) m = hh; } } return m; };

  /* altura em (x, z) */
  // Fundo apenas ao norte/nordeste geográfico do Fortaleza. A linha mais alta
  // fica à cota do fundo do cânion; esta malha não altera os paredões existentes.
  const altura=(x,z)=>Math.min(chao-2650,chao-3050+cones(x,z)*.035+ridged(x/9500+5,z/9500+9,4)*300+(fbm(x/6000,z/6000,4)-.5)*140);
  const setorFundo=(x,z)=>{const dx=x-centro[0],dz=z-centro[1],r=Math.hypot(dx,dz);return r>0&&(dx*.726-dz*.688)/r>.84;};

  /* malha polar */
  const K = C.aneis, S = C.setores, r0 = C.distMinU, r1 = C.distMaxKm * 2940, ratio = Math.pow(r1 / r0, 1 / (K - 1));
  const pos = new Float32Array((K * S) * 3), nor = new Float32Array((K * S) * 3), land = new Uint8Array(K * S);
  for(let k = 0; k < K; k++){ const r = r0 * Math.pow(ratio, k); for(let j = 0; j < S; j++){ const a = j / S * Math.PI * 2, x = centro[0] + Math.cos(a) * r, z = centro[1] + Math.sin(a) * r, i = k * S + j, escolhido=setorFundo(x,z),L=escolhido?terra(x,z):true;
      land[i] = L ? 1 : 0; pos[i * 3] = x; pos[i * 3 + 2] = z; pos[i * 3 + 1] = escolhido?altura(x,z):chao-3050; } }
  const H = (k, j) => pos[((k + K) % K * S + (j + S) % S) * 3 + 1];
  for(let k = 0; k < K; k++) for(let j = 0; j < S; j++){ const i = k * S + j, r = r0 * Math.pow(ratio, k), dr_ = r * (ratio - 1), da = r * 2 * Math.PI / S; const kk = Math.min(K - 1, k + 1), k0 = Math.max(0, k - 1);
    const hx = (H(kk, j) - H(k0, j)) / (dr_ * (kk - k0 + 0.0001)), hz = (H(k, j + 1) - H(k, j - 1)) / (2 * da); const a = j / S * Math.PI * 2; const dx = Math.cos(a), dz = Math.sin(a), tx = -Math.sin(a), tz = Math.cos(a);
    const gx = hx * dx + hz * tx, gz = hx * dz + hz * tz; const l = Math.hypot(gx, 1, gz); nor[i * 3] = -gx / l; nor[i * 3 + 1] = 1 / l; nor[i * 3 + 2] = -gz / l; }
  const idx = []; for(let k = 0; k < K - 1; k++) for(let j = 0; j < S; j++){ const a = k * S + j, b = k * S + (j + 1) % S, c = (k + 1) * S + j, d = (k + 1) * S + (j + 1) % S; if((land[a] && land[b] && land[c] && land[d])||!setorFundo((pos[a*3]+pos[d*3])/2,(pos[a*3+2]+pos[d*3+2])/2)) continue; idx.push(a, c, b, b, c, d); }
  const geo = new BufferGeometry(); geo.setAttribute("position", new Float32BufferAttribute(pos, 3)); geo.setAttribute("normal2", new Float32BufferAttribute(nor, 3)); geo.setIndex(new Uint32BufferAttribute(new Uint32Array(idx), 1));
  const U = { uCam: { value: new Vector3() }, uN: { value: texRuido() }, uAmb: { value: new Vector3(.4, .4, .4) }, uSun: { value: new Vector3() }, uSunDir: { value: new Vector3(0, 1, 0) }, uMoon: { value: new Vector3() }, uMoonDir: { value: new Vector3(0, 1, 0) }, uHaze: { value: new Vector3(.7, .8, .9) }, uMist: { value: new Vector3(.95, .95, .95) },
    uCRocha: { value: new Vector3(...C.cores.rocha) }, uCMata: { value: new Vector3(...C.cores.mata) }, uCCampo: { value: new Vector3(...C.cores.campo) }, uFade0: { value: C.entradaU }, uTopo: { value: -1e5 }, uMistK: { value: 0 }, uAtmos: { value: 1 }, uNoite: { value: 0 }, uTime: { value: 0 }, uChao: { value: chao }, uHazeD: { value: C.hazeKm * 2940 }, uLum: { value: 1 }, uWind: { value: new Vector2(.004, .002) } };
  U.cfSepia = SEPIA; const mt = new ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, fog: false });
  const malha = new Mesh(geo, mt); malha.name="fortaleza-fundo-norte-nordeste"; malha.frustumCulled = false; malha.renderOrder = -50; cen.grupo.add(malha);
  cen.ceu.renderOrder = -300; cen.ceu.traverse(o => { o.renderOrder = -300; });                 // o céu desenha antes das montanhas
  M.cam.near = .5; M.cam.far = 12000; M.cam.updateProjectionMatrix();

  const cor = new Color(), v3 = new Vector3();
  function tick(dt, J, E){
    malha.visible = C.ativo; if(!C.ativo) return;
    M.cam.getWorldPosition(U.uCam.value); U.uTime.value += dt;
    const lum = Math.max(.12, E.lum), noite = E.noite;
    U.uNoite.value = noite;
    /* luz simples (normal + sol/lua) a partir das luzes do cenário */
    const h = luzes.hemi, a = luzes.amb, s = luzes.sol, s2 = luzes.sol2;
    U.uAmb.value.set(h.color.r * h.intensity + a.color.r * a.intensity, h.color.g * h.intensity + a.color.g * a.intensity, h.color.b * h.intensity + a.color.b * a.intensity).multiplyScalar(.5);
    U.uSun.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity * .42); U.uSunDir.value.copy(E.sunDir);
    U.uMoon.value.set(s2.color.r, s2.color.g, s2.color.b).multiplyScalar(noite * s2.intensity * .5); U.uMoonDir.value.copy(E.moonDir);
    /* cor da neblina atmosférica: acompanha a hora (azulada de dia, dourada/rosada no amanhecer/entardecer, quase preta à noite) */
    const hz = E.hor; cor.setRGB(hz[0], hz[1], hz[2]); U.uHaze.value.set(hz[0] * (.55 + .45 * lum), hz[1] * (.55 + .45 * lum), Math.min(1, hz[2] * (.65 + .4 * lum)));
    const nv = E.nevoa; U.uMist.value.set(nv[0] * lum, nv[1] * lum, nv[2] * lum);
    const n = M.nevoa.estado.n; U.uTopo.value = M.nevoa.estado.topo + 20; U.uMistK.value = Math.min(1, n * 1.4);
    U.uWind.value.set(E.vento[0] * .6, E.vento[1] * .6); void v3;
  }
  // O fundo é estático e separado das alturas da cidade e da estrada.
  const recalcula=()=>{};

  return { tick, malha, recalcula, uniforms: U, alternaAtmos(){ U.uAtmos.value = U.uAtmos.value > .5 ? 0 : 1; return U.uAtmos.value > .5; }, info: () => "Horizonte: " + (idx.length / 3 / 1000).toFixed(0) + "k triângulos" };
}

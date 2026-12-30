import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Euler, Color, DoubleSide } from "three";
import { canvasTex } from "../../lib.js";
import { ESTRADA_TERRA as V } from "../../visual-config.js";

/* ============================================================================================================
   APARÊNCIA DA ESTRADA DE TERRA E CASCALHO: superfície da pista (trilhos de pneu, cascalho solto, borda comida pelo capim), pedras e capim das margens.
   Só desenho: traçado, altura e largura continuam em estrada.js. Ajustes em visual-config.js → ESTRADA_TERRA.
   ============================================================================================================ */
const semente = (n) => { let s = n | 0; return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 0x297a2d39); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }; };

/** desenha um ladrilho que emenda na vertical: cor (com transparência na borda) ou relevo (cinza) */
function pinta(c, w, h, relevo){
  const r = semente(41), cor = (a, k) => relevo ? `rgba(${k},${k},${k},${a})` : null, img = (fs, x, y, l, a) => { c.fillStyle = fs; for(const d of [-h, 0, h]) if(y + d > -a && y + d < h + a) c.fillRect(x, y + d, l, a); };
  c.clearRect(0, 0, w, h); c.fillStyle = relevo ? "#808080" : V.terra; c.fillRect(0, 0, w, h);
  const mancha = (fs, x, y, a, b) => { c.fillStyle = fs; for(const d of [-h, 0, h]){ c.beginPath(); c.ellipse(x, y + d, a, b, 0, 0, 7); c.fill(); } };
  for(let i = 0; i < 60; i++) mancha(relevo ? cor(.12, r() < .5 ? 60 : 190) : `rgba(${r() < .5 ? V.umida : V.seca},.13)`, r() * w, r() * h, 14 + r() * 40, 30 + r() * 90);
  /* trilhos de pneu: terra batida, mais lisa e clara, com desvio leve ao longo da pista */
  for(const u of [.315, .685]) for(let y = 0; y < h; y += 2){ const d = Math.sin(y / h * Math.PI * 2) * w * .012 + Math.sin(y / h * Math.PI * 6 + u * 9) * w * .006, x = w * u + d, l = w * .105;
    const g = c.createLinearGradient(x - l, 0, x + l, 0), k = relevo ? "45,45,45" : V.trilho; g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(.35, `rgba(${k},.75)`); g.addColorStop(.65, `rgba(${k},.75)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x - l, y, l * 2, 2); }
  /* marcas do desenho do pneu, em trechos */
  for(let k = 0; k < 7; k++){ const u = r() < .5 ? .315 : .685, y0 = r() * h, n = 40 + r() * 90 | 0, dx = (r() - .5) * w * .05; for(let i = 0; i < n; i++) for(const s of [-1, 0, 1]) img(relevo ? cor(.35, 20) : `rgba(${V.umida},.28)`, w * u + dx + s * 7 - 2 + (i % 2) * 2, (y0 + i * 6) % h, 5, 2.4); }
  /* cascalho: miúdo em tudo, graúdo no meio e nos ombros */
  for(let i = 0; i < 9000; i++){ const x = r() * w, y = r() * h, t = r(), u = x / w, fora = Math.abs(u - .315) > .08 && Math.abs(u - .685) > .08; if(!fora && r() < .7) continue; const l = 1 + r() * (fora ? 3 : 1.4); img(relevo ? cor(.8, 150 + t * 105 | 0) : `rgba(${V.pedrisco[Math.floor(t * V.pedrisco.length)]},${.35 + r() * .5})`, x, y, l, l * .8); if(!relevo && l > 2.4) img("rgba(40,24,18,.35)", x, y + l * .8, l, 1); }
  /* capim ralo no meio, falhado */
  if(!relevo) for(let i = 0; i < 620; i++){ const y = r() * h; if(Math.sin(y / h * Math.PI * 4 + 1) < -.1) continue; img(`rgba(${V.capim},${.3 + r() * .4})`, w * .5 + (r() + r() - 1) * w * .045, y, 1.4, 4 + r() * 5); }
  if(relevo) return;
  /* borda: o capim entra na pista em dentes irregulares (transparente: aparece o campo de baixo) */
  c.globalCompositeOperation = "destination-out";
  for(const s of [0, 1]) for(let y = 0; y < h; y += 2){ const f = y / h * Math.PI * 2, e = w * (.045 + .02 * Math.sin(f * 3 + s) + .014 * Math.sin(f * 11 + s * 2) + .016 * r()); const x0 = s ? w - e : 0, g = c.createLinearGradient(s ? w : 0, 0, s ? w - e * 1.7 : e * 1.7, 0); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.55, "rgba(0,0,0,.9)"); g.addColorStop(1, "rgba(0,0,0,0)"); void x0; c.fillStyle = g; c.fillRect(s ? w - e * 1.7 : 0, y, e * 1.7, 2); }
  for(let i = 0; i < 1500; i++){ const s = r() < .5, d = Math.abs(r() + r() - 1) * w * .13; img(`rgba(0,0,0,${.4 + r() * .6})`, s ? w - d : d, r() * h, 1.6, 3 + r() * 6); }
  c.globalCompositeOperation = "source-over";
}

let materialUnico = null;
export function materialEstrada(){
  if(materialUnico) return materialUnico;
  const mapa = canvasTex(512, 1024, (c, w, h) => pinta(c, w, h, false), { repeat: [1, 1], aniso: 8 }), relevo = canvasTex(256, 512, (c, w, h) => pinta(c, w, h, true), { repeat: [1, 1] });
  for(const t of [mapa, relevo]) t.wrapS = t.wrapT = 1000;
  return (materialUnico = new MeshStandardMaterial({ map: mapa, bumpMap: relevo, bumpScale: V.relevo, roughness: 1, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
}
/** comprimento de um ladrilho ao longo da pista, em metros */
export const LADRILHO_M = V.ladrilhoM;

/* ---------- pedras e capim das margens ---------- */
function geoCapim(){
  const p = [], n = [], c = [], r = semente(9); for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2 + r() * .6, d = .05 + r() * .12, x = Math.cos(a) * d, z = Math.sin(a) * d, tx = -Math.sin(a) * .035, tz = Math.cos(a) * .035, h = .6 + r() * .4, k = .35 + r() * .3; p.push(x - tx, 0, z - tz, x + tx, 0, z + tz, x + Math.cos(a) * k * .6, h, z + Math.sin(a) * k * .6); for(let j = 0; j < 3; j++){ n.push(0, 1, 0); const l = j === 2 ? 1.15 : .6; c.push(l, l, l); } }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("normal", new Float32BufferAttribute(n, 3)); g.setAttribute("color", new Float32BufferAttribute(c, 3)); return g;
}
let geos = null;
const partes = () => geos || (geos = { pedra: new IcosahedronGeometry(1, 0), capim: geoCapim(), mPedra: new MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), mCapim: new MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, side: DoubleSide }) });
export const ehCompartilhada = (g) => !!geos && (g === geos.pedra || g === geos.capim);

/** margens de um trecho [s0,s1]: devolve os dois instanciados (pedras e capim). `densidade` 0..1 vem da qualidade gráfica */
export function criaMargens(EST, cen, s0, s1, densidade, U){
  const P = partes(), r = semente(Math.floor(s0) + 17), m = new Matrix4(), q4 = new Quaternion(), e = new Euler(), v = new Vector3(), sc = new Vector3(), cor = new Color(), L = (s1 - s0) / U, saida = [];
  const lote = (geo, mat, n, sorteia) => { if(n < 1) return; const im = new InstancedMesh(geo, mat, n); for(let i = 0; i < n; i++){ const s = s0 + r() * (s1 - s0), lado = r() < .5 ? -1 : 1, o = sorteia(), q = EST.amostra(s), x = q.x - q.tz * o.d * lado, z = q.z + q.tx * o.d * lado; e.set(o.rx, r() * 6.28, o.rz); q4.setFromEuler(e); m.compose(v.set(x, cen.relevo(x, z) + o.y, z), q4, EST.dist(x, z) < EST.W + 1 ? sc.set(0, 0, 0) : sc.set(...o.s)); im.setMatrixAt(i, m); im.setColorAt(i, cor.setRGB(...o.cor)); } im.computeBoundingSphere(); im.receiveShadow = true; saida.push(im); };
  lote(P.pedra, P.mPedra, Math.round(L * V.pedrasPorM * densidade), () => { const t = r() ** 3, k = (.05 + t * .3) * U, g = .75 + r() * .4; return { d: EST.BED + (-.5 + r() * 3.4) * U, rx: r() * 3, rz: r() * 3, y: k * .15, s: [k, k * (.5 + r() * .4), k * (.7 + r() * .5)], cor: V.pedra.map(c => c * g) }; });
  lote(P.capim, P.mCapim, Math.round(L * V.capimPorM * densidade), () => { const k = (.28 + r() * .5) * U, seco = r(), g = .75 + r() * .5, a = V.capimVerde, b = V.capimSeco; return { d: EST.BED + (-.75 + r() ** 1.4 * 4.2) * U, rx: (r() - .5) * .3, rz: (r() - .5) * .3, y: -.02, s: [k * 1.2, k, k * 1.2], cor: a.map((c, i) => (c + (b[i] - c) * seco) * g) }; });
  return saida;
}

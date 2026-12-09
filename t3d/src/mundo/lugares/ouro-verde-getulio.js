import { BufferGeometry, Float32BufferAttribute, RepeatWrapping, Group, Mesh, BoxGeometry, CylinderGeometry, ConeGeometry, ExtrudeGeometry, Shape, MeshStandardMaterial, MeshBasicMaterial, Matrix4, Quaternion, Euler, Vector3, TorusGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, placaLegivel, texPlacaHD } from "../../lib.js";
import { latLonParaMundo } from "../resgate/kml.js";
import { U } from "../config.js";

/* ============================================================================================================
   VILA OURO VERDE · RUA GETÚLIO VARGAS (Street View do Lucas, jul/2025): rua de PARALELEPÍPEDO subindo entre a fábrica e as casas.
   • Portaria arredondada branca com barrado marrom e janelas verdes, cancela amarela no portão da fábrica (nº 111).
   • Passarela coberta e tubulação verde elevada atravessando a rua e o pátio.
   • Lado sul: casas de tijolo com enxaimel, telhado alto com água-furtada, cerca de madeira com pilares de pedra.
   • Lado norte (oeste): casas brancas térreas com janelas verdes e varanda, no barranco com escada (nº 47).
   • Lado norte (leste): paredão de tijolo da fábrica com pilares de concreto (nº 208).
   • Na esquina com a RS-020: guarita da BALANÇA com rampa listrada.
   Posições pelas coordenadas dos prints (mesmo deslocamento T do polígono da Vila Ouro Verde).
   ============================================================================================================ */
export const GETULIO = {
  rua: [[-28.95842, -50.05330], [-28.95846, -50.05252], [-28.95847, -50.05180], [-28.95851, -50.05076], [-28.95858, -50.05010]],
  portaria: [-28.95838, -50.05180], balanca: [-28.95740, -50.05350], larguraM: 8
};

export function criarRuaGetulio(M, G, colisores){
  const { cen } = M, K = M.kml && M.kml.S, ev = K && K.poligonos.find(q => /ouro verde/i.test(q.nome || "")), T = (ev && ev.T) || [0, 0];
  const W = ([la, lo]) => { const w = latLonParaMundo(la, lo); return [w[0] + T[0], w[1] + T[1]]; }, Y = (x, z) => cen.chao(x, z, 1e9);
  const geos = new Map(), add = (cor, g) => { if(!geos.has(cor)) geos.set(cor, []); geos.get(cor).push(g); };
  const e = new Euler(), q = new Quaternion(), m4 = new Matrix4();
  /* caixa no referencial local (x lateral, z para a frente/rua), base em y0 */
  function bx(cor, cx, cz, yaw, y0, lx, ly, lz, w, h, d, rx = 0, rz = 0){ const g = new BoxGeometry(w, h, d); g.translate(0, h / 2, 0); if(rx || rz){ e.set(rx, 0, rz); q.setFromEuler(e); g.applyMatrix4(m4.makeRotationFromQuaternion(q)); }
    g.translate(lx, ly, lz); g.applyMatrix4(m4.makeRotationY(yaw)); g.translate(cx, y0, cz); add(cor, g); }
  function cil(cor, x, y, z, r, h, seg = 10, r2){ const g = new CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); add(cor, g); }
  function telhado(cor, cx, cz, yaw, y0, w, d, alt){ const s = new Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, alt); s.closePath(); const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.applyMatrix4(new Matrix4().makeRotationY(yaw + Math.PI / 2)); g.translate(cx, y0, cz); add(cor, g); }

  /* ---------- rua de paralelepípedo ---------- */
  const L = []; { const P = GETULIO.rua.map(W); for(let i = 1; i < P.length; i++){ const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for(let t = 0; t < l; t += 3 * U) L.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); } L.push(P[P.length - 1]); }
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = "#7d7a72"; c.fillRect(0, 0, w, h); for(let y = 0; y < h; y += 16) for(let x = (y / 16) % 2 ? -8 : 0; x < w; x += 16){ const t = 95 + ((x * 7 + y * 13) % 40); c.fillStyle = "rgb(" + t + "," + (t - 3) + "," + (t - 10) + ")"; c.fillRect(x + 1.5, y + 1.5, 13, 13); } }, { repeat: [1, 1] });
  const meia = GETULIO.larguraM * U / 2, pos = [], uv = [], idx = []; let acc = 0;
  L.forEach((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; if(i) acc += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); for(const s of [-1, 1]){ const x = p[0] - tz / l * meia * s, z = p[1] + tx / l * meia * s; pos.push(x, Y(x, z) + .05 * U, z); uv.push(s < 0 ? 0 : 3, acc / (2.7 * U)); } if(i){ const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const gr = new BufferGeometry(); gr.setAttribute("position", new Float32BufferAttribute(pos, 3)); gr.setAttribute("uv", new Float32BufferAttribute(uv, 2)); gr.setIndex(idx); gr.computeVertexNormals();
  tex.wrapS = tex.wrapT = RepeatWrapping; const rua = new Mesh(gr, new MeshStandardMaterial({ map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 })); rua.receiveShadow = true; rua.userData.pisoCaminhavel=true; G.add(rua);
  const ladoDe = (i, s, off) => { const p = L[Math.max(1, Math.min(L.length - 2, i))], a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l * s, nz = tx / l * s; return { x: p[0] + nx * off, z: p[1] + nz * off, yaw: Math.atan2(-nx, -nz) }; };
  const iDe = (ll) => { const w = W(ll); let b = 0, bd = 1e18; L.forEach((p, i) => { const d = Math.hypot(p[0] - w[0], p[1] - w[1]); if(d < bd){ bd = d; b = i; } }); return b; };
  const norte = (() => { const a = L[0], b = L[L.length - 1], pn = W([GETULIO.portaria[0] + .001, GETULIO.portaria[1]]), pm = W(GETULIO.portaria), tx = b[0] - a[0], tz = b[1] - a[1], nx = -tz, nz = tx; return Math.sign((pn[0] - pm[0]) * nx + (pn[1] - pm[1]) * nz) || 1; })();
  const col = (x, z, w, d) => { const r = Math.max(w, d) * .5; colisores.push({ x0: x - r * .8, x1: x + r * .8, z0: z - r * .8, z1: z + r * .8, peca: "Ouro Verde" }); };

  /* ---------- portaria arredondada + cancela amarela (nº 111) ---------- */
  const ip = iDe(GETULIO.portaria); { const o = ladoDe(ip, norte, meia + 7 * U), y0 = Y(o.x, o.z), c = Math.cos(o.yaw), s = Math.sin(o.yaw), lx = 4 * U;
    const px = o.x + lx * c, pz = o.z - lx * s; cil(0xf0ece2, px, y0 + 1.1 * U, pz, 3.6 * U, 2.4 * U, 24); cil(0x5a2e22, px, y0, pz, 3.7 * U, 1.1 * U, 24); cil(0x6b3a2a, px, y0 + 3.5 * U, pz, 4.3 * U, .35 * U, 24);
    bx(0xf0ece2, o.x, o.z, o.yaw, y0 + 1.1 * U, -3 * U, 0, -2 * U, 7 * U, 2.4 * U, 6 * U); bx(0x5a2e22, o.x, o.z, o.yaw, y0, -3 * U, 0, -2 * U, 7.1 * U, 1.1 * U, 6.1 * U); bx(0x6b3a2a, o.x, o.z, o.yaw, y0 + 3.5 * U, -3 * U, 0, -2 * U, 8 * U, .35 * U, 7 * U);
    for(let k = 0; k < 6; k++){ const a = -Math.PI / 2 + k * .45 + o.yaw; bx(0x2f6a48, px + Math.sin(a) * 3.62 * U, pz + Math.cos(a) * 3.62 * U, a, y0 + 1.6 * U, 0, 0, 0, 1.3 * U, 1.3 * U, .08 * U); }
    col(o.x, o.z, 12 * U, 8 * U);
    /* portão: estrada de paralelepípedo para dentro da fábrica, cancela amarela */
    const g = ladoDe(ip, norte, meia), gx = g.x - 9 * U * c, gz = g.z + 9 * U * s; bx(0xd8b020, gx, gz, o.yaw + Math.PI / 2, Y(gx, gz) + .9 * U, 0, 0, 0, 12 * U, .25 * U, .25 * U); cil(0x2a2a2a, gx + 6 * U * s, Y(gx, gz), gz + 6 * U * c, .3 * U, 1.1 * U); cil(0xd8b020, gx - 6 * U * s, Y(gx, gz), gz - 6 * U * c, .3 * U, 1.1 * U);
  }
  /* ---------- tubulação verde elevada (corre ao longo da rua pelo lado sul e cruza por cima) ---------- */
  { for(let i = 2; i < L.length - 2; i += 3){ const o = ladoDe(i, -norte, meia + 3 * U), y0 = Y(o.x, o.z); cil(0x6a6a62, o.x, y0, o.z, .2 * U, 5 * U, 6); }
    const ps = []; for(let i = 2; i < L.length - 2; i++){ const o = ladoDe(i, -norte, meia + 3 * U); ps.push([o.x, Y(o.x, o.z) + 5.2 * U, o.z]); }
    for(let i = 1; i < ps.length; i++){ const a = ps[i - 1], b = ps[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]); const g = new CylinderGeometry(.45 * U, .45 * U, l, 10); g.rotateX(Math.PI / 2); g.applyMatrix4(new Matrix4().makeRotationY(Math.atan2(b[0] - a[0], b[2] - a[2]))); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); add(0x5fa98a, g); }
    const ix = Math.min(L.length - 3, ip + 6), o1 = ladoDe(ix, -norte, meia + 3 * U), o2 = ladoDe(ix, norte, meia + 14 * U), y1 = Math.max(Y(o1.x, o1.z), Y(o2.x, o2.z)) + 6.4 * U, l = Math.hypot(o2.x - o1.x, o2.z - o1.z);
    const g = new CylinderGeometry(.45 * U, .45 * U, l, 10); g.rotateX(Math.PI / 2); g.applyMatrix4(new Matrix4().makeRotationY(Math.atan2(o2.x - o1.x, o2.z - o1.z))); g.translate((o1.x + o2.x) / 2, y1, (o1.z + o2.z) / 2); add(0x5fa98a, g); cil(0x6a6a62, o2.x, Y(o2.x, o2.z), o2.z, .25 * U, 6.4 * U, 6); }

  /* ---------- casas: enxaimel de tijolo (sul) · brancas com janelas verdes (norte, oeste) · paredão da fábrica (norte, leste) ---------- */
  const enxaimel = (o, k) => { const y0 = Y(o.x, o.z) + .05, w = 10 * U, d = 8 * U; bx(0xa4513a, o.x, o.z, o.yaw, y0, 0, 0, 0, w, 3.2 * U, d); bx(0xe8dcc4, o.x, o.z, o.yaw, y0 + 3.2 * U, 0, 0, 0, w * .96, 2.4 * U, d * .96);
    for(const lx of [-.45, -.15, .15, .45]) bx(0x4a3020, o.x, o.z, o.yaw, y0 + 3.2 * U, lx * w, 0, d / 2 * .96 + .02 * U, .18 * U, 2.4 * U, .06 * U);
    bx(0x4a3020, o.x, o.z, o.yaw, y0 + 4.3 * U, 0, 0, d / 2 * .96 + .02 * U, w * .96, .16 * U, .06 * U); telhado(0x8e4a32, o.x, o.z, o.yaw + Math.PI / 2, y0 + 5.6 * U, d + 1.4 * U, w + 1 * U, 4.6 * U);
    bx(0x8e4a32, o.x, o.z, o.yaw, y0 + 6.6 * U, 0, 0, d * .32, 3 * U, 1.8 * U, 2.6 * U); bx(0xe8dcc4, o.x, o.z, o.yaw, y0 + 6.8 * U, 0, 0, d * .32 + 1.31 * U, 2.2 * U, 1.3 * U, .05 * U); bx(0x2f5a3a, o.x, o.z, o.yaw, y0 + 6.95 * U, 0, 0, d * .32 + 1.34 * U, 1.4 * U, .9 * U, .05 * U);
    for(const lx of [-.3, .3]) bx(0x2f5a3a, o.x, o.z, o.yaw, y0 + 1 * U, lx * w, 0, d / 2 + .03 * U, 1.8 * U, 1.4 * U, .06 * U); bx(0x6a7070, o.x, o.z, o.yaw, y0 + 5.4 * U, -w * .3, 0, -d * .1, .9 * U, 4.4 * U, .9 * U);
    for(let f = -5; f <= 5; f++){ bx(f % 5 === 0 ? 0x9a9a92 : 0xb07a3a, o.x, o.z, o.yaw, y0, f * 1.1 * U, 0, d / 2 + 3.2 * U, f % 5 === 0 ? .55 * U : .14 * U, f % 5 === 0 ? 1.3 * U : 1.1 * U, f % 5 === 0 ? .55 * U : .1 * U); }
    bx(0xb07a3a, o.x, o.z, o.yaw, y0 + .7 * U, 0, 0, d / 2 + 3.2 * U, 11 * U, .12 * U, .08 * U); col(o.x, o.z, w, d); void k; };
  const branca = (o) => { const y0 = Y(o.x, o.z) + .05, w = 14 * U, d = 8 * U, alt = 1.6 * U; bx(0xd8d4c8, o.x, o.z, o.yaw, y0 - .5 * U, 0, 0, 0, w + 2 * U, alt + .5 * U, d + 4 * U); bx(0xf2eee4, o.x, o.z, o.yaw, y0 + alt, 0, 0, 0, w, 3 * U, d); bx(0x5a2e22, o.x, o.z, o.yaw, y0 + alt, 0, 0, d / 2 + .02 * U, w, .5 * U, .05 * U);
    telhado(0x8e3a22, o.x, o.z, o.yaw, y0 + alt + 3 * U, w + 1.6 * U, d + 1.8 * U, 2.6 * U); for(const lx of [-.36, -.18, .1]) bx(0x2f6a48, o.x, o.z, o.yaw, y0 + alt + .9 * U, lx * w, 0, d / 2 + .04 * U, 1.8 * U, 1.5 * U, .06 * U);
    for(const lx of [.3, .45]) bx(0xe8e4da, o.x, o.z, o.yaw, y0 + alt, lx * w, 0, d / 2 + 1.4 * U, .4 * U, 3 * U, .4 * U); bx(0x8e3a22, o.x, o.z, o.yaw, y0 + alt + 2.9 * U, .37 * w, 0, d / 2 + 1.2 * U, .3 * w, .2 * U, 3 * U);
    for(let k = 0; k < 6; k++) bx(0xb8b4a8, o.x, o.z, o.yaw, y0 - .5 * U + k * .3 * U, .25 * w, 0, d / 2 + 2 * U + (5 - k) * .45 * U, 2.2 * U, .3 * U, .45 * U); bx(0x6a7070, o.x, o.z, o.yaw, y0 + alt + 3.4 * U, 0, 0, -d * .1, 1 * U, 2.6 * U, 1 * U); col(o.x, o.z, w, d); };
  const paredao = (o, comp) => { const y0 = Y(o.x, o.z) - .3 * U; bx(0xa4553a, o.x, o.z, o.yaw, y0, 0, 0, 0, comp, 9 * U, 1 * U); bx(0xe6e2d8, o.x, o.z, o.yaw, y0, 0, 0, .05 * U, comp, 2.4 * U, 1.05 * U); bx(0x8a8c88, o.x, o.z, o.yaw, y0 + 9 * U, 0, 0, -1.5 * U, comp + 1 * U, .3 * U, 5 * U, -.18);
    for(let k = -comp / 2; k <= comp / 2 + .1; k += 4.2 * U) bx(0xbcbab2, o.x, o.z, o.yaw, y0, k, 0, .7 * U, .9 * U, 9.4 * U, .9 * U); col(o.x, o.z, comp * .5, 2 * U); };
  const n = L.length; for(let i = 6, k = 0; i < n - 4; i += 6, k++){ const o = ladoDe(i, -norte, meia + 9 * U); if(i > ip - 5 && i < ip + 3) continue; enxaimel(o, k); }
  for(let i = 4; i < Math.min(ip - 6, n); i += 7){ branca(ladoDe(i, norte, meia + 9 * U)); }
  { const i0 = Math.min(n - 3, ip + 8), i1 = n - 3; if(i1 - i0 > 4){ for(let i = i0; i < i1; i += 6) paredao(ladoDe(i, norte, meia + 3 * U), 6 * 3 * U + .4 * U); } }
  /* ---------- guarita da balança na esquina com a RS-020 ---------- */
  { const p = W(GETULIO.balanca), y0 = Y(p[0], p[1]), yaw = Math.atan2(L[1][0] - L[0][0], L[1][1] - L[0][1]);
    bx(0xf0ece2, p[0], p[1], yaw, y0, 0, 0, 0, 7 * U, 3 * U, 4.5 * U); bx(0x3a3a48, p[0], p[1], yaw, y0, 0, 0, 0, 7.1 * U, .8 * U, 4.6 * U); bx(0xd8d4c8, p[0], p[1], yaw, y0 + 3 * U, 0, 0, .8 * U, 9 * U, 1.2 * U, 6.5 * U);
    for(let k = 0; k < 8; k++) bx(k % 2 ? 0x1a1a1a : 0xd8b020, p[0], p[1], yaw, y0 + .1 * U, -6 * U + k * 1.6 * U, 0, 6 * U, 1.6 * U, .5 * U, 3.2 * U);
    const tx = texPlacaHD(768, 128, (c, w, h) => { c.fillStyle = "#e9e4d6"; c.fillRect(0, 0, w, h); c.fillStyle = "#3a3a3a"; c.textAlign = "center"; c.font = "bold 66px Georgia"; c.fillText("CAMBARÁ S.A.   BALANÇA", w / 2, h / 2 + 22); });
    const pl = placaLegivel(tx, 9 * U, 1.2 * U, { verso: tx, cor: 0xd8d4c8 }); pl.position.set(p[0] + Math.sin(yaw) * 4.1 * U, y0 + 3.6 * U, p[1] + Math.cos(yaw) * 4.1 * U); pl.rotation.y = yaw; G.add(pl); col(p[0], p[1], 7 * U, 5 * U); }

  /* ---------- junta tudo por cor (poucas malhas) ---------- */
  for(const [cor, L2] of geos){ const g = mergeGeometries(L2.map(x => x.index ? x.toNonIndexed() : x)); L2.forEach(x => x.dispose()); const mesh = new Mesh(g, new MeshStandardMaterial({ color: cor, roughness: .9 })); mesh.castShadow = mesh.receiveShadow = true; G.add(mesh); }
  /* sem mato no calçamento nem na frente das casas */
  const VB = M.vegetacao && M.vegetacao.base, CS = 4 * U, occ = new Set(); L.forEach(([x, z]) => { for(let a = -(meia + 6 * U); a <= meia + 6 * U; a += CS * .5) for(let b = -(meia + 6 * U); b <= meia + 6 * U; b += CS * .5) occ.add(Math.floor((x + a) / CS) + "," + Math.floor((z + b) / CS)); });
  const semMato = (x, z) => occ.has(Math.floor(x / CS) + "," + Math.floor(z / CS)); if(VB && VB.excluir){ VB.excluir.push(semMato); try{ ["capim", "samambaias", "arvores"].forEach(k => M.vegetacao[k] && M.vegetacao[k].regenera && M.vegetacao[k].regenera()); }catch(_){ /* depois */ } }
  return { rua: L, portaria: ip, semMato };
}
void MeshBasicMaterial; void ConeGeometry; void TorusGeometry; void Vector3;

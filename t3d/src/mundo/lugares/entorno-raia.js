import { InstancedMesh, Object3D, Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, AdditiveBlending, DoubleSide, PointLight, Color } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { latLonParaMundo } from "../resgate/kml.js";
import { placaLegivel, texPlacaHD } from "../../lib.js";
import { U } from "../config.js";
import { ENTORNO_KML } from "../dados/entorno-raia.js";
import { criarGaucho } from "../historico/gauchos.js";

/* ============================================================================================================
   ENTORNO DA RAIA (KMLs do Lucas, docs/vilas/entorno-raia.kml):
   • RIO SANTANA — 30 m de largura, curvas suavizadas (Chaikin); corredeiras com espuma; ponte de concreto com guarda-corpo de
     balaústres onde cruza a RS-020 (Street View do Lucas, −28.95985, −50.05053).
   • ESTRADA ATÉ A ANTIGA OLARIA — estrada de chão (7 m) da RS-020 até a olaria.
   • EMPRESA DE OLARIA — no polígono do Lucas: forno de abóbada, chaminé alta de tijolo, galpões de secagem abertos,
     pilhas de tijolos, barreiro (poço de argila) e escritório com placa "OLARIA".
   • TRILHA DA FLORESTA ENCANTADA — trilha estreita da olaria até a Raia; às vezes passam FADAS voando (luzinhas com asas)
     e DUENDES pequeninos correm e fogem por entre as árvores.
   • VEGETAÇÃO: toda estrada/trilha/rio aberto aqui ganha um DEGRADÊ — nada no leito, mato rareando nas laterais até a mata cheia.
   Tudo usa o mesmo deslocamento (T) do polígono da Vila Santana, então fica alinhado com a Raia.
   ============================================================================================================ */
export const ENTORNO = {
  ponte: [-28.95985497, -50.05052939],
  larguraRioM: 30, larguraEstradaM: 7, larguraTrilhaM: 2.6, degradeM: 14
};

/* lê as linhas/polígonos do KML do Lucas (texto) → { rio, estradaOlaria, olaria, trilha, rua7, rua15 } em [lat, lon] */
export function lerEntornoKML(txt){
  const blocos = [...txt.matchAll(/<Placemark>([\s\S]*?)<\/Placemark>/g)].map(m => m[1]), out = {};
  const pts = b => { const c = (b.match(/<coordinates>([\s\S]*?)<\/coordinates>/) || [])[1] || ""; return c.trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length >= 2 && isFinite(p[0])).map(p => [p[1], p[0]]); };
  blocos.forEach((b, i) => { const P = pts(b); if(!P.length) return; if(i === 0) out.rio = P; else if(i === 1) out.estradaOlaria = P; else if(i === 2) out.olaria = P; else if(i === 3) out.trilha = P; else if(i === 4) out.rua7 = P; else if(i === 5) out.rua15 = P; });
  return out;
}

function chaikin(L, vezes){ for(let v = 0; v < vezes; v++){ const o = [L[0]]; for(let i = 0; i < L.length - 1; i++){ const a = L[i], b = L[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(L[L.length - 1]); L = o; } return L; }
function reamostra(L, passo){ const o = [L[0]]; let resto = 0; for(let i = 1; i < L.length; i++){ const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = passo - resto; while(t <= l){ o.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); t += passo; } resto = l - (t - passo); } o.push(L[L.length - 1]); return o; }

export function criarEntornoRaia(M, dados){
  const { cen } = M, G = new Group(); G.name = "entorno-raia"; cen.grupo.add(G);
  const K = M.kml && M.kml.S, ev = K && K.poligonos.find(q => /santana/i.test(q.nome || "")), T = (ev && ev.T) || [0, 0];
  const W = ([la, lo]) => { const w = latLonParaMundo(la, lo); return [w[0] + T[0], w[1] + T[1]]; };
  const Y = (x, z) => cen.chao(x, z, 1e9);                                                        // o mesmo chão em que o jogador pisa
  const D = { ...ENTORNO_KML, ...(dados || {}) };
  const caminhos = [], colisores = []; let mata = null;                                                                              // { L, meia, degrade, tipo } para a vegetação e o chão
  let sem = 7151; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

  /* ---------- fita que acompanha o relevo ---------- */
  /* as alturas do chão longe do jogador só existem quando ele chega perto: cada fita é feita em TRECHOS que reajustam a altura (reY) ao se aproximar */
  const trechos = [];
  function fita(L0, meia, dy, cor, opc = {}){ const mat = opc.mat || new MeshStandardMaterial({ color: cor, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }), N = 40;      // rente ao chão: o pé não afunda na faixa
    let acc0 = 0; for(let i0 = 0; i0 < L0.length - 1; i0 += N){ const L = L0.slice(i0, Math.min(L0.length, i0 + N + 1)), pos = [], uv = [], idx = [], xz = [], fl = []; let acc = 0;
      for(let i = 0; i < L.length; i++){ const gi = i0 + i, a = L0[Math.max(0, gi - 1)], b = L0[Math.min(L0.length - 1, gi + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l; if(i) acc += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
        for(const s of [-1, 1]){ const x = L[i][0] + nx * meia * s, z = L[i][1] + nz * meia * s; pos.push(x, Y(x, z) + dy, z); xz.push([x, z]); uv.push(s < 0 ? 0 : 1, acc / (meia * 2)); fl.push((acc0 + acc) / U, s < 0 ? 0 : 1); }
        if(i){ const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
      const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setAttribute("cfFluxo", new Float32BufferAttribute(fl, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new Mesh(g, mat); m.receiveShadow = true; G.add(m); const c = L[Math.floor(L.length / 2)];
      trechos.push({ m, xz, dy, cx: c[0], cz: c[1], reY(){ const P = g.attributes.position; let mud = 0; for(let k = 0; k < xz.length; k++){ const y = Y(xz[k][0], xz[k][1]) + dy; if(Math.abs(P.getY(k) - y) > .05) mud++; P.setY(k, y); } if(mud){ P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); } return mud; } }); acc0 += acc; }
  }
  /* ---------- RIO SANTANA ---------- */
  const rioL = reamostra(chaikin(D.rio.map(W), 4), 8 * U), meiaRio = ENTORNO.larguraRioM * U / 2;
  /* nível da água: um pouco abaixo do menor relevo das margens em volta, sempre descendo no sentido da correnteza */
  /* (o nível da água acompanha o chão; ver fita) */
  const aguaMat = new MeshStandardMaterial({ color: 0x3f5a52, roughness: .12, metalness: .35, transparent: true, opacity: .9 }); aguaMat.userData.agua = true;   // Etapa 3: água cinema
  /* o rio é cortado onde passa a RS-020: a estrada segue por cima (ponte) */
  const naPista = (x, z) => !!(M.estrada && M.estrada.ocupa && M.estrada.ocupa(x, z, 5 * U));
  const trechosRio = []; { let cur = []; rioL.forEach(p => { if(naPista(p[0], p[1])){ if(cur.length > 1) trechosRio.push(cur); cur = []; } else cur.push(p); }); if(cur.length > 1) trechosRio.push(cur); }
  trechosRio.forEach(L => { fita(L, meiaRio + 3 * U, .06 * U, 0x6b5a3e); fita(L, meiaRio, .32 * U, 0, { mat: aguaMat }); });           // barranco de terra e água (acompanham o chão)           // água e barranco de terra
  const espumaMat = new MeshBasicMaterial({ color: 0xe8f0ea, transparent: true, opacity: .55, depthWrite: false });
  const espumas = []; for(let i = 6; i < rioL.length - 6; i += 9 + Math.floor(rnd() * 14)){ if(rnd() < .55) continue; const p = rioL[i], g = new Group(); for(let k = 0; k < 7; k++){ const e = new Mesh(new PlaneGeometry((2 + rnd() * 4) * U, (.6 + rnd()) * U), espumaMat); e.rotation.x = -Math.PI / 2; e.rotation.z = rnd() * 3; e.position.set((rnd() - .5) * meiaRio * 1.4, .08 * U, (rnd() - .5) * 8 * U); g.add(e); }
    const pedras = new MeshStandardMaterial({ color: 0x4e5248, roughness: 1 }); for(let k = 0; k < 5; k++){ const r = new Mesh(new SphereGeometry((.5 + rnd()) * U, 7, 5), pedras); r.scale.y = .45; r.position.set((rnd() - .5) * meiaRio * 1.3, 0, (rnd() - .5) * 7 * U); g.add(r); }
    g.position.set(p[0], Y(p[0], p[1]) + .3 * U, p[1]); G.add(g); espumas.push(g); }
  caminhos.push({ L: rioL, meia: meiaRio + 2 * U, degrade: 10 * U, tipo: "rio" });

  /* ---------- PONTE de concreto sobre a RS-020 (guarda-corpo de balaústres) ---------- */
  let ponte = null; const fazPonte = () => { const E = M.estrada; if(!E || !E.pts) return null;
    /* cruzamento do rio com a estrada do jogo (RS-020) */
    const cruza = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0]; if(Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null; };
    let hit = null; for(let i = 1; i < rioL.length && !hit; i++){ const a = rioL[i - 1], b = rioL[i]; for(let k = 1; k < E.pts.length; k++){ const c = E.pts[k - 1], d = E.pts[k]; if(Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.min(c[0], d[0]) > Math.max(a[0], b[0]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1]) || Math.min(c[1], d[1]) > Math.max(a[1], b[1])) continue; const r = cruza(a, b, c, d); if(r){ hit = { x: a[0] + (b[0] - a[0]) * r.t, z: a[1] + (b[1] - a[1]) * r.t, k }; break; } } }
    if(!hit) return null;
    /* guarda-corpo de balaústres e muretas de concreto dos DOIS lados da pista, acompanhando a curva da estrada sobre o rio */
    const q = E.proximo(hit.x, hit.z) || { x: hit.x, z: hit.z, tx: 0, tz: 1, s: 0 }, cx = q.x, cz = q.z, yawP = Math.atan2(q.tx, q.tz), comp = ENTORNO.larguraRioM * U + 18 * U, larg = 9.2 * U, yTab = Y(cx, cz);
    const g = new Group(); G.add(g); const conc = new MeshStandardMaterial({ color: 0xb9b4a6, roughness: .95 }), geos = [];
    const caminho = []; for(let k = 0; k < E.pts.length; k++){ const p = E.pts[k]; if(Math.hypot(p[0] - cx, p[1] - cz) < comp / 2) caminho.push(p); }
    const ps = caminho.length > 1 ? reamostra(caminho, 1.1 * U) : [];
    ps.forEach((p, k) => { const a = ps[Math.max(0, k - 1)], b = ps[Math.min(ps.length - 1, k + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, yaw = Math.atan2(tx, tz);
      for(const sg of [-1, 1]){ const x = p[0] + nx * larg / 2 * sg, z = p[1] + nz * larg / 2 * sg, y = Y(p[0], p[1]);
        const pe = k % 4 === 0 ? new BoxGeometry(.4 * U, 1.2 * U, .4 * U) : new CylinderGeometry(.08 * U, .1 * U, .8 * U, 6); pe.translate(0, k % 4 === 0 ? .6 * U : .7 * U, 0); pe.rotateY(yaw); pe.translate(x, y, z); geos.push(pe);
        const vg = new BoxGeometry(.32 * U, .22 * U, 1.15 * U); vg.translate(0, 1.15 * U, 0); vg.rotateY(yaw); vg.translate(x, y, z); geos.push(vg);
        const mu = new BoxGeometry(.5 * U, 2.6 * U, 1.15 * U); mu.translate(0, -1.0 * U, 0); mu.rotateY(yaw); mu.translate(x + nx * .1 * U * sg, y, z + nz * .1 * U * sg); geos.push(mu); } });
    if(!geos.length) return null;
    g.add(new Mesh(mergeGeometries(geos), conc)); return { g, cx, cz, yawP, comp, larg, yTab, n: ps.length }; };
  /* ---------- ESTRADA até a antiga olaria ---------- */
  const terra = 0x8a7350;
  let estradaL = null; if(D.estradaOlaria && D.estradaOlaria.length > 1){ estradaL = reamostra(chaikin(D.estradaOlaria.map(W), 3), 5 * U); fita(estradaL, ENTORNO.larguraEstradaM * U / 2, .05 * U, terra); caminhos.push({ L: estradaL, meia: ENTORNO.larguraEstradaM * U / 2 + 1 * U, degrade: ENTORNO.degradeM * U, tipo: "estrada" }); }

  /* ---------- EMPRESA DE OLARIA ---------- */
  let olaria = null; const olariaCentro = D.olaria && D.olaria.length > 2 ? (() => { const P = D.olaria.map(W); return [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]; })() : null;
  const fazOlaria = () => { if(!D.olaria || D.olaria.length < 3) return null; const P = D.olaria.map(W); if(Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1) P.pop();
    const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length; let r = 0; P.forEach(p => { r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cz)); });
    const a = P[0], b = P[1], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), esc = Math.max(.55, Math.min(1.4, r / (45 * U)));
    const g = new Group(); g.position.set(cx, Y(cx, cz), cz); g.rotation.y = yaw; G.add(g);
    const tijolo = new MeshStandardMaterial({ color: 0xa4502e, roughness: .95 }), telha = new MeshStandardMaterial({ color: 0x8e3a22, roughness: .9 }), madeira = new MeshStandardMaterial({ color: 0x5c4028, roughness: 1 }), barro = new MeshStandardMaterial({ color: 0x9a6a44, roughness: 1 }), cal = new MeshStandardMaterial({ color: 0xe6dcc8, roughness: 1 });
    const y0 = (x, z) => { const wx = cx + Math.cos(yaw) * x + Math.sin(yaw) * z, wz = cz - Math.sin(yaw) * x + Math.cos(yaw) * z; return Y(wx, wz) - g.position.y; };
    const add = (geo, m, x, z, dy = 0) => { const o = new Mesh(geo, m); o.position.set(x * esc, y0(x * esc, z * esc) + dy, z * esc); g.add(o); return o; };
    /* forno de abóbada (tipo "caieira"/paulistinha) e chaminé */
    const forno = add(new SphereGeometry(7 * U, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), tijolo, -8, -6); forno.scale.set(1.4, .75, 1);
    for(const s of [-1, 1]){ const boca = add(new BoxGeometry(1.8 * U, 1.8 * U, .3 * U), new MeshBasicMaterial({ color: 0x1a0c06 }), -8 + s * 6, 1, .9 * U); void boca; }
    const cham = add(new CylinderGeometry(1.1 * U, 1.8 * U, 22 * U, 12), tijolo, 4, -12, 11 * U); void cham; const topo = add(new CylinderGeometry(1.35 * U, 1.35 * U, .6 * U, 12), cal, 4, -12, 22 * U); void topo;
    /* galpões de secagem: abertos, pilares de madeira, telhado de telha, prateleiras de tijolos crus */
    for(let k = 0; k < 3; k++){ const gx = -20 + k * 15, gz = 14, L = 12 * U, Wd = 8 * U;
      for(const px of [-1, 1]) for(const pz of [-1, -.33, .33, 1]) add(new BoxGeometry(.35 * U, 4 * U, .35 * U), madeira, gx + px * 5.5, gz + pz * 3.6, 2 * U);
      for(const sg of [-1, 1]){ const t = add(new BoxGeometry(L / 2 + .8 * U, .2 * U, Wd + 1.6 * U), telha, gx + sg * 3, gz, 4.6 * U); t.rotation.z = -sg * .38; }
      for(let f = 0; f < 3; f++) add(new BoxGeometry(L * .8, .8 * U, 1.2 * U), barro, gx, gz - 2.4 + f * 2.4, .45 * U); }
    /* pilhas de tijolos queimados */
    for(let k = 0; k < 8; k++) add(new BoxGeometry(2.2 * U, (1 + (k % 3) * .4) * U, 2.2 * U), tijolo, 10 + (k % 4) * 3.2, 4 + Math.floor(k / 4) * 3.4, (.5 + (k % 3) * .2) * U);
    /* barreiro (poço de argila) e carrinho */
    const poco = add(new CylinderGeometry(6 * U, 6 * U, .25 * U, 20), new MeshStandardMaterial({ color: 0x6a4a30, roughness: .7 }), 18, -12, .05 * U); poco.scale.z = .7;
    /* escritório com placa */
    add(new BoxGeometry(8 * U, 3.4 * U, 6 * U), cal, -24, -14, 1.7 * U); const tel = add(new BoxGeometry(9 * U, .25 * U, 7 * U), telha, -24, -14, 3.6 * U); void tel;
    const tx = texPlacaHD(512, 112, (c, w, h) => { c.fillStyle = "#e9dcc0"; c.fillRect(0, 0, w, h); c.strokeStyle = "#5a2a14"; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = "#7a2a12"; c.textAlign = "center"; c.font = "bold 54px Georgia"; c.fillText("OLARIA", w / 2, h / 2 + 18); });
    const pl = placaLegivel(tx, 6 * U, 1.3 * U, { verso: tx, cor: 0x4a2a1a }); pl.position.set(-24 * esc, y0(-24 * esc, -10.8 * esc) + 4.4 * U, -10.8 * esc); g.add(pl);
    const fumo = []; for(let k = 0; k < 10; k++){ const f = new Mesh(new SphereGeometry(1.4 * U, 8, 6), new MeshBasicMaterial({ color: 0xcfc8bc, transparent: true, opacity: .35, depthWrite: false })); f.position.set(4 * esc, 22 * U, -12 * esc); g.add(f); fumo.push({ f, t: k * .6 }); }
    if(cen.colisores){ const col = (x, z, w, d) => { const wx = cx + Math.cos(yaw) * x * esc + Math.sin(yaw) * z * esc, wz = cz - Math.sin(yaw) * x * esc + Math.cos(yaw) * z * esc, r = Math.max(w, d) * esc * .5; const k = { x0: wx - r, x1: wx + r, z0: wz - r, z1: wz + r, peca: "Olaria" }; cen.colisores.push(k); colisores.push(k); };
      col(-8, -6, 18 * U, 14 * U); col(4, -12, 3 * U, 3 * U); col(-24, -14, 8 * U, 6 * U); }
    return { g, cx, cz, r, fumo }; };

  /* ---------- TRILHA DA FLORESTA ENCANTADA ---------- */
  let trilhaL = null; if(D.trilha && D.trilha.length > 1){ trilhaL = reamostra(chaikin(D.trilha.map(W), 3), 3 * U); fita(trilhaL, ENTORNO.larguraTrilhaM * U / 2, .04 * U, 0x6e5a3e); caminhos.push({ L: trilhaL, meia: ENTORNO.larguraTrilhaM * U / 2 + .8 * U, degrade: 9 * U, tipo: "trilha" }); }
  /* MATA ENCANTADA em volta da trilha: árvores escuras e musgosas, rareando perto da trilha (degradê) e fechando mais longe */
  if(trilhaL){ const tronco = new CylinderGeometry(.25 * U, .4 * U, 6 * U, 6); tronco.translate(0, 3 * U, 0); const copa = new ConeGeometry(2.6 * U, 7 * U, 7); copa.translate(0, 8 * U, 0); const copa2 = new SphereGeometry(2.4 * U, 7, 5); copa2.translate(0, 7.5 * U, 0);
    const mt = new MeshStandardMaterial({ color: 0x3a2c20, roughness: 1 }), mc = new MeshStandardMaterial({ color: 0x1f3a26, roughness: 1 }), mc2 = new MeshStandardMaterial({ color: 0x2c4a2a, roughness: 1 }), pos = [];
    for(let i = 0; i < trilhaL.length; i += 2){ const a = trilhaL[Math.max(0, i - 1)], b = trilhaL[Math.min(trilhaL.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
      for(const sg of [-1, 1]){ const dist = (4 + Math.pow(rnd(), .7) * 30) * U; if(rnd() > Math.min(1, (dist / U - 3) / 14)) continue; pos.push([trilhaL[i][0] - tz / l * dist * sg + (rnd() - .5) * 4 * U, trilhaL[i][1] + tx / l * dist * sg + (rnd() - .5) * 4 * U, .7 + rnd() * .8, rnd() < .5]); } }
    const nA = pos.filter(p => p[3]).length, iT = new InstancedMesh(tronco, mt, pos.length), iC = new InstancedMesh(copa, mc, nA), iS = new InstancedMesh(copa2, mc2, pos.length - nA), o = new Object3D(); let a = 0, c = 0;
    const arvores = pos.map(p => ({ x: p[0], z: p[1], e: p[2], cone: p[3] }));
    mata = { arvores, iT, iC, iS, poe(){ a = 0; c = 0; arvores.forEach((t, k) => { o.position.set(t.x, Y(t.x, t.z) - .3 * U, t.z); o.scale.setScalar(t.e); o.rotation.y = k; o.updateMatrix(); iT.setMatrixAt(k, o.matrix); if(t.cone) iC.setMatrixAt(a++, o.matrix); else iS.setMatrixAt(c++, o.matrix); }); [iT, iC, iS].forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }); } };
    mata.poe(); [iT, iC, iS].forEach(m => { m.castShadow = true; G.add(m); }); }
  /* FOGUEIRAS NA MATA (pedido do Lucas): 3–4 gaúchos sentados em volta tomando chimarrão; em algumas, churrasco no espeto */
  const ROUPAS = [[0xd8cdb6, 0x4a4038, 0x2e2822, 0x8b2a22, 0x6a3a2a], [0x9a8a70, 0xc2b49a, 0x3a2e24, 0xe8dcc0, null], [0x6f6458, 0x3b3c39, 0x55463a, 0xd2c9ae, 0x4a5a6a], [0xc5bda4, 0x756651, 0x302a24, 0xe0d8bd, 0x7a6a4a], [0xe2d8c2, 0x5a4a3a, 0x6a5a44, 0x2a3a5a, null], [0x827462, 0xc4b595, 0x322e29, 0xe9ddc0, 0x5a2a2a]];
  const fogueiras = []; if(trilhaL){ [.12, .3, .5, .7, .88].forEach((f, k) => { const i = Math.floor(trilhaL.length * f), a = trilhaL[Math.max(0, i - 1)], b = trilhaL[Math.min(trilhaL.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, sg = k % 2 ? 1 : -1;
    const x = trilhaL[i][0] - tz / l * 16 * U * sg, z = trilhaL[i][1] + tx / l * 16 * U * sg; fogueiras.push({ x, z, churrasco: k % 2 === 0, n: 3 + (k % 2), feita: null, k }); });
    if(mata){ mata.arvores = mata.arvores.filter(t => fogueiras.every(f => Math.hypot(t.x - f.x, t.z - f.z) > 10 * U)); mata.iT.count = mata.arvores.length; mata.iC.count = mata.arvores.filter(t => t.cone).length; mata.iS.count = mata.arvores.length - mata.iC.count; mata.poe(); } }
  function fazFogueira(F){ const g = new Group(), y0 = Y(F.x, F.z); g.position.set(F.x, y0, F.z); G.add(g); const lenha = new MeshStandardMaterial({ color: 0x4a3020, roughness: 1 }), pedra = new MeshStandardMaterial({ color: 0x6a665e, roughness: 1 });
    for(let k = 0; k < 9; k++){ const a = k / 9 * Math.PI * 2, p = new Mesh(new SphereGeometry(.35 * U, 6, 4), pedra); p.scale.y = .6; p.position.set(Math.cos(a) * 1.3 * U, .1 * U, Math.sin(a) * 1.3 * U); g.add(p); }
    for(let k = 0; k < 5; k++){ const t = new Mesh(new CylinderGeometry(.12 * U, .12 * U, 1.8 * U, 6), lenha); t.rotation.z = Math.PI / 2 - .5; t.rotation.y = k * 1.25; t.position.y = .35 * U; g.add(t); }
    const chamas = []; for(let k = 0; k < 5; k++){ const c = new Mesh(new ConeGeometry((.45 - k * .05) * U, (1.6 + k * .2) * U, 7), new MeshBasicMaterial({ color: [0xffd060, 0xff9a2a, 0xff6a1a, 0xffb040, 0xff4a10][k], transparent: true, opacity: .8, blending: AdditiveBlending, depthWrite: false })); c.position.set((Math.random() - .5) * .4 * U, .9 * U, (Math.random() - .5) * .4 * U); g.add(c); chamas.push(c); }
    const luz = new PointLight(0xff8a3a, 6, 30 * U, 1.6); luz.position.y = 2 * U; g.add(luz);
    /* gaúchos sentados em troncos, virados para o fogo; um com a cuia de chimarrão, chaleira na beira do fogo */
    const pessoas = []; for(let k = 0; k < F.n; k++){ const a = k / F.n * Math.PI * 2 + .4, R = 3.4 * U, px = Math.cos(a) * R, pz = Math.sin(a) * R, ro = ROUPAS[(F.k * 3 + k) % ROUPAS.length];
      const banco = new Mesh(new CylinderGeometry(.4 * U, .4 * U, 1.6 * U, 8), lenha); banco.rotation.z = Math.PI / 2; banco.rotation.y = -a; banco.position.set(px * 1.08, .35 * U, pz * 1.08); g.add(banco);
      if(F.churrasco && k === F.n - 1) continue;                                                     // este fica de pé no espeto
      let p; try{ p = criarGaucho(M.H, { id: "fog" + F.k + k, nome: "Gaúcho", camisa: ro[0], bombacha: ro[1], chapeu: ro[2], lenco: ro[3], poncho: ro[4], barba: (k + F.k) % 2 === 0, pele: [0xc69872, 0xa07050, 0xd1a17d, 0x9d7050][k % 4] }); }catch(_){ continue; }
      const r = p.rig; p.g.position.set(px, .15 * U, pz); p.g.rotation.y = Math.atan2(-px, -pz); g.add(p.g);
      for(const q of r.pernasA.quadril) q.rotation.x = -1.45; for(const j of r.pernasA.joelho) j.rotation.x = 1.5; r.estat.forEach(o => o.visible = false); r.pernasA.grupo.visible = true; r.tronco.rotation.x = .12;
      r.bD.pv.rotation.set(-1.0, 0, -.2); r.bD.co.rotation.set(-1.1, 0, 0); r.bE.pv.rotation.set(-.4, 0, .15); r.bE.co.rotation.set(-.6, 0, 0);
      if(k === 0 || (k === 2 && !F.churrasco)){ const cuia = new Group(), cu = new Mesh(new SphereGeometry(.22, 10, 8), new MeshStandardMaterial({ color: 0x6a8a3a, roughness: .9 })); cu.scale.y = 1.2; cuia.add(cu); const bo = new Mesh(new CylinderGeometry(.025, .025, .55, 5), new MeshStandardMaterial({ color: 0xd8d0b0, metalness: .8, roughness: .3 })); bo.position.set(.05, .3, 0); bo.rotation.z = -.25; cuia.add(bo); cuia.position.set(0, -.75, .15); r.bD.mao.add(cuia); }
      pessoas.push({ p, a, t: Math.random() * 6 }); }
    const chaleira = new Mesh(new CylinderGeometry(.3 * U, .4 * U, .6 * U, 10), new MeshStandardMaterial({ color: 0x2a2a2a, metalness: .6, roughness: .4 })); chaleira.position.set(1.1 * U, .4 * U, .6 * U); g.add(chaleira);
    if(F.churrasco){ /* espetos de churrasco fincados perto do braseiro, com carne */ const carne = new MeshStandardMaterial({ color: 0x7a2a1a, roughness: .7 }), ferro = new MeshStandardMaterial({ color: 0x8a8a8a, metalness: .8, roughness: .35 });
      for(let k = 0; k < 3; k++){ const e = new Group(); e.position.set(-1.2 * U + k * .8 * U, 0, -1.6 * U); e.rotation.x = .45; const h = new Mesh(new CylinderGeometry(.035 * U, .035 * U, 3 * U, 5), ferro); h.position.y = 1.5 * U; e.add(h); for(let q = 0; q < 3; q++){ const c = new Mesh(new BoxGeometry(.5 * U, .35 * U, .4 * U), carne); c.position.y = (1.6 + q * .45) * U; e.add(c); } g.add(e); }
      try{ const ro = ROUPAS[(F.k + 5) % ROUPAS.length], p = criarGaucho(M.H, { id: "assador" + F.k, nome: "Assador", camisa: ro[0], bombacha: ro[1], chapeu: ro[2], lenco: ro[3], poncho: null, barba: true, pele: 0xb07a52 }); p.g.position.set(-.4 * U, 0, -3.4 * U); g.add(p.g); p.rig.bD.pv.rotation.set(-1.2, 0, -.3); pessoas.push({ p, assador: true, t: 0 }); }catch(_){ /* sem assador */ } }
    return { g, chamas, luz, pessoas, F }; }
  /* fadas: luzinhas com asas que passam voando de vez em quando · duendes: pequeninos de gorro vermelho que correm e somem entre as árvores */
  const seres = { fadas: [], duendes: [], t: 0, prox: 4 };
  function fada(){ const g = new Group(), cor = [0xbff3ff, 0xffd6f6, 0xd8ffc0, 0xfff1a8][Math.floor(rnd() * 4)]; const corpo = new Mesh(new SphereGeometry(.14 * U, 8, 6), new MeshBasicMaterial({ color: 0xffffff })); g.add(corpo);
    const halo = new Mesh(new SphereGeometry(.5 * U, 10, 8), new MeshBasicMaterial({ color: cor, transparent: true, opacity: .45, blending: AdditiveBlending, depthWrite: false })); g.add(halo);
    const asa = new MeshBasicMaterial({ color: cor, transparent: true, opacity: .55, side: DoubleSide, blending: AdditiveBlending, depthWrite: false }), asas = []; for(const s of [-1, 1]){ const a = new Mesh(new PlaneGeometry(.55 * U, .35 * U), asa); a.position.x = s * .3 * U; g.add(a); asas.push(a); }
    const luz = new PointLight(cor, 2.5, 7 * U); g.add(luz); G.add(g); return { g, asas, halo, t: 0 }; }
  function duende(){ const g = new Group(), pele = new MeshStandardMaterial({ color: 0xd9a27a, roughness: 1 }), roupa = new MeshStandardMaterial({ color: [0x3f6a2a, 0x6a4a2a, 0x2a4a6a][Math.floor(rnd() * 3)], roughness: 1 }), gorro = new MeshStandardMaterial({ color: 0xc0281e, roughness: .9 }), barba = new MeshStandardMaterial({ color: 0xf0ece0, roughness: 1 });
    const c = new Mesh(new SphereGeometry(.28, 10, 8), roupa); c.scale.y = 1.25; c.position.y = .55; g.add(c); const cab = new Mesh(new SphereGeometry(.2, 10, 8), pele); cab.position.y = 1.0; g.add(cab);
    const go = new Mesh(new ConeGeometry(.22, .6, 10), gorro); go.position.y = 1.38; go.rotation.x = -.25; g.add(go); const ba = new Mesh(new ConeGeometry(.16, .32, 8), barba); ba.position.set(0, .82, .12); ba.rotation.x = Math.PI; g.add(ba);
    const pernas = []; for(const s of [-1, 1]){ const p = new Mesh(new CylinderGeometry(.07, .07, .32, 6), roupa); p.position.set(s * .12, .18, 0); g.add(p); pernas.push(p); }
    g.scale.setScalar(.75 * U); G.add(g); return { g, pernas, t: 0 }; }
  function trilhaPerto(J){ if(!trilhaL) return null; let m = null, md = 160 * U; for(let i = 0; i < trilhaL.length; i += 2){ const d = Math.hypot(trilhaL[i][0] - J.x, trilhaL[i][1] - J.z); if(d < md){ md = d; m = i; } } return m; }
  function tickSeres(dt, J){ const i0 = trilhaPerto(J); if(i0 === null){ seres.fadas.concat(seres.duendes).forEach(s => s.g.visible = false); return; }
    seres.t += dt; seres.prox -= dt;
    if(seres.prox <= 0){ seres.prox = 6 + rnd() * 10; const p = trilhaL[Math.min(trilhaL.length - 1, Math.max(0, i0 + Math.floor((rnd() - .3) * 30)))];
      if(rnd() < .55){ const f = seres.fadas.find(q => !q.g.visible) || (seres.fadas.length < 5 ? (seres.fadas.push(fada()), seres.fadas[seres.fadas.length - 1]) : null); if(f){ f.g.visible = true; f.t = 0; f.o = [p[0] + (rnd() - .5) * 20 * U, p[1] + (rnd() - .5) * 20 * U]; f.dir = rnd() * 6.283; f.vida = 9 + rnd() * 6; } }
      else { const d = seres.duendes.find(q => !q.g.visible) || (seres.duendes.length < 6 ? (seres.duendes.push(duende()), seres.duendes[seres.duendes.length - 1]) : null); if(d){ const lado = rnd() < .5 ? 1 : -1, a = Math.atan2(J.x - p[0], J.z - p[1]) + lado * Math.PI / 2; d.g.visible = true; d.t = 0; d.x = p[0] + Math.sin(a) * 6 * U; d.z = p[1] + Math.cos(a) * 6 * U; d.dir = a + Math.PI + (rnd() - .5); d.vida = 4 + rnd() * 3; } } }
    seres.fadas.forEach(f => { if(!f.g.visible) return; f.t += dt; const k = f.t; f.dir += Math.sin(k * .7) * dt * .6; const x = f.o[0] + Math.sin(f.dir) * k * 3 * U, z = f.o[1] + Math.cos(f.dir) * k * 3 * U; f.g.position.set(x, Y(x, z) + (3 + Math.sin(k * 1.7) * 1.2) * U, z); f.g.rotation.y = f.dir;
      f.asas.forEach((a, s) => { a.rotation.y = (s ? -1 : 1) * (.3 + Math.abs(Math.sin(k * 38)) * .9); }); f.halo.material.opacity = .3 + .2 * Math.sin(k * 6); const fade = Math.min(1, k, f.vida - k); f.halo.scale.setScalar(Math.max(.01, fade)); if(k > f.vida) f.g.visible = false; });
    seres.duendes.forEach(d => { if(!d.g.visible) return; d.t += dt; const v = 6.5 * U; d.dir += Math.sin(d.t * 5) * dt * 1.5; d.x += Math.sin(d.dir) * v * dt; d.z += Math.cos(d.dir) * v * dt; d.g.position.set(d.x, Y(d.x, d.z) + Math.abs(Math.sin(d.t * 16)) * .25 * U, d.z); d.g.rotation.y = d.dir;
      d.pernas.forEach((p, s) => { p.rotation.x = Math.sin(d.t * 22 + s * Math.PI) * .9; }); if(d.t > d.vida) d.g.visible = false; }); }

  /* ---------- vegetação em degradê nas laterais ---------- */
  const CEL = 40 * U, grade = new Map(); caminhos.forEach(c => { for(let i = 1; i < c.L.length; i++){ const a = c.L[i - 1], b = c.L[i], R = c.meia + c.degrade; const x0 = Math.floor((Math.min(a[0], b[0]) - R) / CEL), x1 = Math.floor((Math.max(a[0], b[0]) + R) / CEL), z0 = Math.floor((Math.min(a[1], b[1]) - R) / CEL), z1 = Math.floor((Math.max(a[1], b[1]) + R) / CEL);
    for(let gx = x0; gx <= x1; gx++) for(let gz = z0; gz <= z1; gz++){ const k = gx + "," + gz; if(!grade.has(k)) grade.set(k, []); grade.get(k).push([a, b, c]); } } });
  const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  function excluiVeg(x, z){ const L = grade.get(Math.floor(x / CEL) + "," + Math.floor(z / CEL)); if(!L) return false;
    for(const [a, b, c] of L){ const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2)), d = Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z);
      if(d < c.meia) return true; if(d < c.meia + c.degrade && hash(x, z) > (d - c.meia) / c.degrade) return true; }
    return false; }
  const VB = M.vegetacao && M.vegetacao.base; if(VB && VB.excluir){ VB.excluir.push(excluiVeg); try{ ["capim", "samambaias", "arvores"].forEach(k => M.vegetacao[k] && M.vegetacao[k].regenera && M.vegetacao[k].regenera()); }catch(_){ /* regenera depois */ } }
  /* caminhos andáveis fora das zonas urbanas (estrada da olaria, trilha, margens do rio e a ponte) */
  const corredores = caminhos.map(c => ({ perto: (x, z) => { const L = grade.get(Math.floor(x / CEL) + "," + Math.floor(z / CEL)); return !!L && L.some(([a, b, cc]) => { if(cc !== c) return false; const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2)); return Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z) < cc.meia + (cc.tipo === "rio" ? 6 * U : 4 * U); }); } }));
  if(M.zonas && M.zonas.S){ M.zonas.S.corredores = (M.zonas.S.corredores || []).concat(corredores); }
  if(olariaCentro && M.zonas && M.zonas.S){ M.zonas.S.corredores.push({ perto: (x, z) => Math.hypot(x - olariaCentro[0], z - olariaCentro[1]) < (olaria ? olaria.r : 120 * U) + 20 * U }); }

  let tAlt = 0, pontePendente = true;
  function tick(dt, J){ if(!J) return; const t = performance.now() / 1000;
    if(t - tAlt > .8){ tAlt = t; const R = 700 * U;                                          // relógio real: com quadros lentos o ajuste continua frequente
      for(const c of trechos){ if(Math.abs(c.cx - J.x) < R && Math.abs(c.cz - J.z) < R) c.reY(); }
      if(mata && trilhaL && (tAlt - (mata.t || 0) > 4) && trilhaL.some((p, i) => i % 20 === 0 && Math.hypot(p[0] - J.x, p[1] - J.z) < 500 * U)){ mata.t = tAlt; mata.poe(); }
      fogueiras.forEach(F => { if(!F.feita && Math.hypot(F.x - J.x, F.z - J.z) < 450 * U){ try{ F.feita = fazFogueira(F); }catch(e){ console.warn("fogueira", e); F.feita = { chamas: [], pessoas: [], luz: null }; } } });
      espumas.forEach(e => { if(Math.abs(e.position.x - J.x) < R && Math.abs(e.position.z - J.z) < R) e.position.y = Y(e.position.x, e.position.z) + .3 * U; });
      if(!olaria && olariaCentro && Math.hypot(olariaCentro[0] - J.x, olariaCentro[1] - J.z) < 600 * U){ try{ olaria = fazOlaria(); }catch(e){ console.warn("olaria", e); olariaCentro.length = 0; } }
      if(pontePendente){ const E = M.estrada; if(E && E.pts){ const perto = rioL.some((p, i) => i % 10 === 0 && Math.hypot(p[0] - J.x, p[1] - J.z) < 500 * U); if(perto){ pontePendente = false; try{ ponte = fazPonte(); }catch(e){ console.warn("ponte", e); } } } }
    }
    espumas.forEach((e, k) => { e.children.forEach((c, q) => { if(c.material === espumaMat) c.position.z = ((c.position.z / U + dt * 3 + 4) % 8 - 4) * U; void q; }); void k; });
    if(olaria){ olaria.fumo.forEach(f => { f.t += dt; const k = (f.t % 6) / 6; f.f.position.y = (22 + k * 18) * U; f.f.position.x = (4 + k * 6) * Math.max(.55, 1); f.f.scale.setScalar(1 + k * 2.5); f.f.material.opacity = .35 * (1 - k); }); }
    fogueiras.forEach(F => { const f = F.feita; if(!f || !f.luz || Math.hypot(F.x - J.x, F.z - J.z) > 400 * U) return; f.chamas.forEach((c, k) => { c.scale.set(1 + .15 * Math.sin(t * 9 + k), .8 + .35 * Math.abs(Math.sin(t * 7.3 + k * 1.7)), 1 + .15 * Math.cos(t * 8 + k)); c.material.opacity = .6 + .3 * Math.sin(t * 11 + k); }); f.luz.intensity = 5 + 1.5 * Math.sin(t * 13) + Math.random();
      f.pessoas.forEach(o => { o.t += dt; const r = o.p.rig; r.cab.rotation.y = Math.sin(o.t * .5) * .25; if(o.assador){ r.bD.pv.rotation.x = -1.2 + Math.sin(o.t * 1.3) * .25; } else { const mate = Math.max(0, Math.sin(o.t * .35)); r.bD.pv.rotation.x = -1.0 - mate * .9; } }); });
    tickSeres(dt, J); void t; }
  function dispose(){ if(VB && VB.excluir){ const i = VB.excluir.indexOf(excluiVeg); if(i >= 0) VB.excluir.splice(i, 1); } colisores.forEach(k => { const i = cen.colisores.indexOf(k); if(i >= 0) cen.colisores.splice(i, 1); }); if(M.zonas && M.zonas.S && M.zonas.S.corredores) M.zonas.S.corredores = M.zonas.S.corredores.filter(c => !corredores.includes(c)); G.removeFromParent(); G.traverse(o => { if(o.geometry) o.geometry.dispose(); }); }
  return { fogueiras, g: G, tick, dispose, rio: rioL, get ponte(){ return ponte; }, get olaria(){ return olaria; }, olariaCentro, trilha: trilhaL, estrada: estradaL, seres, excluiVeg, info: () => "Entorno da Raia: rio " + rioL.length + " pts, ponte " + (ponte ? "ok" : pontePendente ? "(ao chegar perto)" : "sem cruzamento") + ", olaria " + (olaria ? "ok" : "(ao chegar perto)") + ", trilha " + (trilhaL ? trilhaL.length : 0) };
}
void Color;

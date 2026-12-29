import { Group, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, CylinderGeometry, LineSegments, LineBasicMaterial, Matrix4, Quaternion, Vector3, Euler, Color, DynamicDrawUsage } from "three";
import { canvasTex, placaLegivel, texPlacaHD } from "../../lib.js";
import { U, ESTRADA as C, qualidade } from "../config.js";
import { criaMargens, ehCompartilhada } from "./estrada-visual.js";
import { VERTICE, ESTRADA_TERRA } from "../../visual-config.js";

/* ============================================================================================================
   CENÁRIO DA ESTRADA PARA A CIDADE — blocos (chunks) carregados por proximidade do jogador e descartados quando ele se afasta:
   • terreno do corredor (campos) em volta da estrada, com cor variada; descendo suavemente até o horizonte nas bordas
   • cercas de arame com moirões de madeira nos dois lados, com porteiras de tempos em tempos
   • bueiros (tubos de concreto) sob o aterro perto da turfeira
   • placa "Cambará do Sul" na saída do estacionamento (sempre legível, nunca espelhada)
   • capões de mata ao longo da estrada (polígonos gerados: viram mata para o sistema de árvores)
   Tudo em unidades do mundo (u). 1 m = 2,94 u.
   ============================================================================================================ */

const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const vn = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s), sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; };

export function criarCenaEstrada(M){
  const { cen } = M, EST = M.estrada, grupo = new Group(); cen.grupo.add(grupo);
  const CH = 640, CARGA = 2600 * 1, DESCARGA = 3600, chunks = new Map();                       // blocos de 640 u de rota; carrega a < 2600 u do jogador, descarta a > 3600 u
  const S = { tt: 0, capoes: [], placa: null, ultJ: null };

  /* ---------- materiais compartilhados ---------- */
  const texCampo = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#8a9a4e"; c.fillRect(0, 0, w, h); for(let i = 0; i < 1600; i++){ const t = Math.random(); c.fillStyle = "rgba(" + (110 + t * 70 | 0) + "," + (120 + t * 60 | 0) + "," + (50 + t * 30 | 0) + ",.35)"; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2); } }, { repeat: [1, 1] });
  const matCampo = new MeshStandardMaterial({ map: texCampo, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const matMadeira = new MeshStandardMaterial({ color: 0x6b4a2c, roughness: .95 }), matConcreto = new MeshStandardMaterial({ color: 0xa9a59c, roughness: .9 }), matBranco = new MeshStandardMaterial({ color: 0xd9d4c4, roughness: .85 });
  const matFio = new LineBasicMaterial({ color: 0x77756c });
  const geoPoste = new BoxGeometry(.38, 3.9, .38).translate(0, 1.95, 0), geoTubo = new CylinderGeometry(1, 1, 1, 14, 1, true).rotateZ(Math.PI / 2), geoBoca = new BoxGeometry(1, 1, 1);

  /* ---------- a faixa do corredor não passa por cima da própria estrada ----------
     A faixa é larga: do lado de dentro de uma curva as linhas atravessadas se cruzam e a sobra caía sobre a pista. Cada linha vai só até onde a sua estrada ainda é a mais próxima
     (dali em diante o chão é do outro trecho), mais uma aba curta e rebaixada que cobre a emenda. */
  const ABA = 60, REBAIXO = .5;
  function alcance(q, sg, max){
    const alem = (t) => EST.dist(q.x - q.tz * t * sg, q.z + q.tx * t * sg) < t - 1.5; if(!alem(max)) return max;
    let a = 0, b = max; for(let i = 0; i < 9; i++){ const m = (a + b) / 2; if(alem(m)) b = m; else a = m; } return a;
  }

  /* linhas atravessadas do bloco: a cada 40 u e, onde o chão da pista faz lombada ou baixada entre duas delas, mais juntas (senão o chão, reto de linha a linha, passava por cima da pista) */
  function linhas(s0, s1){
    const n = Math.max(2, Math.ceil((s1 - s0) / 40)), L = [s0], solo = (s) => { const q = EST.amostra(s); return [-EST.BED, 0, EST.BED].map(l => cen.relevo(q.x - q.tz * l, q.z + q.tx * l)); };
    const parte = (a, ya, b, yb) => { const m = (a + b) / 2, ym = solo(m); if(b - a > 9 && ym.some((y, i) => Math.abs(y - (ya[i] + yb[i]) / 2) > .12)){ parte(a, ya, m, ym); parte(m, ym, b, yb); } else L.push(b); };
    let a = s0, ya = solo(a); for(let i = 1; i <= n; i++){ const b = s0 + (s1 - s0) * i / n, yb = solo(b); parte(a, ya, b, yb); a = b; ya = yb; } return L;
  }

  /* ---------- um bloco ---------- */
  function criaChunk(k){
    const g = new Group(), s0 = k * CH, s1 = Math.min(EST.len, s0 + CH); if(s1 <= s0) return null;
    /* terreno do corredor */
    let naArea = 0;                                                                                       // linhas do bloco já cobertas pela faixa moldada da área do Fortaleza
    const beira = (EST.BED + 3) / (EST.CW + EST.BORDA), LAT = [-1, -.82, -.6, -.4, -.25, -.14, -.07, -beira, 0, beira, .07, .14, .25, .4, .6, .82, 1].map(f => f * (EST.CW + EST.BORDA)), nl = LAT.length, SS = linhas(s0, s1), nr = SS.length - 1, pos = [], col = [], uv = [], idx = [];
    for(let r = 0; r <= nr; r++){ const q = EST.amostra(SS[r]), nx = -q.tz, nz = q.tx, R = LAT[nl - 1], lim = [alcance(q, -1, R), alcance(q, 1, R)].map(v => v < R ? { v, t: v + Math.max(0, Math.min(ABA, v - EST.BED - EST.TALUDE - 4)) } : { v: R, t: R });
      for(let c = 0; c < nl; c++){ const m = lim[LAT[c] < 0 ? 0 : 1], la = Math.max(-m.t, Math.min(m.t, LAT[c])), aba = Math.abs(la) > m.v ? REBAIXO : 0, x = q.x + nx * la, z = q.z + nz * la, y = cen.relevo(x, z) - (EST.naArea(x, z) && !cen.campo.emPoli(cen.campo.terraPoli, x, z) ? 8 : 0); pos.push(x, y - .02 - aba, z); const t = vn(x / 140, z / 140, 3), t2 = vn(x / 30, z / 30, 9); const k2 = .78 + .3 * t + .1 * t2; col.push(k2 * .95, k2, k2 * .8); uv.push(x / 150, z / 150); }
      naArea = EST.naArea(q.x - q.tx * 900, q.z - q.tz * 900) && EST.naArea(q.x + q.tx * 900, q.z + q.tz * 900) && EST.naArea(q.x + nx * 700, q.z + nz * 700) && EST.naArea(q.x - nx * 700, q.z - nz * 700) && !cen.campo.emPoli(cen.campo.terraPoli, q.x, q.z);
      if(r && !naArea) for(let c = 0; c < nl - 1; c++){ const a = (r - 1) * nl + c, b = a + 1, d = r * nl + c, e = d + 1; idx.push(a, b, d, b, e, d); } }
    const geo = new BufferGeometry(); geo.setAttribute("position", new Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new Float32BufferAttribute(col, 3)); geo.setAttribute("uv", new Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const terr = new Mesh(geo, matCampo); terr.receiveShadow = true; terr.frustumCulled = true; g.add(terr);
    /* cercas */
    if(C.cercas.ativo){
      const lado = C.cercas.ladoM * U, esp = C.cercas.posteEspM * U, postes = [], fios = [], portoes = [], nPostes = Math.ceil((s1 - s0) / esp);
      for(const sg of [-1, 1]){ let ant = null;
        for(let i = 0; i <= nPostes; i++){ const s = s0 + i * esp; if(s > s1 + 1 || s < 60 * U){ ant = null; continue; } const q = EST.amostra(s), x = q.x - q.tz * lado * sg, z = q.z + q.tx * lado * sg;
          const per = C.cercas.portaoACadaM * U, cel = Math.floor(s / per), sPort = (cel + .25 + .5 * hash(cel, sg, 5)) * per, portao = !!C.cercas.portaoACadaM && Math.abs(s - sPort) < C.cercas.portaoLarguraM * U * .6 && hash(cel, sg, 7) < .75;
          const solo = cen.relevo(x, z);
          if(EST.proximo(x, z) && EST.proximo(x, z).d < EST.BED + 8) { ant = null; continue; }
          if(!portao) postes.push([x, solo, z, Math.atan2(q.tx, q.tz)]);
          if(portao){ portoes.push({ x, y: solo, z, yaw: Math.atan2(q.tx, q.tz) }); ant = null; continue; }
          if(ant && Math.hypot(x - ant[0], z - ant[2]) < esp * 1.6) for(const h of C.cercas.fios === 4 ? [.4, .7, 1.0, 1.25] : [.45, .85, 1.25]){ fios.push(ant[0], ant[1] + h * U, ant[2], x, solo + h * U, z); }
          ant = [x, solo, z]; } }
      if(postes.length){ const im = new InstancedMesh(geoPoste, matMadeira, postes.length), m4 = new Matrix4(), q4 = new Quaternion(), e = new Euler(); postes.forEach((p, i) => { e.set((hash(i, 1) - .5) * .06, p[3], (hash(i, 2) - .5) * .06); q4.setFromEuler(e); m4.compose(new Vector3(p[0], p[1] - .1, p[2]), q4, new Vector3(1, .9 + hash(i, 3) * .2, 1)); im.setMatrixAt(i, m4); }); im.frustumCulled = true; g.add(im); }
      if(fios.length){ const lg = new BufferGeometry(); lg.setAttribute("position", new Float32BufferAttribute(fios, 3)); const f = new LineSegments(lg, matFio); f.userData.distU = ESTRADA_TERRA.arameVisivelU; g.add(f); }
      portoes.forEach(p => g.add(criaPorteira(p)));
    }
    /* pedras e capim das margens: só de perto, conforme a qualidade */
    { const Q = qualidade().nome; criaMargens(EST, cen, s0, s1, ESTRADA_TERRA.densidade[Q] ?? .6, U).forEach(m => { m.userData.distU = ESTRADA_TERRA.margemVisivelU; g.add(m); }); }
    /* bueiros sob o aterro */
    const esp = C.bueiros.espacoM * U;
    for(let s = Math.ceil(s0 / esp) * esp; s < s1; s += esp){ const q = EST.amostra(s), pq = EST.proximo(q.x, q.z); if(!pq) continue; const lift = EST.liftEm(pq); if(lift < .7) continue; g.add(criaBueiro(q, lift, s)); }
    return g;
  }
  function criaPorteira(p){
    const g = new Group(), w = C.cercas.portaoLarguraM * U, h = 3.5; g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw;
    for(const sx of [-1, 1]){ const po = new Mesh(new BoxGeometry(.5, 4.4, .5), matMadeira); po.position.set(sx * w / 2, 2.2, 0); g.add(po); }
    for(const yy of [.6, 1.4, 2.2, 3.0]){ const b = new Mesh(new BoxGeometry(w - .5, .22, .14), matBranco); b.position.set(0, yy, 0); g.add(b); }
    const d = new Mesh(new BoxGeometry(Math.hypot(w - .5, 2.4), .2, .13), matBranco); d.position.set(0, 1.8, 0); d.rotation.z = Math.atan2(2.4, w - .5); g.add(d); void h;
    return g;
  }
  function criaBueiro(q, lift, s){
    const g = new Group(), r = C.bueiros.diametroM * U / 2, len = (EST.BED + EST.TALUDE * .8) * 2 + C.bueiros.comprimentoExtraM * U;
    const solo = cen.relevo(q.x, q.z); g.position.set(q.x, solo + r * .1, q.z); g.rotation.y = Math.atan2(-q.tx, -q.tz);
    /* o tubo atravessa a estrada perpendicular ao eixo */
    const tubo = new Mesh(geoTubo, matConcreto); tubo.scale.set(len, r, r); tubo.material = new MeshStandardMaterial({ color: 0xa9a59c, roughness: .9, side: 2 }); g.add(tubo);
    for(const sg of [-1, 1]){ const boca = new Mesh(geoBoca, matConcreto); boca.scale.set(.7, r * 2.7, r * 3.6); boca.position.set(sg * (len / 2 + .2), r * .25, 0); g.add(boca);
      const furo = new Mesh(new CylinderGeometry(r * .95, r * .95, .3, 14).rotateZ(Math.PI / 2), new MeshBasicMaterial({ color: 0x15130f })); furo.position.set(sg * (len / 2 + .55), 0, 0); g.add(furo); }
    void lift; void s; return g;
  }

  /* ---------- faixa moldada da estrada na área em escala real: cobre o vão aberto no planalto (cenario.js), com a mesma cor e o mesmo relevo ---------- */
  let faixa = null;
  function montaFaixa(){
    if(faixa){ faixa.removeFromParent(); faixa.geometry.dispose(); faixa.material.dispose(); faixa = null; } if(!EST.S.volta || !EST.S.hc) return;
    const V = VERTICE, b = EST.BED, F = V.faixaU, LAT = [F, 170, 120, b + 70, 50, 30, b + 6, b + 3, b, b * .5], L = [...LAT.map(v => -v), 0, ...LAT.reverse()], nl = L.length, pos = [], cor = [], idx = [], n = Math.ceil(EST.len / V.passoFaixaU); let ant = false, k = 0;
    for(let i = 0; i <= n; i++){ const q = EST.amostra(Math.min(EST.len, i * V.passoFaixaU)), sul = cen.campo.emPoli(cen.campo.terraPoli, q.x, q.z), ok = EST.naArea(q.x, q.z) && !sul; if(!ok){ if(ant && !EST.naArea(q.x, q.z)) break; ant = false; continue; }
      for(const c of L){ const x = q.x - q.tz * c, z = q.z + q.tx * c, y = cen.relevo(x, z), sob = Math.abs(c) <= b ? .18 : 0; pos.push(x, y + .02 - sob, z); const k = Math.abs(c), v = cen.campo.corPlanalto(x, z, y - cen.campo.chao), t = k <= b + 1 ? .75 : k < b + 6 ? .6 : 0; cor.push(...v.map((q, i) => q + (ESTRADA_TERRA.corValeta[i] - q) * t)); }           // valeta e ombro em terra
      if(ant) for(let c = 0; c < nl - 1; c++){ const a = (k - 1) * nl + c, d = k * nl + c; idx.push(a, a + 1, d, a + 1, d + 1, d); } ant = true; k++; }
    const ge = new BufferGeometry(); ge.setAttribute("position", new Float32BufferAttribute(pos, 3)); ge.setAttribute("color", new Float32BufferAttribute(cor, 3)); ge.setIndex(idx); ge.computeVertexNormals();
    faixa = new Mesh(ge, Object.assign(new MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { userData: { terreno: "solo" } }));
    faixa.name = "estrada-faixa-fortaleza"; faixa.userData.pisoCaminhavel = true; faixa.receiveShadow = true; faixa.renderOrder = 1; cen.grupo.add(faixa);
  }

  /* ---------- carrega/descarrega por proximidade ---------- */
  function atualiza(J){
    if(!J || !EST.len) return; const nk = Math.ceil(EST.len / CH);
    for(let k = 0; k < nk; k++){ const mid = EST.amostra(Math.min(EST.len, (k + .5) * CH)), d = Math.hypot(mid.x - J.x, mid.z - J.z), c = chunks.get(k);
      if(!c && d < CARGA){ const g = criaChunk(k); if(g){ chunks.set(k, g); grupo.add(g); } }
      else if(c && d <= DESCARGA) c.children.forEach(o => { if(o.userData.distU) o.visible = d < o.userData.distU + CH / 2; });          // detalhes finos só perto: de longe o arame virava um contorno branco
      else if(c && d > DESCARGA){ grupo.remove(c); descarta(c); chunks.delete(k); } }
  }
  function descarta(g){ g.traverse(o => { if(o.geometry && o.geometry !== geoPoste && o.geometry !== geoTubo && o.geometry !== geoBoca && !ehCompartilhada(o.geometry)) o.geometry.dispose(); if(o.isInstancedMesh) o.dispose && o.dispose(); }); }
  function limpa(){ chunks.forEach(g => { grupo.remove(g); descarta(g); }); chunks.clear(); }

  /* ---------- placa da saída do estacionamento ---------- */
  function criaPlaca(){
    if(S.placa){ S.placa.parent && S.placa.parent.remove(S.placa); }
    const q = EST.amostra(40 * U), lado = EST.BED + 9, x = q.x - q.tz * lado, z = q.z + q.tx * lado, solo = cen.relevo(x, z), g = new Group();
    const tex = texPlacaHD(512, 256, (c, w, h) => { c.fillStyle = "#1f6b3c"; c.fillRect(0, 0, w, h); c.strokeStyle = "#f4f4ea"; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = "#f4f4ea"; c.textAlign = "center"; c.font = "bold 50px Arial"; c.fillText(C.placa.texto, w * .5, 100);
      c.beginPath(); c.moveTo(70, 205); c.lineTo(70, 150); c.lineTo(50, 150); c.lineTo(85, 118); c.lineTo(120, 150); c.lineTo(100, 150); c.lineTo(100, 205); c.closePath(); c.fill(); c.font = "bold 46px Arial"; c.textAlign = "left"; c.fillText(C.placa.distanciaKm + " km", 150, 195); });
    const pl = placaLegivel(tex, 6.2, 3.1, { verso: null, cor: 0x2a4a34 }); pl.position.y = 6.2; g.add(pl);
    for(const sx of [-1, 1]){ const po = new Mesh(new BoxGeometry(.3, 6.2, .3), matMadeira); po.position.set(sx * 2.4, 3.1, -.3); g.add(po); }
    g.position.set(x, solo, z); g.rotation.y = Math.atan2(-q.tx, -q.tz);                                  // a frente aponta para quem sai do estacionamento (contra o sentido da estrada)
    cen.grupo.add(g); S.placa = g;
  }

  /* ---------- moitas soltas do campo (cenario.js as espalha antes de a rota existir): as que caem na pista ou no acostamento somem ---------- */
  const soltas = cen.grupo.children.filter(o => o.isInstancedMesh && !o.name && o.geometry.type === "SphereGeometry").map(o => ({ o, orig: o.instanceMatrix.array.slice() }));
  function limpaPista(){
    for(const { o, orig } of soltas){ const m = o.instanceMatrix.array; m.set(orig);
      for(let i = 0; i < o.count; i++){ const k = i * 16, r = Math.hypot(m[k], m[k + 1], m[k + 2]); if(EST.dist(m[k + 12], m[k + 14]) < EST.BED + r) m.fill(0, k, k + 12); }
      o.instanceMatrix.needsUpdate = true; }
  }

  /* ---------- parede invisível do limite oeste do parque (cenario.js): abre um vão onde a estrada passa; sem ele ninguém saía a pé nem de veículo pela pista ---------- */
  const paredes = cen.colisores.filter(k => !k.peca && k.x1 - k.x0 < 20 && k.z1 - k.z0 > 1000).map(k => ({ k, z1: k.z1, resto: null }));
  function abreParede(){
    for(const p of paredes){ if(p.resto){ const i = cen.colisores.indexOf(p.resto); if(i >= 0) cen.colisores.splice(i, 1); p.resto = null; } p.k.z1 = p.z1;
      let a = Infinity, b = -Infinity; for(let x = p.k.x0 - 4; x <= p.k.x1 + 4; x += 2) for(let i = 1; i < EST.pts.length; i++){ const A = EST.pts[i - 1], B = EST.pts[i]; if((A[0] - x) * (B[0] - x) > 0 || A[0] === B[0]) continue; const z = A[1] + (B[1] - A[1]) * (x - A[0]) / (B[0] - A[0]); if(z > p.k.z0 && z < p.z1){ a = Math.min(a, z); b = Math.max(b, z); } }
      if(a > b) continue; const folga = (EST.BED + 6) * 1.5; p.resto = { ...p.k, z0: b + folga, z1: p.z1 }; p.k.z1 = a - folga; cen.colisores.push(p.resto); }
  }

  /* ---------- capões ao longo da estrada (polígonos de mata gerados) ---------- */
  function geraCapoes(){
    S.capoes = []; if(!C.capoes.ativo || !EST.len) return; const A = C.capoes; let s = 25 * U * 6;
    const turfeiras = ((M.kml && M.kml.S.poligonos) || []).filter(p => p.tipo === "banhado"), k0 = 0; void k0;
    while(s < EST.len - 40){ const h = hash(Math.floor(s), 77), q = EST.amostra(s); s += (A.espacoM[0] + (A.espacoM[1] - A.espacoM[0]) * hash(Math.floor(s), 78)) * U;
      const lado = hash(Math.floor(q.x), 79) < .5 ? -1 : 1, af = (A.afastaM[0] + (A.afastaM[1] - A.afastaM[0]) * h) * U, R = (A.raioM[0] + (A.raioM[1] - A.raioM[0]) * hash(Math.floor(q.z), 80)) * U, cx = q.x - q.tz * af * lado, cz = q.z + q.tx * af * lado;
      if(EST.proximo(cx, cz) && EST.proximo(cx, cz).d < EST.BED + R * .5 + 20) continue;
      if(turfeiras.some(p => p.pts.some(t => Math.hypot(t[0] - cx, t[1] - cz) < R + 60 * U / 2.94))) continue;
      const pts = []; for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2, rr = R * (.72 + .5 * hash(Math.floor(cx) + i, Math.floor(cz), 81)); pts.push([cx + Math.cos(a) * rr * 1.25, cz + Math.sin(a) * rr]); }
      const bb = [Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1]))];
      S.capoes.push({ nome: "capão da estrada", tipo: "mata", pts, bb, gerado: true }); }
  }

  /* ---------- ciclo de vida ---------- */
  function refaz(){ limpa(); montaFaixa(); limpaPista(); abreParede(); criaPlaca(); geraCapoes(); if(M.vegetacao && M.vegetacao.regenera) M.vegetacao.regenera(); if(M.horizonte && M.horizonte.recalcula) M.horizonte.recalcula(); }
  EST.aoMudar(refaz);
  function tick(dt, J){ S.tt += dt; if(!J) return; S.ultJ = J; if(S.tt > .5 || chunks.size === 0){ S.tt = 0; atualiza(J); } }
  void Color; void DynamicDrawUsage;
  refaz();
  return { tick, capoes: () => S.capoes, chunks, limpa, atualiza, get placa(){ return S.placa; }, info: () => "Estrada: " + Math.round(EST.len / U) + " m (fator " + EST.fator + ") · blocos " + chunks.size + " · capões " + S.capoes.length };
}

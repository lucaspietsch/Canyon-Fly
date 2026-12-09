import { Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, MeshStandardMaterial } from "three";
import { U } from "../config.js";

/* ============================================================================================================
   ANIMAIS DAS VILAS (pedido do Lucas: "ainda vi poucos animais… principalmente nas vilas").
   Perto do jogador, nas vilas e na cidade: cachorros (passeiam, farejam, sentam), galinhas (ciscam e dão pulinhos),
   vacas e ovelhas pastando nos terrenos abertos e gatos tomando sol. Nascem fora das casas (colisores) e somem quando
   o jogador vai embora; tudo leve (formas simples, ~30 bichos no máximo).
   ============================================================================================================ */
const mat = (c) => new MeshStandardMaterial({ color: c, roughness: .95 });
function caixa(g, m, w, h, d, x, y, z){ const o = new Mesh(new BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; }
function bola(g, m, r, x, y, z, sx = 1, sy = 1, sz = 1){ const o = new Mesh(new SphereGeometry(r, 8, 6), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; }
function pernas4(g, m, w, l, h, r){ const P = []; for(const [x, z] of [[-w, l], [w, l], [-w, -l], [w, -l]]){ const p = new Group(); p.position.set(x, h, z); const o = new Mesh(new CylinderGeometry(r, r * .8, h, 5), m); o.position.y = -h / 2; p.add(o); g.add(p); P.push(p); } return P; }

const TIPOS = {
  cachorro(){ const cores = [0x6b4a2a, 0x1e1a16, 0xc9a46a, 0xe8e0d0, 0x8a6a4a], m = mat(cores[Math.floor(Math.random() * cores.length)]), g = new Group();
    caixa(g, m, .32, .3, .75, 0, .55, 0); const cab = new Group(); cab.position.set(0, .78, .42); g.add(cab); caixa(cab, m, .26, .26, .3, 0, 0, 0); caixa(cab, m, .16, .14, .2, 0, -.05, .2); bola(cab, mat(0x111111), .035, 0, -.02, .31);
    for(const s of [-1, 1]){ const o = new Mesh(new ConeGeometry(.06, .16, 4), m); o.position.set(s * .09, .16, -.02); cab.add(o); } const rabo = caixa(g, m, .06, .06, .32, 0, .7, -.48); rabo.rotation.x = -.6;
    return { g, P: pernas4(g, m, .11, .28, .42, .05), cab, rabo, esc: 1.0, vel: 2.6, tipo: "cachorro" }; },
  galinha(){ const cor = [0xf2eee4, 0x8a4a22, 0x2a2420, 0xc98a4a][Math.floor(Math.random() * 4)], m = mat(cor), g = new Group();
    bola(g, m, .2, 0, .32, 0, 1, .9, 1.25); const cab = new Group(); cab.position.set(0, .52, .2); g.add(cab); bola(cab, m, .09, 0, 0, 0); const bico = new Mesh(new ConeGeometry(.03, .08, 4), mat(0xe0b020)); bico.rotation.x = Math.PI / 2; bico.position.set(0, -.01, .1); cab.add(bico);
    caixa(cab, mat(0xd02020), .03, .08, .1, 0, .09, 0); const rabo = new Mesh(new ConeGeometry(.12, .25, 5), m); rabo.position.set(0, .45, -.26); rabo.rotation.x = -.8; g.add(rabo);
    const P = []; for(const s of [-1, 1]){ const p = new Group(); p.position.set(s * .07, .18, 0); const o = new Mesh(new CylinderGeometry(.015, .015, .18, 4), mat(0xe0b020)); o.position.y = -.09; p.add(o); g.add(p); P.push(p); }
    return { g, P, cab, esc: .8, vel: 1.1, tipo: "galinha" }; },
  vaca(){ const g = new Group(), branco = mat(0xf0ece4), preto = mat(0x1a1816), marrom = mat(0x6a3a22), base = Math.random() < .5 ? branco : marrom;
    caixa(g, base, .7, .7, 1.7, 0, 1.15, 0); for(let k = 0; k < 4; k++) caixa(g, base === branco ? preto : branco, .72, .3 + Math.random() * .2, .35, 0, 1.1 + (Math.random() - .5) * .3, -.6 + k * .4).scale.x = 1.01;
    const cab = new Group(); cab.position.set(0, 1.3, .95); g.add(cab); caixa(cab, base, .4, .45, .55, 0, 0, .1); caixa(cab, mat(0xd8a0a0), .3, .18, .12, 0, -.15, .4); for(const s of [-1, 1]){ const c = new Mesh(new ConeGeometry(.04, .2, 5), mat(0xe8e0c8)); c.position.set(s * .2, .25, 0); c.rotation.z = -s * .6; cab.add(c); }
    return { g, P: pernas4(g, base, .25, .65, .85, .08), cab, esc: 1.45, vel: .7, tipo: "vaca", pasta: true }; },
  ovelha(){ const g = new Group(), la = mat(0xece6d8), cara = mat(0x2a2420); bola(g, la, .45, 0, .7, 0, 1, .85, 1.35); for(let k = 0; k < 6; k++) bola(g, la, .2, (Math.random() - .5) * .5, .9 + Math.random() * .15, (Math.random() - .5) * .8);
    const cab = new Group(); cab.position.set(0, .8, .6); g.add(cab); caixa(cab, cara, .2, .24, .3, 0, 0, .05); return { g, P: pernas4(g, cara, .18, .35, .45, .04), cab, esc: 1.0, vel: .8, tipo: "ovelha", pasta: true }; },
  gato(){ const m = mat([0x9a6a3a, 0x2a2420, 0xd8d0c0, 0x7a7a7a][Math.floor(Math.random() * 4)]), g = new Group(); caixa(g, m, .2, .2, .45, 0, .3, 0); const cab = new Group(); cab.position.set(0, .45, .26); g.add(cab); bola(cab, m, .11, 0, 0, 0);
    for(const s of [-1, 1]){ const o = new Mesh(new ConeGeometry(.04, .09, 3), m); o.position.set(s * .06, .1, 0); cab.add(o); } const rabo = caixa(g, m, .04, .04, .35, 0, .45, -.32); rabo.rotation.x = .9;
    return { g, P: pernas4(g, m, .07, .16, .24, .03), cab, rabo, esc: .9, vel: 1.8, tipo: "gato" }; }
};
const RECEITA = [["cachorro", 6], ["galinha", 12], ["vaca", 5], ["ovelha", 6], ["gato", 3]];

export function criarAnimaisVilas(M){
  const G = new Group(); G.name = "animais-vilas"; M.cen.grupo.add(G);
  const S = { bichos: [], centro: null, t: 0 };
  const chao = (x, z) => M.cen.chao(x, z, 1e9);
  const ocupado = (x, z) => (M.cen.colisores || []).some(k => (!k.ativo || k.ativo()) && x > k.x0 - 1.5 * U && x < k.x1 + 1.5 * U && z > k.z0 - 1.5 * U && z < k.z1 + 1.5 * U);
  const naVila = () => { const z = M.zonas && M.zonas.atual; return z === "vila" || z === "cidade"; };
  function livre(cx, cz, rMin, rMax){ for(let k = 0; k < 24; k++){ const a = Math.random() * Math.PI * 2, r = (rMin + Math.random() * (rMax - rMin)) * U, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if(!ocupado(x, z)) return [x, z]; } return null; }
  function limpa(){ S.bichos.forEach(b => { G.remove(b.g); b.g.traverse(o => { if(o.geometry) o.geometry.dispose(); }); }); S.bichos = []; S.centro = null; }
  function povoa(J){ limpa(); S.centro = [J.x, J.z];
    for(const [tipo, n] of RECEITA){ /* pasto: vacas e ovelhas juntas num terreno aberto mais afastado */
      const pasto = (tipo === "vaca" || tipo === "ovelha") ? livre(J.x, J.z, 60, 140) : null;
      for(let i = 0; i < n; i++){ const p = pasto ? livre(pasto[0], pasto[1], 0, 14) : livre(J.x, J.z, 12, 90); if(!p) continue; const b = TIPOS[tipo](); b.g.scale.setScalar(b.esc * U); b.x = p[0]; b.z = p[1]; b.casa = pasto ? pasto.slice() : p.slice(); b.yaw = Math.random() * Math.PI * 2; b.alvo = null; b.estado = "parado"; b.t = Math.random() * 4; b.fase = Math.random() * 6; b.g.rotation.y = b.yaw; b.g.position.set(b.x, chao(b.x, b.z), b.z); G.add(b.g); S.bichos.push(b); } } }
  function anima(b, dt){ b.t -= dt; b.fase += dt;
    if(b.t <= 0){ const r = Math.random();
      if(b.tipo === "galinha"){ b.estado = r < .5 ? "cisca" : "anda"; b.t = 1 + Math.random() * 2.5; }
      else if(b.pasta){ b.estado = r < .7 ? "pasta" : "anda"; b.t = 4 + Math.random() * 8; }
      else if(b.tipo === "gato"){ b.estado = r < .6 ? "deita" : "anda"; b.t = 5 + Math.random() * 10; }
      else { b.estado = r < .35 ? "senta" : r < .55 ? "fareja" : "anda"; b.t = 2 + Math.random() * 5; }
      if(b.estado === "anda"){ const raio = (b.pasta ? 14 : b.tipo === "galinha" ? 8 : 30) * U; for(let k = 0; k < 8; k++){ const a = Math.random() * Math.PI * 2, x = b.casa[0] + Math.cos(a) * Math.random() * raio, z = b.casa[1] + Math.sin(a) * Math.random() * raio; if(!ocupado(x, z)){ b.alvo = [x, z]; break; } } } }
    let mov = 0;
    if(b.estado === "anda" && b.alvo){ const dx = b.alvo[0] - b.x, dz = b.alvo[1] - b.z, d = Math.hypot(dx, dz); if(d < .5 * U){ b.estado = "parado"; } else { const st = Math.min(d, b.vel * U * dt), nx = b.x + dx / d * st, nz = b.z + dz / d * st; if(!ocupado(nx, nz)){ b.x = nx; b.z = nz; mov = 1; } else b.t = 0; const alvoYaw = Math.atan2(dx, dz); b.yaw += (((alvoYaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4); } }
    const pulo = b.tipo === "galinha" && mov ? Math.abs(Math.sin(b.fase * 9)) * .08 * U : 0;
    b.g.position.set(b.x, chao(b.x, b.z) + pulo, b.z); b.g.rotation.y = b.yaw;
    b.P.forEach((p, i) => { p.rotation.x = mov ? Math.sin(b.fase * (b.tipo === "galinha" ? 14 : 8) + (i % 3 ? Math.PI : 0)) * .55 : 0; });
    if(b.cab){ b.cab.rotation.x = b.estado === "pasta" ? .9 : b.estado === "cisca" ? .7 + Math.sin(b.fase * 10) * .4 : b.estado === "fareja" ? .5 + Math.sin(b.fase * 6) * .15 : 0; b.cab.rotation.y = b.estado === "parado" || b.estado === "senta" ? Math.sin(b.fase * .7) * .4 : 0; }
    if(b.rabo) b.rabo.rotation.y = b.tipo === "cachorro" ? Math.sin(b.fase * 12) * .5 : Math.sin(b.fase * 2) * .3;
    const sentado = b.estado === "senta" || b.estado === "deita"; b.g.rotation.x = sentado ? -.25 : 0; if(sentado) b.P.slice(2).forEach(p => { p.rotation.x = -1.2; }); }
  function tick(dt, J){ if(!J) return; S.t += dt;
    if(!naVila()){ if(S.bichos.length) limpa(); return; }
    if(!S.centro || Math.hypot(J.x - S.centro[0], J.z - S.centro[1]) > 180 * U) povoa(J);
    for(const b of S.bichos){ if(Math.abs(b.x - J.x) > 160 * U || Math.abs(b.z - J.z) > 160 * U) continue; anima(b, dt); } }
  return { tick, S, limpa, info: () => (S.bichos.length ? "Animais nas vilas: " + S.bichos.length : ""), desliga: () => limpa() };
}

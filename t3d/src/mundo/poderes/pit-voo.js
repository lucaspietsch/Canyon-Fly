import { Group, Mesh, SphereGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, MeshBasicMaterial, MeshStandardMaterial, AdditiveBlending, DoubleSide, PointLight, Points, PointsMaterial, BufferGeometry, BufferAttribute, TubeGeometry, CatmullRomCurve3, Vector3 } from "three";
import { alvosEmCone } from "./combate.js";
import { U } from "../config.js";

/* ============================================================================================================
   PIT EM VOO (pedido do Lucas, estilo homem de ferro):
   • POSE: parado no ar = EM PÉ · indo para a frente = corpo inclinado quase na horizontal (um pouco na diagonal) ·
     acelerando (Espaço) = TOTALMENTE horizontal, com JATOS azul-violeta nas botas e nas palmas das mãos.
   • PODERES NO AR:  A enxame de 50 microdrones-mosca explosivos · S holograma de um avião monomotor (turboélice de ataque) com
     metralhadora .50 de verdade · D drones reais com metralhadora · F cães-robô no chão com metralhadora; a cada 3 s soltam um
     SCAN (pulso azul que corre pelo relevo) e os sinais aparecem no mapa · G aura azul com choquinhos violeta: Espaço fica 3× mais rápido.
     Pousar: G duas vezes seguidas (desliga a aura e pousa) ou L.
   ============================================================================================================ */
export function criarPitVoo(M, X, P){
  const S = { pitch: 0, aura: false, enxame: [], aviao: null, drones: [], caes: [], scans: [], jatos: null, auraFx: null, t: 0 };
  const G = new Group(); G.name = "pit-voo"; M.cen.grupo.add(G);
  const voando = () => P.mobilidade.voando();
  const J0 = () => M.jogador();
  const mira = J => ({ ...J, yaw: Number.isFinite(J.camYaw) ? J.camYaw + Math.PI : J.yaw });
  const hostis = () => X.S.alvos.filter(a => !a.morto && (a.tipo === "inimigo" || a.tipo === "guardiao"));
  const maisPerto = (x, z, R) => { let m = null, md = R; for(const a of hostis()){ const p = a.pos(), d = Math.hypot(p.x - x, p.z - z); if(d < md){ md = d; m = a; } } return m; };
  const add = (o) => { G.add(o); return o; };
  function tracante(o, p, cor = 0xffd040){ const L = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) || 1, m = new Mesh(new CylinderGeometry(.05 * U, .05 * U, L, 5, 1, true), new MeshBasicMaterial({ color: cor, transparent: true, opacity: .95, blending: AdditiveBlending, depthWrite: false }));
    m.position.set((o.x + p.x) / 2, (o.y + p.y) / 2, (o.z + p.z) / 2); m.lookAt(p.x, p.y, p.z); m.rotateX(Math.PI / 2); add(m); X.S.fx.push({ t: 0, vida: .07, g: m, apaga: true }); }
  const alvoY = a => { const p = a.pos(); return { x: p.x, y: (p.y ?? X.chao(p.x, p.z)) + (a.alturaM || 1.4) * U, z: p.z }; };
  function rajada(o, a, cor){ const p = alvoY(a); tracante(o, { x: p.x + (Math.random() - .5) * U, y: p.y + (Math.random() - .5) * U, z: p.z + (Math.random() - .5) * U }, cor); if(a.dano) a.dano(.5); else a.aoFlecha?.({ danoInimigo: .5 }); X.luzFx(p.x, p.y, p.z, 0xffc060, 2, 6 * U, .06); }
  function explosao(x, y, z, r = 2.5){ X.luzFx(x, y, z, 0xff9a3a, 4, 12 * U, .25); const b = new Mesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: .85, blending: AdditiveBlending, depthWrite: false })); b.position.set(x, y, z); b.scale.setScalar(.3 * U); add(b); X.S.fx.push({ t: 0, vida: .35, g: b, pulso: r * U });
    for(const a of hostis()){ const p = a.pos(); if(Math.hypot(p.x - x, p.z - z) < (r + (a.raioM || 1)) * U){ if(a.dano) a.dano(1); else a.aoFlecha?.({ danoInimigo: 1 }); } } }

  /* ---------- jatos azul-violeta (botas e palmas) e aura ---------- */
  function rig(){ const am = M.H && M.H.andarMod, A = am && am.avatar ? am.avatar() : (M.ctx && M.ctx.avatar ? M.ctx.avatar() : null); return A && A.av ? A : null; }
  function criaJatos(A){ const peças = []; const jato = (pai, y, esc) => { const g = new Group(); g.position.y = y; pai.add(g);
      const n = new Mesh(new ConeGeometry(.22 * esc, 1.6 * esc, 10, 1, true), new MeshBasicMaterial({ color: 0x7a5cff, transparent: true, opacity: .85, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })); n.rotation.x = Math.PI; n.position.y = -.8 * esc; g.add(n);
      const c = new Mesh(new ConeGeometry(.1 * esc, 1.0 * esc, 8, 1, true), new MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: .95, blending: AdditiveBlending, depthWrite: false })); c.rotation.x = Math.PI; c.position.y = -.5 * esc; g.add(c);
      const l = new PointLight(0x6a7cff, 0, 6 * U); g.add(l); peças.push({ g, n, c, l }); return g; };
    A.pernasA.joelho.forEach(j => jato(j, -1.05, 1.3)); [A.bD.mao, A.bE.mao].forEach(m => jato(m, -.55, .8));
    /* aura azul + choquinhos violeta */
    const aura = new Mesh(new SphereGeometry(1, 18, 12), new MeshBasicMaterial({ color: 0x3a8cff, transparent: true, opacity: .18, blending: AdditiveBlending, depthWrite: false })); aura.scale.set(1.6, 3.2, 1.6); aura.position.y = 2.4; A.av.add(aura);
    const choques = []; for(let k = 0; k < 6; k++){ const m = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(), new Vector3(.3, .4, 0), new Vector3(0, .8, .2)]), 6, .025, 4, false), new MeshBasicMaterial({ color: 0xc070ff, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false })); A.av.add(m); choques.push(m); }
    S.jatos = { peças, av: A.av }; S.auraFx = { aura, choques }; jatosVis(0); auraVis(false); }
  function jatosVis(k){ if(!S.jatos) return; S.jatos.peças.forEach((p, i) => { p.g.visible = k > .02; const f = .7 + .3 * Math.sin(S.t * 40 + i); p.n.scale.set(1, k * f * (i < 2 ? 1.4 : 1), 1); p.c.scale.set(1, k * f, 1); p.l.intensity = 3 * k; }); }
  function auraVis(on){ if(!S.auraFx) return; S.auraFx.aura.visible = on; S.auraFx.choques.forEach(c => c.visible = on); }
  function animaAura(){ if(!S.aura || !S.auraFx) return; S.auraFx.aura.material.opacity = .14 + .08 * Math.sin(S.t * 6); S.auraFx.choques.forEach((c, k) => { if(Math.random() < .35){ const pts = []; let x = (Math.random() - .5) * 2, y = .5 + Math.random() * 4, z = (Math.random() - .5) * 2; for(let q = 0; q < 4; q++){ pts.push(new Vector3(x, y, z)); x += (Math.random() - .5) * .8; y += (Math.random() - .5) * .8; z += (Math.random() - .5) * .8; } c.geometry.dispose(); c.geometry = new TubeGeometry(new CatmullRomCurve3(pts), 8, .03, 4, false); } c.material.opacity = Math.random() < .5 ? 1 : .2; void k; }); }

  /* ---------- pose em voo (roda depois da pose de caminhada) ---------- */
  function pose(dt){ const A = rig(); if(!A) return; const J = J0(); if(!S.jatos || S.jatos.av !== A.av) criaJatos(A);
    if(!voando()){ if(S.pitch !== 0){ S.pitch = 0; A.av.rotation.x = 0; } jatosVis(0); auraVis(false); return; }
    const turbo = !!(J && J.turboVoo), mov = !!(J && J.movVoo), alvo = turbo ? 1.52 : mov ? 1.12 : 0;
    S.pitch += (alvo - S.pitch) * Math.min(1, dt * 4); A.av.rotation.order = "YXZ"; A.av.rotation.x = S.pitch; A.av.position.y += Math.sin(S.pitch) * 2.2;
    const k = S.pitch / 1.52;
    for(const q of A.pernasA.quadril){ q.rotation.x = -.15 * (1 - k); q.rotation.z = 0; } for(const j of A.pernasA.joelho) j.rotation.x = .25 * (1 - k);
    if(turbo){ A.bD.pv.rotation.set(.15, 0, -.18); A.bE.pv.rotation.set(.15, 0, .18); A.bD.co.rotation.set(0, 0, 0); A.bE.co.rotation.set(0, 0, 0); }
    else if(mov){ A.bD.pv.rotation.set(.35, 0, -.35); A.bE.pv.rotation.set(.35, 0, .35); A.bD.co.rotation.set(-.2, 0, 0); A.bE.co.rotation.set(-.2, 0, 0); }
    else { A.bD.pv.rotation.set(-.15, 0, -.55); A.bE.pv.rotation.set(-.15, 0, .55); A.bD.co.rotation.set(-.3, 0, 0); A.bE.co.rotation.set(-.3, 0, 0); }
    jatosVis(turbo ? 1 : mov ? .35 : .15); auraVis(S.aura); animaAura(); }

  /* ---------- A: enxame de 50 microdrones-mosca explosivos ---------- */
  const corpoMosca = new SphereGeometry(.12 * U, 6, 4), matMosca = new MeshStandardMaterial({ color: 0x1a1d22, metalness: .7, roughness: .4, emissive: 0x2a60ff, emissiveIntensity: .6 }), asaMosca = new PlaneGeometry(.22 * U, .1 * U), matAsa = new MeshBasicMaterial({ color: 0x9ec8ff, transparent: true, opacity: .5, side: DoubleSide, depthWrite: false });
  function enxame(J){ const Jm = mira(J), alvos = alvosEmCone(X.S.alvos, Jm, 70 * U, 45, ["inimigo", "guardiao"]), f = [Math.sin(Jm.yaw), Math.cos(Jm.yaw)];
    for(let i = 0; i < 50; i++){ const g = new Group(), c = new Mesh(corpoMosca, matMosca); g.add(c); for(const s of [-1, 1]){ const a = new Mesh(asaMosca, matAsa); a.position.x = s * .14 * U; g.add(a); }
      g.position.set(J.x + (Math.random() - .5) * 3 * U, J.y + (2 + Math.random() * 3) * U, J.z + (Math.random() - .5) * 3 * U); add(g);
      S.enxame.push({ g, alvo: alvos.length ? alvos[i % alvos.length] : null, t: 0, v: (22 + Math.random() * 10) * U, f, fase: Math.random() * 6, dest: { x: J.x + f[0] * (40 + Math.random() * 20) * U, z: J.z + f[1] * (40 + Math.random() * 20) * U } }); }
    X.msg("sobrenatural", "Enxame! 50 microdrones-mosca saem zunindo do CardPuter" + (alvos.length ? " atrás de " + alvos.length + " alvo(s)." : ".")); M.ctx?.mostraAviso("Enxame de 50 microdrones"); return true; }
  function tickEnxame(dt){ S.enxame = S.enxame.filter(m => { m.t += dt; const p = m.g.position, a = m.alvo && !m.alvo.morto ? alvoY(m.alvo) : { x: m.dest.x, y: X.chao(m.dest.x, m.dest.z) + .5 * U, z: m.dest.z };
      const dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z, d = Math.hypot(dx, dy, dz), st = Math.min(d, m.v * dt); p.x += dx / d * st + Math.sin(m.t * 17 + m.fase) * .15 * U; p.y += dy / d * st + Math.cos(m.t * 13 + m.fase) * .15 * U; p.z += dz / d * st; m.g.lookAt(a.x, a.y, a.z); m.g.children[1].rotation.y = m.g.children[2].rotation.y = Math.sin(m.t * 80) * .8;
      if(d < 1.2 * U || m.t > 6){ explosao(p.x, p.y, p.z, 2.2); G.remove(m.g); return false; } return true; }); }

  /* ---------- S: holograma do avião monomotor com .50 de verdade ---------- */
  function corpoAviao(){ const g = new Group(), m = new MeshBasicMaterial({ color: 0x5ad8ff, transparent: true, opacity: .55, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
    const fus = new Mesh(new CylinderGeometry(.55, .35, 11.4, 12), m); fus.rotation.x = Math.PI / 2; g.add(fus); const nariz = new Mesh(new ConeGeometry(.55, 1.4, 12), m); nariz.rotation.x = Math.PI / 2; nariz.position.z = 6.4; g.add(nariz);
    const asa = new Mesh(new BoxGeometry(11.1, .16, 2.0), m); asa.position.set(0, -.3, .8); g.add(asa); const est = new Mesh(new BoxGeometry(4.4, .12, 1.2), m); est.position.set(0, .1, -5.2); g.add(est); const der = new Mesh(new BoxGeometry(.12, 2.2, 1.6), m); der.position.set(0, 1.2, -5.1); g.add(der);
    const cab = new Mesh(new SphereGeometry(.6, 12, 8), m); cab.scale.set(.8, .7, 2.2); cab.position.set(0, .55, 1.6); g.add(cab); const helice = new Mesh(new BoxGeometry(3.2, .18, .06), m); helice.position.z = 7.1; g.add(helice);
    for(const s of [-1, 1]){ const mg = new Mesh(new CylinderGeometry(.06, .06, 1.6, 6), m); mg.rotation.x = Math.PI / 2; mg.position.set(s * 2.2, -.45, 1.9); g.add(mg); }
    g.scale.setScalar(U); add(g); return { g, helice }; }
  function aviao(J){ if(S.aviao){ M.ctx?.mostraAviso("O avião holográfico já está no ar"); return false; } const c = corpoAviao(); S.aviao = { ...c, t: 0, vida: 22, cd: 0, ang: Math.random() * 6, cx: J.x, cz: J.z };
    X.msg("sobrenatural", "Holograma de um avião monomotor de ataque entra em órbita, com metralhadoras .50 de verdade."); M.ctx?.mostraAviso("Avião holográfico (.50) no ar"); return true; }
  function tickAviao(dt){ const A = S.aviao; if(!A) return; const J = J0(); A.t += dt; if(J){ A.cx += (J.x - A.cx) * Math.min(1, dt * .5); A.cz += (J.z - A.cz) * Math.min(1, dt * .5); }
    A.ang += dt * .55; const R = 55 * U, x = A.cx + Math.cos(A.ang) * R, z = A.cz + Math.sin(A.ang) * R, y = X.chao(x, z) + 38 * U; A.g.position.set(x, y, z); A.g.rotation.set(0, Math.atan2(-Math.sin(A.ang), Math.cos(A.ang)), 0); A.g.rotateZ(-.45); A.helice.rotation.z += dt * 60;
    A.cd -= dt; const a = maisPerto(x, z, 120 * U); if(a && A.cd <= 0){ A.cd = .12; const o = A.g.position; rajada({ x: o.x, y: o.y - 1 * U, z: o.z }, a, 0xffe08a); }
    if(A.t > A.vida){ G.remove(A.g); S.aviao = null; X.msg("info", "O avião holográfico se desfaz no ar."); } }

  /* ---------- D: drones reais com metralhadora ---------- */
  function drone(){ const g = new Group(), m = new MeshStandardMaterial({ color: 0x2a2e33, metalness: .6, roughness: .4 }), h = new MeshBasicMaterial({ color: 0x8ab0c8, transparent: true, opacity: .35, side: DoubleSide, depthWrite: false });
    const c = new Mesh(new BoxGeometry(.9, .3, .9), m); g.add(c); const hel = []; for(const [x, z] of [[-.75, -.75], [.75, -.75], [-.75, .75], [.75, .75]]){ const b = new Mesh(new BoxGeometry(.85, .08, .1), m); b.position.set(x / 2, 0, z / 2); b.rotation.y = Math.atan2(x, z); g.add(b); const d = new Mesh(new CylinderGeometry(.42, .42, .02, 14), h); d.position.set(x, .12, z); g.add(d); hel.push(d); }
    const mg = new Mesh(new CylinderGeometry(.05, .05, .9, 6), m); mg.rotation.x = Math.PI / 2; mg.position.set(0, -.3, .4); g.add(mg); const led = new Mesh(new SphereGeometry(.07, 6, 4), new MeshBasicMaterial({ color: 0xff3030 })); led.position.set(0, .18, .45); g.add(led);
    g.scale.setScalar(1.4 * U / 1.4); add(g); return { g, hel }; }
  function drones(J){ for(let k = 0; k < 4; k++){ const d = drone(); d.g.position.set(J.x, J.y + 4 * U, J.z); S.drones.push({ ...d, k, t: 0, vida: 25, cd: Math.random() * .3 }); }
    X.msg("sobrenatural", "Quatro drones com metralhadora decolam e cercam o Pit."); M.ctx?.mostraAviso("4 drones armados"); return true; }
  function tickDrones(dt){ const J = J0(); S.drones = S.drones.filter(d => { d.t += dt; d.hel.forEach(h => h.rotation.y += dt * 50); const a = J && maisPerto(J.x, J.z, 70 * U);
      const ang = S.t * .8 + d.k * Math.PI / 2, R = a ? 9 * U : 6 * U, cx = a ? a.pos().x : J ? J.x : d.g.position.x, cz = a ? a.pos().z : J ? J.z : d.g.position.z, tx = cx + Math.cos(ang) * R, tz = cz + Math.sin(ang) * R, ty = X.chao(tx, tz) + (a ? 7 : 9) * U + (J && !a ? Math.max(0, J.y - X.chao(J.x, J.z)) : 0);
      const p = d.g.position; p.x += (tx - p.x) * Math.min(1, dt * 2); p.y += (ty - p.y) * Math.min(1, dt * 2); p.z += (tz - p.z) * Math.min(1, dt * 2); if(a){ d.g.lookAt(a.pos().x, p.y, a.pos().z); d.cd -= dt; if(d.cd <= 0){ d.cd = .15; rajada({ x: p.x, y: p.y - .4 * U, z: p.z }, a, 0xfff0a0); } }
      if(d.t > d.vida){ G.remove(d.g); return false; } return true; }); }

  /* ---------- F: cães-robô com metralhadora + SCAN (pulso azul pelo relevo, sinais no mapa) ---------- */
  function cao(){ const g = new Group(), m = new MeshStandardMaterial({ color: 0xc8ccd0, metalness: .6, roughness: .35 }), e = new MeshStandardMaterial({ color: 0x1a1d22, metalness: .6, roughness: .4 }), olho = new MeshBasicMaterial({ color: 0x4fb8ff });
    const corpo = new Mesh(new BoxGeometry(.7, .45, 1.6), m); corpo.position.y = 1.0; g.add(corpo); const cab = new Mesh(new BoxGeometry(.5, .35, .5), e); cab.position.set(0, 1.15, .95); g.add(cab); const v = new Mesh(new BoxGeometry(.4, .08, .05), olho); v.position.set(0, 1.18, 1.21); g.add(v);
    const pernas = []; for(const [x, z] of [[-.3, .6], [.3, .6], [-.3, -.6], [.3, -.6]]){ const p = new Group(); p.position.set(x, .95, z); const a = new Mesh(new BoxGeometry(.14, .55, .14), e); a.position.y = -.27; p.add(a); const b = new Mesh(new BoxGeometry(.12, .5, .12), m); b.position.set(0, -.75, .12); b.rotation.x = -.4; p.add(b); g.add(p); pernas.push(p); }
    const mg = new Mesh(new CylinderGeometry(.06, .06, 1.1, 6), e); mg.rotation.x = Math.PI / 2; mg.position.set(0, 1.42, .3); g.add(mg); g.scale.setScalar(1.2 * U / 1.2); add(g); return { g, pernas }; }
  function caes(J){ for(let k = 0; k < 3; k++){ const c = cao(), a = k / 3 * Math.PI * 2, x = J.x + Math.cos(a) * 4 * U, z = J.z + Math.sin(a) * 4 * U; c.g.position.set(x, X.chao(x, z), z); S.caes.push({ ...c, k, t: 0, vida: 30, cd: 0, scan: 0 }); }
    X.msg("sobrenatural", "Três cães-robô com metralhadora descem ao solo e começam a varrer a área com scan."); M.ctx?.mostraAviso("Cães-robô: scan a cada 3 s"); return true; }
  function scan(x, z){ const n = 360, pos = new Float32Array(n * 3), geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(pos, 3)); const pts = new Points(geo, new PointsMaterial({ color: 0x4fb8ff, size: .55 * U, transparent: true, opacity: .95, blending: AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; add(pts); S.scans.push({ pts, pos, geo, x, z, t: 0, achou: new Set() }); }
  function tickCaes(dt){ const J = J0(); S.caes = S.caes.filter(c => { c.t += dt; c.scan -= dt; const a = J && maisPerto(c.g.position.x, c.g.position.z, 60 * U), p = c.g.position;
      const alvo = a ? a.pos() : J ? { x: J.x + Math.cos(c.k * 2.1 + S.t * .3) * 10 * U, z: J.z + Math.sin(c.k * 2.1 + S.t * .3) * 10 * U } : p, dx = alvo.x - p.x, dz = alvo.z - p.z, d = Math.hypot(dx, dz), pare = a ? 12 * U : 2 * U;
      if(d > pare){ const st = Math.min(d - pare, 9 * U * dt); p.x += dx / d * st; p.z += dz / d * st; c.pernas.forEach((q, i) => q.rotation.x = Math.sin(c.t * 14 + (i % 3 ? Math.PI : 0)) * .5); } p.y = X.chao(p.x, p.z); c.g.rotation.y = Math.atan2(dx, dz);
      if(a){ c.cd -= dt; if(c.cd <= 0 && d < 40 * U){ c.cd = .18; rajada({ x: p.x, y: p.y + 1.7 * U, z: p.z }, a, 0xfff0a0); } }
      if(c.scan <= 0){ c.scan = 3; scan(p.x, p.z); }
      if(c.t > c.vida){ G.remove(c.g); return false; } return true; }); }
  function tickScans(dt){ S.scans = S.scans.filter(s => { s.t += dt; const R = s.t * 40 * U, k = s.t / 1.6; for(let i = 0; i < 360; i++){ const a = i / 360 * Math.PI * 2, x = s.x + Math.cos(a) * R, z = s.z + Math.sin(a) * R; s.pos[i * 3] = x; s.pos[i * 3 + 1] = X.chao(x, z) + .3 * U; s.pos[i * 3 + 2] = z; } s.geo.attributes.position.needsUpdate = true; s.pts.material.opacity = .95 * (1 - k);
      for(const a of hostis()){ if(s.achou.has(a)) continue; const p = a.pos(); if(Math.abs(Math.hypot(p.x - s.x, p.z - s.z) - R) < 3 * U){ s.achou.add(a); M.mapa?.ping?.(p.x, p.z, "#4fb8ff"); X.pulso(p.x, p.z, 0x4fb8ff, 2); } }
      ((M.fauna && M.fauna.animais) || []).forEach(an => { if(!an._pingT || S.t - an._pingT > 3){ if(Math.abs(Math.hypot(an.x - s.x, an.z - s.z) - R) < 3 * U){ an._pingT = S.t; M.mapa?.ping?.(an.x, an.z, "#9fe0ff"); } } });
      if(k >= 1){ G.remove(s.pts); s.geo.dispose(); s.pts.material.dispose(); if(s.achou.size) X.msg("info", "Scan: " + s.achou.size + " sinal(is) de volta no mapa."); return false; } return true; }); }

  /* ---------- G: aura (Espaço 3× mais rápido) ---------- */
  function alternaAura(){ S.aura = !S.aura; M.ctx?.mostraAviso(S.aura ? "Aura azul: velocidade do Espaço 3× maior" : "Aura desligada"); X.msg("sobrenatural", S.aura ? "Uma aura azul envolve o Pit, com choquinhos violeta estalando pela armadura." : "A aura se apaga."); return true; }

  function tecla(e){ if(!voando()) return false; const J = J0(); if(!J) return false;
    /* G no ar (pedido do Lucas): UM toque liga/desliga a aura · DOIS toques rápidos desligam a aura e o Pit POUSA */
    if(e.code === "KeyG"){ e.preventDefault(); const ag = performance.now(); if(ag - (S.ultG || 0) < 420){ S.ultG = 0; S.aura = false; auraVis(false); P.mobilidade.voo(false); M.ctx?.mostraAviso("Aura desligada · pousando"); return true; } S.ultG = ag; alternaAura(); return true; }
    if(e.code === "KeyL"){ e.preventDefault(); P.mobilidade.voo(false); S.aura = false; return true; }
    if(e.code === "KeyS"){ e.preventDefault(); aviao(J); return true; }
    if(e.code === "KeyD"){ e.preventDefault(); drones(J); return true; }
    if(e.code === "KeyF"){ e.preventDefault(); caes(J); return true; }
    return false; }
  /* VELOCÍMETRO DO VOO (pedido do Lucas): pequenino, ao lado do minimapa, números neon violeta; só aparece com o Pit voando */
  let vel = null, ultP = null, kmh = 0;
  function velocimetro(dt){ const on = voando() && !!M.ui && (!M.andando || M.andando()); if(!vel && on){ if(!document.getElementById("cf-neon-css")){ const st = document.createElement("style"); st.id = "cf-neon-css"; st.textContent = "@keyframes cfNeon{0%,100%{text-shadow:0 0 4px #c77dff,0 0 10px #9d4edd,0 0 18px #7b2cbf}50%{text-shadow:0 0 6px #e0aaff,0 0 14px #c77dff,0 0 24px #9d4edd}}"; document.head.appendChild(st); }
      vel = document.createElement("div"); vel.dataset.hud = "velocimetro"; vel.setAttribute("aria-label", "Velocidade do voo");
      vel.style.cssText = "position:absolute;top:60px;z-index:29;pointer-events:none;min-width:58px;padding:4px 7px 3px;border-radius:9px;border:1px solid rgba(199,125,255,.55);background:rgba(10,4,20,.72);box-shadow:0 0 8px rgba(157,78,221,.45);text-align:center;font-family:ui-monospace,Consolas,monospace;color:#e9c8ff;";
      vel.innerHTML = '<div data-n style="font:800 19px/1 ui-monospace,Consolas,monospace;color:#f0d9ff;animation:cfNeon 1.6s ease-in-out infinite;letter-spacing:.04em">0</div><div style="font:700 8px/1.3 system-ui,sans-serif;color:#c77dff;letter-spacing:.12em">KM/H</div><div data-b style="height:3px;margin-top:2px;border-radius:2px;background:rgba(157,78,221,.25);overflow:hidden"><div data-f style="height:100%;width:0;background:linear-gradient(90deg,#7b2cbf,#e0aaff);box-shadow:0 0 6px #c77dff"></div></div>';
      M.ui.appendChild(vel); }
    if(!vel) return; vel.style.display = on ? "block" : "none"; if(!on){ ultP = null; return; }
    const col = M.ui.querySelector('[data-hud="mapa"]'); vel.style.right = ((col ? col.offsetWidth : 120) + 16) + "px";
    const J = J0(); if(J){ if(ultP && dt > 0){ const ms = Math.hypot(J.x - ultP[0], J.z - ultP[1], (J.y - ultP[2]) * .5) / U / dt; kmh += (ms * 3.6 - kmh) * Math.min(1, dt * 4); } ultP = [J.x, J.z, J.y]; }
    vel.querySelector("[data-n]").textContent = Math.round(kmh); vel.querySelector("[data-f]").style.width = Math.min(100, kmh / 20) + "%"; }
  function tick(dt){ S.t += dt; pose(dt); velocimetro(dt); tickEnxame(dt); tickAviao(dt); tickDrones(dt); tickCaes(dt); tickScans(dt); if(!voando() && S.aura) S.aura = false; }
  function dispose(){ G.removeFromParent(); vel?.remove(); vel = null; }
  return { S, tick, tecla, enxame, aviao, drones, caes, alternaAura, aura: () => S.aura && voando(), voando, dispose };
}

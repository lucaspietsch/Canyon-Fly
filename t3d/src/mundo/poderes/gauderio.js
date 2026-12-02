import {saidaAudio} from '../../audio/engine.js';
import { hostil, alvosEmCone, descarta } from "./combate.js";
import { Group, Mesh, TorusGeometry, CylinderGeometry, MeshBasicMaterial, AdditiveBlending } from "three";
import { quadrupede } from "../lugares/hipica.js";
import { U } from "../config.js";
import { PODERES } from "../../../../data/poderes.js";

/* ============================================================================================================
   PODERES DO GAUDÉRIO (pedido do Lucas). Forma humana:
     A  REVÓLVER .38 banhado a ouro e prata — 7 tiros, ~5 s para recarregar o tambor, balas infinitas.
     S  ADAGA gaúcha — esgrima: golpes em leque à frente; o pala vira escudo no braço esquerdo (dano recebido pela metade enquanto dura).
     D  ASSOVIO — o cavalo branco vem galopando; monta sozinho (mais rápido). D de novo apeia.
     F  vira LOBISOMEM.
     G  carrega 5 BALAS DE PRATA (as próximas 5 do tambor): matam lobisomens e vampiros.
   Forma LOBISOMEM: dano em dobro, custo dos golpes pela metade e o DOBRO de vida (barra vai a 1000).
     A  GARRA DUPLA — arranha com as duas mãos, uma de cada vez.     S  GARRA COMPRIDA (mão esquerda): estica o braço e alcança mais longe.
     D  GARRA COMPRIDA (mão direita).                                F  UIVO — ondas VERMELHAS (como as do grito do Kauling) que empurram e ferem.
     J  volta à forma humana.
   ============================================================================================================ */
export function criarGauderio(M, X){
  const d = () => PODERES.gauderio;
  const S = { forma: "humano", balas: 7, recarga: 0, prata: 0, cdAdaga: 0, escudo: 0, cdUivo: 0, cdGarra: 0, cavalo: null, montado: false, chegando: false, aneis: [], voando: [], pendentes: [], g: new Group(), ultX: 0, ultZ: 0, vel: 0 };
  M.cen.grupo.add(S.g);
  const ativo = () => M.personagens && M.personagens.ativo === "gauderio";
  const rig = () => M.personagens?.rig?.("gauderio");
  const vis = () => rig()?.visual;
  const avatar = () => { const am = M.H && M.H.andarMod; const A = am && am.avatar ? am.avatar() : (M.ctx && M.ctx.avatar ? M.ctx.avatar() : null); return A && A.av ? A.av : null; };
  const mira = J => ({ ...J, yaw: Number.isFinite(J.camYaw) ? J.camYaw + Math.PI : J.yaw });
  const aviso = t => M.ctx?.mostraAviso(t);
  const PS = () => M.poderes?.S || X.S;

  /* ---------- sons (WebAudio, curtos) ---------- */
  let audio = null;
  function ac(){ try{ const A = window.AudioContext || window.webkitAudioContext; if(!A) return null; audio ||= new A(); audio.resume().catch(() => {}); return audio; }catch(_){ return null; } }
  function ruido(dur, freq, vol, tipo = "lowpass"){ const a = ac(); if(!a) return; const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0); for(let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = tipo; f.frequency.value = freq; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(saidaAudio(a,'poderes')); s.start(); }
  function tom(f0, f1, dur, vol, tipo = "sine", atraso = 0){ const a = ac(); if(!a) return; const t = a.currentTime + atraso, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(saidaAudio(a,'poderes')); o.start(t); o.stop(t + dur + .05); }
  const somTiro = () => { ruido(.28, 2200, .5); tom(160, 50, .2, .25, "square"); };
  const somRecarga = () => { [0, .35, .7, 1.05, 1.4, 1.75, 2.1].forEach(t => tom(1800, 1200, .04, .05, "square", t)); tom(900, 500, .08, .08, "square", 4.7); };
  const somAssovio = () => { tom(1400, 2300, .35, .12); tom(2300, 1500, .45, .12, "sine", .4); };
  const somUivo = () => { tom(220, 520, .7, .14, "sawtooth"); tom(520, 380, 1.1, .12, "sawtooth", .7); tom(330, 760, .7, .05, "triangle"); };
  const somGarra = () => ruido(.12, 3200, .18, "highpass");

  /* ---------- helpers de combate ---------- */
  const inimigos = () => X.S.alvos.filter(a => !a.morto && (a.tipo === "inimigo" || a.tipo === "guardiao"));
  const prataMata = a => /^(lobisomem|vampiro)/i.test(String(a.id || "")) || /lobisomem|vampiro/i.test(String(a.nome || ""));
  function acerta(a, dano){ if(a.dano) a.dano(dano); else if(a.aoFlecha) a.aoFlecha({ danoInimigo: dano }); }
  function corpoACorpo(J, alcanceM, cone, dano, cor){ const lista = alvosEmCone(X.S.alvos, mira(J), alcanceM * U, cone, ["inimigo", "guardiao"]); lista.forEach(a => { acerta(a, dano); const p = a.pos(); X.luzFx(p.x, (p.y ?? X.chao(p.x, p.z)) + 1.5 * U, p.z, cor, 3, 10 * U, .25); }); return lista.length; }
  function rastro(x0, y0, z0, x1, y1, z1, cor){ const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1, m = new Mesh(new CylinderGeometry(.03 * U, .03 * U, L, 5, 1, true), new MeshBasicMaterial({ color: cor, transparent: true, opacity: .9, blending: AdditiveBlending, depthWrite: false }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.lookAt(x1, y1, z1); m.rotateX(Math.PI / 2); S.g.add(m); X.S.fx.push({ t: 0, vida: .18, g: m, apaga: true }); }

  /* ---------- A (humano): revólver ---------- */
  function tiro(J){
    if(!ativo()) return false;
    if(S.forma === "lobo") return garraDupla(J);
    if(S.recarga > 0){ aviso("Recarregando o tambor… " + S.recarga.toFixed(1) + " s"); return false; }
    const dd = d(), Jm = mira(J), prata = S.prata > 0, a = alvosEmCone(X.S.alvos, Jm, dd.alcanceM * U, dd.cone, ["inimigo", "guardiao"])[0] || null;
    const f = [Math.sin(Jm.yaw), Math.cos(Jm.yaw)], ox = J.x + f[0] * 1.2 * U, oy = J.y + 1.45 * U, oz = J.z + f[1] * 1.2 * U;
    let tx = ox + f[0] * dd.alcanceM * U, ty = oy, tz = oz + f[1] * dd.alcanceM * U;
    if(a){ const p = a.pos(); tx = p.x; tz = p.z; ty = (p.y ?? X.chao(p.x, p.z)) + (a.alturaM || 1.4) * U;
      if(prata && a.dados){ a.dano(dd.danoInimigo, "prata"); }
      else if(prata && prataMata(a)){ if(a.dano){ a.hp = 1; a._ultAcerto = -1; a.dano(9999); } else { a.aoFlecha?.({ danoInimigo: 99 }); a.aoOlhos?.({ duracaoS: 8 }); }
        X.msg("sobrenatural", "A bala de prata acerta em cheio: " + (a.nome || "a criatura") + " não resiste à prata!"); aviso("Bala de prata! " + (a.nome || "")); }
      else acerta(a, dd.danoInimigo); }
    rastro(ox, oy, oz, tx, ty, tz, prata ? 0xe8f0ff : 0xffd36a); X.luzFx(ox, oy, oz, prata ? 0xdfe8ff : 0xffc060, 5, 14 * U, .12); somTiro(); vis()?.golpe("tiro", .45);
    if(prata){ S.prata--; if(!S.prata) aviso("Acabaram as balas de prata"); }
    S.balas--; if(S.balas <= 0){ S.recarga = dd.recargaSeg; somRecarga(); aviso("Tambor vazio — recarregando (" + dd.recargaSeg + " s)"); }
    return true;
  }
  /* ---------- S (humano): adaga + pala de escudo ---------- */
  function adaga(J){ if(S.cdAdaga > 0){ aviso("Adaga… " + S.cdAdaga.toFixed(1) + " s"); return false; } const dd = d(); S.cdAdaga = dd.adagaRecarga; S.escudo = dd.escudoSeg;
    const av = avatar(); if(av) av.userData._durAdaga = dd.escudoSeg; vis()?.golpe("adaga", dd.escudoSeg);
    const n = corpoACorpo(J, dd.adagaM, dd.adagaCone, dd.danoInimigo, 0xe8f0ff); S.pendentes.push({ t: .35, fn: () => corpoACorpo(J2(), dd.adagaM, dd.adagaCone, dd.danoInimigo, 0xe8f0ff) }, { t: .7, fn: () => corpoACorpo(J2(), dd.adagaM, dd.adagaCone, dd.danoInimigo, 0xe8f0ff) });
    somGarra(); X.msg("info", "Gaudério saca a adaga e enrola o pala no braço: esgrima gaúcha (" + n + " alvo(s) no primeiro corte; dano recebido pela metade por " + dd.escudoSeg + " s).");
    aviso("Esgrima gaúcha — pala de escudo"); return true; }
  const J2 = () => M.jogador() || { x: 0, z: 0, y: 0, yaw: 0 };
  /* ---------- D (humano): assovio + cavalo branco ---------- */
  function cavalo(){
    if(S.montado){ apeia(); return true; }
    if(S.chegando) return true;
    const J = M.jogador(); if(!J) return false;
    if(!S.cavalo){ const q = quadrupede({ pelo: 0xf2efe6, crina: 0xe6e1d6 }); S.g.add(q.g); S.cavalo = q; }
    const ang = (J.camYaw ?? J.yaw) + Math.PI + 1.2, r = d().cavaloDistM * U; S.cavalo.g.position.set(J.x + Math.sin(ang) * r, X.chao(J.x + Math.sin(ang) * r, J.z + Math.cos(ang) * r), J.z + Math.cos(ang) * r); S.cavalo.g.visible = true;
    S.chegando = true; somAssovio(); X.msg("info", "Fiiiu-fiu! O Gaudério assovia e o cavalo branco vem a galope."); aviso("Assovio — o cavalo branco vem vindo"); return true; }
  function monta(){ S.chegando = false; S.montado = true; vis()?.montado(true); aviso("Montado no cavalo branco (D apeia)"); X.msg("info", "O Gaudério monta no cavalo branco."); }
  function apeia(silencio){ if(!S.montado && !S.chegando) return; S.montado = false; S.chegando = false; vis()?.montado(false); if(S.cavalo){ S.cavalo.g.visible = false; } if(!silencio) aviso("Apeou do cavalo"); }
  /* ---------- F (humano): vira lobisomem · J: volta ---------- */
  function vira(on){ if(on === (S.forma === "lobo")) return; const J = M.jogador(); if(on) apeia(true);
    S.forma = on ? "lobo" : "humano"; vis()?.lobisomem(on); const P = PS(); P.multDano = on ? 2 : 1; P.multCusto = on ? .5 : 1; P.multVida = on ? 2 : 1;
    if(M.status){ M.status.S.vida = on ? Math.min(M.status.vidaMax(), M.status.S.vida * 2) : Math.min(M.status.vidaMax(), M.status.S.vida); }
    if(J){ X.luzFx(J.x, J.y + 2 * U, J.z, 0xff1a10, 18, 30 * U, .9); X.pulso(J.x, J.z, 0xff2a1a, 6); }
    if(on){ somUivo(); X.msg("sobrenatural", "A lua chama: o Gaudério se transforma em LOBISOMEM — olhos vermelhos, garras e fogo nos pés. Dano em dobro, metade do custo, o dobro de vida."); aviso("LOBISOMEM! (J volta a ser gaúcho)"); }
    else { X.msg("info", "O lobisomem se encolhe e o Gaudério volta à forma de gente."); aviso("Forma humana"); } }
  /* ---------- lobisomem: garras e uivo ---------- */
  function garraDupla(J){ if(S.cdGarra > 0) return false; const dd = d(); S.cdGarra = .55; vis()?.golpe("dupla", .5); somGarra();
    const n = corpoACorpo(J, dd.garraM, 70, dd.danoInimigo, 0xff2a1a); S.pendentes.push({ t: .25, fn: () => { somGarra(); corpoACorpo(J2(), dd.garraM, 70, dd.danoInimigo, 0xff2a1a); } });
    X.msg("sobrenatural", "Garra dupla: " + n + " alvo(s)."); return true; }
  function garraLonga(J, lado){ if(S.cdGarra > 0) return false; const dd = d(); S.cdGarra = .6; vis()?.golpe(lado === "E" ? "garraE" : "garraD", .45); somGarra();
    const n = corpoACorpo(J, dd.garraLongaM, 32, dd.danoInimigo, 0xff2a1a); X.msg("sobrenatural", "Garra comprida (mão " + (lado === "E" ? "esquerda" : "direita") + "): " + n + " alvo(s)."); return true; }
  function uivo(J){ if(S.cdUivo > 0){ aviso("Uivo… " + S.cdUivo.toFixed(0) + " s"); return false; } const dd = d(); S.cdUivo = dd.uivoRecarga; M.lendas?.assusta(); vis()?.golpe("uivo", .9); somUivo();
    const Jm = mira(J), f = [Math.sin(Jm.yaw), Math.cos(Jm.yaw)], bx = J.x + f[0] * 1.2 * U, by = J.y + 5.6 * U, bz = J.z + f[1] * 1.2 * U;
    for(let k = 0; k < 6; k++){ const m = new Mesh(new TorusGeometry(.3 * U, .05 * U, 8, 36), new MeshBasicMaterial({ color: k % 2 ? 0xff4030 : 0xd00a0a, transparent: true, opacity: .8, blending: AdditiveBlending, depthWrite: false })); m.position.set(bx, by, bz); m.lookAt(bx + f[0], by, bz + f[1]); m.visible = false; S.g.add(m); S.aneis.push({ m, t: -k * .12, vida: 1, f, raioMax: dd.uivoM * U, o: [bx, by, bz] }); }
    const cos = Math.cos(dd.uivoCone * Math.PI / 360); let n = 0;
    for(const a of inimigos()){ if(!hostil(a)) continue; const p = a.pos(), dx = p.x - J.x, dz = p.z - J.z, dist = Math.hypot(dx, dz); if(dist > dd.uivoM * U || (dist > .01 && (dx * f[0] + dz * f[1]) / dist < cos)) continue; n++; acerta(a, dd.danoInimigo);
      if(a.g && a.tipo === "inimigo"){ const v = (1 - dist / (dd.uivoM * U) * .5) * dd.uivoEmpurraM * U; S.voando.push({ a, vx: (dist > .01 ? dx / dist : f[0]) * v, vz: (dist > .01 ? dz / dist : f[1]) * v, vy: 7 * U, t: 0 }); } }
    ((M.fauna && M.fauna.animais) || []).forEach(a => { if(Math.hypot(a.x - J.x, a.z - J.z) < dd.uivoM * U) a.atordoado = Math.max(a.atordoado || 0, 3); });
    if(M.vento && M.vento.forca) M.vento.forca("rajada"); X.luzFx(J.x, J.y + 5 * U, J.z, 0xff1a10, 10, 30 * U, .6);
    X.msg("sobrenatural", "AUUUUU! O uivo do lobisomem solta ondas vermelhas: " + n + " alvo(s) arremessado(s)."); aviso(n ? "Uivo! " + n + " arremessado(s)" : "Uivo!"); return true; }
  function balasPrata(){ if(S.forma === "lobo") return false; S.prata = d().balasPrata; X.msg("info", "O Gaudério põe " + S.prata + " balas de prata no tambor: boas contra lobisomens e vampiros."); aviso("5 balas de prata carregadas"); tom(2600, 2400, .12, .06, "triangle"); return true; }

  /* ---------- teclas ---------- */
  const tc = () => d().teclas;
  function custa(code){ const k = tc(); if(S.forma === "lobo") return [k.adaga, k.cavalo, k.lobo].includes(code); return code === k.adaga; }
  function tecla(e){ if(!podeControlar() || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return false; const J = M.jogador(), k = tc(); if(!J) return false;
    if(S.forma === "lobo"){
      if(e.code === k.adaga){ e.preventDefault(); garraLonga(J, "E"); return true; }
      if(e.code === k.cavalo){ e.preventDefault(); garraLonga(J, "D"); return true; }
      if(e.code === k.lobo){ e.preventDefault(); uivo(J); return true; }
      if(e.code === k.volta){ e.preventDefault(); vira(false); return true; }
      return false; }
    if(e.code === k.adaga){ e.preventDefault(); adaga(J); return true; }
    if(e.code === k.cavalo){ e.preventDefault(); cavalo(); return true; }
    if(e.code === k.lobo || e.code === k.volta){ e.preventDefault(); vira(true); return true; }
    if(e.code === k.prata){ e.preventDefault(); balasPrata(); return true; }
    return false; }
  function podeControlar(){ return ativo() && (!M.andando || M.andando()) && !M.personagens?.S?.tela && !M.gente?.dialogoAberto?.() && !M.H?.andarMod?.emCinema?.() && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ""); }

  /* ---------- tick ---------- */
  function tick(dt){
    S.recarga = Math.max(0, S.recarga - dt); if(S.recarga === 0 && S.balas <= 0){ S.balas = 7; aviso("Tambor cheio: 7 tiros"); }
    S.cdAdaga = Math.max(0, S.cdAdaga - dt); S.escudo = Math.max(0, S.escudo - dt); S.cdUivo = Math.max(0, S.cdUivo - dt); S.cdGarra = Math.max(0, S.cdGarra - dt);
    S.pendentes = S.pendentes.filter(p => { p.t -= dt; if(p.t <= 0){ if(ativo()) p.fn(); return false; } return true; });
    /* escudo do pala: dano recebido pela metade enquanto a esgrima dura */
    if(M.status && !M.status._gauderio){ const orig = M.status.dano; M.status.dano = (n,meta) => orig(ativo() && S.escudo > 0 ? n * .5 : n,meta); M.status._gauderio = true; }
    if(!ativo()){ if(S.forma === "lobo") vira(false); if(S.montado || S.chegando) apeia(true); }
    const J = M.jogador();
    if(J){ S.vel = Math.hypot(J.x - S.ultX, J.z - S.ultZ) / Math.max(dt, 1e-3); S.ultX = J.x; S.ultZ = J.z; }
    if(S.cavalo && J && S.chegando){ const p = S.cavalo.g.position, dx = J.x - p.x, dz = J.z - p.z, dist = Math.hypot(dx, dz), v = 22 * U;
      if(dist < 2.5 * U) monta(); else { const st = Math.min(dist, v * dt); p.x += dx / dist * st; p.z += dz / dist * st; p.y = X.chao(p.x, p.z); S.cavalo.g.rotation.y = Math.atan2(dx, dz); S.cavalo.anima(dt, v); } }
    if(S.cavalo && J && S.montado){ const p = S.cavalo.g.position; p.set(J.x, X.chao(J.x, J.z), J.z); S.cavalo.g.rotation.y = J.yaw; S.cavalo.anima(dt, Math.min(S.vel, 20 * U)); }
    S.voando = S.voando.filter(v => { if(!v.a.g || v.a.morto) return false; v.t += dt; const p = v.a.g.position; v.vy -= 20 * U * dt; p.x += v.vx * dt; p.z += v.vz * dt; p.y += v.vy * dt; const y = X.chao(p.x, p.z); if(p.y <= y || v.t > 4){ p.y = y; return false; } return true; });
    S.aneis = S.aneis.filter(a => { a.t += dt; if(a.t < 0) return true; a.m.visible = true; const k = a.t / a.vida, r = .3 * U + k * a.raioMax * .5; a.m.scale.setScalar(r / (.3 * U)); a.m.position.set(a.o[0] + a.f[0] * k * a.raioMax * .9, a.o[1] - k * 2 * U, a.o[2] + a.f[1] * k * a.raioMax * .9); a.m.material.opacity = .8 * (1 - k); if(k >= 1){ S.g.remove(a.m); a.m.geometry.dispose(); a.m.material.dispose(); return false; } return true; });
  }
  const velMult = () => (ativo() && S.montado ? d().cavaloVel : 1) * (ativo() && S.forma === "lobo" ? d().loboVel : 1);
  const altura = () => (ativo() && S.montado ? d().selaM * U : 0);
  const info = () => (ativo() ? (S.forma === "lobo" ? "Lobisomem: A garra dupla · S garra esquerda · D garra direita · F uivo" + (S.cdUivo > 0 ? " (" + S.cdUivo.toFixed(0) + ")" : "") + " · J volta"
    : "Gaudério: A revólver " + (S.recarga > 0 ? "(recarregando " + S.recarga.toFixed(1) + " s)" : S.balas + "/7" + (S.prata ? " · " + S.prata + " de prata" : "")) + " · S adaga · D cavalo" + (S.montado ? " (montado)" : "") + " · F lobisomem · G balas de prata") : "");
  function dispose(){ vira(false); apeia(true); audio?.close().catch(() => {}); audio = null; S.g.children.slice().forEach(descarta); S.aneis = []; S.cavalo = null; }
  return { S, tiro, adaga, cavalo, vira, uivo, garraDupla, garraLonga, balasPrata, tecla, custa, tick, velMult, altura, info, dispose, montado: () => S.montado, forma: () => S.forma, aoTransformar(){} };
}

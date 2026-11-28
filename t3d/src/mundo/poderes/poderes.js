import { alvosEmCone, encadeia, emCone, impactoSegmento, descarta } from "./combate.js";
import { criarKrig } from "./krig.js";
import { criarJackao } from "./jackao.js";
import { criarMohr } from "./mohr.js";
import { criarMary } from "./mary.js";
import { criarDiully } from "./diully.js";
import { criarKauling } from "./kauling.js";
import { criarCarlao } from "./carlao.js";
import { criarPit } from "./pit.js";
import { criarGauderio } from "./gauderio.js";
import { Group, Mesh, SphereGeometry, CylinderGeometry, BoxGeometry, CircleGeometry, TubeGeometry, CatmullRomCurve3, Vector3, MeshStandardMaterial, MeshBasicMaterial, PointLight, AdditiveBlending, DoubleSide, TorusGeometry } from "three";
import { U } from "../config.js";
import { PODERES, PODERES_CFG, STATUS, LEGENDAS } from "../../../../data/poderes.js";

/* ============================================================================================================
   PODERES DOS PERSONAGENS — Tupã (raio do céu) · Sepé Tiarajú (arco e flechas infinitas) · Pit (lábia) · Atiara (encantamento dos olhos).
   • Tecla V ou o botão na tela. Dados em data/poderes.js (recarga, alcance, mira).
   • Alvos: qualquer coisa registrada em M.poderes.registra({ tipo: "inimigo" | "pessoa" | "guardiao", pos(), raioM, aoRaio?, aoFlecha?, aoLabia?, aoOlhos? }). As lendas (Gritador, Boitatá, Anhangá) se registram aqui.
   • Bichos NUNCA levam dano: o raio e as flechas só ferem "inimigo" (espantalhos de treino, Gritador, amaldiçoados).
   Depuração (F3 aberto): Shift+V cria 3 espantalhos amaldiçoados e 1 visitante teimoso à frente.
   ============================================================================================================ */

export function criarPoderes(M){
  const S = { alvos: [], fx: [], flechas: [], cd: 0, recargas: {}, hud: null, chip: null, barra: null, flash: null, ultId: null }, G = new Group(); M.cen.grupo.add(G);
  const chao = (x, z) => M.cen.chao(x, z, 1e9), rnd = Math.random;
  const def = () => PODERES[M.personagens && M.personagens.ativo] || null;
  const msg = (tipo, t) => { if(M.terminal) M.terminal.msg(tipo, t); };
  /* dano padronizado (pedido do Lucas): todo acerto num inimigo vale 25 (simples), 35 (forte) ou 50 (especial), no máximo 1 acerto a cada 0,2 s por alvo.
     Chefões: 600 de vida e 600 de mana. Só no jogo de verdade (M.status existe); os testes de poderes usam o dano original. */
  const registra = (a) => { S.alvos.push(a);
    if(M.status && (a.tipo === "inimigo" || a.tipo === "guardiao") && typeof a.dano === "function" && !a._padrao){
      a._padrao = true; a.chefe = a.chefe ?? STATUS.chefes.some(k => String(a.id || "").startsWith(k));
      a.vidaMax = a.chefe ? STATUS.vida.max + STATUS.chefe.vidaExtra : STATUS.vidaInimigo; a.hp = a.vidaMax; if(a.chefe){ a.manaMax = STATUS.mana.max * STATUS.chefe.manaFator; a.mana = a.manaMax; }
      const orig = a.dano.bind(a); a._ultAcerto = -1;   /* S.multDano: forma de lobisomem do Gaudério (dano em dobro) */
      a.dano = (q) => { const t = performance.now() / 1000; if(t - a._ultAcerto < .2) return; a._ultAcerto = t; const pts = S.especialAte > t ? STATUS.danoEspecial : S.forteAte > t ? STATUS.danoForte : STATUS.danoSimples; void q; orig(pts * (S.multDano || 1)); };
    }
    return a; };
  const remove = (a) => { const i = S.alvos.indexOf(a); if(i >= 0) S.alvos.splice(i, 1); };

  /* ---------- mira ---------- */
  function naMira(J, d, tipos){
    return alvosEmCone(S.alvos, J, d.alcanceM * U, d.cone, tipos)[0] || null;
  }

  /* ---------- efeitos ---------- */
  const luzFx = (x, y, z, cor, inten, dist, vida) => { const l = new PointLight(cor, inten, dist); l.position.set(x, y, z); G.add(l); S.fx.push({ t: 0, vida, l, i0: inten }); };
  function relampago(x, z){
    const y0 = chao(x, z), alto = PODERES.tupa.alturaCeuM * U, pts = []; const N = 14; let px = x + (rnd() - .5) * 25 * U, pz = z + (rnd() - .5) * 25 * U;
    for(let i = 0; i <= N; i++){ const k = i / N, q = 1 - k; const jx = i === N ? 0 : (rnd() - .5) * 7 * U * q, jz = i === N ? 0 : (rnd() - .5) * 7 * U * q; pts.push(new Vector3(x + (px - x) * q + jx, y0 + alto * q, z + (pz - z) * q + jz)); }
    const grupo = new Group(), curva = new CatmullRomCurve3(pts);
    grupo.add(new Mesh(new TubeGeometry(curva, 40, .35 * U, 5, false), new MeshBasicMaterial({ color: 0xffffff })));
    grupo.add(new Mesh(new TubeGeometry(curva, 40, 1.3 * U, 6, false), new MeshBasicMaterial({ color: 0x9ec8ff, transparent: true, opacity: .28, blending: AdditiveBlending, depthWrite: false })));
    for(let b = 0; b < 3; b++){ const i = 3 + Math.floor(rnd() * 8), p = pts[i], q = [p, new Vector3(p.x + (rnd() - .5) * 14 * U, p.y - 8 * U, p.z + (rnd() - .5) * 14 * U), new Vector3(p.x + (rnd() - .5) * 22 * U, p.y - 20 * U, p.z + (rnd() - .5) * 22 * U)]; grupo.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(q), 8, .15 * U, 4, false), new MeshBasicMaterial({ color: 0xdfeaff }))); }
    G.add(grupo); S.fx.push({ t: 0, vida: .45, g: grupo, pisca: true });
    luzFx(x, y0 + 4 * U, z, 0xbcd6ff, 9, 70 * U, .5);
    const marca = new Mesh(new CircleGeometry(2.6 * U, 20), new MeshBasicMaterial({ color: 0x0c0c10, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); marca.rotation.x = -Math.PI / 2; marca.position.set(x, y0 + .08, z); G.add(marca); S.fx.push({ t: 0, vida: 25, g: marca, apaga: true });
    const cp = M.cam.position; if(Math.hypot(cp.x - x, cp.z - z) < 140 * U) clarao(.55);
  }
  function pulso(x,z,cor,raioM=5){const g=new Mesh(new TorusGeometry(1,.035*U,5,40),new MeshBasicMaterial({color:cor,transparent:true,opacity:.8,depthWrite:false,blending:AdditiveBlending}));g.rotation.x=Math.PI/2;g.position.set(x,chao(x,z)+.12,z);G.add(g);S.fx.push({t:0,vida:.65,g,pulso:raioM*U});}
  function clarao(op){ if(M.lendas?.reduzido) op *= .2; if(M.lendas) M.lendas.revela(2); const u = M.ui; if(!u) return; if(!S.flash){ S.flash = document.createElement("div"); S.flash.style.cssText = "position:absolute;inset:0;z-index:55;background:#eaf2ff;opacity:0;pointer-events:none;transition:opacity .35s;"; } if(!S.flash.parentNode) u.appendChild(S.flash); S.flash.style.transition = "none"; S.flash.style.opacity = String(op); requestAnimationFrame(() => { S.flash.style.transition = "opacity .45s"; S.flash.style.opacity = "0"; }); }
  function brilho(x, y, z, cor, n = 14, r = 2){ for(let i = 0; i < n; i++){ const m = new Mesh(new SphereGeometry(.12 * U, 6, 4), new MeshBasicMaterial({ color: cor, transparent: true, blending: AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); const a = rnd() * 6.283, v = (1 + rnd() * 2.5) * r * U; G.add(m); S.fx.push({ t: 0, vida: .7 + rnd() * .5, g: m, v: [Math.cos(a) * v, (1 + rnd() * 3) * U, Math.sin(a) * v], sobe: true }); } }

  /* ---------- poderes ---------- */
  function raio(J, d){
    const a = naMira(J, d, ["inimigo"]); let x, z;
    if(a){ const p = a.pos(); x = p.x; z = p.z; } else { const dist = 26 * U; x = J.x + Math.sin(J.yaw) * dist; z = J.z + Math.cos(J.yaw) * dist; }
    const cadeia = encadeia(S.alvos, a, d.saltoM * U, d.encadeados), atingidos = new Set();
    const pontos = cadeia.length ? cadeia : [{ pos: () => ({x,z}) }];
    pontos.forEach((alvo,i) => { const p = alvo.pos(); relampago(p.x,p.z);
      const dano = {...d, danoInimigo: d.danoInimigo * d.quedaDano ** i};
      for(const o of S.alvos.slice()){if(o.morto || atingidos.has(o) || !["inimigo","guardiao"].includes(o.tipo))continue;
        const q=o.pos();if(Math.hypot(q.x-p.x,q.z-p.z)<=(d.raioM+(o.raioM||1))*U){atingidos.add(o);o.aoRaio?.(dano);}}
    });
    msg("sobrenatural", "Tempestade de Tupã: " + pontos.length + " raio(s), " + atingidos.size + " alvo(s) atingido(s).");
    if(M.missoes && M.missoes.emite) M.missoes.emite("poder:raio", { acertou: !!a });
  }
  function flecha(J,d){
    const alvos = alvosEmCone(S.alvos,J,d.alcanceM*U,d.cone,["inimigo","guardiao"]);
    for(let k=0;k<d.flechas;k++) disparaFlecha(J,d,alvos[k] || null,J.yaw+(k-(d.flechas-1)/2)*d.dispersao*Math.PI/180);
    msg("sobrenatural", "Sepé dispara uma rajada de " + d.flechas + " flechas.");
  }
  function disparaFlecha(J, d, a, yaw, explosiva = false){
    const o = new Vector3(J.x + Math.sin(J.yaw) * 1.2 * U, J.y + 1.4 * U, J.z + Math.cos(J.yaw) * 1.2 * U); let dir;
    if(a){ const p = a.pos(), alvoY = (p.y !== undefined ? p.y : chao(p.x, p.z)) + (a.alturaM || 1.4) * U; const tempo = Math.hypot(p.x-o.x,p.z-o.z)/(d.velocidadeMS*U); dir = new Vector3(p.x-o.x,alvoY-o.y+.5*d.gravidade*U*tempo*tempo,p.z-o.z).normalize(); }
    else dir = new Vector3(Math.sin(yaw), .06, Math.cos(yaw)).normalize();
    const g = new Group(), haste = new Mesh(new CylinderGeometry(.04 * U, .04 * U, 2.2 * U, 6), new MeshStandardMaterial({ color: 0x6b4a2a, roughness: .9 })); haste.rotation.x = Math.PI / 2; g.add(haste);
    const ponta = new Mesh(new CylinderGeometry(0, .12 * U, .4 * U, 6), new MeshStandardMaterial({ color: 0x9aa0a6, metalness: .6, roughness: .4 })); ponta.rotation.x = Math.PI / 2; ponta.position.z = 1.3 * U; g.add(ponta);
    for(const k of [-1, 1]){ const p = new Mesh(new BoxGeometry(.015 * U, .22 * U, .5 * U), new MeshStandardMaterial({ color: 0xb3472e, side: DoubleSide })); p.position.set(0, k * .06 * U, -.9 * U); g.add(p); const p2 = p.clone(); p2.rotation.z = Math.PI / 2; g.add(p2); }
    if(explosiva){ const brasa = new Mesh(new SphereGeometry(.18 * U, 8, 6), new MeshBasicMaterial({ color: explosiva === "raio" ? 0xbfe0ff : 0xff7a1a })); brasa.position.z = 1.45 * U; g.add(brasa); if(explosiva === "raio"){ const a = new Mesh(new CylinderGeometry(.14 * U, .14 * U, 2.6 * U, 6), new MeshBasicMaterial({ color: 0x9ec8ff, transparent: true, opacity: .4, blending: AdditiveBlending, depthWrite: false })); a.rotation.x = Math.PI / 2; g.add(a); } }
    g.position.copy(o); G.add(g); S.flechas.push({ g, v: dir.multiplyScalar(d.velocidadeMS * U), t: 0, d, explosiva });
  }
  function olhos(J, d){
    const alvos = alvosEmCone(S.alvos,J,d.alcanceM*U,d.cone).slice(0,d.maxAlvos), a = alvos[0];
    const fau = ((M.fauna && M.fauna.animais)||[]).filter(q=>!q.fim && emCone(J,q,d.alcanceM*U,d.cone)).slice(0,Math.max(0,d.maxAlvos-alvos.length));
    if(!alvos.length && !fau.length){M.ctx?.mostraAviso("Ninguém no cone do encantamento");return false;}
    alvos.forEach(o=>o.aoOlhos ? o.aoOlhos(d) : (o.encantado=Math.max(o.encantado||0,d.duracaoS)));
    fau.forEach(o=>{o.atordoado=Math.max(o.atordoado||0,d.duracaoS);o.vel=0;});
    const topo = J.y + 1.55 * U, fx = J.x + Math.sin(J.yaw) * 1.4 * U, fz = J.z + Math.cos(J.yaw) * 1.4 * U;
    const alvo = a ? a.pos() : { x: J.x + Math.sin(J.yaw) * 14 * U, z: J.z + Math.cos(J.yaw) * 14 * U };
    for(let i = 0; i < 3; i++){ const m = new Mesh(new TorusGeometry(.6 * U, .05 * U, 6, 24), new MeshBasicMaterial({ color: 0xffcf5a, transparent: true, opacity: .8, blending: AdditiveBlending, depthWrite: false })); m.position.set(fx, topo, fz); m.lookAt(alvo.x, topo, alvo.z); G.add(m); S.fx.push({ t: -i * .18, vida: 1.2, g: m, anel: [alvo.x - fx, (chao(alvo.x, alvo.z) + 3 * U) - topo, alvo.z - fz] }); }
    luzFx(fx, topo, fz, 0xffcf5a, 3, 30 * U, .9);
    if(!a){ msg("sobrenatural", fau.length ? "Atiara encara os bichos: eles se acalmam e ficam olhando." : "Atiara fixa o olhar à frente. Nada para encantar por perto."); }
    else { msg("sobrenatural", "Os olhos de Atiara brilham: " + a.nome + " não consegue desviar o olhar.");  }
    M.ctx?.mostraAviso("Encantamento: " + (alvos.length+fau.length) + " alvo(s)");
    if(M.missoes && M.missoes.emite) M.missoes.emite("poder:olhos", { alvo: a ? a.id : null, alvos: alvos.map(o=>o.id), animais: fau.length });
  }
  /* ATIARA: flecha explosiva — explode ao acertar o alvo ou o chão (dano e empurrão em área) */
  function flechaExplosiva(J, d){
    const alvos = alvosEmCone(S.alvos, J, d.alcanceM * U, d.cone, ["inimigo", "guardiao"]);
    disparaFlecha(J, d, alvos[0] || null, J.yaw, true);
    msg("sobrenatural", "Atiara solta uma flecha com a ponta em brasa.");
  }
  function explode(x, y, z, d){
    const R = (d.raioExplosaoM || 5) * U; brilho(x, y, z, 0xffa040, 22, 2.4); luzFx(x, y + 1 * U, z, 0xff8a2a, 6, R * 4, .7);
    const bola = new Mesh(new SphereGeometry(1, 16, 12), new MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .8, blending: AdditiveBlending, depthWrite: false })); bola.position.set(x, y, z); bola.scale.setScalar(.2 * R); G.add(bola); S.fx.push({ t: 0, vida: .55, g: bola, pulso: R });
    let n = 0; for(const o of S.alvos.slice()){ if(o.morto || !["inimigo", "guardiao"].includes(o.tipo)) continue; const q = o.pos(); const dd = Math.hypot(q.x - x, q.z - z); if(dd > R + (o.raioM || 1) * U) continue; n++; o.aoFlecha?.(d);
      if(o.tipo === "inimigo" && q.x !== undefined && o.g){ const k = (d.empurraoM || 3) * U * (1 - dd / (R * 1.4)); if(k > 0 && dd > .01){ o.g.position.x += (q.x - x) / dd * k; o.g.position.z += (q.z - z) / dd * k; } } }
    M.missoes?.emite?.("poder:flechaExplosiva", { alvos: n });
  }
  /* HABILIDADE ESPECIAL (só perto de um chefão): feixe dourado que tira 50 de vida do chefão; custa 50 de stamina/mana */
  const chefePerto = () => { const J = M.jogador(); if(!J) return null; let m = null, md = STATUS.especial.alcanceM * U; for(const a of S.alvos){ if(!a.chefe || a.morto || (a.g && a.g.visible === false)) continue; const p = a.pos(), d = Math.hypot(p.x - J.x, p.z - J.z); if(d < md){ md = d; m = a; } } return m; };
  function especial(){
    const a = chefePerto(), J = M.jogador(); if(!a || !J) return false;
    if((S.cdEsp || 0) > 0){ M.ctx?.mostraAviso("Habilidade especial recarregando…"); return true; }
    const ST = M.status; if(ST && !ST.pode(STATUS.especial.custo * (S.multCusto || 1))){ M.ctx?.mostraAviso("Especial precisa de " + STATUS.especial.custo + " de " + (ST.recurso() === "mana" ? "mana" : "stamina")); return true; }
    const p = a.pos(), y0 = J.y + 1.4 * U, y1 = (p.y ?? chao(p.x, p.z)) + (a.alturaM || 1.5) * U, L = Math.hypot(p.x - J.x, y1 - y0, p.z - J.z);
    const raio = new Mesh(new CylinderGeometry(.35 * U, .35 * U, L, 10, 1, true), new MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: .9, blending: AdditiveBlending, depthWrite: false })); raio.position.set((J.x + p.x) / 2, (y0 + y1) / 2, (J.z + p.z) / 2); raio.lookAt(p.x, y1, p.z); raio.rotateX(Math.PI / 2); G.add(raio); S.fx.push({ t: 0, vida: .6, g: raio, apaga: true });
    brilho(p.x, y1, p.z, 0xffd36a, 26, 2.6); luzFx(p.x, y1, p.z, 0xffd36a, 8, 40 * U, .6);
    S.especialAte = performance.now() / 1000 + .05; a._ultAcerto = -1; if(a.dano) a.dano(STATUS.danoEspecial); else a.aoRaio?.(def() || {});
    if(ST) ST.gasta(STATUS.especial.custo * (S.multCusto || 1)); S.cdEsp = STATUS.especial.recarga;
    msg("sobrenatural", "Habilidade especial! " + (a.nome || "O chefão") + " perde " + STATUS.danoEspecial + " de vida."); return true;
  }
  /* TUPÃ: arco de relâmpago — A: flecha de relâmpago (o raio cai onde ela acerta) · S: tempestade (raio encadeado) */
  function flechaRelampago(J, d){ const alvos = alvosEmCone(S.alvos, J, d.alcanceM * U, d.cone, ["inimigo", "guardiao"]); disparaFlecha(J, d, alvos[0] || null, J.yaw, "raio"); msg("sobrenatural", "Tupã puxa a corda de luz: uma flecha de relâmpago corta o ar."); }
  function arcoTupa(){
    const J = M.jogador(), on = !!J && M.personagens?.ativo === "tupa";
    if(on && !S.arcoT){ const g = new Group(), m = new MeshBasicMaterial({ color: 0x9ec8ff }), h = new MeshBasicMaterial({ color: 0x9ec8ff, transparent: true, opacity: .35, blending: AdditiveBlending, depthWrite: false });
      const arco = new Mesh(new TorusGeometry(.75 * U, .05 * U, 6, 24, Math.PI), m); arco.rotation.z = -Math.PI / 2; g.add(arco); const aura = new Mesh(new TorusGeometry(.75 * U, .16 * U, 6, 24, Math.PI), h); aura.rotation.z = -Math.PI / 2; g.add(aura);
      const corda = new Mesh(new CylinderGeometry(.012 * U, .012 * U, 1.5 * U, 4), new MeshBasicMaterial({ color: 0xffffff })); g.add(corda); G.add(g); S.arcoT = g; }
    if(!S.arcoT) return; S.arcoT.visible = on; if(!on) return;
    const rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw); S.arcoT.position.set(J.x + rx * .55 * U + Math.sin(J.yaw) * .35 * U, J.y + 1.45 * U, J.z + rz * .55 * U + Math.cos(J.yaw) * .35 * U); S.arcoT.rotation.y = J.yaw + Math.PI / 2;
    S.arcoT.children[1].material.opacity = .25 + .15 * Math.sin(performance.now() / 90);
  }
  const USOS = { raio, arco: flecha, olhos, flechaExplosiva, flechaRelampago };
  const KR = criarKrig(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.investida = (J, d) => KR.investida(J, d);
  const JK = criarJackao(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.tiro = (J, d) => JK.tiro(J, d);
  const MH = criarMohr(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.onda = (J, d) => MH.onda(J, d);
  const MY = criarMary(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.fogo = (J, d) => MY.fogo(J, d);
  const DY = criarDiully(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.telecinese = (J, d) => DY.acao(J, d);
  const KL = criarKauling(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.grito = (J, d) => KL.grito(J, d);
  const CA = criarCarlao(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.chute = (J, d) => CA.inicia(J, d);
  const PT = criarPit(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.holograma = (J, d) => PT.projeta(J, d);
  const GD = criarGauderio(M, { S, naMira, luzFx, pulso, msg, G, chao }); USOS.revolver = (J, d) => GD.tiro(J, d);
  function liberado(){
    const id=M.personagens?.ativo, p=M.personagens?.def(id);
    return !p?.operador || !!(M.transformacao?.ativa() && M.transformacao.S.id===id);
  }
  function usa(){
    const d=def(),J=M.jogador(),id=M.personagens?.ativo;
    if(!d || !J || !M.andando() || (S.recargas[id]||0)>0 || M.personagens.S.tela)return false;
    if(!liberado()){M.ctx?.mostraAviso("Esta habilidade exige a forma de poder no tempo antigo");return false;}
    const ST=M.status, custo=STATUS.custoSimples*(S.multCusto||1); if(ST&&!ST.pode(custo)){M.ctx?.mostraAviso("Sem "+(ST.recurso()==="mana"?"mana":"stamina")+" — espere recarregar");return false;}
    if(USOS[d.id](J,d)===false)return false;
    if(ST)ST.gasta(custo);
    S.recargas[id]=d.recarga;S.cd=d.recarga;S.cdMax=d.recarga;return true;
  }

  /* ---------- alvos de treino ---------- */
  function espantalho(x, z, nome = "Espantalho amaldiçoado"){
    const g = new Group(), pau = new MeshStandardMaterial({ color: 0x5a4028, roughness: 1 }), pano = new MeshStandardMaterial({ color: 0x6a5a3a, roughness: 1 });
    const poste = new Mesh(new CylinderGeometry(.09 * U, .11 * U, 3.6 * U, 8), pau); poste.position.y = 1.8 * U; g.add(poste);
    const braco = new Mesh(new CylinderGeometry(.07 * U, .07 * U, 2.6 * U, 8), pau); braco.rotation.z = Math.PI / 2; braco.position.y = 2.7 * U; g.add(braco);
    const corpo = new Mesh(new SphereGeometry(.7 * U, 12, 10), pano); corpo.scale.y = 1.25; corpo.position.y = 2.2 * U; g.add(corpo);
    const cab = new Mesh(new SphereGeometry(.5 * U, 12, 10), new MeshStandardMaterial({ color: 0xc9b98a, roughness: 1 })); cab.position.y = 3.6 * U; g.add(cab);
    const brasa = new MeshBasicMaterial({ color: 0xb06bff }); for(const sx of [-1, 1]){ const o = new Mesh(new SphereGeometry(.09 * U, 8, 6), brasa); o.position.set(sx * .18 * U, 3.68 * U, .44 * U); g.add(o); }
    const chapeu = new Mesh(new CylinderGeometry(.75 * U, .75 * U, .08 * U, 14), pau); chapeu.position.y = 3.95 * U; g.add(chapeu); const topo = new Mesh(new CylinderGeometry(.35 * U, .45 * U, .5 * U, 12), pau); topo.position.y = 4.2 * U; g.add(topo);
    g.position.set(x, chao(x, z), z); G.add(g);
    const a = registra({ id: "esp" + S.alvos.length, tipo: "inimigo", nome, raioM: 1, alturaM: 1.2, hp: PODERES.tupa.danoInimigo * 3, g, pos: () => g.position, t: 0, encantado: 0,
      dano(q){ if(a.morto) return; a.hp -= q; brilho(g.position.x, g.position.y + 3 * U, g.position.z, 0xb06bff, 10, 1.4); g.rotation.z = (rnd() - .5) * .3; if(a.hp <= 0){ a.morto = true; a.t = 0; msg("sobrenatural", nome + " desmancha em cinzas."); } },
      aoRaio(d){ a.dano(d.danoInimigo * 3); }, aoFlecha(d){ a.dano(d.danoInimigo); }, aoOlhos(d){ a.encantado = d.duracaoS; }, aoLabia(){ return false } });
    return a;
  }
  function visitante(x, z){
    const Mt = M.H.M, c = Mt(0x3a6ea5, { roughness: .9 }), rig = M.H.pessoa3d({ nome: "Visitante teimoso", x, y: chao(x, z), z, yaw: 0, camisa: c, manga: c, calca: Mt(0x2c2f3a), pele: M.H.pele.media, cabelo: 0x3a2a1c, barba: false });
    rig.capG.visible = false; rig.equip.forEach(o => { o.visible = false; }); rig.pernasA.grupo.visible = false; rig.estat.forEach(o => { o.visible = true; });
    const a = registra({ id: "vis" + S.alvos.length, tipo: "pessoa", nome: "o visitante teimoso", raioM: 1, alturaM: 1.5, rig, g:rig.av, humano:true, convencido: false, encantado: 0, pos: () => rig.av.position,
      aoLabia(){ if(a.convencido){ msg("info", "Visitante: “Já disse que concordo, moço!”"); return true; } a.convencido = true; a.virar = Math.PI; msg("info", "Visitante teimoso: “...Tá bom, você me convenceu. Eu volto para a trilha.”"); if(M.ctx) M.ctx.mostraAviso("Convencido!"); return true; },
      aoOlhos(d){ a.encantado = d.duracaoS; msg("sobrenatural", "O visitante fica parado, olhando fixo nos olhos dela."); } });
    return a;
  }
  function treino(J){ const f = [Math.sin(J.yaw), Math.cos(J.yaw)], l = [f[1], -f[0]];
    for(let i = 0; i < PODERES_CFG.espantalhosDebug; i++){ const d = (18 + i * 3) * U, s = (i - 1) * 8 * U; espantalho(J.x + f[0] * d + l[0] * s, J.z + f[1] * d + l[1] * s); }
    const v = visitante(J.x + f[0] * 12 * U + l[0] * 12 * U, J.z + f[1] * 12 * U + l[1] * 12 * U); v.rig.av.rotation.y = Math.atan2(J.x - v.pos().x, J.z - v.pos().z) + Math.PI;
    for(let k=0;k<2;k++){const g=new Group(),m=new Mesh(new BoxGeometry(1.1*U,1.1*U,1.1*U),new MeshStandardMaterial({color:0x796044,roughness:.85}));m.position.y=.55*U;g.add(m);const x=J.x+f[0]*(7+k*3)*U+l[0]*4*U,z=J.z+f[1]*(7+k*3)*U+l[1]*4*U;g.position.set(x,chao(x,z),z);G.add(g);DY.registraObjeto(g,'Caixa móvel','treino-caixa-'+k);}
    M.ctx && M.ctx.mostraAviso("Alvos de treino criados à frente (A = golpe)"); }
  function limpaTreino(){for(const a of [...DY.S.objetos])if(a.id.startsWith('treino-')){DY.removeObjeto(a);descarta(a.g);}S.alvos.filter(a => /^(esp|vis)/.test(a.id)).forEach(a => { if(a.g && a.g.parent) a.g.parent.remove(a.g); if(a.rig && a.rig.av.parent) a.rig.av.parent.remove(a.rig.av); remove(a); }); }

  /* ---------- botão na tela ---------- */
  function hud(){
    if(!M.ui) return; if(!S.chip){ const c = document.createElement("div"); c.dataset.hud = "extra"; c.style.cssText = "position:absolute;left:50%;bottom:78px;transform:translateX(-50%);z-index:30;min-width:210px;padding:7px 14px 9px;border-radius:14px;border:2px solid #8a9a3b;background:rgba(14,18,10,.86);color:#ecebdd;font:700 13px ui-monospace,Consolas,monospace;text-align:center;cursor:pointer;pointer-events:auto;user-select:none;-webkit-user-select:none;touch-action:manipulation;";
      const t = document.createElement("div"); const b = document.createElement("div"); b.style.cssText = "height:5px;border-radius:3px;background:#2a3016;margin-top:6px;overflow:hidden;"; const bb = document.createElement("div"); bb.style.cssText = "height:100%;width:100%;background:#ffd36a;"; b.appendChild(bb); c.appendChild(t); c.appendChild(b); c.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); c.setPointerCapture?.(e.pointerId); usa(); }); c.addEventListener("pointerup", () => CA.finaliza()); c.addEventListener("pointercancel", () => CA.cancela()); S.chip = c; S.txt = t; S.barra = bb; }
    if(!S.chip.parentNode) M.ui.appendChild(S.chip);
    /* LEGENDA escondida: botão "⌨ Comandos" abre/fecha a lista de teclas do personagem em uso */
    if(!S.leg){ const w = document.createElement("div"); w.dataset.hud = "legenda"; w.style.cssText = "position:absolute;left:10px;bottom:132px;z-index:31;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none;font:600 12px system-ui,sans-serif;color:#ecebdd;";
      const b = document.createElement("div"); b.textContent = "⌨ Comandos"; b.setAttribute("role", "button"); b.setAttribute("aria-label", "Mostrar ou esconder a legenda de comandos"); b.style.cssText = "pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding:5px 10px;border-radius:10px;border:1.5px solid #8a9a3b;background:rgba(14,18,10,.82);";
      const pn = document.createElement("div"); pn.style.cssText = "display:none;pointer-events:auto;max-width:min(340px,80vw);padding:9px 12px;border-radius:12px;border:1.5px solid #8a9a3b;background:rgba(14,18,10,.9);line-height:1.55;";
      b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); S.legAberta = !S.legAberta; pn.style.display = S.legAberta ? "block" : "none"; S.legUlt = null; }); pn.addEventListener("pointerdown", e => e.stopPropagation());
      w.append(pn, b); S.leg = w; S.legPn = pn; }
    if(!S.leg.parentNode) M.ui.appendChild(S.leg);
  }
  function legenda(){ const id = M.personagens?.ativo, chave = id === "gauderio" && GD.forma() === "lobo" ? "gauderioLobo" : id; const L = LEGENDAS[chave] || ["A — golpe básico"], nome = (M.personagens?.def(id) || {}).nome || id;
    const k = chave + "|" + (S.legAberta ? 1 : 0); if(S.legUlt === k) return; S.legUlt = k; if(!S.legAberta) return;
    S.legPn.innerHTML = ""; const t = document.createElement("div"); t.textContent = nome + (chave === "gauderioLobo" ? " (lobisomem)" : ""); t.style.cssText = "font-weight:800;color:#ffd36a;margin-bottom:3px;"; S.legPn.appendChild(t);
    for(const l of [...L, ...LEGENDAS.comum]){ const d = document.createElement("div"); d.textContent = l; if(LEGENDAS.comum.includes(l)) d.style.opacity = ".7"; S.legPn.appendChild(d); } }
  function tickHud(){
    const d = def(), mostra = !!d && !!M.ui && M.andando() && !(M.personagens.S.tela);
    if(!mostra){ if(S.chip && S.chip.style.display !== "none") S.chip.style.display = "none"; if(S.leg) S.leg.style.display = "none"; return; }
    hud(); S.chip.style.display = "block"; S.leg.style.display = "flex"; legenda(); const rotulo = liberado() ? "A · " + d.nome : "🔒 " + d.nome + " · forma de poder"; if(S.ultRot !== rotulo){ S.txt.textContent = rotulo; S.ultRot = rotulo; S.chip.title = d.texto; }
    S.barra.style.width = (S.cd > 0 ? (1 - S.cd / (S.cdMax || 1)) * 100 : 100) + "%"; S.barra.style.background = S.cd > 0 ? "#7a7a52" : "#ffd36a";
  }

  function tick(dt, J){
    PT.tick(dt);
    if(!M.congelado){ KR.tick(dt); JK.tick(dt); MH.tick(dt); MY.tick(dt); DY.tick(dt); KL.tick(dt); CA.tick(dt); GD.tick(dt); }
    Object.keys(S.recargas).forEach(id=>{S.recargas[id]=Math.max(0,S.recargas[id]-dt);}); S.cd=S.recargas[M.personagens?.ativo]||0; S.cdMax=def()?.recarga||1; tickHud();
    if(M.congelado) return;
    const dtEstado=dt;
    for(const a of S.alvos){a.encharcado=Math.max(0,(a.encharcado||0)-dtEstado);a.congelado=Math.max(0,(a.congelado||0)-dtEstado);}
    for(let i = S.fx.length - 1; i >= 0; i--){ const f = S.fx[i]; f.t += dt; if(f.t < 0) continue; const k = Math.min(1, f.t / f.vida);
      if(f.l){ f.l.intensity = f.i0 * (1 - k); }
      if(f.pisca && f.g){ f.g.visible = true; f.g.scale.setScalar(1 - k * .4); }
      if(f.pulso && f.g){f.g.scale.setScalar(.2+k*f.pulso);f.g.material.opacity=.8*(1-k);}
      if(f.apaga && f.g){ f.g.material.opacity = .55 * (1 - k); }
      if(f.sobe && f.g){ f.g.position.x += f.v[0] * dt; f.g.position.y += f.v[1] * dt; f.g.position.z += f.v[2] * dt; f.v[1] -= 6 * U * dt; f.g.material.opacity = 1 - k; }
      if(f.anel && f.g){ f.g.position.x += f.anel[0] * dt / f.vida; f.g.position.y += f.anel[1] * dt / f.vida; f.g.position.z += f.anel[2] * dt / f.vida; f.g.scale.setScalar(1 + k * 1.6); f.g.material.opacity = .85 * (1 - k); }
      if(k >= 1){ if(f.g){ descarta(f.g); } if(f.l) G.remove(f.l); S.fx.splice(i, 1); } }
    for(let i=S.flechas.length-1;i>=0;i--){const f=S.flechas[i];
      if(f.parou){f.vida+=dt;if(f.vida>3){descarta(f.g);S.flechas.splice(i,1);}continue;}
      f.t+=dt;const p=f.g.position,de=p.clone();f.v.y-=f.d.gravidade*U*dt;const ate=p.clone().addScaledVector(f.v,dt);
      let bateu=null,menor=Infinity;
      for(const a of S.alvos){if(a.morto || !["inimigo","guardiao"].includes(a.tipo))continue;const q=a.pos(),gy=q.y??chao(q.x,q.z);
        const k=impactoSegmento(de,ate,q,(a.raioM||1)*U*.9,gy-.5*U,gy+4.5*U);if(k!==null && k<menor){menor=k;bateu=a;}}
      if(bateu&&f.explosiva==="raio"){p.copy(de).lerp(ate,menor);relampago(p.x,p.z);bateu.aoRaio?bateu.aoRaio(f.d):bateu.aoFlecha?.(f.d);M.missoes?.emite?.("poder:raio",{acertou:true});descarta(f.g);S.flechas.splice(i,1);continue;}
      if(bateu&&f.explosiva){p.copy(de).lerp(ate,menor);explode(p.x,p.y,p.z,f.d);descarta(f.g);S.flechas.splice(i,1);continue;}
      if(bateu){p.copy(de).lerp(ate,menor);bateu.aoFlecha?.(f.d);brilho(p.x,p.y,p.z,0xffe3a0,8,.8);M.missoes?.emite?.("poder:arco",{alvo:bateu.id,tipo:bateu.tipo});descarta(f.g);S.flechas.splice(i,1);continue;}
      p.copy(ate);const solo=chao(p.x,p.z);f.g.lookAt(p.x+f.v.x,p.y+f.v.y,p.z+f.v.z);
      if(p.y<=solo+.1 || f.t>3){p.y=Math.max(p.y,solo+.1);if(f.explosiva==="raio"){relampago(p.x,p.z);descarta(f.g);S.flechas.splice(i,1);continue;}if(f.explosiva){explode(p.x,p.y,p.z,f.d);descarta(f.g);S.flechas.splice(i,1);continue;}f.parou=true;f.vida=0;}
    }
    if(S.cdEsp > 0) S.cdEsp = Math.max(0, S.cdEsp - dt); if(S.cdTemp > 0) S.cdTemp = Math.max(0, S.cdTemp - dt); arcoTupa();
    const dtAlvos=M.congelado?dt*.0001:dt;
    for(const a of S.alvos.slice()){ if(a.morto){ a.t += dt; if(a.g){ const k = Math.min(1, a.t / .9); a.g.scale.setScalar(1 - k); if(k >= 1){ if(a.g.parent) a.g.parent.remove(a.g); remove(a); } } continue; }
      if(a.encantado > 0){ if(!a.tick) a.encantado = Math.max(0,a.encantado-dtAlvos); if(a.g) a.g.rotation.y += dt * 2; if(J && a.rig){ const dy = Math.atan2(J.x - a.rig.av.position.x, J.z - a.rig.av.position.z); a.rig.av.rotation.y += ((((dy - a.rig.av.rotation.y + 9.4248) % 6.2832) - 3.1416)) * Math.min(1, dt * 4); } }
      if(a.virar && a.rig){ a.rig.av.rotation.y += a.virar * dt * 1.5; a.virar *= Math.max(0, 1 - dt * 2); if(Math.abs(a.virar) < .02) a.virar = 0; }
      if(a.tick && !a.desistiu) a.tick(dtAlvos, J); }
  }
  function tecla(e){
    if(!M.andando() || M.personagens.S.tela)return false;
    { const ST=M.status, dd=def(), tec=dd&&dd.teclas?Object.values(dd.teclas).filter(v=>typeof v==="string"):[]; const forte=tec.includes(e.code)&&!e.repeat&&(M.personagens?.ativo!=="gauderio"||GD.custa(e.code)); const custoF=STATUS.custoForte*(S.multCusto||1);   /* ataques fortes (teclas extras): custo maior */
      if(forte&&ST&&!ST.pode(custoF)){ e.preventDefault(); M.ctx?.mostraAviso("Sem "+(ST.recurso()==="mana"?"mana":"stamina")+" para o ataque forte"); return true; }
      if(forte) S.forteAte = performance.now() / 1000 + 1.5;
      if(forte && M.personagens?.ativo === "tupa" && dd.teclas.tempestade === e.code){ e.preventDefault(); if((S.cdTemp || 0) > 0){ M.ctx?.mostraAviso("Tempestade recarregando…"); return true; } const J = M.jogador(); if(J){ raio(J, dd); S.cdTemp = dd.recargaTempestade || 2.8; if(ST) ST.gasta(STATUS.custoForte); } return true; }
      if(KR.tecla(e) || JK.tecla(e) || MH.tecla(e) || MY.tecla(e) || DY.tecla(e) || KL.tecla(e) || CA.tecla(e) || PT.tecla(e) || GD.tecla(e)){ if(forte&&ST)ST.gasta(custoF); return true; } }
    if(e.code === STATUS.especial.tecla && !e.repeat){ if(especial()){ e.preventDefault(); return true; } }
    if(e.code === PODERES_CFG.tecla && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey){
      const dep = typeof M.depurando === "function" ? M.depurando() : !!M.depurando;
      if(e.shiftKey){ if(dep){ e.preventDefault(); const J = M.jogador(); if(J) treino(J); return true; } return false; }
      if(dep) return false;                                               // com F3 aberto a tecla V é de depuração das serpentes
      e.preventDefault(); usa(); return true; }
    return false;
  }
  const dispose = () => { GD.dispose(); PT.dispose(); JK.dispose(); KR.dispose(); MH.dispose(); MY.dispose(); KL.dispose(); CA.dispose(); limpaTreino(); DY.dispose(); S.fx.forEach(f => f.g && G.remove(f.g)); S.fx.length = 0; S.flechas.forEach(f => G.remove(f.g)); S.flechas.length = 0; if(S.chip) S.chip.remove(); if(S.leg) S.leg.remove(); if(S.flash) S.flash.remove(); };
  return { especial, chefePerto, liga:()=>{JK.liga();KR.liga();MH.liga();MY.liga();DY.liga();KL.liga();CA.liga();}, registra, remove, usa, tick, tecla, treino, limpaTreino, espantalho, visitante, relampago, naMira, def, liberado, S, alvos: S.alvos, krig: KR, jackao: JK, mohr: MH, mary: MY, diully: DY, kauling: KL, carlao: CA, pit: PT, gauderio: GD, aoTransformar: (id, on) => { KR.aoTransformar(id, on); JK.aoTransformar(id, on); MH.aoTransformar(id, on); MY.aoTransformar(id, on); DY.aoTransformar(id, on); KL.aoTransformar(id, on); CA.aoTransformar(id, on); PT.aoTransformar(id, on); }, info: () => { const s = [KR.info(), JK.info(), MH.info(), MY.info(), DY.info(), KL.info(), CA.info(), PT.info(), (def() ? "Poder: " + def().nome + (S.cd > 0 ? " (" + S.cd.toFixed(1) + " s)" : " pronto") : null)].filter(Boolean).join(" · "); return s || null; }, desliga: dispose };
}

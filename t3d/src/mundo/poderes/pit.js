import {criarObservacaoPit} from '../nano/observacao.js';
import {criarEstadoEscudo} from '../nano/escudo.js';
import {criarEscudoVisual} from '../nano/escudo-visual.js';
import {criarHackNano} from '../nano/hack-estado.js';
import {criarHackVisual} from '../nano/hack-visual.js';
import {criarDispositivos} from '../nano/dispositivos.js';
import {criarColisaoVoo} from './pit-colisao.js';
import {criarVooPit} from './pit-mobilidade.js';
import { criarPitVoo } from './pit-voo.js';
import { Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, RepeatWrapping, AdditiveBlending, NormalBlending, PointLight, SRGBColorSpace, Points, PointsMaterial, BufferGeometry, BufferAttribute, TubeGeometry, CatmullRomCurve3, Vector3, DoubleSide } from "three";
import { visualPitDe } from "../personagens/pit-visual.js";
import { U } from "../config.js";
import { PODERES } from "../../../../data/poderes.js";
import { criarQuadrupede, SPEC } from "../fauna/modelos.js";

// CardPuter: hologramas autônomos, hack na mira e tempo parado.
export function criarPit(M, X){
  const S = { ativo: false, foco: null, focoT: 0, cdHack: 0, tipo: "clones", holos: [], energia: 1100, cdTempo: 0, parado: 0, g: new Group(), arm: null, linhas: [], t: 0, hacks: [], fraco: 0, hackeaveis: new Map() };
  M.cen.grupo.add(S.g);
  const d = () => PODERES.pit, T = () => M.transformacao;
  const ativo = () => S.ativo && M.personagens && M.personagens.ativo === "pit" && T() && T().ativa();
  const mobilidade=criarVooPit(M,ativo);
  const VOO = criarPitVoo(M, X, { mobilidade });                                   // poses e poderes do Pit voando (enxame, avião, drones, cães-robô, aura)
  const avatar = () => { const am = M.H && M.H.andarMod; return am && am.avatar ? am.avatar() : (M.ctx && M.ctx.avatar ? M.ctx.avatar() : null); };
  const observacao=criarObservacaoPit(M,avatar);let escudoVisual=null;const escudo=criarEstadoEscudo({evento:(n,meta)=>{mobilidade.eventos.emite(n,meta);if(n.startsWith('escudo:impacto'))escudoVisual?.impacto(meta);}});escudoVisual=criarEscudoVisual(()=>M.personagens.ativo==='pit'?avatar():null,escudo);
  const registro=M.eletronica||(M.eletronica=criarDispositivos()),colisaoNano=criarColisaoVoo(M);
  const posPit=()=>{if(M.personagens.ativo!=='pit')return null;const J=M.jogador();return J?{x:J.x,y:J.y+(M.transformacao?.S.alt||0)+1.6*U,z:J.z,yaw:J.yaw}:null;};
  const hackNano=criarHackNano({registro,pit:posPit,alvo:()=>miraNano(),evento:(n,d)=>mobilidade.eventos.emite(n,d),obstaculo:(a,b)=>!!colisaoNano.testa(a,b,S.t)}),hackVisual=criarHackVisual(M,hackNano,avatar);
  function miraNano(){const J=posPit();if(!J)return null;const yaw=(M.jogador().camYaw??J.yaw-Math.PI)+Math.PI;return registro.perto(J,d().hackM*U).map(o=>{const p=o.pos(),dx=p.x-J.x,dz=p.z-J.z,dist=Math.hypot(dx,dz),cos=dist?(dx*Math.sin(yaw)+dz*Math.cos(yaw))/dist:1;return{...o,dist,cos};}).filter(o=>o.cos>Math.cos(d().cone*Math.PI/180)).sort((a,b)=>b.cos-a.cos||a.dist-b.dist)[0]||null;}
  function sincronizaLegados(){for(const [id,o]of S.hackeaveis)if(!registro.itens.has(id))registro.registra(id,{nome:o.nome||id,tipo:o.tipo||'dispositivo de missão',eletronico:o.eletronico!==false,imune:o.imune,g:o.g,o,pos:()=>{const p=typeof o.pos==='function'?o.pos():o.pos;return p?{x:p.x,y:p.y??M.cen.chao(p.x,p.z,1e9)+U,z:p.z}:null;},valido:()=>S.hackeaveis.has(id)&&(!o.g||!!o.g.parent),aoHack:()=>{o.hackear?.();o.abre?.();M.missoes?.emite?.('poder:hack',{alvo:id});},desativa(){o.pausar?.(true);return null;},restaura(){o.pausar?.(false);o.religar?.();}});}
  /* ---- material holográfico: cor aditiva + linhas de varredura + tremulação ---- */
  const scan = (() => { const c = document.createElement("canvas"); c.width = 8; c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#ffffff"; x.fillRect(0, 0, 8, 64); x.fillStyle = "#5a5a5a"; for(let k = 0; k < 64; k += 4) x.fillRect(0, k, 8, 2); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(1, 6); t.colorSpace = SRGBColorSpace; return t; })();
  const holoMat = (cor) => new MeshBasicMaterial({ color: cor, map: scan, transparent: true, opacity: .6, blending: AdditiveBlending, depthWrite: false });
  function corpoLobo(cor){ const r = criarQuadrupede(SPEC.lobo, { clonar: true }); const m = holoMat(cor); r.root.traverse(o => { if(o.isMesh) o.material = m; }); return { root: r.root, mat: m, pernas: r.pernas, cauda: r.cauda, alturaM: 1.0, raioM: .8 }; }
  /* ASSOMBRAÇÃO (pedido do Lucas): formato de ÁGUA-VIVA — sino translúcido que pulsa, franja e 18 tentáculos longos que ondulam; voa em impulsos suaves */
  function corpoAssombracao(cor){ const g = new Group(), m = holoMat(cor), sino = new Group(); g.add(sino); sino.position.y = 3.2;
    const cup = new Mesh(new SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * .55), m); cup.scale.set(1.15, .9, 1.15); sino.add(cup);
    const miolo = new Mesh(new SphereGeometry(.45, 16, 12), m); miolo.position.y = .25; sino.add(miolo);
    const tent = []; const N = 18; for(let k = 0; k < N; k++){ const a = k / N * Math.PI * 2, r = k % 3 ? .95 : .5, L = k % 3 ? 2.6 + (k % 4) * .4 : 3.6, seg = 7, pts = []; for(let q = 0; q <= seg; q++) pts.push(new Vector3(Math.cos(a) * r, -q / seg * L, Math.sin(a) * r));
      const curva = new CatmullRomCurve3(pts), o = new Mesh(new TubeGeometry(curva, 20, k % 3 ? .045 : .09, 5, false), m); sino.add(o); tent.push({ o, a, r, L, seg, fase: k * .7, curva }); }
    g.scale.setScalar(U); const anima = (h, dt) => { const t = h.t, pulso = .5 + .5 * Math.sin(t * 2.6 + h.fase); cup.scale.set(1.15 + .18 * pulso, .9 - .2 * pulso, 1.15 + .18 * pulso);
      tent.forEach((T, k) => { if((Math.floor(t * 20) + k) % 3) return; const P = T.curva.points; for(let q = 1; q < P.length; q++){ const f = q / T.seg; P[q].x = Math.cos(T.a) * T.r * (1 + f * .35 * pulso) + Math.sin(t * 2.2 + T.fase + q * .6) * .28 * f; P[q].z = Math.sin(T.a) * T.r * (1 + f * .35 * pulso) + Math.cos(t * 1.9 + T.fase + q * .5) * .28 * f; P[q].y = -f * T.L * (1 - .12 * pulso); }
        T.o.geometry.dispose(); T.o.geometry = new TubeGeometry(T.curva, 20, k % 3 ? .045 : .09, 5, false); });
      h.voo = (h.voo || 0); h.root.rotation.z = Math.sin(t * .8 + h.fase) * .08; h.root.rotation.x = Math.cos(t * .7 + h.fase) * .06; return 1.8 + .9 * Math.sin(t * 1.3 + h.fase) + .5 * pulso; };
    return { root: g, mat: m, pernas: [], cauda: [], alturaM: 2.2, raioM: .8, anima, impulso: true }; }
  /* AURAS dos clones: partículas em volta do corpo (negra, brilhante ou fogo) */
  function aura(root, cor, tipo){ const n = 70, pos = new Float32Array(n * 3), geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(pos, 3));
    const pts = new Points(geo, new PointsMaterial({ color: cor, size: tipo === "negra" ? .5 : .32, transparent: true, opacity: tipo === "negra" ? .75 : .9, blending: tipo === "negra" ? NormalBlending : AdditiveBlending, depthWrite: false, sizeAttenuation: true })); pts.frustumCulled = false; root.add(pts);
    return (t) => { for(let i = 0; i < n; i++){ const f = (t * (tipo === "fogo" ? .9 : .35) + i / n) % 1, a = i * 2.399 + t * (tipo === "brilho" ? 1.6 : .5), R = (tipo === "fogo" ? .7 - f * .4 : .9 + .25 * Math.sin(i + t)); pos[i * 3] = Math.sin(a) * R; pos[i * 3 + 1] = (tipo === "fogo" ? f * 5.4 : .2 + (i % 13) / 13 * 5 + Math.sin(t * 2 + i) * .15); pos[i * 3 + 2] = Math.cos(a) * R; } geo.attributes.position.needsUpdate = true;
      if(tipo === "brilho") pts.material.opacity = .6 + .4 * Math.sin(t * 9); }; }
  function corpoHumano(cor){
    const tecido=new MeshStandardMaterial({color:cor});
    const p = M.H?.pessoa3d?.({nome:"Holograma",x:0,y:0,z:0,yaw:0,camisa:tecido,manga:tecido,calca:tecido});
    tecido.dispose();
    if(!p) return corpoAssombracao(cor);
    const m=holoMat(cor); p.av.removeFromParent();
    p.av.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=m;}});
    if(p.nome)p.nome.visible=false;if(p.capG)p.capG.visible=false;if(p.ocG)p.ocG.visible=false;
    p.equip?.forEach(o=>o.visible=false);p.estat?.forEach(o=>o.visible=false);
    if(p.pernasA)p.pernasA.grupo.visible=true;
    return {root:p.av,mat:m,pernas:p.pernasA?.quadril||[],cauda:[],alturaM:1.8,raioM:.6};
  }
  /* CLONES DO PIT: verde com aura negra · violeta com aura brilhante · vermelho pegando fogo */
  const CLONES = [{ cor: 0x3dff6a, aura: 0x050505, tipoAura: "negra", poder: "veneno", nome: "clone verde (aura negra)", raio: 0x3dff6a },
                  { cor: 0xb44cff, aura: 0xf2d8ff, tipoAura: "brilho", poder: "energia", nome: "clone violeta (aura brilhante)", raio: 0xd9a0ff },
                  { cor: 0xff3020, aura: 0xff7a1a, tipoAura: "fogo", poder: "fogo", nome: "clone vermelho (em chamas)", raio: 0xff8a2a }];
  function corpoClone(k){ const C = CLONES[k], c = corpoHumano(C.cor), au = aura(c.root, C.aura, C.tipoAura); c.root.scale.multiplyScalar(1.0); return { ...c, anima: (h) => { au(h.t); return 0; }, clone: C }; }
  /* TUPÃ holográfico azul: olhos acesos (azul brilhante) e trovões em volta */
  function corpoTupa(){ const c = corpoHumano(0x4f9dff); const olho = new MeshBasicMaterial({ color: 0xe8f6ff }), halo = new MeshBasicMaterial({ color: 0x5ab4ff, transparent: true, opacity: .8, blending: AdditiveBlending, depthWrite: false });
    const cab = c.root.getObjectByName ? null : null; void cab; const olhos = new Group(); olhos.position.set(0, 4.62, .62); c.root.add(olhos);
    for(const sx of [-1, 1]){ const o = new Mesh(new SphereGeometry(.09, 10, 8), olho); o.position.set(sx * .2, 0, 0); olhos.add(o); const hh = new Mesh(new SphereGeometry(.26, 10, 8), halo); hh.position.set(sx * .2, 0, -.02); olhos.add(hh); }
    const lo = new PointLight(0x7ac8ff, 6, 6 * U); lo.position.set(0, 4.6, .8); c.root.add(lo); const raios = [];
    const anima = (h, dt) => { halo.opacity = .6 + .4 * Math.sin(h.t * 11); h.cdRaio = (h.cdRaio || 0) - dt; if(h.cdRaio <= 0){ h.cdRaio = .25 + Math.random() * .45; const a = Math.random() * 6.283, pts = []; let x = Math.cos(a) * 1.2, z = Math.sin(a) * 1.2, y = 6.5; for(let q = 0; q < 6; q++){ pts.push(new Vector3(x, y, z)); x += (Math.random() - .5) * .9; z += (Math.random() - .5) * .9; y -= 1.1; }
        const b = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 12, .05, 4, false), new MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false })); c.root.add(b); raios.push({ b, t: .18 }); }
      for(let i = raios.length - 1; i >= 0; i--){ const r = raios[i]; r.t -= dt; r.b.material.opacity = Math.max(0, r.t / .18); if(r.t <= 0){ c.root.remove(r.b); r.b.geometry.dispose(); r.b.material.dispose(); raios.splice(i, 1); } } return 0; };
    return { ...c, anima, tupa: true }; }
  const TIPOS = ["enxame", "clones", "lobo", "assombracao", "tupa", "aviao", "drones", "caes"], NOME_TIPO = { enxame:"enxame de 50 microdrones",aviao:"avião holográfico",drones:"drones armados",caes:"cães-robô",clones: "3 clones do Pit", lobo: "lobo-guará", assombracao: "assombração (água-viva)", tupa: "Tupã holográfico" };
  const EMAX = 1100;                                                        // energia do CardPuter +1000% (pedido do Lucas)
  /* ---- hologramas ---- */
  function cria(c, x, z, J, extra){ c.root.position.set(x, X.chao(x, z), z); c.root.rotation.y = J.yaw; S.g.add(c.root); const cor = c.mat.color.getHex(), luz = new PointLight(cor, 3, 8 * U); luz.position.set(0, 2 * U, 0); c.root.add(luz);
    const h = { ...c, luz, t: 0, vida: d().holoSeg, cdAtaque: 0, fase: Math.random() * 6, alvo: null, ...extra }; S.holos.push(h); X.luzFx(x, X.chao(x, z) + 2 * U, z, cor, 8, 12 * U, .4); return h; }
  function projeta(J, dd){ if(!ativo())return false;mobilidade.eventos.emite('ataque:ativacao',{tipo:S.tipo}); if(['enxame','aviao','drones','caes'].includes(S.tipo)){if(!mobilidade.voando()){M.ctx?.mostraAviso('Decole para usar este poder aéreo');return false;}return VOO[S.tipo](J);} const tipo = S.tipo, custo = dd.holoCusto * (tipo === "clones" ? 3 : tipo === "lobo" ? 1 : 1.5);
    const foco=X.naMira(J,{cone:dd.cone,alcanceM:dd.focoM},["inimigo"]); if(foco){S.foco=foco;S.focoT=dd.focoSeg;const p=foco.pos();X.pulso(p.x,p.z,0xb44cff,2);}
    if(S.energia < custo){ M.ctx?.mostraAviso("Energia do CardPuter insuficiente (" + Math.round(S.energia) + "/" + EMAX + ")"); return false; }
    S.energia -= custo; const f = [Math.sin(J.yaw), Math.cos(J.yaw)], n = S.holos.length;
    if(tipo === "clones"){ CLONES.forEach((C, k) => { const setor = J.yaw + [0, 2.094, -2.094][k], x = J.x + Math.sin(setor) * 5 * U, z = J.z + Math.cos(setor) * 5 * U; cria(corpoClone(k), x, z, J, { tipo: "clone", setor, nome: C.nome, rodada: Math.random() * 6 }); }); }
    else { const x = J.x + f[0] * 4 * U + f[1] * ((n % 5) - 2) * 2.5 * U, z = J.z + f[1] * 4 * U - f[0] * ((n % 5) - 2) * 2.5 * U;
      const c = tipo === "assombracao" ? corpoAssombracao(0xb44cff) : tipo === "tupa" ? corpoTupa() : corpoLobo(0x4fd8ff); cria(c, x, z, J, { tipo, nome: tipo === "assombracao" ? "assombração holográfica" : tipo === "tupa" ? "Tupã holográfico" : "lobo-guará holográfico" }); }
    X.msg("sobrenatural", "O CardPuter projeta " + NOME_TIPO[tipo] + ". Hologramas ativos: " + S.holos.length + "."); M.ctx?.mostraAviso("Holograma: " + NOME_TIPO[tipo] + (S.foco ? " · foco " + S.foco.nome : "") + " · energia " + Math.round(S.energia) + "/" + EMAX); }
  function some(h, motivo){ S.g.remove(h.root); h.root.traverse(o => { if(o.isMesh && o.geometry) o.geometry.dispose(); }); h.mat.dispose(); if(motivo) X.msg("info", "O holograma " + h.nome.split(" ")[0] + " se desfaz (" + motivo + ")."); }
  const hostis = () => X.S.alvos.filter(a => !a.morto && (a.tipo === "inimigo" || a.tipo === "guardiao"));
  function feixe(h, alvo, cor){ const p = alvo.pos(), o = h.root.position, y0 = o.y + 1.6 * U, y1 = (p.y ?? X.chao(p.x, p.z)) + 1.4 * U, L = Math.hypot(p.x - o.x, y1 - y0, p.z - o.z) || 1;
    const m = new Mesh(new CylinderGeometry(.09 * U, .09 * U, L, 6, 1, true), new MeshBasicMaterial({ color: cor, transparent: true, opacity: .9, blending: AdditiveBlending, depthWrite: false })); m.position.set((o.x + p.x) / 2, (y0 + y1) / 2, (o.z + p.z) / 2); m.lookAt(p.x, y1, p.z); m.rotateX(Math.PI / 2); S.g.add(m); X.S.fx.push({ t: 0, vida: .25, g: m, apaga: true }); X.luzFx(p.x, y1, p.z, cor, 5, 10 * U, .25); }
  function tickHolos(dt, J){ const dd = d(); const foco=S.focoT>0&&S.foco&&!S.foco.morto&&X.S.alvos.includes(S.foco)?S.foco:null; const H = hostis();
    scan.offset.y = (scan.offset.y + dt * .6) % 1;
    S.holos = S.holos.filter((h, i) => { h.t += dt; h.cdAtaque -= dt; if(h.t > h.vida){ some(h, "tempo esgotado"); return false; } if(S.energia <= 0){ some(h, "energia acabou"); return false; }
      h.mat.opacity = .45 + .2 * Math.sin(h.t * 23 + h.fase) + (Math.random() < .04 ? .3 : 0); const alt = h.anima ? h.anima(h, dt) : 0;
      const pos = h.root.position;
      /* área de busca: clones vasculham ~50 m em volta do Pit, cada um no seu lado; os outros seguem o Pit */
      const centro = h.tipo === "clone" ? { x: J.x + Math.sin(h.setor + Math.sin(h.t * .25 + h.rodada) * .9) * 22 * U, z: J.z + Math.cos(h.setor + Math.sin(h.t * .25 + h.rodada) * .9) * 22 * U } : null;
      const busca = (h.tipo === "clone" ? 50 : dd.holoAlcanceM * 1.5) * U;
      let alvo = foco; if(!alvo){ let md = busca; for(const a of H){ const p = a.pos(), dist = Math.hypot(p.x - (centro ? J.x : pos.x), p.z - (centro ? J.z : pos.z)); if(dist < md){ md = dist; alvo = a; } } }
      const distancia = h.tipo === "clone" || h.tipo === "tupa" ? 12 * U : 1.6 * U;           // clones e Tupã atacam de longe
      const dest = alvo ? alvo.pos() : centro || { x: J.x + Math.sin(J.yaw + Math.PI + ((i % 5) - 2) * .6) * 4 * U, z: J.z + Math.cos(J.yaw + Math.PI + ((i % 5) - 2) * .6) * 4 * U };
      const dx = dest.x - pos.x, dz = dest.z - pos.z, dist = Math.hypot(dx, dz), parar = alvo ? distancia : 1.5 * U;
      if(dist > parar){ let v = dd.holoVelMS * U * (alvo ? 1.4 : 1) * (h.tipo === "clone" ? 2.2 : 1) * dt; if(h.impulso) v *= .5 + 1.1 * Math.max(0, Math.sin(h.t * 2.6 + h.fase)); const k = Math.min(1, v / dist); pos.x += dx * k; pos.z += dz * k; h.root.rotation.y = Math.atan2(dx, dz); h.pernas.forEach((p, q) => { if(p && p.rotation) p.rotation.x = Math.sin(h.t * 10 + q * Math.PI / 2) * .5; }); }
      else if(alvo && h.cdAtaque <= 0){ const bonus = alvo === foco ? dd.focoBonus : 1;
        if(h.tipo === "clone"){ h.cdAtaque = .9; feixe(h, alvo, h.clone.raio); if(alvo.dano) alvo.dano(dd.holoDano.humano * bonus); if(h.clone.poder === "veneno") alvo.encantado = Math.max(alvo.encantado || 0, .8); }
        else if(h.tipo === "tupa"){ h.cdAtaque = 1.4; const p = alvo.pos(); M.poderes?.relampago?.(p.x, p.z); if(alvo.dano) alvo.dano(dd.holoDano.assombracao * bonus); }
        else { h.cdAtaque = .8; if(alvo.dano) alvo.dano(dd.holoDano[h.tipo] * bonus); X.luzFx(alvo.pos().x, alvo.pos().y + 2 * U, alvo.pos().z, h.tipo === "lobo" ? 0x4fd8ff : 0xb44cff, 5, 8 * U, .2); } }
      pos.y = (mobilidade.voando()?J.y+(M.transformacao?.S.alt||0):X.chao(pos.x, pos.z)) + .15 * U + (alt ? alt * U : Math.sin(h.t * 3 + h.fase) * .08 * U);
      return true; }); }
  /* ---- hackear ---- */
  // Missões podem cadastrar portões/máquinas sem acoplar o poder ao módulo da missão.
  function registraHackeavel(id, alvo){ S.hackeaveis.set(id,alvo); return ()=>{S.hackeaveis.delete(id);registro.remove(id);}; }
  function alvoHack(J){
    const yaw=Number.isFinite(J.camYaw)?J.camYaw+Math.PI:J.yaw;
    const candidatos=[...S.hackeaveis].map(([id,o])=>({id,o,pos:typeof o.pos==="function"?o.pos():o.pos}));
    M.lugares?.S?.vivos?.forEach((v,id)=>{
      const o=v.o;if(!o)return;
      if(o.abre && !o.S?.aberta && o.entrada)candidatos.push({id,o,pos:{x:o.entrada[0],z:o.entrada[1]},portao:true});
      else if(["fabrica","vila-ouro-verde"].includes(id)&&o.g&&v.it?.centro)candidatos.push({id,o,pos:{x:v.it.centro[0],z:v.it.centro[1]}});
    });
    return candidatos.filter(c=>{if(!c.pos||c.o.g?.userData.hack)return false;const dx=c.pos.x-J.x,dz=c.pos.z-J.z;c.dist=Math.hypot(dx,dz);return c.dist<=d().hackM*U && (c.dist<.01 || (dx*Math.sin(yaw)+dz*Math.cos(yaw))/c.dist>=Math.cos(d().cone*Math.PI/180));}).sort((a,b)=>a.dist-b.dist)[0];
  }
  function hackeia(J){if(!ativo())return false;sincronizaLegados();registro.atualiza(0);const ok=hackNano.aciona();if(!ok){mobilidade.eventos.emite('hacking:bloqueado');M.ctx?.mostraAviso('Mire um dispositivo eletrônico virtual ou aguarde o retorno de um pelotão');}return ok;}
  /* ---- parar o tempo ---- */
  const el = () => M.renderer && M.renderer.domElement;
  function paraTempo(){ if(!ativo())return false; if(S.cdTempo > 0 || S.parado > 0){ if(M.ctx) M.ctx.mostraAviso("Parar o tempo: recarga " + Math.ceil(S.cdTempo) + " s"); return; } mobilidade.eventos.emite('ataque:ativacao',{tipo:'tempo'});S.parado = d().pararSeg; S.cdTempo = d().pararRecarga; M.congelado = true; S.filtro0=el()?.style.filter||""; S.transform0=el()?.style.transform||""; if(el()) el().style.filter = "saturate(.35) contrast(1.12)"; X.msg("sobrenatural", "O CardPuter congela o tempo por " + d().pararSeg + " s: aves, água, partículas e inimigos param — só o Pit se move."); if(M.ctx) M.ctx.mostraAviso("TEMPO PARADO"); }
  function liberaTempo(){ mobilidade.eventos.emite('ataque:encerramento',{tipo:'tempo'});M.congelado = false; S.parado = 0; const e = el(); if(e){ e.style.filter = S.filtro0 || ""; e.style.transform = S.transform0 || ""; } X.msg("info", "O tempo volta a correr."); }
  /* A armadura substitui as malhas do uniforme, mantendo o esqueleto de animação. */
  function veste(A0){const A=A0||avatar();if(!A?.av)return;const v=visualPitDe(A.av);v?.forma(true);if(!A0)S.arm=v;}
  function despe(){S.arm?.forma(false);S.arm=null;}
  const vesteEm=av=>{const v=visualPitDe(av);v?.forma(true);v?.tick(.4,S.energia/EMAX*100,S.tipo);};
  const despeEm=av=>visualPitDe(av)?.forma(false);
  const corpo=tipo=>tipo==="assombracao"?corpoAssombracao(0xb44cff):tipo==="tupa"?corpoTupa():tipo==="clone"?corpoClone(0):tipo==="humano"?corpoHumano(0x4fd8ff):corpoLobo(0x4fd8ff);
  function aoTransformar(id, on){ if(id !== "pit") return; S.ativo = on; if(on){ S.energia = EMAX; veste(); } else {VOO.plasma.reset();escudo.cancela();hackNano.recolhe();if(VOO.S.enxame.length&&mobilidade.S.voando)mobilidade.eventos.emite('enxame:recolhimento'); mobilidade.desliga();S.foco=null;S.focoT=0;despe(); S.holos.forEach(h => some(h, null)); S.holos = []; if(M.congelado) liberaTempo(); } }
  function tecla(e){ if(!podeControlar() || e.repeat || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false; const J = M.jogador(), k = d().teclas; if(!J) return false;observacao.interrompe();
    if(mobilidade.tecla(e)||VOO.tecla(e)) return true;
    if(!M.ctx?.toque&&['Digit2','Numpad2'].includes(e.code)){e.preventDefault();M.ctx?.mostraAviso('Decole para usar Mach 3 · segure 2');return true;}
    if(e.code==="KeyG"){e.preventDefault();return mobilidade.voo();}
    if(e.code==="KeyQ"){e.preventDefault();if(VOO.S.enxameEstado==='formacao')VOO.enxame(J);else projeta(J,d());return true;}
    if([k.tipo,"KeyY","Digit1"].includes(e.code)){ e.preventDefault(); S.tipo = TIPOS[(TIPOS.indexOf(S.tipo) + 1) % TIPOS.length];mobilidade.eventos.emite('holograma:troca',{tipo:S.tipo}); M.ctx?.mostraAviso("Holograma escolhido: " + NOME_TIPO[S.tipo] + " (Q projeta)"); return true; }
    if(e.code==='KeyF'){e.preventDefault();return escudo.ativa();}if(["KeyR","KeyU"].includes(e.code)){e.preventDefault();hackeia(J);return true;} if(["KeyT","KeyI"].includes(e.code)){ e.preventDefault(); paraTempo(); return true; } return false; }
  function tick(dt){ S.t += dt;escudo.tick(dt);sincronizaLegados();hackNano.tick(dt);escudoVisual.tick();S.proximaMira=(S.proximaMira||0)-dt;if(S.proximaMira<=0){S.proximaMira=.15;S.miraNanoAtual=ativo()?miraNano():null;}hackVisual.tick(dt,S.miraNanoAtual);observacao.tick(dt); S.cdHack=Math.max(0,S.cdHack-dt);S.focoT=Math.max(0,S.focoT-dt);if(S.focoT===0||S.foco?.morto)S.foco=null; S.cdTempo = Math.max(0, S.cdTempo - dt); if(S.parado > 0){ S.parado -= dt; const e = el(); if(e) e.style.transform = Math.random() < .12 ? "translateX(" + ((Math.random() - .5) * 4).toFixed(1) + "px)" : ""; if(S.parado <= 0) liberaTempo(); }
    S.hacks = S.hacks.filter(h => { h.t -= M.congelado ? 0 : dt; if(h.t <= 0){ mobilidade.eventos.emite('ataque:encerramento',{tipo:'hack'});h.luzes.forEach(([n, v, em]) => { if(em) n.emissiveIntensity = v; else n.intensity = v; }); if(h.g) h.g.userData.hack = false; h.restaura?.(); X.msg("info", "Os sistemas hackeados voltam a funcionar."); return false; } return true; });
    controle();
    if(!S.ativo){VOO.retornaPose(dt);return;}
    const J=M.jogador();
    if(!M.congelado){S.energia=Math.max(0,Math.min(EMAX,S.energia+(S.holos.length?-d().holoConsumoSeg*S.holos.length:d().holoRecarga)*dt));if(J)tickHolos(dt,J);}
    if(!S.arm&&ativo())veste();S.arm?.tick(dt,S.energia/EMAX*100,S.tipo); VOO.tick(dt);

  }

  const info = () => (ativo() ? "Pit: G voo · Q holograma (" + NOME_TIPO[S.tipo] + ") " + S.holos.length + " ativos" + (S.foco?" · foco "+S.foco.nome:"") + " · energia " + Math.round(S.energia) + "/" + EMAX + " · " + d().teclas.tipo.replace(/^(Key|Digit)/, "") + " tipo · " + d().teclas.hack.replace(/^(Key|Digit)/, "") + " hackear · " + d().teclas.tempo.replace(/^(Key|Digit)/, "") + " parar tempo" + (S.parado > 0 ? " (PARADO " + S.parado.toFixed(1) + ")" : S.cdTempo > 0 ? " (" + Math.ceil(S.cdTempo) + ")" : "") : "");
  function podeControlar(){return !M.transicaoTemporal && ativo() && (!M.andando || M.andando()) && !M.personagens?.S?.tela && !M.missoes?.S.painel && !M.missoes?.S.aberta && !M.gente?.dialogoAberto?.() && !M.ctx?.construindo?.() && !M.H?.andarMod?.emCinema?.() && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"");}
  let inicio=null, botoes=[];
  const down=e=>{if(e.button===0&&e.pointerType!=="touch"&&podeControlar())inicio={x:e.clientX,y:e.clientY,t:performance.now()};};
  const up=e=>{const p=inicio;inicio=null;if(p&&e.button===0&&podeControlar()&&performance.now()-p.t<500&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<6)M.poderes?.usa();};
  const canvas=el();canvas?.addEventListener("pointerdown",down);canvas?.addEventListener("pointerup",up);
  function controle(){const pad=typeof navigator!=="undefined"?navigator.getGamepads?.()?.find(p=>p?.connected && p.mapping==="standard"):null;const novos=pad?pad.buttons.map(b=>b.pressed):[];if(podeControlar()&&pad){const J=M.jogador();if(novos[7]&&!botoes[7])M.poderes?.usa();for(const [i,code]of [[5,d().teclas.tipo],[4,d().teclas.hack],[3,d().teclas.tempo]])if(novos[i]&&!botoes[i])tecla({code,preventDefault(){}});}botoes=novos;}
  function dispose(){hackNano.limpa();hackVisual.dispose();escudoVisual.dispose();mobilidade.dispose();VOO.dispose();aoTransformar("pit",false);canvas?.removeEventListener("pointerdown",down);canvas?.removeEventListener("pointerup",up);S.hacks.forEach(h=>{h.luzes.forEach(([n,v,em])=>{if(em)n.emissiveIntensity=v;else n.intensity=v;});if(h.g)h.g.userData.hack=false;h.restaura?.();});S.hacks=[];S.hackeaveis.clear();scan.dispose();}
  return { observacao,escudo,hackNano,hackVisual,miraNano,controlavel:podeControlar,vooAura: () => VOO.aura(), vooPoderes: VOO, mobilidade,voo:mobilidade.voo,voando:mobilidade.voando,projeta, hackeia, alvoHack, registraHackeavel, paraTempo, liberaTempo, tecla, tick, aoTransformar, info, S, vesteEm, despeEm, corpo, controle, dispose };
}

import {criarPosturaVooPit, EIXOS_PIT} from './pit-postura.js';
import { Quaternion as QuatGiro } from 'three';
import {lePilotagem} from '../../pilotagem.js';
import {criarPlasmaPit} from './pit-plasma.js';
import {criarRastrosPit} from './pit-rastros.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { InstancedMesh, Matrix4, Ray, Box3, Group, Mesh, SphereGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, MeshBasicMaterial, MeshStandardMaterial, AdditiveBlending, DoubleSide, RingGeometry, PointLight, Points, PointsMaterial, BufferGeometry, BufferAttribute, TubeGeometry, CatmullRomCurve3, Vector3 } from "three";
import { alvosEmCone } from "./combate.js";
import { U } from "../config.js";

/* Voo de Pit: W/S altitude · setas direcionam · E turbo 3×.
   Q invoca/lança o enxame, 1 escolhe o poder. Espaço acelera até 4.000 km/h e aumenta as chamas.
   Efeito supersônico acima de 1.200 km/h; aura ramificada em geometria reutilizada. */
export function criarPitVoo(M, X, P){
  const S = { pitch: 0, aura: false, enxame: [], aviao: null, drones: [], caes: [], scans: [], jatos: null, auraFx: null, t: 0 };
  const G = new Group(); G.name = "pit-voo"; M.cen.grupo.add(G);
  const rastros=criarRastrosPit(G);
  const plasma = criarPlasmaPit(G);
  const direcaoMach = new Vector3();
  const energiaGeo=new BufferGeometry(),energiaPos=new Float32Array(24*3);energiaGeo.setAttribute('position',new BufferAttribute(energiaPos,3));const energia=new Points(energiaGeo,new PointsMaterial({color:0x8defff,size:.10*U,transparent:true,opacity:.7,blending:AdditiveBlending,depthWrite:false}));energia.frustumCulled=false;G.add(energia);
  const ar=new Mesh(new RingGeometry(.85,1,28),new MeshBasicMaterial({color:0xa2eaff,transparent:true,opacity:0,side:DoubleSide,depthWrite:false}));ar.rotation.x=-Math.PI/2;G.add(ar);
  function decolagemFx(A){const V=P.mobilidade.S,on=voando()&&V.decolando;energia.visible=ar.visible=on;if(!on)return;const p=V.potencia;for(let i=0;i<24;i++){const a=i*2.4+S.t*1.6,r=(.3+(i%5)/5)*p*1.7*U;energiaPos.set([Math.sin(a)*r,((i/24+S.t*.8)%1)*1.6*U,Math.cos(a)*r],i*3);}energiaGeo.attributes.position.needsUpdate=true;energia.position.copy(A.av.position);const J=J0();ar.position.set(J.x,M.cen.chao(J.x,J.z,1e9)+.04*U,J.z);ar.scale.setScalar((1+(S.t*2%1)*2.5)*U);ar.material.opacity=Math.max(0,.3*p*(1-V.alturaM/8));}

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
    for(const a of hostis()){ const p = a.pos(); if(Math.hypot(p.x-x,(p.y??X.chao(p.x,p.z))+1.2*U-y,p.z-z) < (r + (a.raioM || 1)) * U){ if(a.dano) a.dano(1); else a.aoFlecha?.({ danoInimigo: 1 }); } } }

  /* ---------- jatos azul-violeta (botas e palmas) e aura ---------- */
  function rig(){ const am = M.H && M.H.andarMod, A = am && am.avatar ? am.avatar() : (M.ctx && M.ctx.avatar ? M.ctx.avatar() : null); return A && A.av ? A : null; }
  function criaJatos(A){ const peças = []; const jato = (pai, y, esc) => { const g = new Group(); g.userData.efeito = true; g.position.y = y; pai.add(g);
      const n = new Mesh(new ConeGeometry(.22 * esc, 1.6 * esc, 10, 1, true), new MeshBasicMaterial({ color: 0x7a5cff, transparent: true, opacity: .85, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })); n.rotation.x = Math.PI; n.position.y = -.8 * esc; g.add(n);
      const c = new Mesh(new ConeGeometry(.1 * esc, 1.0 * esc, 8, 1, true), new MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: .95, blending: AdditiveBlending, depthWrite: false })); c.rotation.x = Math.PI; c.position.y = -.5 * esc; g.add(c);
      const l = new PointLight(0x6a7cff, 0, 6 * U); g.add(l); peças.push({ g, n, c, l,yn:n.position.y,yc:c.position.y }); return g; };
    A.pernasA.joelho.forEach(j => jato(j, -1.05, 1.3)); [A.bD.mao, A.bE.mao].forEach(m => jato(m, -.55, .8));
    /* aura azul + choquinhos violeta */
    const aura = new Mesh(new SphereGeometry(1, 18, 12), new MeshBasicMaterial({ color: 0x3a8cff, transparent: true, opacity: .18, blending: AdditiveBlending, depthWrite: false })); aura.scale.set(1.6, 3.2, 1.6); aura.position.y = 2.4; aura.userData.efeito = true; A.av.add(aura);
    const choques=[];
    for(let k=0;k<6;k++){const partes=[],base=[];for(let i=0;i<6;i++)base.push(new Vector3(Math.sin(i*2.4+k)*.30,.35+i*.72,Math.cos(i*1.8+k)*.22));
      const ramo=(pts,r)=>partes.push(new TubeGeometry(new CatmullRomCurve3(pts),8,r,4,false));ramo(base,.024);
      for(let j=1;j<5;j++){const a=base[j],s=j%2?1:-1,b=a.clone().add(new Vector3(s*.42,.3,.12)),c=b.clone().add(new Vector3(s*.32,.25,-.16));ramo([a,b,c],.010);for(const q of [-1,1])ramo([b,b.clone().add(new Vector3(q*.22,.24,.20)),c.clone().add(new Vector3(q*.30,.30,.20))],.0035);}
      const m=new Mesh(mergeGeometries(partes),new MeshBasicMaterial({color:0xc070ff,transparent:true,opacity:1,blending:AdditiveBlending,depthWrite:false}));partes.forEach(g=>g.dispose());m.position.set(Math.sin(k)*1.15,0,Math.cos(k)*1.15);m.userData.efeito=true;A.av.add(m);choques.push(m);
    }
    S.jatos = { peças, av: A.av }; S.auraFx = { aura, choques }; jatosVis(0); auraVis(false); }
  function jatosVis(k){ if(!S.jatos) return; S.jatos.peças.forEach((p, i) => { p.g.visible = k > .02; const f = .7 + .3 * Math.sin(S.t * 40 + i); p.n.scale.set(1, k * f * (i < 2 ? 1.4 : 1), 1); p.c.scale.set(1, k * f, 1);p.n.position.y=p.yn*k*f*(i<2?1.4:1);p.c.position.y=p.yc*k*f; p.l.intensity = Math.min(4,3*k); }); }
  function auraVis(on){ if(!S.auraFx) return; S.auraFx.aura.visible = on; S.auraFx.choques.forEach(c => c.visible = on); }
  function animaAura(on=S.aura){if(!on||!S.auraFx)return;S.auraFx.aura.material.opacity=.14+.06*Math.sin(S.t*6);S.auraFx.choques.forEach((c,k)=>{c.rotation.y=S.t*.8+k;c.rotation.z=Math.sin(S.t*2+k)*.12;c.material.opacity=.45+.5*Math.abs(Math.sin(S.t*17+k*2.3));});}


  /* ---------- animação visual, separada do jogador físico e da câmera ---------- */
  const postura=criarPosturaVooPit(),qGiro=new QuatGiro();let rigPostura=null,rumoRig=0;
  let rotacoesVoo=new WeakMap();const rotSuave=(g,x,y,z,dt)=>{let r=rotacoesVoo.get(g);if(!r){r=g.rotation.clone();rotacoesVoo.set(g,r);}const k=1-Math.exp(-dt*7);r.x+=(x-r.x)*k;r.y+=(y-r.y)*k;r.z+=(z-r.z)*k;g.rotation.copy(r);};
  function limpaPostura(){if(rigPostura){rigPostura.av.rotation.set(0,rumoRig,0);rigPostura.cab.rotation.x=0;}rigPostura=null;postura.reset();rotacoesVoo=new WeakMap();S.animandoVoo=false;S.pitch=S.roll=S.aerodinamica=0;}
  function aplicaCorpo(A,J,dt,on){
    if(rigPostura&&rigPostura!==A)limpaPostura();rigPostura=A;
    const prefs=M.H?.andarMod?.pilotagem?.()||lePilotagem(),V=P.mobilidade.S;
    const Q=postura.tick(dt,{x:J.x/U,y:(J.y+(M.transformacao?.S.alt||0))/U,z:J.z/U,yaw:J.yaw,velocidadeMS:(J.vel||0)/U,verticalMS:V.verticalMS,voando:on,decolando:V.decolando,fase:V.fase},prefs);
    rumoRig=Q.rumo;S.pitch=Q.inclinacao;S.roll=Q.roll;S.aerodinamica=Q.aero;
    // A.av é a raiz VISUAL. Colisão, velocidade, posição física e câmera usam J/W.
    /* GIRO DO CORPO (pedido do Lucas): D gira no sentido horário, A no anti-horário, em volta do eixo cabeça–pés, enquanto segura; não muda a curva. Ao soltar, volta devagar. */
    { const g = on && P.mobilidade.giro ? P.mobilidade.giro() : 0; if(g) S.giroAng = (S.giroAng || 0) - g * 3.4 * dt; else if(S.giroAng){ let a = ((S.giroAng % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; a *= Math.exp(-dt * 3.5); S.giroAng = Math.abs(a) < .002 ? 0 : a; } }
    A.av.rotation.order='YXZ';A.av.quaternion.copy(Q.quaternion);if(S.giroAng)A.av.quaternion.multiply(qGiro.setFromAxisAngle(EIXOS_PIT.longitudinal,S.giroAng));
    A.av.position.y=J.y+(M.transformacao?.S.alt||0)+Math.sin(S.pitch)*2.2;
    // O peito aponta para baixo; a cabeça olha ao longo do eixo de voo.
    rotSuave(A.cab,-Q.aero*Math.PI/2,0,0,dt);
    return Q;
  }
  function pose(dt){const A=rig(),J=J0();if(!A||!J){plasma.reset();return;}if(!S.jatos||S.jatos.av!==A.av)criaJatos(A);
    decolagemFx(A);const espaco=P.mobilidade.acelerando();S.chamaEspaco=espaco;
    if(!voando()){
      if(S.animandoVoo){aplicaCorpo(A,J,dt,false);for(const b of [A.bD,A.bE])for(const g of [b.pv,b.co]){const r=g.rotation;rotSuave(g,r.x,r.y,r.z,dt);}if(postura.neutra){S.animandoVoo=false;rotacoesVoo=new WeakMap();}}
      plasma.tick(dt,A,J,M.transformacao?.S.alt||0,false);
      jatosVis(espaco?1.8:0);auraVis(false);rastros.tick(dt,A,S.jatos.peças,0,espaco,false);return;
    }
    if(!S.animandoVoo){rotacoesVoo=new WeakMap();postura.reset();S.animandoVoo=true;}
    const Q=aplicaCorpo(A,J,dt,true),turbo=!!J.turboVoo,mov=Q.aero>.1,k=Q.aero;
    A.tronco.rotation.set(0,0,0);
    for(const q of A.pernasA.quadril){q.rotation.x=-.03*(1-k);q.rotation.z=0;}for(const j of A.pernasA.joelho)j.rotation.x=.06*(1-k);
    if(turbo){rotSuave(A.bD.pv,.15,0,-.18,dt);rotSuave(A.bE.pv,.15,0,.18,dt);rotSuave(A.bD.co,0,0,0,dt);rotSuave(A.bE.co,0,0,0,dt);}
    else if(mov){rotSuave(A.bD.pv,.35,0,-.35,dt);rotSuave(A.bE.pv,.35,0,.35,dt);rotSuave(A.bD.co,-.2,0,0,dt);rotSuave(A.bE.co,-.2,0,0,dt);}
    else{rotSuave(A.bD.pv,-.15,0,-.55,dt);rotSuave(A.bE.pv,-.15,0,.55,dt);rotSuave(A.bD.co,-.3,0,0,dt);rotSuave(A.bE.co,-.3,0,0,dt);}
    const kmh=Math.hypot((J.vel||0)/U,P.mobilidade.S.verticalMS)*3.6;S.kmh=kmh;S.chama=Math.min(12,(espaco?1.8:1)*(turbo?1:mov?.35:.15)*(1+Math.max(0,kmh-300)/500));S.chama*=P.mobilidade.S.potencia;jatosVis(S.chama);if(P.mobilidade.S.fase==='preparacao')A.tronco.rotation.x=-.12*P.mobilidade.S.potencia;auraVis(S.aura||turbo);animaAura(S.aura||turbo);A.av.updateMatrixWorld(true);direcaoMach.set(Math.sin(J.yaw||0)*(J.vel||0),P.mobilidade.S.verticalMS*U,Math.cos(J.yaw||0)*(J.vel||0)).normalize();
    rastros.tick(dt,A,S.jatos.peças,kmh,espaco,true,J.yaw||0,direcaoMach);
    plasma.tick(dt,A,J,M.transformacao?.S.alt||0,true);
  }
  function preparaChegadaTemporal(){
    plasma.reset();
    // Inicializa a pose sem deslocar a física nem alterar a câmera; o primeiro frame já é aerodinâmico.
    const A=rig(),J=J0();if(!A||!J)return;
    pose(0);const y=J.y+(M.transformacao?.S.alt||0);
    postura.prepara({x:J.x/U,y:y/U,z:J.z/U,yaw:J.yaw,voando:true,velocidadeMS:(J.vel||0)/U,verticalMS:0,fase:'voo',decolando:false},M.H.andarMod.pilotagem?.()||lePilotagem());
    pose(0);A.av.updateMatrixWorld(true);
    // Pré-preenche o rastro a partir dos propulsores reais, sem alocação de partículas novas.
    rastros.semeia?.(A,S.jatos.peças,J.yaw||0,8*U);
  }
  function retornaPose(dt){if(!S.animandoVoo)return;if(M.personagens?.ativo!=='pit'){limpaPostura();return;}pose(dt);jatosVis(0);auraVis(false);}

  /* ---------- Q: enxame de 50 microdrones-mosca explosivos ---------- */
  const corpoMosca = new SphereGeometry(.12 * U, 6, 4), matMosca = new MeshStandardMaterial({ color: 0x1a1d22, metalness: .7, roughness: .4, emissive: 0x2a60ff, emissiveIntensity: .6 }), asaMosca = new PlaneGeometry(.22 * U, .1 * U), matAsa = new MeshBasicMaterial({ color: 0x9ec8ff, transparent: true, opacity: .5, side: DoubleSide, depthWrite: false });
  const MAX_ENXAME_MS=200/3.6,ALCANCE_MIRA=500,raioMira=new Ray(),origemMira=new Vector3(),dirMira=new Vector3(),caixaAlvo=new Box3(),pontoMira=new Vector3(),matrizMosca=new Matrix4(),matrizAsa=new Matrix4();
  const moscas=new InstancedMesh(corpoMosca,matMosca,50),asas=new InstancedMesh(asaMosca,matAsa,100);moscas.count=asas.count=0;moscas.frustumCulled=asas.frustumCulled=false;G.add(moscas,asas);
  S.enxameEstado='inativo';S.mira={ponto:new Vector3(),alvo:null,distanciaM:ALCANCE_MIRA};let miraHud=null,proximaMira=0;
  const alturaPit=J=>(rig()?.av.position.y??(J.y+(M.transformacao?.S.alt||0)))+1.5*U;
  function atualizaMira(){
    const J=J0();if(!J)return;M.cam.getWorldPosition(origemMira);M.cam.getWorldDirection(dirMira);raioMira.set(origemMira,dirMira);
    const max=ALCANCE_MIRA*U;let melhor=null,custo=Infinity;
    for(const a of hostis()){if(a.g?.visible===false)continue;const p=alvoY(a),v=new Vector3(p.x,p.y,p.z).sub(origemMira),d=v.length(),ang=v.normalize().dot(dirMira);if(d<=max&&ang>.65){const c=(1-ang)*900+d/max;if(c<custo){melhor=a;custo=c;}}}
    let destino;
    if(melhor){const p=alvoY(melhor);destino=new Vector3(p.x,p.y,p.z);}
    else{
      destino=raioMira.at(max,new Vector3());let dist=max;
      // Terreno por marcha limitada, com refinamento na primeira interseção.
      let anterior=0;for(let i=1;i<=64;i++){const t=max*i/64,p=raioMira.at(t,pontoMira);if(p.y<=X.chao(p.x,p.z)){let lo=anterior,hi=t;for(let j=0;j<12;j++){const mid=(lo+hi)/2,q=raioMira.at(mid,pontoMira);if(q.y<=X.chao(q.x,q.z))hi=mid;else lo=mid;}dist=hi;destino=raioMira.at(dist,new Vector3());break;}anterior=t;}
      for(const c of M.cen.colisores||[]){if(c.ativo&&!c.ativo())continue;const h=X.chao((c.x0+c.x1)/2,(c.z0+c.z1)/2);caixaAlvo.min.set(c.x0,c.y0??h,c.z0);caixaAlvo.max.set(c.x1,c.y1??h+6*U,c.z1);const q=raioMira.intersectBox(caixaAlvo,pontoMira);if(q&&q.distanceTo(origemMira)<dist){dist=q.distanceTo(origemMira);destino=q.clone();}}
    }
    const posPit=new Vector3(J.x,alturaPit(J),J.z),alcance=destino.clone().sub(posPit);if(alcance.length()>max){destino.copy(posPit).add(alcance.setLength(max));melhor=null;}
    S.mira.alvo=melhor;S.mira.ponto.copy(destino);S.mira.distanciaM=Math.min(ALCANCE_MIRA,posPit.distanceTo(destino)/U);
    if(M.ui){if(!miraHud){miraHud=document.createElement('div');miraHud.dataset.hud='mira-enxame';miraHud.style.cssText='position:absolute;z-index:49;pointer-events:none;transform:translate(-50%,-50%);color:#b5e9ff;text-align:center;font:700 12px system-ui;text-shadow:0 1px 4px #000';M.ui.append(miraHud);}const q=destino.clone().project(M.cam);miraHud.style.left=(50+q.x*50)+'%';miraHud.style.top=(50-q.y*50)+'%';miraHud.innerHTML='<span style="font-size:32px">⊕</span><br>'+Math.round(S.mira.distanciaM)+' m · Q lançar';miraHud.style.color=melhor?'#ffcf68':'#b5e9ff';miraHud.style.display='block';}
  }
  function enxame(J){
    if(S.enxameEstado==='formacao'){atualizaMira();for(const m of S.enxame){m.alvo=S.mira.alvo;m.dest=S.mira.ponto.clone();m.vida=m.g.position.distanceTo(m.dest)/(MAX_ENXAME_MS*U)+6;m.t=0;}S.enxameEstado='ataque';if(miraHud)miraHud.style.display='none';X.msg('sobrenatural','Enxame lançado · até 200 km/h · alcance de mira 500 m');return true;}
    if(S.enxameEstado==='ataque'){M.ctx?.mostraAviso('O enxame está a caminho do alvo');return false;}
    const y=alturaPit(J);for(let i=0;i<50;i++){const g=new Group(),a=i*2.39996,r=(1+Math.sqrt(i/50)*3)*U;g.position.set(J.x+Math.sin(a)*r,y,J.z+Math.cos(a)*r);S.enxame.push({g,t:0,fase:a,raio:r,alvo:null,dest:null});}
    S.enxameEstado='formacao';atualizaMira();M.ctx?.mostraAviso('Enxame em formação na altura de Pit · Q lança no alvo da mira');return true;
  }
  function tickEnxame(dt){
    const J=J0();if(!J)return;
    if(!voando()){if(S.enxame.length)P.mobilidade.eventos.emite('enxame:recolhimento');S.enxame=[];S.enxameEstado='inativo';moscas.count=asas.count=0;if(miraHud)miraHud.style.display='none';return;}
    if(S.enxameEstado==='formacao'&&S.t>=proximaMira){proximaMira=S.t+.1;atualizaMira();}
    const impactos=[];S.enxame=S.enxame.filter(m=>{
      m.t+=dt;const p=m.g.position;let a;
      if(S.enxameEstado==='formacao')a={x:J.x+Math.sin(m.fase+S.t*.5)*m.raio,y:alturaPit(J),z:J.z+Math.cos(m.fase+S.t*.5)*m.raio};
      else{if(m.alvo&&!m.alvo.morto){const q=alvoY(m.alvo);m.dest.set(q.x,q.y,q.z);}a=m.dest;}
      const dx=a.x-p.x,dy=a.y-p.y,dz=a.z-p.z,d=Math.hypot(dx,dy,dz),passo=MAX_ENXAME_MS*U*dt;
      if(S.enxameEstado==='formacao'){
        const sy=Math.max(-passo,Math.min(passo,dy)),l=Math.hypot(dx,dz),horizontal=Math.sqrt(Math.max(0,passo*passo-sy*sy)),k=l>0?Math.min(1,horizontal/l):0;p.x+=dx*k;p.z+=dz*k;p.y+=sy;
      }else if(d>0){const k=Math.min(1,passo/d);p.x+=dx*k;p.y+=dy*k;p.z+=dz*k;}
      m.g.lookAt(a.x,a.y,a.z);m.g.updateMatrix();
      if(S.enxameEstado==='ataque'&&m.t>Math.min(180,m.vida||12))return false;
      if(S.enxameEstado==='ataque'&&d<=passo+U){if(impactos.length<4&&impactos.every(q=>q.distanceTo(p)>2*U))impactos.push(p.clone());return false;}return true;
    });
    impactos.forEach(p=>explosao(p.x,p.y,p.z,2.5));
    S.enxame.forEach((m,i)=>{moscas.setMatrixAt(i,m.g.matrix);for(const [j,lado]of [[0,-1],[1,1]]){matrizAsa.makeRotationZ(Math.sin(S.t*65+m.fase)*.6*lado);matrizAsa.setPosition(lado*.14*U,0,0);matrizMosca.multiplyMatrices(m.g.matrix,matrizAsa);asas.setMatrixAt(i*2+j,matrizMosca);}});
    moscas.count=S.enxame.length;asas.count=S.enxame.length*2;moscas.instanceMatrix.needsUpdate=asas.instanceMatrix.needsUpdate=true;
    if(!S.enxame.length)S.enxameEstado='inativo';
  }

  /* ---------- holograma do avião monomotor com .50 de verdade ---------- */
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

  /* ---------- drones reais com metralhadora ---------- */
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

  /* ---------- G: aura manual (E turbo) ---------- */
  function alternaAura(){ S.aura = !S.aura; M.ctx?.mostraAviso(S.aura ? (M.ctx?.toque ? "Aura azul ativada · Turbo prepara Mach 3" : "Aura azul ativada · 2 ativa Mach 3") : "Aura desligada"); X.msg("sobrenatural", S.aura ? "Uma aura azul envolve o Pit, com choquinhos violeta estalando pela armadura." : "A aura se apaga."); return true; }

  function tecla(e){ if(!voando()) return false; const J = J0(); if(!J) return false;
    /* G no ar (pedido do Lucas): UM toque liga/desliga a aura · DOIS toques rápidos desligam a aura e o Pit POUSA */
    if(e.code === "KeyG"){ e.preventDefault(); const ag = performance.now(); if(ag - (S.ultG || 0) < 420){ S.ultG = 0; S.aura = false; auraVis(false); P.mobilidade.voo(false); M.ctx?.mostraAviso("Aura desligada · pousando"); return true; } S.ultG = ag; alternaAura(); return true; }
    if(e.code === "KeyL"){ e.preventDefault(); P.mobilidade.voo(false); S.aura = false; return true; }

    return false; }
  /* VELOCÍMETRO DO VOO (pedido do Lucas): pequenino, ao lado do minimapa, números neon violeta; só aparece com o Pit voando */
  let vel = null, ultP = null, kmh = 0,rompeuSom=false;
  function velocimetro(dt){ const on = voando() && !!M.ui && (!M.andando || M.andando()); if(!vel && on){ if(!document.getElementById("cf-neon-css")){ const st = document.createElement("style"); st.id = "cf-neon-css"; st.textContent = "@keyframes cfNeon{0%,100%{text-shadow:0 0 4px #c77dff,0 0 10px #9d4edd,0 0 18px #7b2cbf}50%{text-shadow:0 0 6px #e0aaff,0 0 14px #c77dff,0 0 24px #9d4edd}}"; document.head.appendChild(st); }
      vel = document.createElement("div"); vel.dataset.hud = "velocimetro"; vel.setAttribute("aria-label", "Velocidade do voo");
      vel.style.cssText = "position:absolute;top:60px;z-index:29;pointer-events:none;min-width:58px;padding:4px 7px 3px;border-radius:9px;border:1px solid rgba(199,125,255,.55);background:rgba(10,4,20,.72);box-shadow:0 0 8px rgba(157,78,221,.45);text-align:center;font-family:ui-monospace,Consolas,monospace;color:#e9c8ff;";
      vel.innerHTML = '<div data-n style="font:800 19px/1 ui-monospace,Consolas,monospace;color:#f0d9ff;animation:cfNeon 1.6s ease-in-out infinite;letter-spacing:.04em">0</div><div style="font:700 8px/1.3 system-ui,sans-serif;color:#c77dff;letter-spacing:.12em">KM/H</div><div data-b style="height:3px;margin-top:2px;border-radius:2px;background:rgba(157,78,221,.25);overflow:hidden"><div data-f style="height:100%;width:0;background:linear-gradient(90deg,#7b2cbf,#e0aaff);box-shadow:0 0 6px #c77dff"></div></div>';
      M.ui.appendChild(vel); }
    if(!vel) return; vel.style.display = on ? "block" : "none"; if(!on){ ultP = null; return; }
    const col = M.ui.querySelector('[data-hud="mapa"]'); vel.style.right = ((col ? col.offsetWidth : 120) + 16) + "px";
    const J = J0(); if(J){ if(ultP && dt > 0){ const alt=J.y+(M.transformacao?.S.alt||0); const ms = Math.hypot(J.x - ultP[0], J.z - ultP[1], alt-ultP[2]) / U / dt; kmh += (ms * 3.6 - kmh) * Math.min(1, dt * 4); } ultP = [J.x, J.z, J.y+(M.transformacao?.S.alt||0)]; }
    vel.dataset.estagio=P.mobilidade.turbo()&&P.mobilidade.acelerando()?'mach3':P.mobilidade.acelerando()?'aceleracao':'normal';vel.querySelector("[data-n]").textContent = Math.round(kmh); if(kmh>=1200&&!rompeuSom){P.mobilidade.eventos.emite('onda:choque',{kmh});rompeuSom=true;}if(kmh<1100)rompeuSom=false;vel.querySelector("[data-f]").style.width = Math.min(100, kmh / 40) + "%"; }
  function tick(dt){ S.t += dt; pose(dt); velocimetro(dt); tickEnxame(dt); tickAviao(dt); tickDrones(dt); tickCaes(dt); tickScans(dt); if(!voando() && S.aura) S.aura = false; }
  function dispose(){limpaPostura();energiaGeo.dispose();energia.material.dispose();ar.geometry.dispose();ar.material.dispose();plasma.dispose();rastros.dispose();miraHud?.remove();moscas.dispose();asas.dispose();corpoMosca.dispose();asaMosca.dispose();matMosca.dispose();matAsa.dispose();G.removeFromParent(); vel?.remove(); vel = null; }
  return { S,preparaChegadaTemporal,postura,retornaPose,rastros,plasma,impacto:rastros.impacto, tick, tecla, enxame, aviao, drones, caes, alternaAura, aura: () => S.aura && voando(), voando, dispose };
}

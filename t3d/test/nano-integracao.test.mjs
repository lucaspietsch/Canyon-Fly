import {ataqueComputador} from '../src/teclado-combate.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,MeshStandardMaterial,PerspectiveCamera,Vector3,Quaternion} from 'three';
import {criarPit} from '../src/mundo/poderes/pit.js';import {criarStatus} from '../src/mundo/poderes/status.js';import {criarDispositivos} from '../src/mundo/nano/dispositivos.js';import {U} from '../src/mundo/config.js';
function ambiente(){const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},arc(){},fill(){},clearRect(){}};globalThis.document={activeElement:{tagName:'BODY'},createElement:()=>({width:0,height:0,getContext:()=>ctx}),hidden:false};const av=new Group(),tronco=new Group(),cab=new Group(),grupo=new Group();av.add(tronco,cab,grupo);const braco=()=>{const pv=new Group(),co=new Group(),mao=new Group();tronco.add(pv);pv.add(co);co.add(mao);return{pv,co,mao};},pernasA={grupo,quadril:[new Group(),new Group()],joelho:[new Group(),new Group()]};pernasA.quadril.forEach((p,i)=>{grupo.add(p);p.add(pernasA.joelho[i]);});const A={av,tronco,cab,bD:braco(),bE:braco(),pernasA},J={x:0,y:0,z:0,yaw:0,camYaw:0,vel:0},keys=new Set(),canvas=new EventTarget();canvas.style={};const M={cam:new PerspectiveCamera(),personagens:{ativo:'pit'},transformacao:{S:{alt:0,alvoAlt:0},ativa:()=>true},H:{andarMod:{avatar:()=>A,teclas:keys,emCinema:()=>false}},cen:{grupo:new Group(),chao:()=>0,chaoNivel:0,extraChao:{}},ctx:{mostraAviso(){},toque:true},renderer:{domElement:canvas},jogador:()=>J,andando:()=>true,eletronica:criarDispositivos(),missoes:{S:{},emite(){}}};M.cen.grupo.add(av);const X={S:{alvos:[],fx:[]},chao:()=>0,msg(){},luzFx(){}};const P=criarPit(M,X);M.poderes={pit:P,S:{}};M.status=criarStatus(M);P.aoTransformar('pit',true);const tick=n=>{for(let i=0;i<n;i++){M.eletronica.atualiza(.02);P.tick(.02);}};return{M,P,J,A,keys,tick};}
test('Integração real Pit/Three: escudo articulado intercepta dano, hacking anima 30 drones sem alterar o enxame ou controles',()=>{const{M,P,A,keys,tick}=ambiente();let pausado=false,hackeado=0;const g=new Mesh(new BoxGeometry(3,3,3),new MeshStandardMaterial());g.position.set(0,U,-20*U);M.cen.grupo.add(g);P.registraHackeavel('sistema',{g,nome:'Sistema de missão',pos:()=>g.position,eletronico:true,pausar:v=>pausado=v,hackear:()=>hackeado++});const tecla=code=>P.tecla({code,preventDefault(){}});assert.ok(tecla('KeyF'));tick(24);assert.ok(P.escudo.protegido());const vida=M.status.S.vida;M.status.dano(100,{ponto:{x:0,y:3,z:0}});assert.equal(M.status.S.vida,vida);let hex=0;A.av.traverse(o=>{if(o.name==='nano-escudo-hexagonal'){hex++;assert.ok(o.visible);assert.ok(o.geometry.attributes.position.count>0);}});assert.ok(hex>=6);keys.add('Space');assert.ok(tecla('KeyR'));tick(10);assert.equal(P.hackVisual.portas.length,2);assert.ok(P.hackVisual.portas.every(p=>p.porta.rotation.x<-.1));tick(110);assert.ok(P.hackVisual.portas.every(p=>p.porta.rotation.x>-.1));assert.equal(P.hackVisual.corpos.count,30);assert.equal(P.hackNano.S.pelotoes.length,3);assert.ok(keys.has('Space'));assert.equal(P.vooPoderes.S.enxame.length,0);assert.ok(tecla('KeyR'));tick(200);assert.equal(P.hackNano.S.pelotoes[0].estado,'hackeando');assert.equal(pausado,true);assert.equal(hackeado,1);tick(1600);assert.equal(pausado,false);assert.equal(P.hackNano.S.pelotoes[0].estado,'armazenado');assert.equal(P.hackVisual.corpos.count,20);assert.ok(keys.has('Space'));assert.equal(P.vooPoderes.S.enxame.length,0);P.dispose();assert.equal(M.eletronica.afetados.size,0);delete globalThis.document;});

test('Postura aérea converge apesar da pose terrestre escrever nos mesmos braços a cada quadro',()=>{const{M,P,J,A,keys}=ambiente();P.voo(true);keys.add('Space');J.vel=4000/3.6*U;J.avancoVoo=true;J.turboVoo=true;P.mobilidade.S.decolando=false;P.mobilidade.S.fase='voo';for(let i=0;i<100;i++){J.z+=J.vel*.02;A.bD.pv.rotation.set(-.9,0,-.14);A.bE.pv.rotation.set(-.9,0,.14);P.tick(.02);}assert.ok(A.bD.pv.rotation.x>.14&&A.bD.pv.rotation.x<.16);assert.ok(Math.abs(A.bD.co.rotation.x)<.01);assert.ok(A.av.rotation.x>1.4);P.dispose();delete globalThis.document;});


test('Integração visual: curvas ascendentes/descendentes rolam corpo, cabeça e jatos sem alterar física ou câmera',()=>{
 for(const curva of [-.6,.6])for(const vertical of [-20,20]){
  const{M,P,J,A,keys}=ambiente();P.voo(true);P.mobilidade.S.decolando=false;P.mobilidade.S.fase='voo';P.mobilidade.S.verticalMS=vertical;keys.add('Space');J.vel=90*U;J.avancoVoo=true;J.turboVoo=true;const camQ=M.cam.quaternion.clone(),camP=M.cam.position.clone();
  for(let i=0;i<300;i++){J.yaw+=curva*.02;J.camYaw=J.yaw+Math.PI+(i>150?Math.PI:0);J.x+=Math.sin(J.yaw)*J.vel*.02;J.z+=Math.cos(J.yaw)*J.vel*.02;M.transformacao.S.alt+=vertical*U*.02;A.av.position.set(J.x,J.y+M.transformacao.S.alt,J.z);A.av.rotation.y=J.yaw;A.cab.rotation.x=0;A.bD.pv.rotation.x=-.8;A.bE.pv.rotation.x=.8;const antes={...J};P.tick(.02);assert.deepEqual(J,antes);}
  const V=P.vooPoderes.postura.S,q=A.av.getWorldQuaternion(new Quaternion()),cab=A.cab.getWorldQuaternion(new Quaternion()),olhar=new Vector3(0,0,1).applyQuaternion(cab),eixo=new Vector3(0,1,0).applyQuaternion(q);
  assert.ok(olhar.dot(eixo)>.999);assert.ok(new Vector3(0,0,1).applyQuaternion(q).y<-.7);assert.equal(Math.sign(V.roll),-Math.sign(curva));assert.equal(Math.sign(eixo.y),Math.sign(vertical));assert.ok(Math.abs(V.roll)<=Math.PI/4);
  const jato=P.vooPoderes.S.jatos.peças[0].g,tras=new Vector3(0,-1,0).applyQuaternion(jato.getWorldQuaternion(new Quaternion()));assert.ok(tras.dot(eixo)<-.999);
  assert.ok(M.cam.position.equals(camP));assert.equal(M.cam.quaternion.angleTo(camQ),0);P.dispose();delete globalThis.document;
 }
});

test('Pouso e retorno humano continuam a animação até neutralizar sem deixar postura de voo presa',()=>{
 const{M,P,J,A,keys}=ambiente();P.voo(true);P.mobilidade.S.decolando=false;P.mobilidade.S.fase='voo';keys.add('Space');J.vel=90*U;J.avancoVoo=true;J.turboVoo=true;
 for(let i=0;i<180;i++){J.z+=J.vel*.02;A.av.position.set(J.x,J.y,J.z);P.tick(.02);}const antes=P.vooPoderes.S.aerodinamica;assert.ok(antes>.99);P.aoTransformar('pit',false);J.vel=0;keys.clear();P.tick(.02);assert.ok(P.vooPoderes.S.aerodinamica>0&&P.vooPoderes.S.aerodinamica<antes);
 for(let i=0;i<300;i++){A.av.position.set(J.x,J.y,J.z);P.tick(.02);}assert.ok(P.vooPoderes.postura.neutra);assert.ok(new Vector3(0,1,0).applyQuaternion(A.av.quaternion).y>.9999);assert.ok(P.vooPoderes.S.jatos.peças.every(p=>!p.g.visible));P.dispose();delete globalThis.document;
});


test('PIT real recebe E como Nano Shield e 2 como Mach 3 enquanto voa',()=>{
 const {M,P,tick}=ambiente();M.ctx.toque=false;P.voo(true);
 const e=ataqueComputador({code:'KeyE',preventDefault(){}},'pit');
 assert.ok(P.tecla(e));tick(24);assert.ok(P.escudo.protegido());assert.equal(P.mobilidade.turbo(),false);
 assert.ok(P.tecla({code:'Digit2',preventDefault(){}}));assert.ok(P.mobilidade.turbo());
 assert.equal(P.tecla(ataqueComputador({code:'KeyU'},'pit')),false);
 assert.ok(P.hackNano.S.pelotoes.every(p=>p.estado==='armazenado'));
 P.dispose();delete globalThis.document;
});

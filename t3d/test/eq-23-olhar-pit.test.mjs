import test from 'node:test';import assert from 'node:assert/strict';
import {Group,PerspectiveCamera} from 'three';
import {criarObservacaoPit} from '../src/mundo/nano/observacao.js';
import {Animal} from '../src/mundo/fauna/animal.js';
import {U} from '../src/mundo/config.js';
/* Pit parado em (0,0,0) olhando para +z; câmera atrás dele. `poe` coloca o alvo e devolve a função que o anda em x. */
function cena(poe){
 const J={x:0,y:0,z:0,yaw:0,vel:0},cam=new PerspectiveCamera(60,1.6,.1,2000);cam.position.set(0,3*U,-8*U);cam.lookAt(0,U,20*U);cam.updateMatrixWorld(true);
 const M={cam,H:{andarMod:{emCinema:()=>false}},jogador:()=>J,personagens:{ativo:'pit'},cen:{grupo:new Group(),colisores:[],chao:()=>0},poderes:{pit:{voando:()=>false,S:{focoT:0}}},fauna:{animais:[],aves:{lista:[]}},npcsCentro:{S:{pessoas:[]}},gente:{observaveis:()=>[]},transito:{S:{carros:[]}}};
 const A={cab:new Group(),tronco:new Group()},O=criarObservacaoPit(M,()=>A),anda=poe(M);
 return{A,O,roda(seg){for(let t=0;t<seg;t+=.05){anda(t);O.tick(.05);}}};
}
// O protótipo real de Animal: `pos` é getter do THREE.Vector3 do corpo.
const animal=(id,z)=>{const a=Object.create(Animal.prototype);Object.assign(a,{id,rig:{root:new Group(),ombro:.8},escala:1,x:0,z,fim:false});a.rig.root.position.set(0,0,z);return a;};
const FONTES={
 animal:M=>{const a=animal('veado',10*U);M.fauna.animais.push(a);return t=>{a.rig.root.position.x=5*U+t*.3*U;};},
 pessoa:M=>{const b={id:'passeante-1',x:0,y:0,z:10*U};M.npcsCentro.S.pessoas.push(b);return t=>{b.x=5*U+t*.3*U;};},
 visitante:M=>{const b={x:0,y:0,z:10*U};M.gente.observaveis=()=>[b];return t=>{b.x=5*U+t*.3*U;};},
 ave:M=>{const b={esp:'gralha',x:0,y:3*U,z:10*U};M.fauna.aves.lista.push(b);return t=>{b.x=5*U+t*.3*U;};},
 carro:M=>{const g=new Group();g.position.z=10*U;M.transito.S.carros.push({id:3,g});return t=>{g.position.x=5*U+t*.3*U;};},
};
for(const [nome,poe] of Object.entries(FONTES))test('Pit parado olha para '+nome+' em movimento, sem erro',()=>{
 const X=cena(poe);X.roda(12);assert.ok(X.O.S.alvo,'escolheu o alvo');
 const p=X.O.S.alvo.pos(),yaw=Math.atan2(p.x,p.z),pitch=-Math.atan2(p.y-1.8*U,Math.hypot(p.x,p.z));
 assert.ok(Math.abs(X.A.cab.rotation.y-yaw)<.05,`cabeça ${X.A.cab.rotation.y} alvo ${yaw}`);assert.ok(Math.abs(X.A.cab.rotation.x-pitch)<.05,`altura ${X.A.cab.rotation.x} alvo ${pitch}`);
 assert.ok(p.y>.5*U,'olha para o corpo, não para o chão');
});
test('Dois animais da mesma espécie parados não contam como um só em movimento',()=>{
 const X=cena(M=>{for(const x of [-4,4]){const a=animal('capivara',10*U);a.rig.root.position.x=x*U;M.fauna.animais.push(a);}return()=>{};});X.roda(12);assert.equal(X.O.S.alvo,null);
});
test('Gente parada por perto não esconde o animal que passa mais longe',()=>{
 const X=cena(M=>{for(let i=0;i<6;i++)M.npcsCentro.S.pessoas.push({id:'p'+i,x:(i-3)*U,y:0,z:4*U});return FONTES.animal(M);});X.roda(12);assert.equal(X.O.S.alvo?.id.id,'veado');
});

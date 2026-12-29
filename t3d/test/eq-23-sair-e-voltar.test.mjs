import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3,PerspectiveCamera} from 'three';
import {instalaDom,El,envia,toca} from './helpers/dom-minimo.mjs';
import {criarAndar} from '../src/andar.js';

/* E2 (29/12/2026): Esc sem menu e "✕ Sair" levavam à vista da plataforma, sem nenhum jeito de voltar. */
const braco=()=>({pv:new Group(),co:new Group(),mao:Object.assign(new Group(),{}).add(new Group())});
function boneco(){const av=new Group();return{av,tronco:new Group(),bD:braco(),bE:braco(),pernasA:{grupo:new Group(),quadril:[new Group(),new Group()],joelho:[new Group(),new Group()]},estat:[]};}
function jogo(t,{toque=false,opts={inicioDireto:true},editor=null}={}){
 const D=instalaDom();D.win.CANYONFLY_MODO=toque?'toque':'teclado';
 // o jogo agenda avisos por tempo: aqui eles não rodam
 t.mock.timers.enable({apis:['setTimeout','setInterval']});t.after(()=>{t.mock.timers.reset();D.desfaz();});
 const log=[],mundo={partidas:0,preparando:false,hudPausado:false,personagens:{ativo:'mary'},poderes:{pit:{voando:()=>false,mobilidade:{limpa(){}}},krig:{voando:()=>false},carlao:{cancela(){}}},transformacao:{ativa:()=>false,S:{}},liga(){this.partidas++;},desliga(){log.push('mundo.desliga');},tecla:()=>false,autosave:{salva:()=>log.push('salvou')},viagem:{fechaMenu(){}}};
 const spawn={x:0,z:0,yaw:0},AV=boneco();
 const H={mundo,editor,cen:{spawn,spawnLan:null,colisores:[],hotspots:[],lona:{},climas:{ciclo:{nome:'Ciclo'}},climaAtual:()=>'ciclo',proximoClima(){},chao:()=>0,dentro:()=>false,tick(){}},trolleyModo:on=>log.push('real:'+on)};
 const ctl={enabled:true,target:new Vector3()},cam=new PerspectiveCamera();
 const A=criarAndar({cam,ctl,renderer:{domElement:new El('canvas')},el:D.raiz,AV,H,opts,voltar(){log.push('vista');}});
 A.ligar();A.colocar(321,-654,1);
 const acha=re=>D.raiz.todos.find(e=>re.test(e.getAttribute('aria-label')||e.texto)&&/button/i.test(e.tagName+(e.getAttribute('role')||'')));
 return{D,A,H,mundo,ctl,log,AV,acha,voltar:()=>acha(/voltar ao jogo/i),sai:()=>envia(acha(/^Sair$/),'pointerdown')};
}
const pos=A=>{const {x,z,camYaw}=A.estado();return{x,z,camYaw};};

test('Esc sem nenhum menu não tira do jogo: abre e fecha o menu do ☰',t=>{
 const {A,D,log}=jogo(t),ui=D.raiz.children[0];assert.ok(ui.hasAttribute('data-cf-limpo'));
 D.tecla('Escape');assert.equal(A.ativo(),true);assert.ok(!ui.hasAttribute('data-cf-limpo'),'painel completo, com ✕ Sair');
 D.tecla('Escape');assert.equal(A.ativo(),true);assert.ok(ui.hasAttribute('data-cf-limpo'));assert.ok(!log.includes('mundo.desliga'));
});
for(const [nome,volta] of Object.entries({'mouse ou toque':X=>toca(X.voltar()),Esc:X=>X.D.tecla('Escape'),Enter:X=>X.D.tecla('Enter')}))
 test('depois de ✕ Sair dá para voltar com '+nome+' ao mesmo lugar, sem desmontar o mundo',t=>{
  const X=jogo(t),antes=pos(X.A);X.sai();
  assert.equal(X.A.ativo(),false);assert.equal(X.mundo.preparando,true,'mundo parado');assert.ok(X.log.includes('salvou'));assert.equal(X.ctl.enabled,true,'a plataforma pode ser examinada');
  const b=X.voltar();assert.ok(b,'botão de voltar visível');assert.ok(parseFloat(b.style.minHeight)>=56);assert.match(b.style.cssText,/safe-area-inset-bottom/);
  volta(X);assert.equal(X.A.ativo(),true);assert.deepEqual(pos(X.A),antes);assert.equal(X.AV.av.position.x,321);
  assert.equal(X.mundo.preparando,false);assert.equal(X.mundo.partidas,1);assert.ok(!X.log.includes('mundo.desliga'),'missão, voo e época continuam');
  assert.equal(X.voltar(),undefined);assert.equal(X.ctl.enabled,false);
  X.D.tecla('Escape');assert.equal(X.A.ativo(),true,'as teclas do jogo voltaram, uma vez só');X.sai();assert.ok(X.voltar(),'dá para repetir');
 });
test('segurar Esc não faz sair e voltar em sequência; com o editor aberto, Esc é do editor',t=>{
 let ed=false;const editor={ativo:()=>ed,editar(on){ed=on;},registros:()=>[],catalogo:()=>[]},X=jogo(t,{editor});
 X.sai();X.D.tecla('Escape',{repeat:true});assert.equal(X.A.ativo(),false);
 ed=true;X.D.tecla('Escape');assert.equal(X.A.ativo(),false);toca(X.voltar());assert.equal(X.A.ativo(),true);assert.equal(ed,false,'voltar fecha o editor');
});
test('ligar() também retoma, e desligar() com o jogo suspenso desmonta de vez',t=>{
 const X=jogo(t),antes=pos(X.A);X.sai();X.A.ligar();assert.deepEqual(pos(X.A),antes);assert.equal(X.mundo.partidas,1);
 X.sai();X.A.desligar();assert.equal(X.voltar(),undefined);assert.ok(X.log.includes('mundo.desliga'));assert.equal(X.mundo.preparando,false);
});
test('página com vista própria (aoAndar) continua desligando o modo de andar por completo',t=>{
 const avisos=[],X=jogo(t,{opts:{aoAndar:on=>avisos.push(on)}});X.sai();
 assert.deepEqual(avisos,[true,false]);assert.ok(X.log.includes('mundo.desliga'));assert.equal(X.voltar(),undefined);
});

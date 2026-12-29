import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {instalaDom,toca,envia,evento} from './helpers/dom-minimo.mjs';
import {criarViagem} from '../src/mundo/viagem.js';

/* E3 (29/12/2026): no celular o menu Viajar só fechava com Esc ou E. */
function monta(t){
 const D=instalaDom();t.after(()=>D.desfaz());
 const M={ui:D.raiz,ctx:{toque:true,mostraAviso(){},soltaTeclas(){}},jogador:()=>({x:0,z:0}),
  cen:{grupo:new Group(),hotspots:[],spawn:{x:10,z:10,yaw:0},spawnLan:{x:90,z:90,yaw:0},estac:{PKW:()=>[5,5]},chao:()=>0},
  zonas:{urbano:[],aoMudar(){},zonaDe:()=>'parque'},estrada:{aoMudar(){},pts:[[0,0]]},kml:{S:{pontos:[],poligonos:[]}}};
 const V=criarViagem(M);V.abreMenu();assert.ok(V.S.menu,'abriu');
 return{V,D,botao:()=>V.S.menu.todos.find(e=>e.tagName==='BUTTON'&&/fechar/i.test(e.getAttribute('aria-label')||''))};
}
test('o menu Viajar tem botão de fechar de pelo menos 56 px e ele fecha com toque',t=>{
 const {V,D,botao}=monta(t),b=botao();assert.ok(b,'botão de fechar visível');
 assert.ok(parseFloat(b.style.width)>=56&&parseFloat(b.style.height)>=56);
 toca(b);assert.equal(V.S.menu,null);assert.equal(D.raiz.children.length,0,'nada fica por cima do jogo');
 V.abreMenu();assert.ok(V.S.menu,'abre de novo');
});
test('tocar fora fecha; tocar no texto do menu não fecha',t=>{
 const {V}=monta(t),titulo=V.S.menu.todos.find(e=>e.texto==='Viagem rápida');
 toca(titulo);assert.ok(V.S.menu);toca(V.S.menu);assert.equal(V.S.menu,null);
});
test('o fim do toque que abriu o menu não o fecha',t=>{
 const {V}=monta(t);envia(V.S.menu,'pointerup');envia(V.S.menu,'click');assert.ok(V.S.menu);
});
test('o fundo respeita as áreas seguras do celular',t=>{
 const {V}=monta(t);for(const l of ['top','right','bottom','left'])assert.match(V.S.menu.style.cssText,new RegExp('safe-area-inset-'+l));
});
test('Esc e E continuam fechando e as outras teclas não vazam para o jogo',t=>{
 const {V}=monta(t);assert.equal(V.tecla(evento('keydown',{code:'KeyW'})),true);assert.ok(V.S.menu);
 for(const code of ['Escape','KeyE']){V.abreMenu();const e=evento('keydown',{code});assert.equal(V.tecla(e),true);assert.equal(V.S.menu,null);assert.ok(e.defaultPrevented);}
});

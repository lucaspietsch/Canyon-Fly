import test from 'node:test';
import assert from 'node:assert/strict';
import {ataqueComputador,comandosComputador} from '../src/teclado-combate.js';
import {LEGENDAS} from '../../data/poderes.js';

test('Q/E/R/T/Y/U encaminham as seis posições existentes de ataque e especial',()=>{
 const teclas=['KeyQ','KeyE','KeyR','KeyT','KeyY','KeyU'];
 assert.deepEqual(teclas.map(code=>ataqueComputador({code},'jackao').code),['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH']);
 assert.deepEqual(teclas.map(code=>ataqueComputador({code},'pit').code),['KeyQ','KeyF','KeyR','KeyT','Digit1','KeyH']);
 assert.equal(ataqueComputador({code:'Digit2'},'pit'),null);
 for(const modificador of ['ctrlKey','altKey','metaKey'])assert.equal(ataqueComputador({code:'KeyQ',[modificador]:true},'pit'),null);
 assert.equal(ataqueComputador({code:'KeyQ',shiftKey:true},'pit').code,'KeyQ');
});

test('A tradução preserva o evento físico, repetição e preventDefault para os controladores',()=>{
 const original=new Event('keydown',{cancelable:true});Object.assign(original,{code:'KeyE',repeat:true});
 const adaptado=ataqueComputador(original,'pit');
 assert.equal(adaptado.repeat,true);assert.equal(original.code,'KeyE');
 adaptado.preventDefault();assert.equal(original.defaultPrevented,true);
});

test('Comandos do computador apresentam a sequência de ataques, Mach em 2 e os controles de interação/câmera',()=>{
 for(const id of ['pit','gauderio','jackao','tupa']){
  const texto=comandosComputador(id,[...(LEGENDAS[id]||[]),...LEGENDAS.comum]).join('\n');
  assert.match(texto,/Q —/);assert.match(texto,/U —/);assert.match(texto,/Enter — interagir/);assert.match(texto,/V — câmera/);
  if(id==='pit'){assert.match(texto,/2 — Mach 3/);assert.match(texto,/E — Nano Shield/);}
  else assert.doesNotMatch(texto,/\bA —|\bH —/);
 }
});

test('O chute carregado do Carlão dispara ao soltar Q no computador',async()=>{
 const {criarCarlao}=await import('../src/mundo/poderes/carlao.js');
 const {Group}=await import('three');
 const original=globalThis.window;globalThis.window=new EventTarget();
 const J={x:0,y:0,z:0,yaw:0};
 const M={cen:{grupo:new Group()},personagens:{ativo:'carlao'},transformacao:{ativa:()=>true},
  ctx:{toque:false,mostraAviso(){}},jogador:()=>J};
 const X={S:{alvos:[]},chao:()=>0,naMira:()=>null,msg(){}};
 const P=criarCarlao(M,X);
 try{
  P.aoTransformar('carlao',true);P.liga();assert.ok(P.inicia(J));assert.ok(P.S.carregando);
  const e=new Event('keyup');Object.assign(e,{code:'KeyQ'});window.dispatchEvent(e);
  assert.equal(P.S.carregando,null);assert.ok(P.S.voo);
 }finally{P.dispose();if(original===undefined)delete globalThis.window;else globalThis.window=original;}
});

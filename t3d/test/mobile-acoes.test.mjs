import test from 'node:test';
import assert from 'node:assert/strict';
import {acoesMobile} from '../src/mobile-acoes.js';
test('Pit tem controles de voo e todos os poderes sem teclado',()=>{
 const a=acoesMobile({id:'pit',voando:true,transformado:true});
 for(const code of ['KeyQ','KeyJ','KeyL','KeyW','KeyS','Space','Digit1','KeyR','KeyT'])assert.ok(a.some(q=>q.code===code),code);
 for(const id of ['subir','descer','hiper'])assert.ok(a.find(q=>q.id===id).segurar);
 assert.ok(!a.some(q=>q.id==='pairar'));assert.equal(a.find(q=>q.id==='turbo').segurar,false);assert.equal(a.find(q=>q.id==='hiper').nome,'Acelerar');assert.equal(acoesMobile({id:'pit',voando:true,mach:true}).find(q=>q.id==='hiper').nome,'Mach 3');for(const id of ['subir','descer'])assert.equal(a.find(q=>q.id===id).padraoOculto,true);for(const id of ['poder','tipo','hack','tempo'])assert.equal(a.find(q=>q.id===id).ataque,true);
 assert.equal(new Set(a.map(q=>q.id)).size,a.length);
 assert.equal(acoesMobile({id:'pit'}).find(q=>q.id==='voo').code,'KeyG');
 assert.equal(acoesMobile({id:'pit',enxame:true}).find(q=>q.id==='poder').nome,'Lançar enxame');
});
test('Gaudério preserva a quarta habilidade e distingue as garras de cada mão',()=>{
 const humano=acoesMobile({id:'gauderio',def:{nome:'Gaudério',teclas:{adaga:'KeyS',cavalo:'KeyD',lobo:'KeyF',prata:'KeyG',volta:'KeyJ'}}});
 assert.ok(humano.some(q=>q.code==='KeyG'));
 const lobo=acoesMobile({id:'gauderio',forma:'lobo'});
 for(const code of ['KeyA','KeyS','KeyD','KeyF','KeyJ'])assert.ok(lobo.some(q=>q.code===code));
});
test('O painel inclui todos os poderes definidos para outros personagens',()=>{
 const a=acoesMobile({id:'outro',def:{nome:'Outro',teclas:{um:'KeyS',dois:'KeyD',tres:'KeyF',quatro:'KeyG',cinco:'KeyJ'}}});
 for(const code of ['KeyS','KeyD','KeyF','KeyG','KeyJ'])assert.ok(a.some(q=>q.code===code));
});

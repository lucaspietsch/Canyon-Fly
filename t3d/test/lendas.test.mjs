import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {faseAtual,podeAparecer,danoEfetivo,restauraSave,respondeGrito,passoOlhar,linhaLivre} from '../src/mundo/lendas/regras.js';
const json=async id=>JSON.parse(await readFile(new URL('../../data/chefoes/'+id+'.json',import.meta.url),'utf8'));
test('lua cheia, sexta e janela noturna são condições reais; não aparece de dia',async()=>{
 const d=await json('lobisomem'),base={hora:0,lua:1,semana:5,epoca:'1950'};
 assert.ok(podeAparecer(d,base));for(const dado of [{hora:12},{lua:.5},{semana:1},{epoca:'2026'}])assert.equal(podeAparecer(d,{...base,...dado}),false);
});
test('fases mudam inclusive no limiar e prata não mata instantaneamente',async()=>{
 const d=await json('lobisomem');assert.deepEqual([600,420,210,0].map(h=>faseAtual(d,h)),[0,1,2,2]);assert.equal(danoEfetivo(d,25,'prata'),50);
 assert.equal(danoEfetivo(await json('gritador'),25,'prata'),25);assert.equal(danoEfetivo(await json('boitata'),500,'prata'),0);
});
test('três respostas dentro de dez segundos; resposta atrasada não convoca',()=>{
 const s={ate:10,respostas:0};assert.equal(respondeGrito(s,2),false);assert.equal(respondeGrito(s,9),false);assert.equal(respondeGrito(s,18),true);
 const q={ate:10,respostas:0};assert.equal(respondeGrito(q,11),false);assert.equal(q.respostas,0);
});
test('olhar enche gradualmente, desviar esvazia; cegueira dura quatro segundos',()=>{
 const s={valor:0,cegueira:0};passoOlhar(s,1,true);assert.equal(s.valor,.25);passoOlhar(s,1,false);assert.equal(s.valor,0);
 for(let i=0;i<40;i++)passoOlhar(s,.1,true);assert.ok(s.cegueira>3.9);passoOlhar(s,3,false);assert.ok(s.cegueira>.9);passoOlhar(s,1,false);assert.equal(s.cegueira,0);assert.equal(s.valor,0);
});
test('save novo é aditivo, restaura escolhas e limita dados corrompidos',()=>{
 const s=restauraSave({v:1,respeito:900,itens:{prata:true},escolhas:{tupa:'pacto'},mudas:[{x:1,z:2,dia:3},{}]});assert.equal(s.respeito,100);assert.equal(s.itens.prata,true);assert.equal(s.escolhas.tupa,'pacto');assert.equal(s.mudas.length,1);assert.deepEqual(restauraSave(null).causos,{});
});
test('todos os causos enviados estão preservados e cada grupo tem desbloqueio',async()=>{
 const c=await json('causos');assert.equal(c.length,19);assert.equal(new Set(c.map(q=>q.id)).size,19);
 assert.deepEqual(['lobisomem','gritador','boitata','anhanga'].map(g=>c.filter(q=>q.grupo===g).length),[6,4,4,5]);assert.ok(c.every(q=>q.titulo&&q.texto.length>60));
});

test('visão dos NPCs respeita paredes e ignora bloqueios desativados',()=>{
 const a={x:0,z:0},b={x:10,z:0},parede={x0:4,x1:6,z0:-2,z1:2};
 assert.equal(linhaLivre(a,b,[parede]),false);assert.equal(linhaLivre(a,{x:10,z:10},[parede]),true);
 assert.equal(linhaLivre(a,b,[{...parede,ativo:()=>false}]),true);assert.equal(linhaLivre(a,b,[]),true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group} from 'three';
import {criarChefoes} from '../src/mundo/lendas/chefoes.js';

/* E1 (29/12/2026): a cura do Lobisomem lia o valor da fase atual; se a fase mudava durante a espera, a vida virava NaN. */
const json=id=>JSON.parse(readFileSync(new URL('../../data/chefoes/'+id+'.json',import.meta.url),'utf8'));
const DT=.1;
function luta(dados){
 const M={ctx:{mostraAviso(){},teleporta(){}},ciclo:{hora:()=>0},lugares:{epoca:()=>'1950'},missoes:{emite(){}},personagens:{ativo:'pit'},
  poderes:{S:{multDano:1},registra(){},remove(){}},cen:{grupo:new Group(),chao:()=>0}};
 const L={save:{itens:{}},tempestade:0,revelando:0,quieto:0,agarrado:0,tempo:0,seguro:()=>true,suspendeOlaria(){},encruzilhadas:()=>[],revela(){}};
 const C=criarChefoes(M,{[dados.id]:dados},L);
 // o visual não importa aqui: todo chefão usa o modelo do Lobisomem, que não precisa de tela
 return{C,tick:(s=DT)=>{for(let t=0;t<s-1e-9;t+=DT)C.tick(DT,{x:0,y:0,z:0});},inicia:op=>assert.ok(C.inicia(dados.id,{x:0,z:0},{forca:true,...op}))};
}
const lobo=()=>json('lobisomem');

test('a cura iniciada numa fase usa o valor dessa fase mesmo que a fase mude durante a espera',()=>{
 const X=luta(lobo());X.inicia({vidaInicial:.45});X.tick();const a=X.C.atual;
 assert.ok(a.curaPendente>0,'a cura começou');assert.equal(a.fase,1);
 X.C.acerta(100);X.tick();assert.equal(a.fase,2,'o golpe levou à última fase');assert.equal(a.hp,170);
 X.tick(3.2);assert.equal(a.hp,230,'10% de 600 somados uma vez');
 X.tick(6);assert.equal(a.hp,230,'a cura não se repete');
});
test('sem troca de fase a cura continua valendo 10% da vida máxima',()=>{
 const X=luta(lobo());X.inicia({vidaInicial:.45});X.tick(3.4);assert.equal(X.C.atual.hp,330);
});
test('fogo continua interrompendo a cura',()=>{
 const X=luta(lobo());X.inicia({vidaInicial:.45});X.tick();X.C.acerta(25,'fogo');X.tick(8);assert.equal(X.C.atual.hp,245);
});
test('golpes seguidos terminam a luta e a vida é sempre um número',()=>{
 for(const id of ['lobisomem','gritador','anhanga'])for(const cura of [false,true]){
  const d={...json(id),modelo:'lobisomem'};
  if(cura)d.fases=d.fases.map((f,i)=>i===1?{...f,cura:.1}:f);                    // qualquer chefão pode ganhar cura no JSON
  d.fases=d.fases.map(({forma,formas,...f})=>f);d.id=id==='anhanga'?'gritador':id;  // sem as formas e os ajudantes, que dependem do visual
  const X=luta(d);X.inicia();const a=X.C.atual;let n=0;
  while(X.C.atual&&n++<200){X.C.acerta(25);assert.ok(Number.isFinite(a.hp),id+' no golpe '+n+': '+a.hp);X.tick(.5);}
  assert.equal(X.C.S.ultimo?.resultado,'libertado',id+' termina por dano');
 }
});

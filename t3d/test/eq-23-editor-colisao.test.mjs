import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {Object3D} from 'three';
/* A sincronização de verdade entre peças do editor e colisores, recortada do cenário (criarCenario precisa de WebGL). */
const fonte=await readFile(new URL('../src/cenario.js',import.meta.url),'utf8');
const trecho=fonte.slice(fonte.indexOf('  const porId = new Map(pecas'),fonte.indexOf('  /* chão sensível à altura'));assert.match(trecho,/function sincroniza\(\)/);
const monta=new Function('pecas','colisores','hotspots',trecho+'return{sincroniza,registraPeca};');
const caixa=k=>[k.x0,k.x1,k.z0,k.z1].map(v=>+v.toFixed(6));
function cena(){
 const peca=(id,x,z)=>{const obj=new Object3D();obj.position.set(x,0,z);return{id,nome:id,obj};},pecas=[peca('deck',0,0),peca('casinha',10,10)],colisores=[{x0:9,x1:11,z0:8,z1:12,peca:'casinha'}];
 return{pecas,colisores,casinha:pecas[1].obj,colisor:colisores[0],...monta(pecas,colisores,[])};
}
test('Colisores do mundo (prédios, postes), criados depois das peças, não impedem o editor de sincronizar e ficam no lugar',()=>{
 const X=cena(),predio={x0:500,x1:520,z0:300,z1:330,peca:'predio:Igreja'};X.colisores.push(predio);
 X.casinha.position.set(30,0,10);X.sincroniza();assert.deepEqual(caixa(predio),[500,520,300,330]);assert.deepEqual(caixa(X.colisor),[29,31,8,12],'a colisão acompanha a peça');
});
test('A colisão acompanha mover, girar e voltar atrás, sem acumular desvio',()=>{
 const X=cena();X.colisores.push({x0:1,x1:2,z0:1,z1:2,peca:'antena'});
 X.casinha.rotation.y=Math.PI/2;X.sincroniza();assert.deepEqual(caixa(X.colisor),[8,12,9,11]);X.sincroniza();assert.deepEqual(caixa(X.colisor),[8,12,9,11]);
 X.casinha.rotation.y=0;X.sincroniza();assert.deepEqual(caixa(X.colisor),[9,11,8,12]);X.casinha.visible=false;assert.equal(X.colisor.ativo(),false,'peça oculta não bloqueia');
});
test('Salvar longe do deck não grava como excluída a peça que só o corte por distância escondeu',async()=>{
 const ed=await readFile(new URL('../src/editor.js',import.meta.url),'utf8'),ini=ed.indexOf('  const oculta = '),corte=ed.slice(ini<0?ed.indexOf('  const lerPeca = '):ini,ed.indexOf('  const mudou = '));
 const ler=new Function('r2','deg',corte+'return lerPeca;')(v=>Math.round(v*100)/100,r=>r*180/Math.PI),obj=new Object3D(),p={obj,base:{p:obj.position.clone(),r:0,s:1}};
 // o mesmo acessor de mundo/corte-distancia.js
 obj.__cfVis=true;obj.__cfLonge=true;Object.defineProperty(obj,'visible',{configurable:true,enumerable:true,get(){return this.__cfVis&&!this.__cfLonge;},set(v){this.__cfVis=v;}});
 assert.equal(ler(p).oculto,false);obj.visible=false;assert.equal(ler(p).oculto,true,'excluída de verdade');delete obj.visible;delete obj.__cfVis;obj.visible=false;assert.equal(ler(p).oculto,true);
});

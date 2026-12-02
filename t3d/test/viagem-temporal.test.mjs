import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,MeshBasicMaterial,PerspectiveCamera,Scene} from 'three';
import {criarFilaTemporal} from '../src/mundo/portal/trabalho.js';
import {criarCacheRaia} from '../src/mundo/portal/cache-raia.js';
import {criarViagemTemporal} from '../src/mundo/portal/viagem.js';
import {quadrupede,diagnosticoGeometriasQuadrupedes} from '../src/mundo/lugares/hipica.js';
import {criarPosturaVooPit} from '../src/mundo/poderes/pit-postura.js';
const quadro=()=>new Promise(setImmediate);
function fila(){return criarFilaTemporal({agenda:fn=>setImmediate(()=>fn({timeRemaining:()=>3})),limpa:clearImmediate});}

test('Fila temporal fatia trabalho real, prioriza e não duplica um destino',async()=>{
 let clock=0,callback,limpezas=0;const f=criarFilaTemporal({agora:()=>clock,agenda:fn=>(callback=fn,1),limpa(){}}),ordem=[];
 function* gera(id,n){try{for(let i=0;i<n;i++){clock++;ordem.push(id);yield i;}return id;}finally{limpezas++;}}
 const a=f.adiciona(gera('a',9),{id:'a'}),b=f.adiciona(gera('b',2),{id:'b',prioridade:true});assert.equal(f.adiciona(gera('a',1),{id:'a'}),a);
 callback({timeRemaining:()=>5});assert.deepEqual(ordem,['b','b','a']);assert.ok(f.pendentes>0);assert.equal(await b,'b');
 while(f.pendentes)callback({timeRemaining:()=>5});assert.equal(await a,'a');assert.equal(limpezas,2);assert.equal(f.metricas.maxLoteMS,1);f.dispose();
});
test('Cancelamento encerra o gerador pendente sem executar os lotes restantes',async()=>{let fechado=false;let cb;const f=criarFilaTemporal({agenda:fn=>(cb=fn,1),limpa(){}});function* g(){try{yield;throw Error('não executar');}finally{fechado=true;}}const p=f.adiciona(g(),{id:'x'});const rejeicao=assert.rejects(p,/cancelada/);cb({timeRemaining:()=>0});f.cancelaId('x');await rejeicao;assert.equal(fechado,true);f.dispose();});
test('Geometria de cavalos é compartilhada; descarte de um não invalida os demais',()=>{const a=quadrupede({joquei:{blusa:1,bone:2}}),b=quadrupede({joquei:{blusa:3,bone:4}}),n=diagnosticoGeometriasQuadrupedes().quantidade;assert.equal(a.g.children[0].geometry,b.g.children[0].geometry);let descartada=0;b.g.children[0].geometry.addEventListener('dispose',()=>descartada++);a.dispose();assert.equal(descartada,0);const c=quadrupede({joquei:{blusa:5,bone:6}});assert.equal(diagnosticoGeometriasQuadrupedes().quantidade,n);b.dispose();c.dispose();});
test('Cache suspenso não registra NPCs/colisores/exclusões; ida e volta reutilizam a mesma Raia',async()=>{
 const M={filaTemporal:fila(),cen:{grupo:new Group(),colisores:[{original:true}],hotspots:[]},zonas:{bloqueios:[]},vegetacao:{base:{excluir:[]},solicitaRegeneracao(){}}};let criados=0,descartados=0;
 const c=criarCacheRaia(M,function*(ctx){const g=new Group();ctx.preparacao.grupos.push(g);ctx.cen.colisores.push({raia:true});ctx.cen.hotspots.push({id:'raia'});ctx.zonas.bloqueios.push({id:'gate'});ctx.vegetacao.base.excluir.push(()=>false);yield;criados++;return {g,dispose(){descartados++;}};});
 const [a,b]=await Promise.all([c.prepara(),c.prepara()]);assert.equal(a,b);assert.equal(M.cen.colisores.length,1);assert.equal(M.cen.hotspots.length,0);c.ativa();c.ativa();assert.equal(M.cen.colisores.length,2);assert.equal(M.cen.hotspots.length,1);c.suspende();assert.equal(M.cen.colisores.length,1);assert.equal(M.cen.hotspots.length,0);assert.equal(M.vegetacao.base.excluir.length,0);assert.equal(await c.prepara(),a);c.ativa();assert.equal(criados,1);c.limpa();assert.equal(descartados,1);assert.equal(M.cen.colisores.length,1);M.filaTemporal.dispose();
});
test('Preparação cinematográfica aplica postura aerodinâmica sem deslocar personagem ou câmera',()=>{const p=criarPosturaVooPit(),J={x:1,y:60,z:2,yaw:.4,velocidadeMS:90,voando:true,fase:'voo'},antes={...J};const q=p.prepara(J);assert.equal(q.aero,1);assert.equal(q.roll,0);assert.ok(Math.abs(q.inclinacao-Math.PI/2)<1e-9);assert.deepEqual(J,antes);});
function mundo(){
 const eventos=[],S={},J={x:0,y:2,z:0,yaw:0,vel:4,fp:false},f=fila(),g=new Group();g.add(new Mesh(new BoxGeometry(),new MeshBasicMaterial()));let compilando=false,criados=0,renderizados=0;
 const t={abre(p){eventos.push(p?'tela1950':'telapresente');},fecha(){eventos.push('revelou');},progresso(n,etapa){eventos.push(['progresso',n,etapa]);},dispose(){},temArte:true};
 const o={g,hipica:()=>({chegada:[1000,2000],largada:[1100,2000]}),mudaEpoca(){},tick(){eventos.push('npcs');}};
 const M={opts:{telaTemporal:t,quadroTemporal:quadro},filaTemporal:f,H:{andarMod:{capturaTemporal:()=>({...J}),aplicaTemporal(q){Object.assign(J,q);},parar(){J.vel=0;},colocar(x,z,yaw){Object.assign(J,{x,z,y:2,yaw:yaw-Math.PI});},preparaQuadroTemporal(){eventos.push('camera-hud');}}},jogador:()=>J,personagens:{ativo:'pit'},cen:{chao:()=>2,grupo:new Group(),tick(){}},cena:new Scene(),cam:new PerspectiveCamera(),ctx:{teleporta(x,z){J.x=x;J.z=z;},mostraAviso(){}},lugares:{S:{antigo:false},item:()=>({pts:[]}),cacheRaia:{pronto:o},async preparaRaia(){criados++;await quadro();return o;},ativaRaia(){eventos.push('ativou');},suspendeRaia(){},entraAntigo(){this.S.antigo=true;eventos.push('epoca1950');},saiAntigo(){this.S.antigo=false;eventos.push('epoca2026');}},vegetacao:{async preparaEpoca(){await quadro();eventos.push('vegetacao');},capim:{},samambaias:{},arvores:{tick(){}}},transformacao:{S:{ativa:false,alt:0,alvoAlt:0},ativa(){return this.S.ativa;},liga(){this.S.ativa=true;return true;},desliga(){this.S.ativa=false;}},poderes:{pit:{mobilidade:{S:{teclas:new Set()},chegadaTemporal({y,piso}){M.transformacao.S.alt=y-piso;return true;}},vooPoderes:{impacto(){eventos.push('onda');},preparaChegadaTemporal(){eventos.push('pose-aero');}}}},missoes:{emite(n){eventos.push(n);}},renderer:{async compileAsync(){compilando=true;await quadro();compilando=false;eventos.push('shader');},info:{memory:{geometries:1,textures:0},programs:[]}}};
 const v=criarViagemTemporal(M,{S,constroi(x,z,yaw,rotulo,{elevacao=0}={}){const g=new Group();g.position.set(x,2+elevacao,z);return {g,x,z,rotulo};},remove(k){S[k]=null;},destinoPassado:()=>({x:1000,z:2000,yaw:0}),abreNaCoberta(){S.p={g:new Group()};},msg(){}});
 async function roda(p){let done=false;p.finally(()=>done=true);for(let i=0;i<10000&&!done;i++){await quadro();assert.ok(!eventos.includes('revelou')||!M.transicaoTemporal);if(!compilando){renderizados++;v.aoQuadro(1/60);v.quadroRenderizado();}}assert.ok(done,'transição não terminou');return p;}
 return {M,S,J,v,t,eventos,roda,get criados(){return criados;},get renderizados(){return renderizados;}};
}
test('Primeira viagem, retorno e nova viagem só liberam comandos após recursos e renderizações; não duplicam Raia/portais',async()=>{
 const w=mundo(),{M,S,v,eventos,roda}=w;
 const p=v.executa(true);assert.equal(M.transicaoTemporal,true);assert.equal(S.viajando,true);assert.equal(eventos[0],'tela1950');assert.equal(await v.executa(true),false);assert.equal(await roda(p),true,S.erro);assert.equal(M.transicaoTemporal,false);assert.equal(S.pronta,true);assert.equal(M.lugares.S.antigo,true);assert.ok(S.volta.g.position.y>50*2.94);assert.ok(w.renderizados>=3);assert.equal(eventos.filter(e=>e==='portal:passado').length,1);
 const progresso=eventos.filter(e=>Array.isArray(e));assert.deepEqual(progresso.map(e=>e[1]),[1/8,2/8,3/8,4/8,5/8,6/8,7/8,1]);assert.ok(eventos.lastIndexOf('shader')<eventos.indexOf('revelou'));
 eventos.length=0;assert.equal(await roda(v.executa(false)),true,S.erro);assert.equal(M.lugares.S.antigo,false);assert.equal(S.volta,null);eventos.length=0;assert.equal(await roda(v.executa(true)),true,S.erro);assert.equal(w.criados,1);assert.equal(S.historicoMetricas.length,3);v.desliga();M.filaTemporal.dispose();
});
test('Erro na preparação devolve o jogador à origem e sempre desbloqueia os controles',async()=>{const w=mundo(),orig={...w.J};w.M.lugares.preparaRaia=async()=>{throw Error('falha de preparo');};assert.equal(await w.roda(w.v.executa(true)),false);assert.equal(w.M.transicaoTemporal,false);assert.equal(w.S.viajando,false);assert.equal(w.M.lugares.S.antigo,false);assert.deepEqual(w.J,orig);assert.match(w.S.erro,/falha/);w.v.desliga();w.M.filaTemporal.dispose();});

test('Raia real: prepara pista, 44 torcedores, cavalos e 14 moradores sem contaminar o presente nem duplicar registros',async()=>{
 const {preparaDOM,mundoRaia}=await import('./helpers/raia.mjs');const {prepararSantana}=await import('../src/mundo/lugares/santana.js');preparaDOM();const {M,poli}=mundoRaia();M.filaTemporal=fila();const c=criarCacheRaia(M,ctx=>prepararSantana(ctx,{poli}));
 const o=await c.prepara();assert.equal(M.cen.hotspots.length,0);assert.equal(M.cen.colisores.length,0);assert.equal(M.zonas.bloqueios.length,0);assert.equal(o.S.aberta,false);assert.equal(o.hipica().publico.pessoas.length,44);assert.equal(o.hipica().corredores.length,2);assert.equal(o.hipica().rebanho.length,12);assert.equal(o.vila().pessoas.length,14);
 c.ativa();const n=M.cen.colisores.length,h=M.cen.hotspots.length;let eventosEpoca=0;M.missoes={emite(){eventosEpoca++;}};M.lugares.S.antigo=true;o.mudaEpoca('1950',{silencioso:true});const [x,z]=o.hipica().chegada;for(let i=0;i<20;i++)o.tick(.05,{x,y:0,z});assert.equal(o.epoca(),'1950');assert.equal(eventosEpoca,0);o.g.traverse(p=>{assert.ok(p.position.toArray().every(Number.isFinite),p.name);});c.suspende();assert.equal(M.cen.hotspots.length,0);assert.equal(M.cen.colisores.length,0);assert.equal(await c.prepara(),o);c.ativa();assert.equal(M.cen.colisores.length,n);assert.equal(M.cen.hotspots.length,h);c.limpa();M.filaTemporal.dispose();
});
test('Pré-compilação divide materiais em lotes, aquece texturas e preserva a hierarquia da cena',async()=>{
 const {preparaMateriais}=await import('../src/mundo/portal/preparacao.js');const raiz=new Group(),cena=new Scene(),lotes=[],texturas=[];for(let i=0;i<9;i++)raiz.add(new Mesh(new BoxGeometry(),new MeshBasicMaterial({color:i})));cena.add(raiz);const orig=raiz.children.slice();let frames=0;
 await preparaMateriais({H:{desempenho:{leve:true}},cam:new PerspectiveCamera(),cena,renderer:{compileAsync:async(g)=>lotes.push(g.children.length),initTexture:t=>texturas.push(t)}},raiz,{quadro:async()=>frames++});assert.deepEqual(lotes,Array(9).fill(1));assert.equal(frames,9);assert.equal(raiz.parent,cena);assert.deepEqual(raiz.children,orig);for(const o of orig){o.geometry.dispose();o.material.dispose();}
});

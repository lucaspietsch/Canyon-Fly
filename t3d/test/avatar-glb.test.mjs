import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Group,Vector3} from 'three';
import {achaOssos,mapaClipes,prendeJatos} from '../src/mundo/personagens/avatar-glb.js';
import {PERSONAGENS_GLB,ANIM_GLB} from '../src/visual-config.js';

/* Etapa 4: o caminho GLB (esqueleto + clipes) com o manequim de teste; sem arquivo configurado nada muda no jogo */
test('só o piloto (Pit) troca de visual; os outros seguem com o boneco atual',()=>{assert.deepEqual(Object.keys(PERSONAGENS_GLB),['pit']);});
/* o Node não tem Image: basta para o carregador concluir que há suporte a WebP (as texturas do rosto); nenhuma imagem é decodificada aqui */
globalThis.Image??=class{set src(v){this.height=1;queueMicrotask(()=>this.onload?.());}};
const semTextura=(L)=>{L.pluginCallbacks.unshift(()=>({name:'semTextura',loadTexture:()=>Promise.resolve(null)}));return L;};
test('pit.glb: esqueleto completo, clipes, LODs, pesos válidos e pés no chão',async()=>{
  const {MeshoptDecoder}=await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  const buf=fs.readFileSync(new URL('../../'+PERSONAGENS_GLB.pit.arquivo,import.meta.url));assert.ok(buf.length<2.6e6,'tamanho '+buf.length);
  const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);semTextura(L);   // Node não decodifica PNG
  const g=await new Promise((ok,erro)=>L.parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'',ok,erro));
  const {ossos,molas}=achaOssos(g.scene);for(const k of ['quadril','coluna','peito','pescoco','cabeca','coxaE','joelhoE','peE','coxaD','joelhoD','peD','bracoE','anteE','maoE','bracoD','anteD','maoD'])assert.ok(ossos[k],'osso '+k);assert.equal(molas.length,2);
  const c=mapaClipes(g.animations);for(const k of ['parado','andar','correr','pulo','queda','pouso'])assert.ok(c[k],'clipe '+k);
  const tri=[0,0,0];g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const n=+/_LOD(\d)/.exec(o.name)[1],w=o.geometry.attributes.skinWeight;tri[n]+=o.geometry.index.count/3;for(let i=0;i<w.count;i+=37){const s=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);assert.ok(Math.abs(s-1)<.03,'peso '+s);}});
  assert.ok(tri[0]>20000&&tri[0]<60000,'LOD0 '+tri[0]);assert.ok(tri[1]<tri[0]*.4&&tri[2]<tri[1]*.6);
});
test('manequim de teste: ossos Mixamo, molas de roupa e clipes mapeados por estado',async()=>{
  const buf=fs.readFileSync(new URL('../../assets/personagens/teste/manequim.glb',import.meta.url));
  const ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
  const g=await new Promise((ok,erro)=>new GLTFLoader().parse(ab,'',ok,erro));
  const {ossos,molas}=achaOssos(g.scene);
  for(const k of ['quadril','coluna','peito','pescoco','cabeca','coxaE','joelhoE','peE','coxaD','joelhoD','peD'])assert.ok(ossos[k],'osso '+k);
  assert.equal(molas.length,3);
  const c=mapaClipes(g.animations);
  for(const k of ['parado','andar','correr','pulo','queda','pouso'])assert.ok(c[k],'clipe '+k);
  assert.equal(c.parado.name,'Idle');assert.equal(c.correr.name,'Run');
  let pele=0;g.scene.traverse(o=>{if(o.isSkinnedMesh)pele++;});assert.ok(pele>=1&&pele<=4,'malhas '+pele);
  assert.ok(ANIM_GLB.andarMS<ANIM_GLB.correrMS);
});

test('pit-armadura.glb: placas com osso próprio filho do corpo, malhas de luz, brilho por vértice e LODs',async()=>{
  const {ARMADURA_PIT}=await import('../src/visual-config.js'),{grupoDaPlaca,GRUPOS}=await import('../src/mundo/personagens/armadura-pit.js'),{MeshoptDecoder}=await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  const abre=async(arq)=>{const b=fs.readFileSync(new URL('../../'+arq,import.meta.url));assert.ok(b.length<2.6e6,'tamanho '+b.length);const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);semTextura(L);return new Promise((ok,e)=>L.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ok,e));};
  const arm=await abre(ARMADURA_PIT.arquivo),pit=await abre(PERSONAGENS_GLB.pit.arquivo),corpo=new Set();pit.scene.traverse(o=>{if(o.isBone)corpo.add(o.name);});
  const vistos=new Set();let placas=0;arm.scene.traverse(o=>{if(!o.isBone)return;if(!o.name.startsWith('P_')){assert.ok(corpo.has(o.name),'osso '+o.name);return;}placas++;assert.ok(corpo.has(o.parent.name),o.name+' preso a '+o.parent.name);vistos.add(grupoDaPlaca(o.name));if(/_L$/.test(o.name))assert.ok(arm.scene.getObjectByName(o.name.replace(/_L$/,'_R')),'par de '+o.name);});
  assert.ok(placas>=60,'placas '+placas);assert.equal(vistos.size,GRUPOS.length);
  const tri=[0,0,0],mats=new Set();arm.scene.traverse(o=>{if(!o.isSkinnedMesh)return;mats.add(o.material.name);assert.ok(o.geometry.attributes._fx,'_FX em '+o.name);tri[+/_LOD(\d)/.exec(o.name)[1]]+=o.geometry.index.count/3;});
  for(const m of ['Malha_tecnica','Placa','Metal_armadura','Luz_verde','Viseira'])assert.ok(mats.has(m),m);assert.ok(tri[0]<80000&&tri[1]<tri[0]*.4&&tri[2]<tri[1]*.6,tri.join());
});

test('jatos do voo ficam nas mãos do corpo novo, mesmo com o boneco antigo em outra pose',()=>{
  const cena=new Group(),ossos={},peças=[{g:new Group()},{g:new Group()}];
  for(const [l,x] of [['D',-2],['E',2]]){
    const ante=new Group(),mao=new Group();ante.position.set(x,4,0);mao.position.set(0,-1,.2);ante.add(mao);cena.add(ante);ossos['ante'+l]=ante;ossos['mao'+l]=mao;
    const velho=new Group(),g=new Group();velho.position.set(x*1.4,3,1);velho.rotation.set(.4,.2,x*.3);velho.scale.setScalar(1.3);velho.add(g);cena.add(velho);peças.push({g});
  }
  prendeJatos(ossos,{peças});cena.updateMatrixWorld(true);
  for(const [i,l] of [[2,'D'],[3,'E']]){const d=peças[i].g.getWorldPosition(new Vector3()).distanceTo(ossos['mao'+l].getWorldPosition(new Vector3()));assert.ok(d<.35,'distância '+d);}
  assert.equal(peças[0].g.position.length(),0);prendeJatos(ossos,null);
});

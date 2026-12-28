import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {achaOssos,mapaClipes} from '../src/mundo/personagens/avatar-glb.js';
import {PERSONAGENS_GLB,ANIM_GLB} from '../src/visual-config.js';

/* Etapa 4: o caminho GLB (esqueleto + clipes) com o manequim de teste; sem arquivo configurado nada muda no jogo */
test('só o piloto (Pit) troca de visual; os outros seguem com o boneco atual',()=>{assert.deepEqual(Object.keys(PERSONAGENS_GLB),['pit']);});
test('pit.glb: esqueleto completo, clipes, LODs, pesos válidos e pés no chão',async()=>{
  const {MeshoptDecoder}=await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  const buf=fs.readFileSync(new URL('../../'+PERSONAGENS_GLB.pit.arquivo,import.meta.url));assert.ok(buf.length<1.6e6,'tamanho '+buf.length);
  const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);L.register(()=>({name:'semTextura',loadTexture:()=>Promise.resolve(null)}));   // Node não decodifica PNG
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

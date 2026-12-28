import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {achaOssos,mapaClipes} from '../src/mundo/personagens/avatar-glb.js';
import {PERSONAGENS_GLB,ANIM_GLB} from '../src/visual-config.js';

/* Etapa 4: o caminho GLB (esqueleto + clipes) com o manequim de teste; sem arquivo configurado nada muda no jogo */
test('sem GLB configurado nenhum personagem troca de visual',()=>{assert.deepEqual(Object.keys(PERSONAGENS_GLB),[]);});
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

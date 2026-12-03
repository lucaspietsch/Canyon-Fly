import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Raycaster, Vector3 } from 'three';
import { criarCampos } from '../src/mundo/terreno/campos.js';
import { criarCapim } from '../src/mundo/veg/capim.js';
import { criarSamambaias } from '../src/mundo/veg/samambaias.js';
import { U } from '../src/mundo/config.js';

function mundoCampos() {
  let amostras = 0;
  const M = {
    H: { desempenho: { leve: true } },
    cen: { grupo: new Group(), campo: { emPoli: () => false, terraPoli: [], NORTE_POLI: [], chao: 10 },
      extraChao: { superficies: [] }, chao: () => 10, relevo: () => 10 },
    dem: { pronto: true, altRealVizinha(x,z) { amostras++; return 1000 + Math.sin(x/(300*U))*2 + Math.cos(z/(200*U)); } },
    zonas: { urbano: [], Tde: () => [0,0] },
    estrada: { CW: 100, BORDA: 100, S: { altRef: 1000 }, proximo: () => null },
  };
  const campos = criarCampos(M);
  return { M, campos, get amostras() { return amostras; } };
}
const TAM = 384 * U;
const chave = J => Math.floor(J.x / TAM) + ',' + Math.floor(J.z / TAM);

test('Áreas protegidas vazias não atrasam a preparação do horizonte', () => {
  const {M,campos} = mundoCampos();
  M.cen.campo.emPoli=()=>true;
  const J={x:18000,z:-16000,y:10};
  for(let i=0;i<16;i++) campos.tick(1/30,J);
  assert.equal(campos.S.vivos.size,0);
  assert.ok(campos.g.children.some(m=>m.name==='campos-paisagem-distante'));
  campos.desliga();
});

test('Voo a 4000 km/h distribui o trabalho, mantém terreno de fundo sob o jogador e limita os blocos', () => {
  const w = mundoCampos(), {campos} = w;
  const J = {x: 18000, z: -16000, y: 10}, antes = {...J};
  let max = 0, detalhados = 0;
  for(let i=0;i<720;i++) {
    J.x += 4000/3.6/30*U;
    const inicio = w.amostras;
    campos.tick(1/30, J);
    max = Math.max(max, w.amostras - inicio);
    if(i>60 && campos.S.vivos.has(chave(J))) detalhados++;
    assert.ok(campos.S.vivos.size < 90);
  }
  assert.ok(max <= 1920, 'um quadro não deve montar toda a paisagem e um bloco juntos');
  assert.ok(detalhados > 450, 'os blocos precisam acompanhar o voo, além de reduzir o trabalho por quadro');
  const fundo = campos.g.children.find(m => m.name === 'campos-paisagem-distante');
  assert.ok(fundo);
  campos.g.updateMatrixWorld(true);
  const raio = new Raycaster(new Vector3(J.x, 5000, J.z), new Vector3(0,-1,0));
  assert.ok(raio.intersectObject(fundo).length, 'o fundo não pode deixar um buraco central enquanto prepara detalhes');
  assert.equal(J.z, antes.z);
  campos.desliga(); assert.equal(campos.g.children.length, 0);
});

test('Ao retornar, os blocos são reaproveitados e o piso coincide com a malha que recebe os pés', () => {
  const {M,campos} = mundoCampos(), J = {x:18000,z:-16000,y:10};
  for(let i=0;i<200;i++) campos.tick(1/30,J);
  const bloco = campos.S.vivos.get(chave(J)); assert.ok(bloco);
  J.x += TAM;
  for(let i=0;i<50;i++) campos.tick(1/30,J);
  J.x -= TAM;
  for(let i=0;i<50;i++) campos.tick(1/30,J);
  assert.equal(campos.S.vivos.get(chave(J)), bloco);
  const solo = bloco.children.find(m=>m.userData.pisoCaminhavel);
  campos.g.updateMatrixWorld(true);
  const raio = new Raycaster(new Vector3(J.x,5000,J.z),new Vector3(0,-1,0));
  assert.ok(Math.abs(raio.intersectObject(solo)[0].point.y-M.cen.chao(J.x,J.z))<1e-4);
  M.cen.pisoEstrutural=()=>200;
  assert.equal(M.cen.chao(J.x,J.z),200);
  campos.desliga();
});

test('Mudança brusca de destino cancela a preparação antiga e descarrega os blocos fora do alcance', () => {
  const {campos} = mundoCampos(), J={x:18000,z:-16000,y:10};
  for(let i=0;i<40;i++) campos.tick(1/30,J);
  const velhos=[...campos.S.vivos.keys()];assert.ok(velhos.length);
  J.x=-100000;J.z=-100000;
  for(let i=0;i<180;i++) campos.tick(1/30,J);
  assert.ok(velhos.every(k=>!campos.S.vivos.has(k)));
  assert.ok(campos.S.vivos.has(chave(J)));
  campos.desliga();assert.equal(campos.g.children.length,0);
  campos.tick(1/30,J); campos.desliga();assert.equal(campos.g.children.length,0);
});

function vegetacao() {
  globalThis.localStorage={getItem:()=>null};
  globalThis.CANYONFLY_DESEMPENHO={qualidade:'baixa'};
  let alturas=0;
  const base={alturaNo:()=>{alturas++;return 0;},tipoEm:()=> 'campo',livreBase:()=>true,
    distTrilha:()=>10000,naAgua:()=>false,excluir:[],A:{mata:[],mataBaixa:[],turfeira:[]}};
  const estado={alturaM:55};let noAr=true;
  const M={cen:{grupo:new Group()},fauna:{animais:[],zonas:{ZONAS:{agua:{distAgua:()=>10000}}}},
    poderes:{pit:{voando:()=>noAr,mobilidade:{S:estado}}}};
  const vento={U:{uVento:{value:0},uVentoMata:{value:0}}};
  const capim=criarCapim(M,base,vento), folhas=criarSamambaias(M,base,vento);
  return {M,capim,folhas,estado,pousa:()=>noAr=false,get alturas(){return alturas;}};
}

test('Capim e samambaias suspendem a geração durante voo alto/rápido e retomam ao pousar', () => {
  const w=vegetacao(), J={x:0,z:0,vel:4000/3.6*U};
  for(let i=0;i<100;i++){J.x+=80;w.capim.tick(1/30,J);w.folhas.tick(1/30,J);}
  assert.equal(w.alturas,0);
  assert.equal(w.capim.mesh.visible,false);
  assert.equal([...w.capim.preparaPerto(J)].length,0);
  assert.equal([...w.folhas.preparaPerto(J)].length,0);
  w.estado.alturaM=2;w.pousa();J.vel=0;
  for(let i=0;i<10;i++){w.capim.tick(1/30,J);w.folhas.tick(1/30,J);}
  assert.ok(w.alturas>0);assert.equal(w.capim.mesh.visible,true);assert.ok(w.capim.mesh.count>0);
});

import test from 'node:test';import assert from 'node:assert/strict';
import {Group} from 'three';import {criaManche,pilota,saneiaPilotagem,PILOTAGEM_PADRAO,lePilotagem,salvaPilotagem} from '../src/pilotagem.js';import {criarTransformacao} from '../src/mundo/personagens/transformacao.js';import {ligaBotaoToque} from '../src/mobile-input.js';
const roda=(x,y,vel=0,prefs=PILOTAGEM_PADRAO)=>{const S=criaManche();let a;for(let i=0;i<120;i++)a=pilota(S,{x,y,vel,propulsao:vel>0,dt:.02,prefs});return a;};
test('Manche estacionário gira e sobe/ desce; centralizado não desloca',()=>{assert.ok(roda(1,0).yawDelta<0);assert.ok(roda(-1,0).yawDelta>0);assert.ok(roda(0,-1).vertical>0);assert.ok(roda(0,1).vertical<0);assert.equal(roda(0,0).vertical,0);assert.equal(roda(.02,.03).vertical,0);});
test('Curvas diagonais combinam pitch, yaw e roll; alta velocidade amplia o raio',()=>{for(const x of [-.7,.7])for(const y of [-.7,.7]){const a=roda(x,y,90);assert.equal(Math.sign(a.yawDelta),-Math.sign(x));assert.equal(Math.sign(a.vertical),-Math.sign(y));assert.equal(Math.sign(a.roll),-Math.sign(x));}assert.ok(Math.abs(roda(1,0,1111).yawDelta)<Math.abs(roda(1,0,20).yawDelta));const s=criaManche();for(let i=0;i<100;i++)pilota(s,{x:1,vel:90,dt:.02});const r=Math.abs(s.roll);for(let i=0;i<100;i++)pilota(s,{vel:90,dt:.02});assert.ok(Math.abs(s.roll)<r*.01);});
test('Inversão, sensibilidades e persistência são independentes do layout',()=>{const p=saneiaPilotagem({convencional:true,vertical:2,curvas:.5,zonaMorta:.2});assert.ok(roda(0,1,90,p).vertical>0);assert.ok(roda(0,-1,90,p).vertical<0);assert.ok(roda(0,1,90,p).pitch<Math.PI/2);const dados=new Map();globalThis.localStorage={getItem:k=>dados.get(k),setItem:(k,v)=>dados.set(k,v)};assert.ok(salvaPilotagem(p));assert.deepEqual(lePilotagem(),p);delete globalThis.localStorage;});
test('Nova partida: Pit humano permanece sem transformação automática',()=>{const av=new Group(),M={personagens:{ativo:'pit',def:()=>({transformacao:{cor:0xffffff}}),rig:()=>null},H:{andarMod:{avatar:()=>({av})}}},T=criarTransformacao(M);for(let i=0;i<200;i++)T.tick(.02);assert.equal(T.ativa(),false);assert.equal(T.S.alt,0);assert.ok(T.liga('pit',true));assert.equal(T.ativa(),true);T.alternaPit();for(let i=0;i<100;i++)T.tick(.02);assert.equal(T.ativa(),false);});
test('Multitoque: cada controle mantém captura e pressão ao soltar outro dedo',()=>{class Botao extends EventTarget{dataset={};classList={add(){},remove(){},contains:()=>false};setPointerCapture(id){this.captura=id;}}const a=new Botao(),b=new Botao(),ativos=new Set();ligaBotaoToque(a,{segurar:true,pressiona:()=>ativos.add('acelerar'),solta:()=>ativos.delete('acelerar')});ligaBotaoToque(b,{segurar:true,pressiona:()=>ativos.add('subir'),solta:()=>ativos.delete('subir')});const envia=(b,t,id)=>{const e=new Event(t,{cancelable:true});Object.assign(e,{pointerId:id,pointerType:'touch'});b.dispatchEvent(e);};envia(a,'pointerdown',1);envia(b,'pointerdown',2);assert.equal(a.captura,1);assert.equal(b.captura,2);envia(b,'pointerup',2);assert.deepEqual([...ativos],['acelerar']);envia(a,'pointercancel',1);assert.equal(ativos.size,0);});
test('Integração de áudio mantém apenas uma transição por estado e aceita atualização contínua sem tocar sons',async()=>{const{criarEventosPit}=await import('../src/mundo/poderes/pit-eventos.js'),E=criarEventosPit({}),lista=[];const sai=E.assina(e=>lista.push(e.nome));for(let i=0;i<120;i++){E.estado('voo','voo:estacionario');E.atualiza({velocidadeMS:i,potencia:.5});}assert.deepEqual(lista,['voo:estacionario']);E.estado('voo','mach3');assert.deepEqual(lista,['voo:estacionario','voo:estacionario:fim','mach3']);assert.equal(E.continuo.velocidadeMS,119);sai();E.dispose();});
test('Bússola gira pelo menor arco e conserva norte e marcador orientados coerentemente',async()=>{const{suavizaRumo,baseRumo}=await import('../src/mundo/minimapa-rumo.js'),n=[.4,-.9165],q=suavizaRumo(Math.PI-.02,-Math.PI+.02,.02);assert.ok(q>Math.PI-.02&&q<Math.PI+.02);for(const yaw of [0,.4,Math.PI,-Math.PI/2]){const b=baseRumo(yaw,n),f=[Math.sin(yaw),Math.cos(yaw)];assert.ok(Math.abs(f[0]*b.r[0]+f[1]*b.r[1])<1e-8);assert.ok(f[0]*b.f[0]+f[1]*b.f[1]>.999);}assert.deepEqual(baseRumo(2,n,true).f,n);});

test('Subir parado com Acelerar mantém o manche vertical, inclusive com eixo invertido e botão Subir', () => {
  for(const [y,convencional,subindo] of [[-1,false,false],[1,true,false],[0,false,true]]) {
    const S=criaManche(), prefs={...PILOTAGEM_PADRAO,convencional};
    let p;
    for(let i=0;i<120;i++) p=pilota(S,{y,subindo,propulsao:true,dt:.02,prefs});
    assert.equal(p.subidaVertical,true);
    assert.equal(p.mov,false);
    assert.equal(p.pitch,0);
    if(y)assert.ok(p.vertical>21);
  }
  const avanco=pilota(criaManche(),{propulsao:true,dt:.02});
  assert.equal(avanco.subidaVertical,false);
  assert.equal(avanco.mov,true);
  const emVoo=pilota(criaManche(),{y:-1,subindo:true,vel:90,propulsao:true,dt:.02});
  assert.equal(emVoo.subidaVertical,false);
  assert.equal(emVoo.mov,true);
});

test('Resposta vertical rápida ganha um ajuste discreto e simétrico para subir e descer', () => {
  const sobe=roda(0,-1,1000),desce=roda(0,1,1000);
  assert.ok(sobe.pitch>1.05*1.15 && sobe.pitch<1.05*1.17);
  assert.ok(Math.abs(sobe.pitch+desce.pitch)<1e-9);
  assert.ok(Math.abs(sobe.vertical+desce.vertical)<1e-9);
  assert.equal(Math.abs(sobe.yawDelta),0);
});

test('Descer parado com Acelerar mantém a rota vertical pelo botão e pelo joystick',()=>{
 for(const [y,descendo] of [[1,false],[0,true]]){
  const S=criaManche();let p;
  for(let i=0;i<120;i++)p=pilota(S,{y,descendo,propulsao:true,dt:.02});
  assert.equal(p.subidaVertical,true);assert.equal(p.mov,false);assert.equal(p.pitch,0);
  if(y)assert.ok(p.vertical<0);
 }
});

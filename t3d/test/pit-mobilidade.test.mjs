import test from 'node:test';
import assert from 'node:assert/strict';
import {criarVooPit,PIT_MOBILIDADE} from '../src/mundo/poderes/pit-mobilidade.js';
import {perfilResolucao} from '../src/resolucao.js';
test('Pit: recusa pouso na água; destransformação volta ao ponto de origem seguro',()=>{const J={x:3,y:0,z:4},M={jogador:()=>J,transformacao:{S:{alt:100}},cen:{chao:()=>0,extraChao:{bloqueado:(x)=>x>10}},ctx:{teleporta(x,z){J.x=x;J.z=z;},mostraAviso(){}}};let ativo=true;const v=criarVooPit(M,()=>ativo);v.voo();J.x=30;assert.equal(v.voo(false),false);assert.equal(v.voando(),true);ativo=false;v.desliga();assert.deepEqual([J.x,J.z],[3,4]);assert.equal(M.transformacao.S.alt,0);assert.equal(v.voando(),false);assert.equal(v.voo(),false);});
test('Resolução: modo manual respeita escala em telas comuns e de alta densidade',()=>{assert.equal(perfilResolucao('baixa',1).pixelRatio,.5);assert.equal(perfilResolucao('baixa',2).pixelRatio,1);assert.equal(perfilResolucao('minima',1).pixelRatio,.2);assert.equal(perfilResolucao('media',2).automatico,false);assert.equal(perfilResolucao('inválida',1).modo,'auto');});
test('Pit recusa pouso em parede inclinada sem desligar o voo',()=>{const J={x:0,y:0,z:0},M={jogador:()=>J,transformacao:{S:{}},cen:{chao:(x)=>x*10,extraChao:{}},ctx:{mostraAviso(){}}},v=criarVooPit(M,()=>true);v.voo(true);assert.equal(v.voo(false),false);assert.ok(v.voando());});

const U=2.94;
function modelo(){const J={x:0,y:12*U,z:0,yaw:0},M={jogador:()=>J,transformacao:{S:{}},cen:{chao:()=>12*U,chaoNivel:12*U,extraChao:{}},ctx:{mostraAviso(){}}},v=criarVooPit(M,()=>true);const tick=(n=1,opts={},subir=0)=>{for(let i=0;i<n;i++)v.altura(.02,subir,opts);};return{J,M,v,tick};}
test('Decolagem prepara e acende os propulsores antes de elevar; estabiliza a 30 m relativos ao solo',()=>{const{v,tick,J}=modelo(),eventos=[];v.eventos.assina(e=>eventos.push(e.nome));v.voo(true);const y=J.y;tick(12);assert.equal(v.S.absolutaY,y);assert.ok(v.S.potencia>0);tick(12);assert.equal(v.S.fase,'ignicao');assert.equal(v.S.absolutaY,y);tick(400);assert.equal(v.S.decolando,false);assert.ok(Math.abs(v.S.alturaM-30)<.001);assert.equal(v.S.verticalMS,0);assert.ok(eventos.includes('jatos:ignicao')&&eventos.includes('decolagem')&&eventos.includes('voo:estacionario'));});
test('Acelerar e Mach 3 reduzem tempo de decolagem, sem ultrapassar a altura alvo',()=>{const mede=(acel,mach)=>{const{v}=modelo();v.voo(true);if(mach)v.preparaTurbo();let max=0,n=0;while(v.S.decolando&&n<1000){v.altura(.01,0,{hipersonico:acel});max=Math.max(max,v.S.verticalMS);assert.ok(v.S.alturaM<=30.00001);n++;}return{n,max};},normal=mede(false,false),acel=mede(true,false),mach=mede(true,true);assert.ok(acel.n<normal.n);assert.ok(mach.n<acel.n*.85,`Mach ${mach.n}, normal ${acel.n}`);assert.ok(mach.max<=400/3.6);});
test('Mach 3 direciona a propulsão para cima e mantém o limite de 4.000 km/h',()=>{const{v,tick}=modelo();v.voo(true);tick(400);v.S.teclas.add('KeyW');v.preparaTurbo();v.S.absolutaY=-1000*U;let max=0;for(let i=0;i<100;i++){v.altura(.02,0,{hipersonico:true});max=Math.max(max,v.S.verticalMS);}assert.ok(max>3000/3.6&&max<=4000/3.6);assert.equal(v.velocidade(false,true,true)/U*3.6,4000);assert.ok(Math.abs(v.velocidade(false,true,false)/U-90)<1e-8);assert.ok(Math.abs(v.velocidade(true,true,false)/U-150)<1e-8);});
test('Manche intervém na decolagem; W/S e turbo continuam compatíveis; A/D giram só o corpo (sem curva)',()=>{const{v,tick,J}=modelo();v.voo(true);tick(50);v.altura(.02,0,{pilotagem:true,verticalMS:22,intervencao:true});assert.equal(v.S.decolando,false);const y=v.S.absolutaY;v.tecla({code:'KeyW'});tick(40);assert.ok(v.S.absolutaY>y);v.tecla({code:'KeyS'});tick(70);assert.ok(v.S.verticalMS<0);v.tecla({code:'KeyD'});assert.equal(v.giro(),1);v.tecla({code:'KeyA'});assert.equal(v.giro(),0);assert.equal(J.yaw,0);v.tecla({code:'Digit2'});assert.ok(v.turbo());v.limpa();assert.equal(v.turbo(),false);tick(200);assert.ok(Math.abs(v.S.verticalMS)<.001);});
test('Altitude absoluta é preservada ao cruzar o cânion; limites de altura respeitados',()=>{const{v,M,tick}=modelo();v.voo(true);tick(400);const y=v.S.absolutaY;M.cen.chao=()=>-2000;tick(20);assert.equal(v.S.absolutaY,y);tick(2000,{},1);assert.equal(PIT_MOBILIDADE.maxAlturaM,720);assert.equal(v.S.absolutaY,M.cen.chaoNivel+720*U);tick(2000,{},-1);assert.ok(v.S.absolutaY>=-2000+.6*U);});

test('Subida parada reaproveita a velocidade dos propulsores em Acelerar e Mach 3', () => {
  const mede=mach=>{
    const {v,M}=modelo();v.voo(true);v.chegadaTemporal({y:42*U,piso:12*U});
    M.cen.chaoNivel=10000*U;v.S.teclas.add('KeyW');
    if(mach)v.preparaTurbo();
    for(let i=0;i<160;i++)v.altura(.02,0,{hipersonico:true});
    const ms=v.S.verticalMS;
    assert.ok(Math.abs(ms-v.velocidade(false,true)/U)<.001);
    v.dispose();return ms;
  };
  assert.ok(mede(true)>mede(false)*10);
});

test('Voo avançando conserva propulsão horizontal e melhora levemente subida e mergulho', () => {
  for(const sinal of [-1,1]) {
    const {v,J}=modelo();v.voo(true);v.chegadaTemporal({y:400*U,piso:12*U});
    J.vel=1000*U;v.preparaTurbo();
    for(let i=0;i<15;i++)v.altura(.02,0,{horizontal:true,hipersonico:true,pilotagem:true,verticalMS:sinal*1000});
    assert.equal(Math.sign(v.S.verticalMS),sinal);
    assert.ok(Math.abs(v.S.verticalMS)>90);
    assert.ok(Math.abs(v.S.verticalMS)<=464/3.6);
    assert.equal(v.velocidade(false,true)/U*3.6,4000);
    v.dispose();
  }
});

test('Passar da subida Mach para avanço desacelera o impulso vertical suavemente', () => {
  const {v,J}=modelo();v.voo(true);v.chegadaTemporal({y:400*U,piso:12*U});
  v.S.verticalMS=900;J.vel=100*U;
  v.altura(.02,0,{horizontal:true,pilotagem:true,verticalMS:0});
  assert.ok(v.S.verticalMS>700 && v.S.verticalMS<900);
  v.dispose();
});

test('Mach 3 no computador usa 2 e libera E para os ataques; no mobile E segue compatível',()=>{
 const {v,M}=modelo();v.voo(true);
 assert.equal(v.tecla({code:'KeyE'}),false);
 assert.ok(v.tecla({code:'Digit2'}));assert.ok(v.turbo());v.limpa();assert.equal(v.turbo(),false);
 assert.ok(v.tecla({code:'Numpad2'}));assert.ok(v.turbo());v.limpa();
 assert.equal(v.tecla({code:'Digit2',ctrlKey:true}),false);
 M.ctx.toque=true;
 assert.equal(v.tecla({code:'Digit2'}),false);
 assert.ok(v.tecla({code:'KeyE'}));assert.ok(v.turbo());
 v.dispose();
});

test('Descida vertical responde a Acelerar e Mach 3 com o mesmo impulso da subida',()=>{
 const mede=(acelerar,mach)=>{
  const {v,M,J}=modelo();v.voo(true);v.chegadaTemporal({y:700*U,piso:12*U});
  M.cen.chao=()=>-10000*U;v.tecla({code:'KeyS'});
  M.H={andarMod:{teclas:new Set(acelerar&&!mach?['Space']:[])}};
  if(mach)v.tecla({code:'Digit2'});
  const inicio=v.S.absolutaY;
  for(let i=0;i<160;i++)v.altura(.02,0,{hipersonico:v.acelerando()});
  assert.ok(v.S.absolutaY<inicio);assert.equal(J.x,0);assert.equal(J.z,0);
  const velocidade=-v.S.verticalMS;
  if(acelerar)assert.ok(Math.abs(velocidade-v.velocidade(false,true)/U)<.001);
  v.dispose();return velocidade;
 };
 const normal=mede(false,false),acelerada=mede(true,false),mach=mede(true,true);
 assert.ok(acelerada>normal*3);assert.ok(mach>acelerada*10);
});

test('Descer enquanto avança também ganha velocidade ao usar Acelerar e Mach 3',()=>{
 const mede=(hipersonico,mach)=>{
  const {v,M,J}=modelo();v.voo(true);v.chegadaTemporal({y:700*U,piso:12*U});
  M.cen.chao=()=>-10000*U;J.vel=1000*U;v.S.teclas.add('KeyS');if(mach)v.preparaTurbo();
  for(let i=0;i<100;i++)v.altura(.02,0,{horizontal:true,hipersonico});
  const velocidade=-v.S.verticalMS;v.dispose();return velocidade;
 };
 const normal=mede(false,false),acelerada=mede(true,false),mach=mede(true,true);
 assert.ok(acelerada>normal*3);assert.ok(mach>acelerada*1.15);assert.ok(mach<=464/3.6);
});

test('Segurar 2 ativa Mach 3 diretamente; soltar preserva o acelerador Espaço independente',()=>{
 const janela=globalThis.window,documento=globalThis.document;
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 try{
  const {v,M}=modelo(),teclas=new Set();M.H={andarMod:{teclas}};
  v.voo(true);assert.equal(v.acelerando(),false);
  assert.ok(v.tecla({code:'Digit2'}));assert.ok(v.turbo());assert.ok(v.acelerando());
  assert.equal(teclas.has('Space'),false);
  const e=new Event('keyup');Object.assign(e,{code:'Digit2'});window.dispatchEvent(e);
  assert.equal(v.turbo(),false);assert.equal(v.acelerando(),false);assert.equal(v.S.teclas.has('Digit2'),false);
  teclas.add('Space');v.tecla({code:'Digit2'});window.dispatchEvent(e);
  assert.equal(v.turbo(),false);assert.ok(v.acelerando());assert.ok(teclas.has('Space'));
  teclas.delete('Space');assert.equal(v.acelerando(),false);v.dispose();
 }finally{
  if(janela===undefined)delete globalThis.window;else globalThis.window=janela;
  if(documento===undefined)delete globalThis.document;else globalThis.document=documento;
 }
});

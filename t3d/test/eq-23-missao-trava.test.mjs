import {test,mock} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {criarMissoes} from '../src/mundo/missoes/missoes.js';import {registrarCenasLendas} from '../src/mundo/lendas/missoes.js';
import {podeAparecer} from '../src/mundo/lendas/regras.js';import {GAME_TIME_CONFIG,U} from '../src/mundo/config.js';import {MISSOES} from '../../data/missoes/index.js';
const lobisomem=JSON.parse(await readFile(new URL('../../data/chefoes/lobisomem.json',import.meta.url),'utf8'));
const vira=()=>new Promise(ok=>setImmediate(ok)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)/U;

/* DOM mínimo: só o que o painel de diálogo do diretor usa */
function dom(){
 const el=()=>({style:{},dataset:{},filhos:[],appendChild(f){this.filhos.push(f);},append(...f){this.filhos.push(...f);},remove(){}});
 globalThis.document={createElement:el};globalThis.window={addEventListener(){},removeEventListener(){}};return el();
}
function base(inicial){
 let dados=inicial?JSON.stringify(inicial):null;globalThis.localStorage={getItem:()=>dados,setItem:(k,v)=>{dados=v;}};
 const J={x:0,y:0,z:0},avisos=[],R={h:21,dia:0,lua:.6,mult:1,pausa:false,salto:false};
 const ciclo={relogio:R,estado:{get moonFrac(){return R.lua;}},hora:()=>R.h,diaJogo:()=>R.dia,diaSemana:()=>(R.dia+2)%7,emSalto:()=>R.salto,horaTexto:()=>'',
  ajustaHora(h){R.h=h;},pulaHoras(d){R.h+=d;while(R.h>=24){R.h-=24;R.dia++;}},luaCheia(){R.lua=1;},
  tick(dt){if(!R.pausa)ciclo.pulaHoras(dt*R.mult/GAME_TIME_CONFIG.realSecondsPerGameHour);}};
 const M={ciclo,jogador:()=>J,terminal:{msg(){}},ctx:{mostraAviso:t=>avisos.push(t),teleporta(x,z){J.x=x;J.z=z;}},viagem:{todos:()=>[]},lugares:{ano:'1950',epoca:()=>M.lugares.ano},personagens:{ativo:'pit'},cen:{colisores:[]}};
 return {M,J,avisos,ciclo,le:()=>JSON.parse(dados),novo:()=>(M.missoes=criarMissoes(M))};
}

const comCena=MISSOES.find(m=>!m.emBreve&&!m.respeitaPrereq&&m.etapas.findIndex(e=>e.tipo==='cena')>0),iCena=comCena.etapas.findIndex(e=>e.tipo==='cena');
async function ate(Q){while(Q.etapa<iCena)Q.avanca();for(let i=0;i<4;i++)await vira();}

/* Joga "O lobo voltou" andando em linha reta até cada objetivo, com o relógio correndo na velocidade do jogo. */
async function jogaLobo({velMS,parede=0,durante,cancelaEm}){
 mock.timers.enable({apis:['setTimeout','setInterval']});const erro=console.error;console.error=()=>{};
 try{
  const F=base(),{M,J,ciclo}=F;M.ui=dom();const Q=F.novo();
  const lugar={roda:{x:0,z:0},capela:{x:37*U,z:0},olaria:{x:0,z:1117*U}},chefes={atual:null,S:{ultimo:null},termina(){chefes.atual=null;},
   inicia(id,p,op){if(!op.forca&&!podeAparecer(lobisomem,{hora:ciclo.hora(),lua:ciclo.estado.moonFrac,semana:ciclo.diaSemana(),epoca:M.lugares.epoca()}))return false;chefes.atual={id};return true;}};
  const L={efeitos:[],temporarios:new Set(),fogos:[],save:{itens:{}},salva(){},chao:()=>0,distancia:dist,local:id=>({...lugar[id]}),chefes,trilha:()=>({visible:true,traverse(){},removeFromParent(){}}),
   livre:p=>parede&&dist(p,lugar.capela)<parede?{x:lugar.capela.x-(parede+1)*U,z:lugar.capela.z}:p,
   esperaNoite(){for(let i=0;i<7&&ciclo.diaSemana()!==5;i++)ciclo.pulaHoras(24);ciclo.luaCheia();ciclo.ajustaHora(0);}};
  registrarCenasLendas(M,L);Q.flag('lendas:lobisomem',true);assert.ok(Q.inicia('lenda-lobo'));
  /* troca por outra missão no meio do trajeto: a nova abre um painel antes de a cena antiga terminar de se limpar */
  const cancelada=async()=>{for(const e of comCena.etapas)if(e.cena)Q.registraCena(e.cena,async X=>{await X.confirma('Outra');await new Promise(()=>{});});
   assert.ok(Q.inicia(comCena.id,{forca:true}));assert.equal(ciclo.relogio.pausa,false);await ate(Q);assert.ok(Q.S.painel);
   for(let i=0;i<5;i++){mock.timers.tick(200);await vira();}Q.S.painel.filhos[0].filhos.find(f=>f.onclick).onclick();await vira();
   return {pausa:ciclo.relogio.pausa,mult:ciclo.relogio.mult,efeitos:L.efeitos.length,ativa:Q.ativa.id};};
  /* n quadros com o jogador parado; conta os erros que cada efeito lançaria no laço do jogo */
  const passa=async n=>{let erros=0;for(let i=0;i<n;i++){ciclo.tick(dt);for(const f of L.efeitos.slice())try{f(dt,J);}catch(_){erros++;}mock.timers.tick(100);await vira();}return erros;};
  const dt=.1;let t=0,caminho=0,recuos=0;const ajusta=ciclo.ajustaHora;ciclo.ajustaHora=h=>{if(caminho)recuos++;ajusta(h);};
  for(;t<900&&!chefes.atual&&Q.ativa;t+=dt){
   const botao=Q.S.painel?.filhos[0]?.filhos.find(f=>f.onclick);
   if(botao)botao.onclick();
   else{const a=Q.alvoPos();if(a){const d=dist(a,J),k=Math.min(1,velMS*dt/(d||1)),n={x:J.x+(a.x-J.x)*k,z:J.z+(a.z-J.z)*k};if(!parede||dist(n,lugar.capela)>=parede)Object.assign(J,n);if(dist(a,lugar.olaria)<1&&d>16){caminho+=dt;await durante?.(ciclo,caminho,{M,L,Q,passa});if(cancelaEm&&caminho>=cancelaEm){assert.equal(ciclo.relogio.pausa,true);return await cancelada();}}}Q.tecla({code:'KeyE',preventDefault(){}});}
   ciclo.tick(dt);for(const f of L.efeitos.slice())f(dt,J);mock.timers.tick(100);await vira();
  }
  const r={luta:!!chefes.atual,ativa:Q.ativa?.id||null,caminho,hora:ciclo.hora(),semana:ciclo.diaSemana(),lua:ciclo.estado.moonFrac,avisos:F.avisos,recuos};
  if(r.luta){const h=ciclo.hora();for(let i=0;i<50;i++){ciclo.tick(dt);for(const f of L.efeitos.slice())f(dt,J);}r.relogioNaLuta=ciclo.hora()-h;}
  Q.abandona();for(let i=0;i<5;i++){mock.timers.tick(200);await vira();}r.efeitos=L.efeitos.length;return r;
 }finally{mock.timers.reset();console.error=erro;}
}
for(const [nome,velMS] of [['correndo',9.8],['correndo devagar',5.8],['caminhando',2]])
 test('O lobo voltou: quem vai '+nome+' da vila à Olaria sempre começa a luta, ainda na meia-noite de lua cheia',async()=>{
  const r=await jogaLobo({velMS});assert.ok(r.caminho>GAME_TIME_CONFIG.realSecondsPerGameHour,'o trajeto precisa ser maior que a janela de 1 h');
  assert.ok(r.luta,'a luta não começou');assert.ok(r.hora<1);assert.equal(r.semana,5);assert.ok(r.lua>=.95);
  assert.ok(r.relogioNaLuta>.1,'na luta o relógio volta a correr');assert.equal(r.efeitos,0);
  assert.equal(r.recuos,0,'recuar o relógio a cada quadro dispara de novo os eventos da agenda');
 });
test('O lobo voltou: adiantar o relógio ou virar o dia no trajeto não impede a luta',async()=>{
 let fez=0;const r=await jogaLobo({velMS:9.8,durante:(c,t)=>{if(t>20&&!fez){fez=1;c.pulaHoras(5);}if(t>60&&fez===1){fez=2;c.pulaHoras(30);}}});
 assert.equal(fez,2);assert.ok(r.luta);assert.ok(r.hora<1);assert.equal(r.semana,5);
});
test('O lobo voltou: a tocha é entregue do lado de fora, porque a capela é maciça',async()=>{assert.ok((await jogaLobo({velMS:9.8,parede:8.5})).luta);});

test('Trocar de missão no trajeto solta o relógio na hora, sem deixá-lo parado para sempre',async()=>{
 assert.deepEqual(await jogaLobo({velMS:9.8,cancelaEm:5}),{pausa:false,mult:1,efeitos:0,ativa:comCena.id});
});

test('Fora de 1950 o relógio corre e aceita outra hora; na volta a noite espera de novo e a luta começa',async()=>{
 let fez=false;const r=await jogaLobo({velMS:9.8,durante:async(c,t,{M,passa})=>{
  if(fez||t<20)return;fez=true;assert.equal(c.relogio.pausa,true);
  M.lugares.ano='2026';await passa(1);const h=c.hora();await passa(50);assert.ok(c.hora()-h>.1,'o relógio ficou parado no parque');
  c.ajustaHora(12);await passa(50);assert.ok(c.hora()>12&&c.hora()<13,'pedir 12h devolveu à meia-noite');
  M.lugares.ano='1950';await passa(3);assert.equal(c.relogio.pausa,true);assert.ok(c.hora()<1);
 }});
 assert.ok(fez);assert.ok(r.luta);assert.ok(r.hora<1);assert.equal(r.semana,5);assert.ok(r.relogioNaLuta>.1);
});
test('Uma pausa feita pelo próprio jogador fora de 1950 é respeitada',async()=>{
 let fez=false;await jogaLobo({velMS:9.8,durante:async(c,t,{M,passa})=>{
  if(fez||t<20)return;fez=true;M.lugares.ano='2026';await passa(1);c.relogio.pausa=true;await passa(5);assert.equal(c.relogio.pausa,true);c.relogio.pausa=false;M.lugares.ano='1950';
 }});assert.ok(fez);
});
for(const [nome,acaba] of [['trocar por outra missão',Q=>Q.inicia(comCena.id,{forca:true})],['abandonar',Q=>Q.abandona()],['falhar',Q=>Q.falha('teste')]])
 test('Ao '+nome+' no trajeto, nenhum quadro lança erro antes da limpeza',async()=>{
  let erros=null;await jogaLobo({velMS:9.8,durante:async(c,t,{L,Q})=>{
   if(erros!==null||t<5)return;for(const e of comCena.etapas)if(e.cena)Q.registraCena(e.cena,()=>new Promise(()=>{}));
   acaba(Q);erros=0;for(let i=0;i<6;i++)for(const f of L.efeitos.slice())try{f(1/60,{x:0,z:0});}catch(_){erros++;}
   assert.equal(c.relogio.pausa,false,'o relógio ficou preso');
  }});
  assert.equal(erros,0);
 });

/* ---------- diretor: erro em uma cena ---------- */
async function calado(f){const erro=console.error;let n=0;console.error=()=>{n++;};try{await f();}finally{console.error=erro;}return n;}
test('Erro em uma cena vira falha com aviso, sem castigo, e a missão pode ser repetida na mesma etapa',async()=>{
 const F=base({v:1,concl:{antiga:{dia:1}},falhas:{},flags:{x:true},viagem:{v:true},atual:null}),Q=F.novo();let quebra=true;const eventos=[];Q.ouve((t,d)=>t==='falha'&&eventos.push(d));
 for(const e of comCena.etapas)if(e.cena)Q.registraCena(e.cena,async()=>{if(quebra)throw Error('defeito');await new Promise(()=>{});});
 const economia=structuredClone(Q.prog.economia);
 assert.equal(await calado(async()=>{Q.inicia(comCena.id,{forca:true});await ate(Q);}),1,'o erro técnico continua no console');
 assert.equal(Q.ativa,null,'a missão ficou presa');assert.equal(eventos.length,1);assert.match(F.avisos.at(-1),/falhou.*tentar de novo/);
 const s=F.le();assert.deepEqual(s.concl,{antiga:{dia:1}});assert.deepEqual(s.falhas,{});assert.deepEqual(s.flags,{x:true});assert.deepEqual(s.viagem,{v:true});assert.deepEqual(s.economia,economia);
 assert.deepEqual(s.atual,{id:comCena.id,etapa:iCena},'recarregar volta à mesma etapa');assert.equal(Q.estadoDe(comCena),'disponivel');
 quebra=false;assert.ok(Q.inicia(comCena.id));assert.equal(Q.etapa,iCena);await ate(Q);assert.equal(Q.ativa.id,comCena.id);
});
test('Se a etapa retomada quebra outra vez, a próxima tentativa começa do zero',async()=>{
 const F=base(),Q=F.novo();for(const e of comCena.etapas)if(e.cena)Q.registraCena(e.cena,async()=>{throw Error('defeito');});
 await calado(async()=>{Q.inicia(comCena.id,{forca:true});await ate(Q);Q.inicia(comCena.id);assert.equal(Q.etapa,iCena);await ate(Q);});
 assert.equal(Q.ativa,null);assert.equal(F.le().atual,null);Q.inicia(comCena.id);assert.equal(Q.etapa,0);
});
test('Cancelar e falhar de propósito seguem iguais; erro atrasado não derruba a missão seguinte',async()=>{
 const F=base(),Q=F.novo();let solta;for(const e of comCena.etapas)if(e.cena)Q.registraCena(e.cena,async()=>{await new Promise(ok=>{solta=ok;});throw Error('atrasado');});
 Q.inicia(comCena.id,{forca:true});await ate(Q);const antiga=solta;Q.abandona();assert.equal(F.le().atual,null);assert.deepEqual(F.le().falhas,{});
 Q.inicia(comCena.id,{forca:true});assert.equal(Q.etapa,0);await ate(Q);const n=F.avisos.length;await calado(async()=>{antiga();for(let i=0;i<4;i++)await vira();});
 assert.equal(Q.ativa.id,comCena.id);assert.equal(F.avisos.length,n);
 Q.falha('morte');assert.ok(F.le().falhas[comCena.id]);assert.equal(F.le().atual,null);assert.equal(Q.estadoDe(comCena),'falhou');
});

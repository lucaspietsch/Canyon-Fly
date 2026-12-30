import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as teclado from '../src/teclado-combate.js';import {criarMissoes} from '../src/mundo/missoes/missoes.js';import {U} from '../src/mundo/config.js';
/* A função tecla() de verdade, recortada do mundo (criarMundo precisa de WebGL), até o ponto em que devolve a tecla ao modo andar. */
const fonte=await readFile(new URL('../src/mundo/index.js',import.meta.url),'utf8');
const trecho=fonte.slice(fonte.indexOf('  const teclaPersonagem = e =>'),fonte.indexOf('    const evK = '));assert.match(trecho,/function tecla\(e\)/);
const monta=new Function('M','teclado','const {ataqueComputador,criarInteracaoComputador}=teclado;let pr=null,painel=null,depurar=false;const fechaRelogio=()=>{},copiaPosicao=()=>{};'+trecho+'return false;}return tecla;');

function jogo({ativo='tupa',liberado=true,toque=false}={}){
 let dados=null;globalThis.localStorage={getItem:()=>dados,setItem:(k,v)=>{dados=v;}};
 const J={x:0,y:0,z:0},log=[],est={alvo:null},nada={tecla:()=>false};
 const poder=id=>({tecla:e=>{if(ativo!==id||!liberado||e.code==='KeyE'||e.code==='Enter')return false;log.push('ataque:'+e.code);return true;}});
 const M={partes:[],jogador:()=>J,andando:()=>true,ctx:{toque,mostraAviso(){},construindo:()=>false},terminal:{msg(){}},viagem:{todos:()=>[]},
  ciclo:{hora:()=>8,diaJogo:()=>1,relogio:{mult:1}},H:{andarMod:{emCinema:()=>false,estado:()=>est}},personagens:{ativo,S:{tela:false}},
  gente:{aberto:false,dialogoAberto(){return this.aberto;},fechaDialogo(){this.aberto=false;log.push('fecha diálogo');}},
  lendas:{chefes:{atual:null},tecla(e){if(M.tochaPerto&&e.code==='KeyE'&&!e.repeat){log.push('tocha');return true;}return false;}},
  poderes:{liberado:()=>liberado,chefePerto:()=>null,tecla:e=>poder(ativo).tecla(e),pit:poder('pit'),jackao:poder('jackao'),krig:poder('krig'),mohr:nada,mary:nada,diully:nada,kauling:poder('kauling'),carlao:nada}};
 M.missoes=criarMissoes(M);M.missoes.S.dicaEl={style:{display:'none'}};M.partes.push({tecla:e=>M.missoes.tecla(e)});
 const tecla=monta(M,teclado);
 return {M,J,est,log,
  npc(){M.missoes.hotspot('npc',{x:0,z:0},'Falar').then(()=>log.push('conversa'));M.missoes.tick(.01);},
  async aperta(code,x={}){const e={code,repeat:false,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,parou:false,preventDefault(){},stopImmediatePropagation(){e.parou=true;},...x};
   if(!tecla(e)&&!e.repeat&&est.alvo&&(code==='KeyE'||code==='Enter'))log.push('alvo:'+est.alvo);   // o que aoTeclaBaixo faz em andar.js
   await new Promise(ok=>setImmediate(ok));M.missoes.tick(.01);return e;}};
}
const ATAQUE={tupa:'KeyS',pit:'KeyF',krig:'KeyS',jackao:'KeyS',kauling:'KeyS'};
for(const ativo of Object.keys(ATAQUE)){
 test(ativo+' com poderes: E conversa e usa portas quando há dica; longe, ataca',async()=>{
  const G=jogo({ativo});G.npc();await G.aperta('KeyE');assert.deepEqual(G.log,['conversa']);
  G.log.length=0;await G.aperta('KeyE');assert.deepEqual(G.log,['ataque:'+ATAQUE[ativo]]);
  G.log.length=0;G.est.alvo='portao';await G.aperta('KeyE');assert.deepEqual(G.log,['alvo:portao']);
 });
 test(ativo+' com poderes: Enter conversa e usa portas, inclusive perto de chefão, e nunca ataca',async()=>{
  const G=jogo({ativo});G.npc();await G.aperta('Enter');assert.deepEqual(G.log,['conversa']);
  G.log.length=0;await G.aperta('Enter');assert.deepEqual(G.log,[]);
  G.M.lendas.chefes.atual={};G.npc();await G.aperta('Enter');G.est.alvo='portao';await G.aperta('Enter');assert.deepEqual(G.log,['conversa','alvo:portao']);
 });
}
test('Contra chefão, NPC ou porta por perto não rouba o ataque do E; a tocha da luta continua no E e no Enter',async()=>{
 for(const poe of [G=>{G.M.lendas.chefes.atual={};},G=>{G.M.poderes.chefePerto=()=>({});}]){
  const G=jogo();poe(G);G.npc();G.est.alvo='portao';await G.aperta('KeyE');assert.deepEqual(G.log,['ataque:KeyS']);
  G.log.length=0;G.M.tochaPerto=true;await G.aperta('KeyE');await G.aperta('Enter');assert.deepEqual(G.log,['tocha','tocha']);
 }
});
test('Segurar E ou Enter não repete a conversa nem vira ataque',async()=>{
 for(const code of ['KeyE','Enter']){
  const G=jogo();G.npc();await G.aperta(code);G.npc();G.est.alvo='portao';for(let i=0;i<5;i++)await G.aperta(code,{repeat:true});
  assert.deepEqual(G.log,['conversa']);G.log.length=0;await G.aperta(code);assert.deepEqual(G.log,['conversa']);
 }
});
test('Segurar E no ataque continua atacando e não aciona a interação que aparece no caminho',async()=>{
 const G=jogo();await G.aperta('KeyE');G.npc();G.est.alvo='portao';await G.aperta('KeyE',{repeat:true});assert.deepEqual(G.log,['ataque:KeyS','ataque:KeyS']);
});
test('Com o painel de diálogo aberto, o toque é só dele; a repetição não chega ao painel',async()=>{
 for(const liberado of [true,false])for(const code of ['KeyE','Enter']){
  const G=jogo({liberado});G.M.missoes.S.painel={};G.est.alvo='portao';
  assert.equal((await G.aperta(code)).parou,false,'o painel precisa receber o primeiro toque');assert.equal((await G.aperta(code,{repeat:true})).parou,true);assert.deepEqual(G.log,[]);G.M.missoes.S.painel=null;
 }
});
test('Diálogo de morador fecha com E ou Enter sem atacar',async()=>{for(const code of ['KeyE','Enter']){const G=jogo();G.M.gente.aberto=true;await G.aperta(code);assert.deepEqual(G.log,['fecha diálogo']);}});
test('Sem poderes liberados, E interage como antes',async()=>{const G=jogo({ativo:'pit',liberado:false});G.npc();await G.aperta('KeyE');G.est.alvo='portao';await G.aperta('KeyE');assert.deepEqual(G.log,['conversa','alvo:portao']);});
test('As outras teclas de ataque e os atalhos com Ctrl não mudam perto de um NPC',async()=>{
 const G=jogo();G.npc();G.est.alvo='portao';for(const c of ['KeyQ','KeyR','KeyT','KeyY','KeyU'])await G.aperta(c);
 assert.deepEqual(G.log,['KeyA','KeyD','KeyF','KeyG','KeyH'].map(c=>'ataque:'+c));assert.equal(teclado.criarInteracaoComputador?.(G.M)({code:'KeyE',ctrlKey:true})??null,null);
});
test('No celular nada passa pela regra do teclado',async()=>{
 const G=jogo({ativo:'jackao',toque:true});assert.equal(teclado.criarInteracaoComputador?.(G.M)({code:'KeyE'})??null,null);
 G.npc();await G.aperta('KeyE');G.est.alvo='portao';await G.aperta('KeyE');await G.aperta('KeyS');assert.deepEqual(G.log,['conversa','alvo:portao','ataque:KeyS']);
});
test('Voando alto sobre um NPC, o E ataca e o Enter interage; perto do chão, e na dica "[E]" das missões, o E interage',async()=>{
 const G=jogo({ativo:'pit'});G.est.alvo='npc';G.M.transformacao={S:{alt:100*U}};await G.aperta('KeyE');await G.aperta('Enter');assert.deepEqual(G.log,['ataque:KeyF','alvo:npc']);
 G.log.length=0;G.M.transformacao.S.alt=1*U;await G.aperta('KeyE');G.M.transformacao.S.alt=100*U;G.npc();await G.aperta('KeyE');assert.deepEqual(G.log,['alvo:npc','conversa']);
});

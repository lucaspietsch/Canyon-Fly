import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3,PerspectiveCamera,Mesh,BoxGeometry} from 'three';
import {instalaDom,El,envia,toca} from './helpers/dom-minimo.mjs';
import {criarAndar} from '../src/andar.js';
import {criarEstadoAudioPit} from '../src/audio/pit-estado.js';

/* E2 (29/12/2026): Esc sem menu e "✕ Sair" levavam à vista da plataforma, sem nenhum jeito de voltar. */
const braco=()=>({pv:new Group(),co:new Group(),mao:Object.assign(new Group(),{}).add(new Group())});
function boneco(){const av=new Group();return{av,tronco:new Group(),bD:braco(),bE:braco(),pernasA:{grupo:new Group(),quadril:[new Group(),new Group()],joelho:[new Group(),new Group()]},estat:[]};}
function jogo(t,{toque=false,opts={inicioDireto:true},editor=null,hotspots=[]}={}){
 const D=instalaDom();D.win.CANYONFLY_MODO=toque?'toque':'teclado';
 // o jogo agenda avisos por tempo: aqui eles não rodam
 t.mock.timers.enable({apis:['setTimeout','setInterval']});t.after(()=>{t.mock.timers.reset();D.desfaz();});
 const log=[],mundo={cen:{grupo:new Group()},partidas:0,preparando:false,hudPausado:false,personagens:{ativo:'mary'},poderes:{gauderio:{forma:()=>'',montado:()=>false},pit:{voando:()=>false,S:{},vooPoderes:{S:{}},mobilidade:{limpa(){},turbo:()=>false}},krig:{voando:()=>false},carlao:{cancela(){},pose(){}}},transformacao:{ativa:()=>false,S:{}},liga(){this.partidas++;},desliga(){log.push('mundo.desliga');},tecla:()=>false,autosave:{salva:()=>log.push('salvou')},viagem:{fechaMenu(){}}};
 const spawn={x:0,z:0,yaw:0},AV=boneco();
 const H={mundo,editor,cen:{spawn,spawnLan:null,colisores:[],hotspots,paredes:[],lona:{},climas:{ciclo:{nome:'Ciclo'}},climaAtual:()=>'ciclo',proximoClima(){},chao:()=>0,dentro:()=>false,tick(){}},trolleyModo:on=>log.push('real:'+on)};
 const ctl={enabled:true,target:new Vector3()},cam=new PerspectiveCamera();
 const A=criarAndar({cam,ctl,renderer:{domElement:new El('canvas')},el:D.raiz,AV,H,opts,voltar(){log.push('vista');}});
 A.ligar();A.colocar(321,-654,1);
 const acha=re=>D.raiz.todos.find(e=>re.test(e.getAttribute('aria-label')||e.texto)&&/button/i.test(e.tagName+(e.getAttribute('role')||'')));
 return{D,A,H,mundo,ctl,log,AV,acha,voltar:()=>acha(/voltar ao jogo/i),sai:()=>envia(acha(/^Sair$/),'pointerdown')};
}
const pos=A=>{const {x,z,camYaw}=A.estado();return{x,z,camYaw};};

test('Esc sem nenhum menu não tira do jogo: abre e fecha o menu do ☰',t=>{
 const {A,D,log}=jogo(t),ui=D.raiz.children[0];assert.ok(ui.hasAttribute('data-cf-limpo'));
 D.tecla('Escape');assert.equal(A.ativo(),true);assert.ok(!ui.hasAttribute('data-cf-limpo'),'painel completo, com ✕ Sair');
 D.tecla('Escape');assert.equal(A.ativo(),true);assert.ok(ui.hasAttribute('data-cf-limpo'));assert.ok(!log.includes('mundo.desliga'));
});
for(const [nome,volta] of Object.entries({'mouse ou toque':X=>toca(X.voltar()),Esc:X=>X.D.tecla('Escape'),Enter:X=>X.D.tecla('Enter')}))
 test('depois de ✕ Sair dá para voltar com '+nome+' ao mesmo lugar, sem desmontar o mundo',t=>{
  const X=jogo(t),antes=pos(X.A);X.sai();
  assert.equal(X.A.ativo(),false);assert.equal(X.mundo.preparando,true,'mundo parado');assert.ok(X.log.includes('salvou'));assert.equal(X.ctl.enabled,true,'a plataforma pode ser examinada');
  const b=X.voltar();assert.ok(b,'botão de voltar visível');assert.ok(parseFloat(b.style.minHeight)>=56);assert.match(b.style.cssText,/safe-area-inset-bottom/);
  volta(X);assert.equal(X.A.ativo(),true);assert.deepEqual(pos(X.A),antes);assert.equal(X.AV.av.position.x,321);
  assert.equal(X.mundo.preparando,false);assert.equal(X.mundo.partidas,1);assert.ok(!X.log.includes('mundo.desliga'),'missão, voo e época continuam');
  assert.equal(X.voltar(),undefined);assert.equal(X.ctl.enabled,false);
  X.D.tecla('Escape');assert.equal(X.A.ativo(),true,'as teclas do jogo voltaram, uma vez só');X.sai();assert.ok(X.voltar(),'dá para repetir');
 });
test('segurar Esc não faz sair e voltar em sequência; com o editor aberto, Esc é do editor',t=>{
 let ed=false;const editor={ativo:()=>ed,editar(on){ed=on;},registros:()=>[],catalogo:()=>[]},X=jogo(t,{editor});
 X.sai();X.D.tecla('Escape',{repeat:true});assert.equal(X.A.ativo(),false);
 ed=true;X.D.tecla('Escape');assert.equal(X.A.ativo(),false);toca(X.voltar());assert.equal(X.A.ativo(),true);assert.equal(ed,false,'voltar fecha o editor');
});
test('ligar() também retoma, e desligar() com o jogo suspenso desmonta de vez',t=>{
 const X=jogo(t),antes=pos(X.A);X.sai();X.A.ligar();assert.deepEqual(pos(X.A),antes);assert.equal(X.mundo.partidas,1);
 X.sai();X.A.desligar();assert.equal(X.voltar(),undefined);assert.ok(X.log.includes('mundo.desliga'));assert.equal(X.mundo.preparando,false);
});
test('página com vista própria (aoAndar) continua desligando o modo de andar por completo',t=>{
 const avisos=[],X=jogo(t,{opts:{aoAndar:on=>avisos.push(on)}});X.sai();
 assert.deepEqual(avisos,[true,false]);assert.ok(X.log.includes('mundo.desliga'));assert.equal(X.voltar(),undefined);
});

/* 30/12/2026, revisão do "Sair e voltar" */
test('Enter em "Examinar o trolley" mostra a plataforma e o mesmo toque não volta; só um Enter novo volta',t=>{
 const X=jogo(t,{hotspots:[{id:'trolley',rotulo:()=>'Examinar o trolley',x:321,z:-654,r:9}]}),{A,D}=X;A.tick(.016);assert.equal(A.estado().alvo,'trolley');
 D.aperta('Enter');assert.equal(A.ativo(),false,'o toque que saiu não clica no Voltar');
 for(let i=0;i<4;i++)D.aperta('Enter',{repeat:true});assert.equal(A.ativo(),false,'segurar também não');
 D.aperta('Enter');assert.equal(A.ativo(),false,'sem soltar não vale como toque novo');
 D.solta('Enter');assert.equal(A.ativo(),false);D.aperta('Enter');assert.equal(A.ativo(),true);
 A.tick(.016);D.aperta('Enter',{repeat:true});D.solta('Enter');assert.equal(A.ativo(),true,'o toque que voltou não examina o trolley de novo');
 D.aperta('Enter');assert.equal(A.ativo(),false,'depois de solto, o Enter é do jogo outra vez');
});
test('com o jogo pausado nenhuma tecla chega aos painéis, e a que volta para no Voltar',t=>{
 const X=jogo(t),{A,D}=X,visto=[];
 // como a fala de missão (window) e a janela de Música (document): ouvintes próprios, em captura
 for(const [onde,alvo] of [['fala',D.win],['musica',D.doc]])for(const tipo of ['keydown','keypress','keyup'])alvo.addEventListener(tipo,e=>visto.push(onde+':'+tipo+':'+e.code),true);
 D.aperta('KeyE');D.solta('KeyE');assert.equal(visto.length,4,'jogando, os painéis recebem');visto.length=0;
 X.sai();for(const c of ['KeyE','Space','Digit1','KeyM','ArrowUp']){D.doc.activeElement=null;D.aperta(c);D.solta(c);}assert.deepEqual(visto,[]);assert.equal(A.ativo(),false);
 for(const c of ['Enter','Escape']){if(A.ativo())X.sai();D.aperta(c);assert.equal(A.ativo(),true);D.aperta(c,{repeat:true});D.solta(c);assert.deepEqual(visto,[],c+' só volta');}
 D.aperta('KeyE');assert.deepEqual(visto,['fala:keydown:KeyE','musica:keydown:KeyE'],'de volta ao jogo, os painéis respondem');
});
test('pausar em voo cala o voo e os sons do mundo em repetição; voltar os retoma',t=>{
 const X=jogo(t),{A,mundo}=X,loops=new Map(),ouve=new Set(),muda=async s=>{ctx.state=s;for(const f of [...ouve])f({target:ctx});},ctx={state:'running',suspend:()=>muda('suspended'),resume:()=>muda('running'),addEventListener:(_,f)=>ouve.add(f),removeEventListener:(_,f)=>ouve.delete(f)};
 const engine={legados:new Set([{ctx}]),toca(){},para:k=>loops.delete(k),altera(){},loop:(k,id)=>id==null?loops.delete(k):loops.set(k,id),congela(){},paraJogo:()=>loops.clear()},estado=criarEstadoAudioPit(engine);
 let assinado=true;mundo.audioPit={engine,liga(){assinado=true;},desliga(){assinado=false;estado.reset();}};
 const quadro=()=>{if(!mundo.preparando)estado.tick(.05,{posicao:{x:0,y:90,z:0},yaw:0,voando:true,fase:'voo',decolando:false,potencia:.6});};
 quadro();assert.ok(loops.has('voo'));X.sai();
 quadro();assert.equal(loops.size,0,'nada em repetição na pausa');t.mock.timers.tick(1);assert.equal(ctx.state,'suspended');
 ctx.resume();assert.equal(ctx.state,'suspended','a tecla que pausou, um toque ou a volta para a aba não religam');
 X.D.tecla('Escape');assert.equal(A.ativo(),true);quadro();assert.ok(loops.has('voo'),'o voo volta com som');assert.equal(ctx.state,'running');assert.equal(assinado,true);
 assert.equal(ouve.size,0);
});
test('Esc com fala de missão ou com a janela de Música aberta não abre o ☰ no mesmo toque',t=>{
 const {A,D,mundo}=jogo(t),ui=D.raiz.children[0],limpo=()=>ui.hasAttribute('data-cf-limpo');mundo.missoes={S:{painel:{}}};
 D.tecla('Escape');assert.ok(limpo());mundo.missoes.S.painel=null;
 const m=new El();m.dataset.musicDialog='';D.raiz.append(m);D.tecla('Escape');assert.ok(limpo());m.remove();
 D.tecla('Escape');assert.ok(!limpo(),'sem nada aberto, o Esc continua abrindo o menu');assert.equal(A.ativo(),true);
});
for(const [caso,o,poe,texto] of [
 ['no chão',{},()=>{},'[E ou Enter] Abrir a porta'],['perto de um chefão',{},M=>{M.lendas.chefes.atual={};},'[Enter] Abrir a porta'],
 ['voando alto',{},M=>{M.transformacao.S.alt=300;},'[Enter] Abrir a porta'],['no celular',{toque:true},M=>{M.lendas.chefes.atual={};},'Abrir a porta']])
 test('A dica de portas e moradores diz as teclas que interagem: '+caso,t=>{
  globalThis.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});globalThis.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};globalThis.getComputedStyle=()=>({getPropertyValue:()=>''});t.after(()=>{delete globalThis.getComputedStyle;delete globalThis.matchMedia;delete globalThis.ResizeObserver;});
  const X=jogo(t,{...o,hotspots:[{id:'porta',x:321,z:-654,r:9,rotulo:()=>'Abrir a porta'}]});X.mundo.poderes.liberado=()=>true;X.mundo.lendas={chefes:{atual:null}};poe(X.mundo);X.A.tick(.016);
  assert.equal(X.D.raiz.todos.find(e=>/Abrir a porta$/.test(e.texto))?.texto,texto);
 });
test('No modo construir o E pega e solta a peça, e a dica diz isso',t=>{
 const peca=new Mesh(new BoxGeometry(2,2,2));peca.position.set(321,1,-652);
 const r={id:'cone',nome:'Cone',obj:peca},editor={ativo:()=>false,editar(){},registros:()=>[r],catalogo:()=>[],guardaHist(){},refresca(){},salvaLocal(){}},X=jogo(t,{editor}),cena=new Group();
 X.H.cen.grupo=new Group();cena.add(X.H.cen.grupo);const dica=()=>X.D.raiz.todos.find(e=>/(Pegar|Soltar) Cone$/.test(e.texto)&&e.style.display==='block')?.texto;
 X.D.tecla('KeyB');X.A.tick(.3);X.A.tick(.016);assert.equal(dica(),'[E ou Enter] Pegar Cone');
 X.D.tecla('KeyE');X.A.tick(.016);assert.equal(dica(),'[E ou Enter] Soltar Cone');X.D.tecla('KeyE');X.A.tick(.3);X.A.tick(.016);assert.equal(dica(),'[E ou Enter] Pegar Cone');
 X.mundo.poderes.liberado=()=>true;X.mundo.lendas={chefes:{atual:{}}};X.A.tick(.016);assert.equal(dica(),'[Enter] Pegar Cone','no chefão o E é do poder');
});
test('com fala e Música abertas juntas, as teclas são da Música: o Esc fecha só ela e o Enter não avança a fala',t=>{
 const X=jogo(t),{D,mundo}=X,visto=[];mundo.missoes={S:{painel:{}}};
 // a fala de missão escuta em captura na janela; a Música, no documento, e só fecha quem clica no fundo dela
 for(const tipo of ['keydown','keypress'])D.win.addEventListener(tipo,e=>visto.push(e.code),true);
 const fala=new El('button'),fundo=new El(),fechar=new El('button');fala.onclick=()=>visto.push('clique na fala');
 fundo.dataset.musicDialog='';fundo.append(fechar);fundo.click=()=>envia(fundo,'click');fundo.addEventListener('click',e=>{if(e.target===fundo)fundo.remove();});fundo.contains=n=>n===fundo||n===fechar;
 D.raiz.append(fala);D.raiz.append(fundo);
 D.doc.activeElement=fechar;for(const c of ['Enter','Space','KeyE','Digit1'])D.aperta(c);assert.deepEqual(visto,[]);assert.ok(fundo.parentNode);
 D.doc.activeElement=fala;D.aperta('Enter');assert.deepEqual(visto,[],'com o foco fora da Música o Enter não clica na fala');
 const e=D.aperta('Escape');assert.equal(fundo.parentNode,null,'o Esc fechou a Música');assert.equal(e.defaultPrevented,true);assert.deepEqual(visto,[]);assert.ok(D.raiz.children[0].hasAttribute('data-cf-limpo'),'e não abriu o ☰');
 D.aperta('Escape',{repeat:true});assert.deepEqual(visto,[],'segurar o Esc não chega à fala');D.solta('Escape');
 D.aperta('Escape');D.aperta('Enter');assert.deepEqual(visto.slice(0,2),['Escape','Enter'],'sem a Música, a fala responde de novo');
});
test('em telas de até 1400 px, com a barra aberta, o aviso fica abaixo de "Configurações" e por cima da ajuda',async()=>{
 const {readFile}=await import('node:fs/promises'),fonte=await readFile(new URL('../src/andar.js',import.meta.url),'utf8'),css=fonte.match(/"(@media\(max-width:1400px\)\{.*?\}\})"/)[1];
 const regra=alvo=>css.match(new RegExp(':not\\(\\[data-cf-mobile\\]\\):not\\(\\[data-cf-limpo\\]\\)>'+alvo+'\\{([^}]*)\\}'))?.[1]||'',topo=r=>+/top:(\d+)px!important/.exec(r)?.[1];
 const conf=topo(regra('\\[data-cf-ajustes\\]')),aviso=regra('\\.cf-aviso-movimento');
 assert.ok(topo(aviso)>=conf+40,'"Configurações" tem 39 px de altura (medido no navegador)');assert.match(aviso,/z-index:44\b/);
});

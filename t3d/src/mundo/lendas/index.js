import { Group, Mesh, CylinderGeometry, ConeGeometry, SphereGeometry, CircleGeometry, MeshBasicMaterial, MeshStandardMaterial, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { U } from '../config.js';
import { criarGaucho, GAUCHOS_1950 } from '../historico/gauchos.js';
import { descarta } from '../poderes/combate.js';
import { gritoSom } from '../lenda/criaturas.js';
import { novoSave, restauraSave, limita, respondeGrito, passoOlhar } from './regras.js';
import { criarAmbienteLendas } from './ambiente.js';
import { criarChefoes } from './chefoes.js';
import { registrarCenasLendas } from './missoes.js';
import { CHEFOES } from '../../../../data/chefoes/index.js';
import causos from '../../../../data/chefoes/causos.json';

const CHAVE='canyonfly:lendas:v1', AJUSTE='canyonfly:lendas:brilho-reduzido';
const NOMES={anselmo:'Seu Anselmo',honorio:'Seu Honório',lurdes:'Dona Lurdes',lenhador:'Lauro, o ferreiro',vigia:'Vigia do pavilhão',joaquim:'Joaquim',teodoro:'Seu Teodoro'};
const FONTES={
 lobisomem:'Tradição oral gaúcha e brasileira. Esta é uma versão regional: meia-noite de lua cheia, encruzilhadas, fogo e prata. Gaudério conserva seu lado humano; Tio Bento Ramires perdeu-se na maldição.',
 gritador:'Lenda registrada por Frank Lummertz no livro Pirambeira. Duas versões: o filho que encilhou a mãe e o guardião do tesouro dos jesuítas. Cada um conta de um jeito. Qual será a verdadeira?',
 boitata:'Origem indígena tupi-guarani; mboi (cobra) e tatá (fogo). José de Anchieta registrou baetatá em 1560. Serpente protetora das matas, associada no Sul às luzes do fogo-fátuo.',
 anhanga:'Anhangá: espírito, alma ou sombra errante nas tradições tupi. O cervo branco protege a caça e os filhotes. Tupã liga-se ao trovão, à chuva e à criação. Na colonização, Tupã foi aproximado do Deus cristão e Anhangá foi demonizado. A rivalidade narrada aqui é ficção do jogo.'
};

export function criarLendas(M){
 let save;try{save=restauraSave(JSON.parse(localStorage.getItem(CHAVE)));}catch(_){save=novoSave();}
 let reduzido=false;try{reduzido=localStorage.getItem(AJUSTE)==='1';}catch(_){}
 const L={save,reduzido,tempo:0,quieto:0,agarrado:0,clareia:0,treme:0,audioAbafado:0,revelando:0,tempestade:0,
   olhar:{valor:0,cegueira:0},grito:{respostas:0,ate:0},ambiente:'normal',dialogando:false,efeitos:[],pessoas:[],fogos:[],temporarios:new Set(),mudas:[],historia:null};
 const G=new Group();G.name='lendas-da-serra';M.cen.grupo.add(G);L.g=G;
 const chao=(x,z)=>M.cen.chao(x,z,1e9);
 const distancia=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.z-b.z)/U:Infinity;
 const avisa=t=>M.ctx?.mostraAviso(t);
 function salva(){try{localStorage.setItem(CHAVE,JSON.stringify(save));}catch(_){} }
 const vila=()=>M.lugares.vivo('vila-santana')?.vila?.();
 function local(id){
   const V=vila(),c=V?.centro||M.lugares.item('vila-santana')?.centro;
   if(id==='santana')return c?{x:c[0],z:c[1]}:null;
   if(id==='roda'){
     const p=V?.marcos?.salao||V?.marcos?.capela;
     if(p)return {x:p[0]+12*U,z:p[1]+10*U};
     return c?livre({x:c[0]+12*U,z:c[1]+12*U}):null;
   }
   if(id==='capela'){
     const p=V?.marcos?.capela;return p?{x:p[0],z:p[1]}:null;
   }
   if(id==='olaria'){
     const a=M.entornoRaia?.olariaCentro;return M.olaria.centro() || (a?{x:a[0],z:a[1]}:null);
   }
   if(id==='capao')return local('olaria');
   return null;
 }
 function livre(p){
   for(let i=0;i<60;i++){const a=i*2.39996,r=Math.sqrt(i)*1.5*U,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
     if(!M.cen.extraChao.bloqueado?.(x,z)&&!M.cen.colisores.some(c=>(!c.ativo||c.ativo())&&x>c.x0-U&&x<c.x1+U&&z>c.z0-U&&z<c.z1+U))return {x,z};}
   return p;
 }
 function encruzilhadas(){
   const R=[...(vila()?.ruas||[]),{pts:M.estrada.pts||[]},{pts:M.entornoRaia?.estrada||[]}],pts=[];
   // Interseções reais dos segmentos das ruas montadas a partir do KML.
   for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){
     for(let a=1;a<R[i].pts.length;a++)for(let b=1;b<R[j].pts.length;b++){
       const A=R[i].pts[a-1],B=R[i].pts[a],C=R[j].pts[b-1],D=R[j].pts[b];
       const dx=B[0]-A[0],dz=B[1]-A[1],ex=D[0]-C[0],ez=D[1]-C[1],den=dx*ez-dz*ex;if(Math.abs(den)<.001)continue;
       const t=((C[0]-A[0])*ez-(C[1]-A[1])*ex)/den,u=((C[0]-A[0])*dz-(C[1]-A[1])*dx)/den;
       if(t>=0&&t<=1&&u>=0&&u<=1){const p={x:A[0]+t*dx,z:A[1]+t*dz};if(pts.every(q=>distancia(p,q)>12))pts.push(p);}
     }
   }
   const centro=local('santana');const proximos=pts.filter(p=>distancia(p,centro)<1500).sort((a,b)=>distancia(a,centro)-distancia(b,centro));
   // Sete passagens por cruzamentos reais; o percurso pode retornar ao primeiro.
   if(proximos.length===6)proximos.push({...proximos[0]});
   return proximos.slice(0,7);
 }
 function esfera(p,cor=0xdceecb,raio=.25){
   const m=new Mesh(new SphereGeometry(raio*U,8,6),new MeshBasicMaterial({color:cor}));m.position.set(p.x,chao(p.x,p.z)+.5*U,p.z);G.add(m);return m;
 }
 function pessoa(nome,p,op={}){
   const v=criarGaucho(M.H,{...GAUCHOS_1950[0],id:'lenda-'+nome,nome,barba:!op.crianca&&!/^Dona /.test(nome),poncho:op.poncho??0x625447,camisa:op.camisa??0xb9ad8c});
   v.g.position.set(p.x,chao(p.x,p.z),p.z);v.g.name='lenda-npc-'+nome;G.add(v.g);if(op.crianca)v.g.scale.multiplyScalar(.55);
   return v;
 }
 function marcador(p,cor=0xcceca9){
   const m=new Mesh(new ConeGeometry(.45*U,1.3*U,5),new MeshBasicMaterial({color:cor}));m.rotation.z=Math.PI;m.position.set(p.x,chao(p.x,p.z)+2.5*U,p.z);G.add(m);return m;
 }
 function trilha(a,b,cor=0x454233){
   const g=new Group();g.name='rastros-lendas';G.add(g);
   for(let i=1;i<=24;i++){const t=i/25,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;const m=new Mesh(new CircleGeometry(.15*U,5),new MeshBasicMaterial({color:cor,side:2}));m.rotation.x=-Math.PI/2;m.scale.y=1.7;m.position.set(x+(i%2?.3:-.3)*U,chao(x,z)+.025*U,z);g.add(m);}
   return g;
 }
 function registrar(grupo,titulo,quem,resumo){save.caderno[titulo]={grupo,quem,resumo};salva();}
 function respeito(n,motivo){save.respeito=limita(save.respeito+n,0,100);salva();if(motivo)M.terminal.msg('natureza',motivo);}
 function natureza(tipo,d={}){
   const delta={caca:-12,araucaria:-25,incendio:-30,muda:15,apaga:8,solta:12};
   if(!(tipo in delta))return;respeito(delta[tipo]);
   if(d.femea||d.filhote||tipo==='caca'&&save.respeito<30){save.marcaAte=M.ciclo.diaJogo()+3;salva();}
 }
 function segura(p,id){
   if(id==='boitata')return L.banhado&&distancia(p,L.banhado)<7;
   const c=local('capela');return id==='lobisomem'&&c&&distancia(p,c)<13;
 }
 function suspendeOlaria(on){L.suspensa=on;if(on){if(!M.olaria.S.g)M.olaria.entra();M.olaria.desliga();if(M.olaria.S.g)M.olaria.S.g.visible=true;}}
 const chefes=criarChefoes(M,CHEFOES,Object.assign(L,{salva,local,livre,encruzilhadas,distancia,chao,esfera,pessoa,marcador,trilha,registrar,respeito,natureza,seguro:segura,suspendeOlaria,revela:(s)=>{L.revelando=Math.max(L.revelando,s);}}));
 L.chefes=chefes;
 L.panico=new Map();L.assusta=()=>{L.fugaAte=L.tempo+4;L.panico.clear();for(const a of [...(M.fauna.animais||[]),...(M.fauna.antigo.S?.lista||[])])a.perturba?.(2);};
 L.npcsVisiveis=()=>[...M.moradores1950.S.pessoas,...(vila()?.pessoas||[]).map(q=>q.p)].filter(q=>q.g?.visible);
 let ambiente=criarAmbienteLendas(M,L);
 function falaExtra(id){
   if(save.escolhas.gritador==='mae'&&id==='lurdes')return 'Eu dizia: era grito de arrependimento. Agora ele encontrou sossego.';
   if(save.escolhas.gritador==='tesouro'&&id==='honorio')return 'Viu? Meu bisavô sabia do ouro dos padres.';
   if(save.escolhas.gauderio&&['anselmo','honorio'].includes(id))return save.escolhas.gauderio==='salvou'?'O Bento Ramires voltou! E o sobrinho não largou ele no campo.':'O peão venceu a noite. O outro ainda ronda os campos.';
   if(save.escolhas.tupa)return save.escolhas.tupa==='pacto'?'A chuva e a mata agora guardam juntas os inocentes.':'O cervo sumiu, mas os bichos andam ariscos.';
   return null;
 }
 async function causo(id){
   if(L.dialogando||M.missoes.S.painel||M.missoes.ativa)return;
   const c=causos.find(c=>c.npc===id&&!save.causos[c.id])||causos.find(c=>c.npc===id);if(!c)return;
   L.dialogando=true;
   // Usa o painel do diretor existente e respeita o token de cancelamento.
   try{await M.missoes.conversa(NOMES[id],c.titulo,(falaExtra(id)||c.texto).match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[c.texto]);
     save.causos[c.id]=true;registrar(c.grupo,c.titulo,NOMES[id],c.texto);
     for(const grupo of ['lobisomem','gritador','boitata','anhanga'])if(causos.filter(q=>q.grupo===grupo).every(q=>save.causos[q.id])){M.missoes.flag('lendas:'+grupo,true);registrar(grupo,'Sobre '+grupo,'Tradição oral',FONTES[grupo]);}
   }finally{L.dialogando=false;}
 }
 let roda=null,rodaPos=null,interacoes=[];
 function montaRoda(p){
   roda=new Group();roda.name='roda-de-causos';G.add(roda);rodaPos={...p};
   const fogo=new Mesh(new ConeGeometry(.7*U,1.5*U,7),new MeshBasicMaterial({color:0xff9b3c,transparent:true,opacity:.7}));fogo.position.set(p.x,chao(p.x,p.z)+.7*U,p.z);roda.add(fogo);
   const participantes=['anselmo','honorio','lenhador','joaquim','vigia','lurdes','teodoro'];
   participantes.forEach((id,i)=>{
     const a=i/participantes.length*Math.PI*2,pos=livre({x:p.x+Math.sin(a)*5*U,z:p.z+Math.cos(a)*5*U});
     const log=new Mesh(new CylinderGeometry(.25*U,.3*U,2*U,7),new MeshStandardMaterial({color:0x55412e}));log.rotation.z=Math.PI/2;log.position.set(pos.x,chao(pos.x,pos.z)+.3*U,pos.z);roda.add(log);
     // Os moradores reais são reposicionados depois dos seus próprios ticks.
     const h={id:'roda-'+id,x:pos.x,z:pos.z,r:2.5*U,rotulo:()=>NOMES[id]+' · Ouvir causo',acao:()=>causo(id)};interacoes.push(h);
     L.pessoas.push({id,pos,extra:null});
   });
   interacoes.push({id:'roda-esperar',x:p.x,z:p.z,r:2*U,rotulo:()=> 'Esperar até a meia-noite de lua cheia',acao:esperaNoite});
 }
 function esperaNoite(){
   // Avança dias pelo relógio do jogo; sem inventar outro calendário.
   for(let i=0;i<7&&M.ciclo.diaSemana()!==5;i++)M.ciclo.pulaHoras(24);
   M.ciclo.luaCheia();M.ciclo.ajustaHora(0);L.ambiente='serracao';avisa('Meia-noite de sexta, lua cheia.');
 }
 function rodaTick(J){
   const p=local('roda');if(!p)return;
   if(roda&&distancia(p,rodaPos)>2){limpaRoda();}
   const h=M.ciclo.hora(),on=M.lugares.epoca()==='1950'&&h>=20&&h<23&&distancia(J,p)<180;
   if(on&&!roda)montaRoda(p);if(roda)roda.visible=on;
   for(const hot of interacoes){const n=M.cen.hotspots.indexOf(hot);if(on&&n<0)M.cen.hotspots.push(hot);if(!on&&n>=0)M.cen.hotspots.splice(n,1);}
   for(const r of L.pessoas){
     if(!on){if(r.extra)r.extra.g.visible=false;continue;}
     let v=r.id==='anselmo'||r.id==='joaquim'?M.moradores1950.S.pessoas.find(q=>q.d.id===r.id):null;
     if(r.id==='honorio')v=vila()?.pessoas.find(q=>q.d.id==='v-honorio')?.p;
     if(r.id==='lenhador')v=vila()?.pessoas.find(q=>q.d.id==='v-lauro')?.p;
     if(!v){r.extra ||= pessoa(NOMES[r.id],r.pos);v=r.extra;}
     if(r.extra)r.extra.g.visible=!v||v===r.extra;
     v.g.visible=true;v.g.position.set(r.pos.x,chao(r.pos.x,r.pos.z),r.pos.z);v.g.rotation.y=Math.atan2(p.x-r.pos.x,p.z-r.pos.z);v.tick(L.tempo);if(v.rig?.pernasA){v.rig.pernasA.quadril.forEach(q=>q.rotation.x=-1.1);v.rig.pernasA.joelho.forEach(q=>q.rotation.x=1.2);v.g.position.y-=.45*U;}
   }
 }
 function limpaRoda(){interacoes.forEach(h=>{const i=M.cen.hotspots.indexOf(h);if(i>=0)M.cen.hotspots.splice(i,1);});interacoes=[];L.pessoas.forEach(r=>r.extra?.dispose());L.pessoas=[];if(roda)descarta(roda);roda=null;}
 function faro(){
   if(!podeAgir()||M.personagens.ativo!=='gauderio'||M.poderes.gauderio.forma()!=='lobo'||L.tempo<(L.cdFaro||0))return false;
   L.cdFaro=L.tempo+12;L.revela(6);L.faroAte=L.tempo+6;avisa('Faro: rastros e presenças por 6 segundos.');return true;
 }
 function saltoLongo(){
   if(!podeAgir()||M.personagens.ativo!=='gauderio'||M.poderes.gauderio.forma()!=='lobo'||!M.jogador()?.noChao)return false;
   M.H.andarMod.saltoLongo();L.saltoAte=L.tempo+1.3;return true;
 }
 function gritar(){
   if(!podeAgir())return false;
   L.quieto=0;gritoSom(0,.25);
   if(respondeGrito(L.grito,L.tempo)){
     L.grito.encontro=true;
     L.grito.ate=0;const J=M.jogador();chefes.inicia('gritador',{x:J.x,z:J.z},{forca:true});
   }else if(L.grito.ate>L.tempo){avisa(L.grito.respostas===1?'O grito vem da coxilha do lado...':'O grito já está perto. A serração engrossa.');L.ambiente='serracao';gritoSom(L.grito.respostas===1?-.7:.6,.3+L.grito.respostas*.2);}
   return true;
 }
 function eco(){if(save.escolhas.gritador==='mae')return;L.grito={respostas:0,ate:L.tempo+10};gritoSom(-.8,.25);avisa('Um grito ecoa na serração...');}
 function podeAgir(){return M.andando()&&!M.H.andarMod.emCinema()&&!M.personagens.S.tela&&!M.missoes.S.painel&&!M.missoes.S.aberta&&!L.dialogando&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');}
 let ui=null,painel=null,ofusca=null,borda=null,olharHud=null,sopro=null;
 function botao(p,t,fn){const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='padding:8px;margin:3px;background:#25392c;color:#eff4de;border:1px solid #91a86b;border-radius:7px;cursor:pointer';b.onclick=fn;p.append(b);return b;}
 function liga(p){
   if(ui)return;if(!ambiente)ambiente=criarAmbienteLendas(M,L);ui=document.createElement('div');ui.style.cssText='position:absolute;left:10px;bottom:65px;z-index:35;pointer-events:auto;display:flex;flex-wrap:wrap;max-width:min(500px,92vw)';ui.dataset.hud='extra';
   botao(ui,'Caderno de Lendas',caderno);botao(ui,'Gritar',gritar);L.botaoFaro=botao(ui,'Faro',faro);L.botaoSalto=botao(ui,'Salto longo',saltoLongo);botao(ui,'Ação da lenda [E]',()=>{if(L.agarrado>0)L.agarrado--;else if(L.usar)L.usar();});p.append(ui);
   ofusca=document.createElement('div');ofusca.style.cssText='position:absolute;inset:0;background:white;opacity:0;pointer-events:none;z-index:54;transition:opacity .35s linear';p.append(ofusca);
   borda=document.createElement('div');borda.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:53;box-shadow:inset 0 0 45px #d89836;opacity:0;transition:opacity .35s';p.append(borda);
   olharHud=document.createElement('div');olharHud.style.cssText='position:absolute;left:50%;bottom:110px;transform:translateX(-50%);color:#fff4c9;background:#171e19bb;padding:6px;border-radius:5px;pointer-events:none;z-index:55;font:14px system-ui';p.append(olharHud);
 }
 function caderno(){
   if(painel){painel.remove();painel=null;return;}
   if(!M.ui)return;M.ctx?.soltaTeclas();painel=document.createElement('div');painel.style.cssText='position:absolute;inset:5%;z-index:75;background:#15251af5;color:#eef0da;padding:18px;overflow:auto;pointer-events:auto;font:15px/1.6 system-ui;border:1px solid #a9bb83;border-radius:10px';
   const h=document.createElement('h2');h.textContent='Caderno de Lendas';painel.append(h);botao(painel,'Fechar',caderno);botao(painel,'Marcar Roda de Causos',()=>{const p=local('roda');if(p)M.mapa.marcaDestino(p.x,p.z,'Roda de Causos · 20h–23h');caderno();});botao(painel,'Missões',()=>{caderno();M.missoes.abreTela();});
   const folha=document.createElement('p');folha.textContent='Moedas antigas: '+save.moeda+' · 🌿 Respeito da Mata: '+(save.respeito>65?'folha verde':save.respeito>30?'folha amarela':'folha seca');folha.style.color=save.respeito>65?'#92d383':save.respeito>30?'#e3c25b':'#c49275';painel.append(folha);
   const label=document.createElement('label'),cb=document.createElement('input');cb.type='checkbox';cb.checked=L.reduzido;cb.onchange=()=>{L.reduzido=cb.checked;try{localStorage.setItem(AJUSTE,L.reduzido?'1':'0');}catch(_){}};label.append(cb,document.createTextNode(' Reduzir brilho e clarões'));painel.append(label);
   for(const [titulo,r]of Object.entries(save.caderno)){const el=document.createElement('p'),b=document.createElement('b');b.textContent=titulo+' · '+r.quem;el.append(b,document.createElement('br'),document.createTextNode(r.resumo));painel.append(el);}
   if(!Object.keys(save.caderno).length){const p=document.createElement('p');p.textContent='Ouça os causos na Vila Santana entre 20h e 23h.';painel.append(p);}
   botao(painel,'Montar / apear do Malacara',()=>{if(L.cavaloRaro?.())caderno();});
   botao(painel,'Lua Cheia',()=>{const dia=M.ciclo.diaJogo();if(save.itens.luaCheia&&M.personagens.ativo==='gauderio'&&save.escolhas.luaNoite!==dia&&(M.ciclo.hora()<6||M.ciclo.hora()>=19)){save.escolhas.luaNoite=dia;salva();M.poderes.gauderio.vira(true);caderno();}});
   botao(painel,'Usar galho branco (10 s)',()=>{if(save.itens.galho){L.revela(10);caderno();}});
   botao(painel,'Usar crucifixo de prata',()=>{if(save.itens.crucifixo&&L.tempo>(L.cdCruz||0)){L.cdCruz=L.tempo+30;if(chefes.atual)chefes.atual.stun=4;caderno();}});
   botao(painel,'Plantar muda de araucária',()=>{if(!save.itens.muda)return;const J=M.jogador();if(!J)return;save.itens.muda=false;save.mudas.push({x:J.x+2*U,z:J.z,dia:M.ciclo.diaJogo()});natureza('muda');caderno();});
   botao(painel,'Chuva de Tupã',()=>{if(save.itens.chuva&&M.personagens.ativo==='tupa'&&L.tempo>(L.cdChuva||0)){L.cdChuva=L.tempo+45;L.tempestade=15;caderno();}});M.ui.append(painel);
 }
 function tecla(e){
   if(M.depurando?.()&&e.ctrlKey&&e.shiftKey&&/^Digit[1-5]$/.test(e.code)){e.preventDefault();debug(['roda','lobisomem','gritador','boitata','anhanga'][Number(e.code.slice(-1))-1]);return true;}
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))return false;
   if(painel){if(e.code==='Escape')caderno();return true;}
   if(!podeAgir())return false;
   if(e.code==='KeyG'&&(e.shiftKey||!['pit','gauderio'].includes(M.personagens.ativo))){e.preventDefault();gritar();return true;}
   if(e.shiftKey&&e.code==='KeyR'&&faro()){e.preventDefault();return true;}
   if(e.shiftKey&&e.code==='Space'&&saltoLongo()){e.preventDefault();return true;}
   if(e.code==='KeyE'&&L.agarrado>0){L.agarrado--;e.preventDefault();return true;}
   if(e.code==='KeyE'&&L.usar&&L.usarPerto?.()){L.usar();return true;}
   if(e.code==='KeyE'&&chefes.atual&&save.itens.tocha&&distancia(M.jogador(),chefes.atual.pos())<4){L.revela(2);chefes.acerta(25,chefes.atual.dados.id==='lobisomem'?'fogo':'luz');return true;}
   return false;
 }
 let prev=null,marcaDia=-1;
 const olharDir=new Vector3(),cabeca=new Vector3();
 function tick(dt,J){
   if(!J)return;const pausado=!!M.missoes.S.painel||!!painel||M.missoes.S.aberta||!!M.personagens.S.tela;
   if(pausado)return;L.tempo+=dt;L.revelando=Math.max(0,L.revelando-dt);L.tempestade=Math.max(0,L.tempestade-dt);L.clareia=Math.max(0,L.clareia-dt);L.treme=Math.max(0,L.treme-dt);L.audioAbafado=Math.max(0,L.audioAbafado-dt);
   L.quieto=prev&&distancia(prev,J)<.03?L.quieto+dt:0;prev={x:J.x,z:J.z};
   rodaTick(J);chefes.tick(dt,J);
   if(L.fugaAte>L.tempo)for(const n of L.npcsVisiveis()){
     let p=L.panico.get(n);if(!p){const origem={x:n.g.position.x,z:n.g.position.z};const casa=M.cen.colisores.filter(c=>(!c.ativo||c.ativo())&&c.x1-c.x0>4*U&&c.x1-c.x0<30*U).sort((a,b)=>distancia(origem,{x:(a.x0+a.x1)/2,z:(a.z0+a.z1)/2})-distancia(origem,{x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2}))[0];p={...origem,alvo:casa?{x:(casa.x0+casa.x1)/2,z:(casa.z0+casa.z1)/2}:J};L.panico.set(n,p);}
     const d=distancia(p,p.alvo),passo=Math.min(d,dt*3);if(d>.1){p.x+=(p.alvo.x-p.x)/d*passo;p.z+=(p.alvo.z-p.z)/d*passo;}n.g.position.set(p.x,chao(p.x,p.z),p.z);n.tick(L.tempo,true);
   }
   for(const b of [L.botaoFaro,L.botaoSalto])if(b)b.style.display=M.personagens.ativo==='gauderio'&&M.poderes.gauderio.forma()==='lobo'?'block':'none';
   if(L.grito.ate>0&&L.tempo>L.grito.ate){L.grito.ate=0;L.grito.respostas=0;if(!chefes.atual)L.ambiente='normal';}
   if(M.lugares.epoca()==='1950'&&!M.missoes.ativa&&!chefes.atual){
     const noite=M.ciclo.hora()>=22||M.ciclo.hora()<5;
     if(noite&&M.nevoa.estado.n>1.4)L.ambiente='serracao';
     const p=local('olaria');if(p&&distancia(J,p)<28){L.aparicoes ||= {};for(const [id,d] of Object.entries(CHEFOES)){if(d.aparece?.automatico&&L.aparicoes[id]!==M.ciclo.diaJogo()&&chefes.inicia(id,p,{local:'olaria'})){L.aparicoes[id]=M.ciclo.diaJogo();break;}}}
     if(noite&&L.ambiente==='serracao'&&L.tempo>(L.proximoEco||0)){L.proximoEco=L.tempo+70;eco();}
     if(noite&&save.respeito<30&&L.tempo>(L.proximaEmboscada||0)){L.proximaEmboscada=L.tempo+180;L.emboscada=L.tempo+8;avisa('O fogo-fátuo segue teus passos. A mata está de olho.');}
     if(noite&&save.marcaAte>=M.ciclo.diaJogo()&&L.tempo>(L.proximaMarca||0)){L.proximaMarca=L.tempo+90;avisa('Pegadas brancas cercam o caminho. Você carrega a Marca do Anhangá.');}
   }
   const a=chefes.atual;
   if(a?.dados.id==='boitata'){
     M.cam.getWorldDirection(olharDir);cabeca.copy(a.pos()).sub(M.cam.position).normalize();
     const mirando=olharDir.dot(cabeca)>.95&&distancia(J,a.pos())<55;
     passoOlhar(L.olhar,dt,mirando);
   }else passoOlhar(L.olhar,dt,false);
   if(ofusca){const intensidade=L.reduzido?.2:.94;ofusca.style.opacity=String(Math.max(L.olhar.cegueira>0?intensidade:L.olhar.valor*.6*intensidade,L.clareia*.18));borda.style.opacity=L.olhar.valor>.02?'1':'0';
     olharHud.textContent=L.agarrado>0?M.ctx?.toque?'Use E ou Ação para se soltar!':'Use E, Enter ou Ação para se soltar!':L.olhar.cegueira>0?'Desvie o olhar · ofuscamento':L.olhar.valor>.02?'Ofuscamento '+Math.round(L.olhar.valor*100)+'%':L.revelando>0?'As visagens foram reveladas':'';olharHud.style.display=olharHud.textContent?'block':'none';}
   // A perda de mobilidade usa o multiplicador já consultado pelo controlador.
   L.lentidao=(L.saltoAte>L.tempo?2:1)*(L.agarrado>0?.05:L.olhar.cegueira>0?.35:1-L.olhar.valor*.35);
   if(save.escolhas.tupa==='pacto'&&L.fogos.some(f=>f.aceso)&&L.tempo>(L.proximaChuva||0)){L.proximaChuva=L.tempo+120;L.tempestade=15;}
   if(L.tempestade>0){for(const f of L.fogos)if(f.aceso){f.agua=(f.agua||0)+dt;if(f.agua>4)L.apaga?.(f);}if(save.itens.chuva)M.status?.cura(dt*6);}
   for(const fn of L.efeitos.slice())fn(dt,J);
   ambiente?.tick(dt,J);
   const canvas=M.renderer.domElement;if(L.treme>0&&!L.reduzido){canvas.style.transform='translate('+Math.sin(L.tempo*12)*3+'px,'+Math.cos(L.tempo*11)*2+'px)';canvas.style.filter='blur(1px)';}else{canvas.style.transform='';canvas.style.filter='';}
   if(save.mudas.length!==L.mudas.length){L.mudas.forEach(descarta);L.mudas=save.mudas.map(p=>{const m=new Group(),tr=new Mesh(new CylinderGeometry(.06*U,.1*U,1.5*U,5),new MeshStandardMaterial({color:0x665036})),c=new Mesh(new ConeGeometry(.7*U,1.4*U,6),new MeshStandardMaterial({color:0x3b6240}));tr.position.y=.75*U;c.position.y=1.6*U;m.add(tr,c);m.position.set(p.x,chao(p.x,p.z),p.z);G.add(m);return m;});}
   if(marcaDia!==M.ciclo.diaJogo()){marcaDia=M.ciclo.diaJogo();L.mudas.forEach((m,i)=>m.scale.setScalar(Math.min(8,1+Math.max(0,marcaDia-save.mudas[i].dia)*.1)));}
 }
 function debug(id){
   if(!M.depurando?.())return false;const p=local(id==='roda'?'roda':'olaria');if(!p)return false;
   if(id==='roda'){M.ciclo.ajustaHora(21);M.ctx.teleporta(p.x+7*U,p.z);return true;}
   esperaNoite();M.ctx.teleporta(p.x,p.z+10*U);M.zonas.tick(0,M.jogador());M.lugares.tick(1,M.jogador());
   return chefes.inicia(id,p,{forca:true});
 }
 function desliga(){M.renderer.domElement.style.transform='';M.renderer.domElement.style.filter='';if(M.missoes.ativa?.serie==='lendas')M.missoes.abandona();chefes.desliga();ambiente?.dispose();ambiente=null;limpaRoda();[ui,painel,ofusca,borda,olharHud].forEach(e=>e?.remove());ui=painel=ofusca=borda=olharHud=null;L.efeitos=[];L.temporarios.forEach(descarta);L.temporarios.clear();salva();}
 Object.assign(L,{chefes,causo,causos,NOMES,FONTES,salva,liga,caderno,tecla,tick,desliga,debug,esperaNoite,eco,gritar,faro,saltoLongo,podeAgir});
 M.missoes.ouve((tipo,d)=>{if(tipo==='evento'&&d.nome?.startsWith('natureza:'))natureza(d.nome.slice(9),d.dados);});
 registrarCenasLendas(M,L);
 return L;
}

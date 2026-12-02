import {Group} from 'three';
import {criarPessoas} from '../gente/pessoas.js';
import {U,CIDADE} from '../config.js';
import {criarPercurso,rotinaIdaVolta,giraPara} from '../historico/percursos.js';
import {ruaMaisProxima} from './ruas.js';
export const NPCS_CENTRO=[
 {id:'lurdes',nome:'Dona Lurdes',papel:'Moradora',camisa:0x874c78,pele:0xc68a62,cabelo:0xaaa39b,fala:'Esta praça guarda muitas memórias de Cambará. E, à noite, lembre do conselho antigo: se ouvir o Gritador nos campos, não responda.'},
 {id:'raul',nome:'Raul',papel:'Comerciante',camisa:0x416e98,pele:0xd9a37a,cabelo:0x302319,fala:'Bem-vindo ao centro! A praça é um bom ponto para começar a conhecer a cidade.'},
 {id:'lia',nome:'Lia',papel:'Guia local',camisa:0x447b58,pele:0x9a6a46,cabelo:0x201610,fala:'Antes de seguir às vilas, confira as missões do centro. As gralhas e os pinheirais fazem parte dessa história.'},
 {id:'bento',nome:'Bento',papel:'Artesão',camisa:0xb6773d,pele:0x95603f,cabelo:0x493326,fala:'Gosto de observar os desenhos da natureza: as sementes, as folhas e as cores das aves.'},
 {id:'iris',nome:'Íris',papel:'Estudante',camisa:0xc34f48,pele:0xe0ac86,cabelo:0x251917,fala:'Estou registrando os animais da região. Você já usou o modo de fotografia?'},
 {id:'vitor',nome:'Vítor',papel:'Visitante',camisa:0x578b91,pele:0xb57c52,cabelo:0x1b1512,fala:'Vim conhecer os cânions e parei para passear pelo centro. A cidade também merece uma visita.'}
];
export function aparenciaNpcCentro(d){return{role:d.id==='lurdes'?'idoso':'adulto',esc:d.id==='lurdes'?.94:1,cor:{pele:d.pele,cabelo:d.cabelo,camisa:d.camisa,manga:d.camisa,calca:0x424b50,bota:0x40342a,chapeu:0x80704d,mochila:0x6b775b},acess:{cabelo:true,rabo:['lia','iris'].includes(d.id),mochila:d.id==='iris',chapeu:d.id==='bento'?1:0}};}
const PROSAS_CAMBARA=[
 'Cambará do Sul é conhecida como a Terra dos Cânions. Aqui no centro a visita também rende uma boa prosa.',
 'O Fortaleza fica no Parque Nacional da Serra Geral. Confira o tempo antes de pegar a estrada.',
 'Os campos de cima da serra e as matas de araucárias fazem parte da paisagem daqui.',
 'Na serra o tempo vira depressa. Leve um agasalho para a caminhada.',
 'A gralha-azul ajuda a espalhar o pinhão. Observe as aves sem perturbar os ninhos.',
 'Depois de visitar os cânions, passe pelo comércio e conheça os sabores da cidade.',
 'A praça é nosso ponto de encontro. Sempre aparece alguém conhecido para conversar.',
 'Viemos fotografar o Fortaleza e aproveitamos para passear por Cambará do Sul.'
];
export function criarNpcsCentro(M){
 const g=new Group();g.name='moradores-e-turistas-do-centro';M.cen.grupo.add(g);
 const S={t:0,origem:null,pessoas:[],hotspots:[],render:null,prosa:0};
 const pose=()=>({legL:0,legR:0,armL:0,armR:0,armLz:.08,armRz:.08,lean:0,sit:0,lie:0,bob:0,headYaw:0,headPitch:0});
 const livre=(x,z)=>!M.cen.colisores.some(k=>(!k.ativo||k.ativo())&&x>k.x0-1&&x<k.x1+1&&z>k.z0-1&&z<k.z1+1);
 function limpa(){for(const h of S.hotspots){const i=M.cen.hotspots.indexOf(h);if(i>=0)M.cen.hotspots.splice(i,1);}S.hotspots=[];S.pessoas=[];S.origem=null;g.visible=false;if(S.render){S.render.inicia();S.render.fim();}}
 function centro(J){const L=[...(M.lugares?.S.vivos?.values()||[])].filter(v=>v.o?.hub&&v.it?.tipo==='praca');return L.sort((a,b)=>Math.hypot(a.o.hub[0]-J.x,a.o.hub[1]-J.z)-Math.hypot(b.o.hub[0]-J.x,b.o.hub[1]-J.z))[0]||null;}
 function cria(v){
  S.origem=v.o;g.visible=true;if(!S.render){S.render=criarPessoas(g,40);S.render.setSombras(false);}
  const p=v.o.hub,caminhos=v.o.S.caminhos.filter(L=>L.length>1),u=M.zonas.urbano.find(u=>u.tipo==='cidade'&&!u.item?.regiao),rotas=[];
  for(const L of (u?.ruas||[]).filter(L=>L.length>1).sort((a,b)=>ruaMaisProxima([a],...p).d-ruaMaisProxima([b],...p).d).slice(0,4))for(const lado of [-1,1]){
   const pts=L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,o=(CIDADE.ruas.larguraM/2+CIDADE.ruas.calcadaM/2)*U*lado;return[p[0]-(b[1]-a[1])/l*o,p[1]+(b[0]-a[0])/l*o];});
   let run=[];for(const q of pts){if(livre(...q)){run.push(q);}else{if(run.length>5)rotas.push(run);run=[];}}if(run.length>5)rotas.push(run);
  }
  const total=M.H.desempenho?.leve?24:36;
  for(let i=0;i<total;i++){
   const d=NPCS_CENTRO[i%NPCS_CENTRO.length],turista=i>=10&&i%3!==0,rua=i>=16&&rotas.length,pts=rua?rotas[(i-16)%rotas.length]:caminhos[i%caminhos.length];if(!pts)continue;
   let percurso;try{percurso=criarPercurso(pts,false);}catch(_){continue;}
   const rotina=rotinaIdaVolta(percurso,{vel:(.85+i%4*.1)*U,espera:6+i%5*2,inicio:percurso.comprimento*((i%7+1)/8)}),q=rotina.tick(0),b={...aparenciaNpcCentro(d),id:i<6?d.id:'passeante-'+i,nome:i<6?d.nome:turista?['Marina','Eduardo','Ana','João'][i%4]:'Morador '+(i-5),papel:turista?'Turista':i<6?d.papel:'Morador de Cambará',x:q.x,z:q.z,y:0,yaw:q.yaw,pose:pose(),fase:i,rotina,fala:0,conversa:0,turista,rua};
   b.cor={...b.cor,camisa:[0x1c304c,0x591f32,0x46513b,0xc7ac76,0x527c88][i%5],colete:0x61754d};
   if(turista)b.acess={...b.acess,turista:true,mochila:true,camera:true,colete:i%2===0,chapeu:i%3===0?3:2,garrafa:i%2===0};
   b.cor.manga=b.cor.camisa;S.pessoas.push(b);
   const h={id:'centro-npc-'+b.id,x:b.x,z:b.z,r:2.8*U,rotulo:()=>b.nome+' · '+b.papel,acao:()=>{b.conversa=S.t+7;const fala=i<6&&b.fala===0?d.fala:PROSAS_CAMBARA[(i+b.fala)%PROSAS_CAMBARA.length];b.fala++;M.ctx?.soltaTeclas?.();M.terminal?.msg('info',b.nome+': “'+fala+'”');M.ctx?.mostraAviso(b.nome+': '+fala);}};b.hotspot=h;S.hotspots.push(h);M.cen.hotspots.push(h);
  }
 }
 function tick(dt,J){S.t+=dt;const hora=M.ciclo.hora();if(!J||hora<5||hora>=23||M.lugares?.epoca?.()!=='2026'){if(S.origem)limpa();return;}
  const v=centro(J);if(!v||Math.hypot(v.o.hub[0]-J.x,v.o.hub[1]-J.z)>600*U){if(S.origem)limpa();return;}
  if(S.origem!==v.o){limpa();cria(v);}const R=S.render;R.inicia();
  for(const b of S.pessoas){const perto=Math.hypot(b.x-J.x,b.z-J.z)<3*U,conversa=S.t<b.conversa;
   const q=b.rotina.tick(dt,perto||conversa),d=Math.hypot(q.x-J.x,q.z-J.z);b.x=q.x;b.z=q.z;b.y=M.cen.chao(q.x,q.z,M.cen.relevo(q.x,q.z)+3*U)+.03;
   b.yaw=giraPara(b.yaw,conversa||perto?Math.atan2(J.x-b.x,J.z-b.z):q.yaw,dt,5);const po=b.pose,f=S.t*5.5+b.fase;
   po.legL=q.anda?Math.sin(f)*.42:0;po.legR=-po.legL;po.armL=-po.legL*.7;po.armR=conversa?-.6+Math.sin(f*.35)*.12:-po.legR*.7;po.celular=b.turista&&!q.anda&&!conversa;po.bob=q.anda?Math.abs(Math.sin(f))*.035:0;
   if(d<220*U)R.escreve(b,d<65*U);b.hotspot.x=b.x;b.hotspot.z=b.z;
  }R.fim();
  if(S.t-S.prosa>24){const perto=S.pessoas.find(b=>!b.rua&&Math.hypot(b.x-J.x,b.z-J.z)<8*U&&!b.pose.legL);if(perto){S.prosa=S.t;M.terminal?.msg('info',perto.nome+': “'+PROSAS_CAMBARA[perto.fala++%PROSAS_CAMBARA.length]+'”');}}
 }
 return{g,S,tick,reageFalha(p){for(const b of S.pessoas)if(Math.hypot(b.x-p.x,b.z-p.z)<12*U)b.conversa=S.t+2;},desliga:limpa};
}

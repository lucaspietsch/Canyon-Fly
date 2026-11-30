import {amostraRuas} from '../cidade/ruas.js';
import {Group} from 'three';
import {U} from '../config.js';
import {criarPessoas} from '../gente/pessoas.js';
import {criarPercurso,rotinaIdaVolta,giraPara} from './percursos.js';
import {PILCHAS} from './gauchos.js';
import {dentroPoli} from '../lugares/util.js';
export function criarVidaVilas(M){
 const S={pessoas:[],hotspots:[],vila:null,t:0,render:null},g=new Group();g.name='vida-das-vilas';M.cen.grupo.add(g);
 const livre=(x,z)=>!M.cen.colisores.some(k=>(!k.ativo||k.ativo())&&x>k.x0-1&&x<k.x1+1&&z>k.z0-1&&z<k.z1+1);
 function limpa(){S.hotspots.forEach(h=>{const i=M.cen.hotspots.indexOf(h);if(i>=0)M.cen.hotspots.splice(i,1);});S.pessoas=[];S.hotspots=[];S.vila=null;g.visible=false;S.render?.inicia();S.render?.fim();}
 function monta(v){
  S.vila=v;S.fonteCidade=M.cidade.S.zonas.get(v.nome);g.visible=true;const itens=[...(M.lugares.S.vivos.values())],lugar=itens.find(q=>q.it.nome.toLowerCase()===v.nome.toLowerCase()||q.it.tipo==='santana'&&/santana/i.test(v.nome))?.o,o=lugar?.vila?.()||lugar,ruas=amostraRuas(o?.ruas?.map(r=>r.pts||r)||v.ruas||[],3*U),comercios=o?.comercios||[];
  if(!S.render){S.render=criarPessoas(g,20,{pilcha:true});S.render.setSombras(false);}
  const rotas=[];
  for(const L of ruas)for(const sd of [-1,1]){let run=[];const guarda=()=>{if(run.length>2)try{rotas.push(criarPercurso(run,false));}catch(_){}run=[];};
   for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,off=(/santana/i.test(v.nome)?6:6.5)*U*sd,x=L[i][0]-(b[1]-a[1])/l*off,z=L[i][1]+(b[0]-a[0])/l*off;if(livre(x,z))run.push([x,z]);else guarda();}guarda();}
  // Ruas de Ouro Verde têm dois pontos: subdividir preserva a linha e permite validar a calçada.
  if(!rotas.length)for(const L of ruas){if(L.length<2)continue;const pts=[],a=L[0],b=L.at(-1),len=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<=len;s+=3*U){const x=a[0]+(b[0]-a[0])*s/len-(b[1]-a[1])/len*6.5*U,z=a[1]+(b[1]-a[1])*s/len+(b[0]-a[0])/len*6.5*U;if(livre(x,z))pts.push([x,z]);else break;}if(pts.length>2)rotas.push(criarPercurso(pts,false));}
  if(!comercios.length){M.cidade.S.zonas.get(v.nome)?.traverse(g=>{for(const p of g.userData.lotes||[])if(p.tipo==='comercio'&&p.porta)comercios.push({nome:p.nome,x:p.porta[0],z:p.porta[2],yaw:p.yaw});});}
  for(const porta of comercios){
   // Caminhada na frente da fachada, com parada na porta do bolicho/bodega.
   const yaw=porta.yaw??0,pts=[];for(let i=6;i>=0;i--)pts.push([porta.x+Math.cos(yaw)*i*U,porta.z-Math.sin(yaw)*i*U]);
   const rota=criarPercurso(pts,false);rota.destino=porta.nome;rotas.unshift(rota);
  }
  rotas.sort((a,b)=>Number(/bolicho|bodega/i.test(b.destino||""))-Number(/bolicho|bodega/i.test(a.destino||"")));
  const n=Math.min(M.H.desempenho?.leve?10:16,rotas.length*4);
  for(let i=0;i<n;i++){const caminho=rotas[i%rotas.length],rotina=rotinaIdaVolta(caminho,{vel:(.8+i%4*.1)*U,espera:8+i%5,inicio:caminho.comprimento*(i%4+.5)/4}),q=rotina.tick(0),destino=caminho.destino||(comercios.length?comercios[i%comercios.length].nome:i%2?'Bolicho':'Bodega'),cor=PILCHAS[i%3];
   const p={id:'vila-vida-'+i,nome:['Nilo','Dona Rosa','Lauro','Adélia','Osório','Alzira','Dario','Tereza'][i%8],destino,rotina,conversa:0,x:q.x,z:q.z,y:0,yaw:q.yaw,esc:U/3,role:'gaucho',cor:{pele:[0xb78360,0xd1a17d,0x93654d][i%3],camisa:cor,manga:cor,calca:0x8c8069,bota:0x35291e,cabelo:0x3b2b23,chapeu:0x46382b},acess:{cabelo:true,chapeu:1,garrafa:i%6===0},pose:{legL:0,legR:0,armL:0,armR:0,armLz:.08,armRz:.08,lean:0,sit:0,lie:0,bob:0,headYaw:0,headPitch:0}};
   const h={id:v.nome+'-vida-'+i,x:q.x,z:q.z,r:3*U,rotulo:()=>p.nome+' · '+(rotina.S.pausa?'proseando':'a caminho do comércio'),acao(){p.conversa=S.t+7;M.ctx?.soltaTeclas?.();M.terminal?.msg('info',p.nome+': “'+(['Vou passar no '+destino.toLowerCase()+' antes de voltar para casa.','Hoje a prosa na venda está boa. Depois vou assistir às carreiras.','Nas estradas passam as comitivas de mulas, os carroceiros e as cargas de madeira.','Buenas, vivente! Na volta do bolicho a gente se encontra por aqui.'][i%4])+'”');}};
   p.hotspot=h;S.pessoas.push(p);S.hotspots.push(h);M.cen.hotspots.push(h);
  }
 }
 function tick(dt,J){S.t+=dt;if(!J||M.lugares.epoca()!=='1950'){if(S.vila)limpa();return;}const v=M.zonas.urbano.filter(v=>v.tipo==='vila'&&(dentroPoli(v.poli,J.x,J.z)||Math.hypot(v.centro[0]-J.x,v.centro[1]-J.z)<400*U)).sort((a,b)=>Math.hypot(a.centro[0]-J.x,a.centro[1]-J.z)-Math.hypot(b.centro[0]-J.x,b.centro[1]-J.z))[0];if(!v){if(S.vila)limpa();return;}if(S.vila!==v||S.fonteCidade!==M.cidade.S.zonas.get(v.nome)||!S.pessoas.length&&S.t-(S.tentativa||0)>2){limpa();S.tentativa=S.t;monta(v);}if(!S.pessoas.length)return;
  const R=S.render;R.inicia();for(const [i,p]of S.pessoas.entries()){const conversa=S.t<p.conversa,perto=Math.hypot(J.x-p.x,J.z-p.z)<2.5*U,q=p.rotina.tick(dt,conversa||perto);p.x=q.x;p.z=q.z;p.y=M.cen.chao(q.x,q.z,M.cen.relevo(q.x,q.z)+2*U)+.03;p.yaw=giraPara(p.yaw,conversa||perto?Math.atan2(J.x-q.x,J.z-q.z):q.yaw,dt,5);const f=S.t*5+i;p.pose.legL=q.anda?Math.sin(f)*.4:0;p.pose.legR=-p.pose.legL;p.pose.armL=-p.pose.legL*.65;p.pose.armR=conversa?-.5+Math.sin(f*.4)*.15:p.pose.legL*.65;if(Math.hypot(J.x-q.x,J.z-q.z)<180*U)R.escreve(p,true);p.hotspot.x=q.x;p.hotspot.z=q.z;}R.fim();
 }
 return{S,g,tick,desliga:limpa};
}

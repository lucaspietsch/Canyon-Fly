import {Group,Mesh,BoxGeometry,CylinderGeometry,SphereGeometry,MeshStandardMaterial} from 'three';
import {U} from '../config.js';
import {GETULIO} from '../lugares/ouro-verde-getulio.js';
import {latLonParaMundo} from '../resgate/kml.js';
import {amostraRuas} from '../cidade/ruas.js';
import {idaEVolta,criarPercurso,giraPara} from './percursos.js';
import {quadrupede} from '../lugares/hipica.js';
import {compactaAnimal} from './animais-compactos.js';
import {criarCarroca} from './carrocas.js';
import {criarCaminhaoMadeira} from './caminhao-madeira.js';
import {criarPessoas} from '../gente/pessoas.js';
import {apoiaVeiculo} from '../cidade/veiculos.js';
import {PILCHAS} from './gauchos.js';
// A estrada já une o complexo histórico; sua transformação/compressão é a mesma do terreno.
export function rotaComercial(M){
 const E=M.estrada;if(!E?.len)return null;
 const marcos=['oswaldo','santana','ouro verde'].map(nome=>{const u=M.zonas.urbano.find(u=>u.nome.toLowerCase().includes(nome));return u?{nome,s:E.proximo(...u.centro).s}:null;});if(marcos.some(p=>!p))return null;
 const fab=M.lugares.item('fabrica')?.chegada,ancoraFab=fab?E.proximo(fab.x,fab.z):null;
 const inicio=Math.min(...marcos.map(p=>p.s)),fim=Math.max(...marcos.map(p=>p.s),ancoraFab?.s||0),pts=[];
 for(let s=inicio;s<fim;s+=8*U){const p=E.amostra(s);pts.push([p.x,p.z]);}const f=E.amostra(fim);pts.push([f.x,f.z]);if(pts.length<2)return null;
 const base=criarPercurso(pts,false),faixa=Math.min(2.2*U,E.BED*.45),circuito=idaEVolta(pts,faixa);
 const vila=M.zonas.urbano.find(u=>/ouro verde/i.test(u.nome)),T=vila?.T||[0,0],rua=GETULIO.rua.map(([la,lo])=>{const p=latLonParaMundo(la,lo);return[p[0]+T[0],p[1]+T[1]];}),destino=latLonParaMundo(...GETULIO.portaria);destino[0]+=T[0];destino[1]+=T[1];
 const G=amostraRuas([rua],3*U)[0];let join=null,gate=0,dist=Infinity;
 G.forEach((p,i)=>{const q=E.proximo(...p);if(q&&(!join||q.d<join.q.d))join={i,q};const d=Math.hypot(p[0]-destino[0],p[1]-destino[1]);if(d<dist){dist=d;gate=i;}});
 let circuitoFabrica=circuito,acessoFabrica=false;
 if(join&&join.q.d<500*U){const fpts=pts.slice();for(let s=fim;s>join.q.s;s-=8*U){const p=E.amostra(s);fpts.push([p.x,p.z]);}if(join.q.s>fim)for(let s=fim;s<join.q.s;s+=8*U){const p=E.amostra(s);fpts.push([p.x,p.z]);}fpts.push([join.q.x,join.q.z]);const passo=gate>=join.i?1:-1;for(let i=join.i;i!==gate;i+=passo)fpts.push(G[i]);fpts.push(G[gate]);circuitoFabrica=idaEVolta(fpts,faixa);acessoFabrica=true;}
 return{pts,base,circuito,circuitoFabrica,acessoFabrica,conexao:join?{d:join.q.d/U,a:[join.q.x,join.q.z],b:G[join.i]}:null,marcos,inicio,fim};
}
function pose(){return{legL:0,legR:0,armL:0,armR:0,armLz:.08,armRz:.08,lean:0,sit:0,lie:0,bob:0,headYaw:0,headPitch:0};}
function peao(i){const cor=PILCHAS[i%3];return{esc:U/3,role:'gaucho',cor:{pele:[0xb78360,0xd1a17d,0x93654d][i%3],camisa:cor,manga:cor,calca:0x756651,bota:0x36281f,cabelo:0x30251c,chapeu:0x47382c,lenco:0xe1d8bb},acess:{cabelo:true,chapeu:1},pose:pose()};}
function mulaCargueira(i){const a=quadrupede({mula:true,carga:true,pelo:[0x574a3e,0x8b755a,0xa4927a][i%3]}),couro=new MeshStandardMaterial({color:0x805c39,roughness:1}),charque=new MeshStandardMaterial({color:0x5c3025,roughness:1});
 a.ida=new Group();a.volta=new Group();a.g.add(a.ida,a.volta);a.preserva=[a.ida,a.volta];const peixe=new MeshStandardMaterial({color:0xa2b3af,roughness:.5});
 for(const lado of [-1,1])for(const z of [-.55,.55]){const saco=new Mesh(new CylinderGeometry(.27*U,.36*U,.64*U,8),couro);saco.position.set(lado*.62*U,1.75*U,z*U);a.g.add(saco);const carne=new Mesh(new BoxGeometry(.24*U,.12*U,.38*U),charque);carne.position.set(lado*.62*U,2.10*U,z*U);a.ida.add(carne);const fish=new Mesh(new SphereGeometry(1,8,5),peixe);fish.scale.set(.08*U,.06*U,.25*U);fish.position.copy(carne.position);a.volta.add(fish);const graos=new Mesh(new CylinderGeometry(.18*U,.22*U,.22*U,8),couro);graos.position.copy(carne.position);graos.position.y+=.1*U;graos.position.z+=.2*U;a.volta.add(graos);const tira=new Mesh(new BoxGeometry(.04*U,.7*U,.48*U),couro);tira.position.set(lado*.82*U,1.8*U,z*U);a.g.add(tira);}
 a.g.userData.alforges=6;a.g.userData.conteudo='Charque e carne de sol; na volta, peixes e grãos';return compactaAnimal(a);
}
export function criarTransporteVilas(M){
 const S={rota:null,itens:[],t:0,render:null,assinatura:''},g=new Group();g.name='comitivas-carrocas-caminhoes-historicos';M.cen.grupo.add(g);
 function some(a){a.obj?.dispose();a.obj=null;if(a.hot){const i=M.cen.hotspots.indexOf(a.hot);if(i>=0)M.cen.hotspots.splice(i,1);a.hot=null;}}
 function limpa(){S.itens.forEach(some);S.itens=[];S.rota=null;if(S.render){S.render.inicia();S.render.fim();}g.visible=false;}
 function prepara(){const rota=rotaComercial(M);if(!rota)return;S.rota=rota;S.assinatura=M.estrada.pts;const L=rota.circuito.comprimento;
  S.itens=[{tipo:'comitiva',s:L*.10,v:1.15*U},{tipo:'comitiva',s:L*.65,v:1.10*U},...['cavalos','mulas','bois'].map((tipo,i)=>({tipo:'carroca',tracao:tipo,s:L*(.23+i*.23),v:(tipo==='bois'?.9:1.5)*U})),...Array.from({length:4},(_,i)=>({tipo:'caminhao',s:L*(.02+i*.25),v:(5.2+i*.25)*U}))];for(const a of S.itens){a.percurso=a.tipo==='caminhao'?rota.circuitoFabrica:rota.circuito;a.s=a.s/L*a.percurso.comprimento;}g.visible=true;
 }
 function instancia(a,i){
  if(!S.render){S.render=criarPessoas(g,16,{pilcha:true});S.render.setSombras(false);}
  if(a.tipo==='comitiva'){
   const root=new Group(),mulas=Array.from({length:5},(_,i)=>mulaCargueira(i)),pessoas=Array.from({length:5},(_,j)=>peao(i+j));mulas.forEach(q=>root.add(q.g));g.add(root);
   a.obj={g:root,mulas,pessoas,dispose(){mulas.forEach(m=>m.dispose());root.removeFromParent();}};
  }else{a.obj=a.tipo==='carroca'?criarCarroca(a.tracao):criarCaminhaoMadeira(i%2?'toras':'gigante',i%2?0x42605a:0x71382f,{motor:true});a.obj.motorista=peao(i);g.add(a.obj.g);}
  a.hot={id:'transporte-historico-'+i,x:0,z:0,r:5*U,rotulo:()=>a.tipo==='comitiva'?'Conversar com os tropeiros':a.tipo==='carroca'?'Conversar com o carroceiro':'Conversar com o caminhoneiro',acao(){a.pausa=8;M.ctx?.soltaTeclas?.();M.terminal?.msg('info',a.tipo==='comitiva'?'Tropeiro: “Somos cinco, com cinco mulas bem carregadas de charque. Seguimos para o litoral trocar por peixes e grãos e trazer de volta às vilas.”':a.tipo==='carroca'?'Carroceiro: “Passo por Oswaldo Kroeff, pela Raia e pela Ouro Verde com esta carga. A tropa vai devagar, tchê.”':a.carregado?'Caminhoneiro: “Estas toras de araucária seguem para a Cambará S/A. Repare na grossura dos troncos.”':'Caminhoneiro: “Já descarreguei na Cambará S/A. Agora volto com a carroceria vazia.”');}};M.cen.hotspots.push(a.hot);
 }
 function tick(dt,J){S.t+=dt;if(!J||M.lugares.epoca()!=='1950'){if(S.rota)limpa();return;}if(S.assinatura!==M.estrada.pts)limpa();if(!S.rota)prepara();if(!S.rota)return;
  const R=S.render;R?.inicia();dt=Math.min(dt,.15);
  for(const [i,a]of S.itens.entries()){
   const caminho=a.percurso,L=caminho.comprimento,antes=a.s;a.pausa=Math.max(0,(a.pausa||0)-dt);const frente=caminho.ponto(a.s+7*U),pedestre=Math.hypot(frente.x-J.x,frente.z-J.z)<3*U&&Math.abs(J.y-(a.obj?.g.position.y??J.y))<5*U;const v=a.pausa||pedestre?0:a.v;a.s=(a.s+v*dt)%L;if(a.tipo==='caminhao'&&antes<L*.5&&a.s>=L*.5)a.pausa=8;const q=caminho.ponto(a.s),d=Math.hypot(q.x-J.x,q.z-J.z);
   a.carregado=a.s<L*.5;
   if(d>450*U){if(a.obj)a.obj.g.visible=false;if(a.obj&&d>580*U)some(a);continue;}if(!a.obj)instancia(a,i);a.obj.g.visible=true;
   const O=a.obj;a.hot.x=q.x;a.hot.z=q.z;
   if(a.tipo==='comitiva')for(let k=0;k<5;k++){
    const p=caminho.ponto(a.s-k*4.2*U),mula=O.mulas[k],b=O.pessoas[k],nx=Math.cos(p.yaw),nz=-Math.sin(p.yaw);mula.g.position.set(p.x,M.cen.chao(p.x,p.z,M.cen.relevo(p.x,p.z)+2*U)+.08,p.z);mula.g.rotation.y=giraPara(mula.g.rotation.y,p.yaw,dt,6);mula.anima(dt,v);mula.ida.visible=a.carregado;mula.volta.visible=!a.carregado;
    b.x=p.x+nx*1.2*U;b.z=p.z+nz*1.2*U;b.y=M.cen.chao(b.x,b.z,M.cen.relevo(b.x,b.z)+2*U)+.03;b.yaw=p.yaw;const f=S.t*5+k;b.pose.legL=v?Math.sin(f)*.35:0;b.pose.legR=-b.pose.legL;b.pose.armL=-b.pose.legL*.6;b.pose.armR=b.pose.legL*.6;S.render.escreve(b,d<70*U);
   }else{
    O.g.position.set(q.x,O.g.position.y,q.z);O.g.rotation.y=giraPara(O.g.rotation.y,q.yaw,dt,6);apoiaVeiculo(O.g,M.cen,{entreEixos:a.tipo==='caminhao'?8*U:3*U,bitola:2.4*U});O.tick(dt,v/U);if(a.tipo==='caminhao')O.carga.visible=a.carregado;
    const b=O.motorista,off=a.tipo==='caminhao'?4*U:1.8*U;b.x=q.x+Math.sin(q.yaw)*off;b.z=q.z+Math.cos(q.yaw)*off;b.y=O.g.position.y+(a.tipo==='caminhao'?1.25:.9)*U;b.yaw=q.yaw;b.pose.sit=0;b.pose.legL=b.pose.legR=-1.35;b.pose.armL=b.pose.armR=-.65;S.render.escreve(b,d<70*U);
   }
  }S.render?.fim();
 }
 return{S,g,tick,desliga:limpa};
}

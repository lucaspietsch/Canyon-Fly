import {consome} from '../portal/trabalho.js';
import {Points,PointsMaterial,BufferGeometry,Float32BufferAttribute} from 'three';
import {prepararPessoas} from '../gente/pessoas.js';
import {prepararGaucho,PILCHAS} from '../historico/gauchos.js';
import {apoiaPes} from '../superficie.js';
import {U} from '../config.js';

// Público distante em instâncias; só quatro moradores próximos usam o rig completo.
export function criarPublicoRaia(M,G,opts){return consome(prepararPublicoRaia(M,G,opts));}
export function* prepararPublicoRaia(M,G,{P,Y,oc,yaw}){
 const posFumo=new Float32Array(12*3),geoFumo=new BufferGeometry();posFumo.fill(-99999);geoFumo.setAttribute("position",new Float32BufferAttribute(posFumo,3));const fuma=new Points(geoFumo,new PointsMaterial({color:0xb5b8ba,size:.17*U,transparent:true,opacity:.23,depthWrite:false}));fuma.frustumCulled=false;G.add(fuma);
 const render=yield* prepararPessoas(G,44,{pilcha:true,fumo:true}),pessoas=[],hots=[];let tempo=0;
 for(let i=0;i<44;i++){yield {fase:'torcedores-raia',unidade:i,total:44};
  const sul=i>=28,s=sul?(25+(i-28)*1.8)*U:(4+i*4.1)*U,o=sul?-(oc+(3.5+(i%3)*1.1)*U):oc+(6+(i%2)*1.2)*U,[x,z]=P(s,o),y=Y(x,z)+(sul?((i%3)+1)*.55*U:.06);
  const d={id:'raia-'+i,nome:['Seu Firmino','Adão','Valdemar','Ivo'][i%4],papel:'Torcedor da raia',camisa:PILCHAS[i%3],bombacha:[0x3c4243,0x9d967f,0x5e594a][i%3],chapeu:0x382d25,lenco:0xe8dcc3,poncho:i%3===0?PILCHAS[(i+1)%3]:null,pele:[0xb78360,0xd1a17d,0x93654d][i%3],barba:i%4===0};
  const p={x,y,z,baseAlt:sul?((i%3)+1)*.55*U:.06,yaw:yaw+(sul?-Math.PI/2:Math.PI/2),esc:U/3,role:'gaucho',cor:{camisa:d.camisa,manga:d.camisa,calca:d.bombacha,bota:0x30251d,pele:d.pele,cabelo:0x34291f,chapeu:d.chapeu},acess:{chapeu:1,cabelo:true,garrafa:i%4===0,cigarro:i%7===2},pose:{legL:0,legR:0,armL:0,armR:0,armLz:.08,armRz:-.08,lean:0,sit:0,lie:0,bob:0,headYaw:0,headPitch:0},d};
  if([0,3,8,12].includes(i)&&M.H?.pessoa3d){p.perto=yield* prepararGaucho(M.H,d);G.add(p.perto.g);p.perto.g.visible=false;const h={id:'torcedor-'+i,x,z,r:3*U,rotulo:()=>d.nome+' · torcedor',acao(){p.conversa=tempo+5;M.terminal?.msg('info',d.nome+': “'+(['Buenas! A largada é lá no outro extremo. Os dois voltam por fora da cerca.','Repare no galope: cada cavalo tem seu ritmo, tchê!','Depois da chegada eles desaceleram antes de voltar a trote.','Hoje vim de pilcha para acompanhar as carreiras.'][i%4])+'”');}};hots.push(h);M.cen.hotspots.push(h);}
  pessoas.push(p);
 }
 function tick(dt,J,S,cavalos){tempo+=dt;if(tempo-(tick.ultimo||-1)<.09)return;tick.ultimo=tempo;render.inicia();const ricos=pessoas.filter(p=>p.perto).sort((a,b)=>Math.hypot(a.x-J.x,a.z-J.z)-Math.hypot(b.x-J.x,b.z-J.z)).slice(0,M.H.desempenho?.leve?1:4);
  for(const [i,p]of pessoas.entries()){p.y=M.cen.chao(p.x,p.z,1e9)+p.baseAlt;
   const alvo=cavalos.reduce((a,b)=>a.g.position.distanceToSquared({x:p.x,y:p.y,z:p.z})<b.g.position.distanceToSquared({x:p.x,y:p.y,z:p.z})?a:b).g.position;
   const ang=Math.atan2(alvo.x-p.x,alvo.z-p.z),olhar=Math.max(-1.1,Math.min(1.1,Math.atan2(Math.sin(ang-p.yaw),Math.cos(ang-p.yaw)))),festa=S.t<(S.festaAte||0),conversa=tempo<(p.conversa||0);
   p.pose.headYaw=conversa?Math.atan2(J.x-p.x,J.z-p.z)-p.yaw:olhar;p.pose.armR=festa?-2.25+Math.sin(tempo*5+i)*.22:conversa?-.5+Math.sin(tempo*2+i)*.15:.06;p.pose.bob=festa?Math.abs(Math.sin(tempo*5+i))*.04:0;
   const tragando=p.acess.cigarro&&(tempo+i)%12<3,bebendo=p.acess.garrafa&&(tempo+i)%15<3;p.pose.armL=bebendo?-1.65:0;p.pose.cotoveloL=bebendo?-1.3:undefined;if(tragando){p.pose.armR=-1.55;p.pose.cotoveloR=-1.3;}else p.pose.cotoveloR=undefined;
   const perto=p.perto&&ricos.includes(p)&&Math.hypot(J.x-p.x,J.z-p.z)<35*U;
   if(p.perto){p.perto.g.visible=!!perto;if(perto){p.perto.g.position.set(p.x,p.y,p.z);p.perto.g.rotation.y=p.yaw;p.perto.tick(tempo+i,false,{olhar:p.pose.headYaw,torcer:festa,conversa});apoiaPes(p.perto.rig,(x,z)=>p.y+M.cen.chao(x,z,1e9)-M.cen.chao(p.x,p.z,1e9));}}
   if(!perto)render.escreve(p,true);
  }render.fim();
  let k=0;for(const [i,p]of pessoas.entries())if(p.acess.cigarro&&p.fumaca){for(let j=0;j<2&&k<12;j++,k++){const f=((tempo*.45+j*.5+i*.17)%1);posFumo[k*3]=p.fumaca.x+Math.sin(tempo+j)*f*.3*U;posFumo[k*3+1]=p.fumaca.y+f*1.2*U;posFumo[k*3+2]=p.fumaca.z;}}geoFumo.attributes.position.needsUpdate=true;

 }
 function dispose(){hots.forEach(h=>{const i=M.cen.hotspots.indexOf(h);if(i>=0)M.cen.hotspots.splice(i,1);});pessoas.forEach(p=>p.perto?.dispose());render.dispose();fuma.removeFromParent();geoFumo.dispose();fuma.material.dispose();}
 return{tick,dispose,pessoas,render};
}

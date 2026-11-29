import {pisoHistorico} from './chao.js';
import {apoiaPes} from '../superficie.js';
import {criarPercurso,giraPara} from './percursos.js';
import {U} from '../config.js';
import {aberto,centroide,dentroPoli} from '../lugares/util.js';
import {GAUCHOS_1950,criarGaucho} from './gauchos.js';
export const VILAS_1950=[{id:'santana',nome:'Vila Santana',re:/santana/i},{id:'ouro-verde',nome:'Vila Ouro Verde',re:/ouro verde/i},{id:'oswaldo-kroeff',nome:'Vila Oswaldo Kroeff',re:/oswaldo.*kroeff/i}];
const PROSAS={santana:['Domingo a gente se reúne para as carreiras na raia.','O mate esquenta a prosa neste frio da serra.','As tropas passam pela rua principal com as mulas carregadas.'],'ouro-verde':['No fim do turno da fábrica, o pessoal se encontra aqui na vila.','Quem trabalha com madeira conhece bem estas estradas.','O azul da pilcha eu guardo para os dias de visita.'],'oswaldo-kroeff':['Estas estradas ligam os campos e as vilas.','O tempo muda depressa por estas bandas. Leve um pala.','Sente um pouco, vivente! De onde você vem?']};
export function criarMoradores1950(M){
 const S={pessoas:[],hotspots:[],vila:null,t:0,cache:new Map()};
 const piso=(x,z)=>M.apoio?M.cen.chao(x,z,1e9):pisoHistorico(M,x,z);
 function locais(){return VILAS_1950.flatMap(v=>{const p=M.kml?.S.poligonos.find(p=>p.tipo==='vila'&&v.re.test(p.nome));if(!p)return[];const pts=aberto(M.zonas.mundoPts(p)||p.pts);return[{...v,pts,centro:centroide(pts)}];});}
 function limpa(){for(const h of S.hotspots){const i=M.cen.hotspots.indexOf(h);if(i>=0)M.cen.hotspots.splice(i,1);}for(const p of S.pessoas)p.g.visible=false;S.pessoas=[];S.hotspots=[];S.vila=null;}
 function livre(v,x,z){if(!dentroPoli(v.pts,x,z)||M.cen.extraChao.bloqueado?.(x,z))return false;const y=M.cen.chao(x,z,1e9);return !M.cen.colisores.some(k=>(!k.ativo||k.ativo())&&(k.y1===undefined||y<k.y1)&&x>k.x0-2&&x<k.x1+2&&z>k.z0-2&&z<k.z1+2);}
 function posicao(v,i){const c=S.pessoas.length?[S.pessoas[0].home.x,S.pessoas[0].home.z]:v.centro,candidatos=[];for(let n=0;n<100;n++){const a=i*2.1+n*.7,r=(n===0?0:2+Math.floor(n/8)*2)*U;candidatos.push([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]);}const xs=v.pts.map(p=>p[0]),zs=v.pts.map(p=>p[1]),x0=Math.min(...xs),z0=Math.min(...zs),w=Math.max(...xs)-x0,h=Math.max(...zs)-z0;for(let z=1;z<16;z++)for(let x=1;x<16;x++)candidatos.push([x0+w*x/16,z0+h*z/16]);candidatos.sort((a,b)=>Math.hypot(a[0]-c[0],a[1]-c[1])-Math.hypot(b[0]-c[0],b[1]-c[1]));for(const [x,z]of candidatos){if(!livre(v,x,z)||S.pessoas.some(p=>Math.hypot(x-p.home.x,z-p.home.z)<2.5*U))continue;return{x,z,y:piso(x,z)};}return null;}
 function passeio(v,p,i){if(i===1)return null;const pts=[];for(let n=0;n<=16;n++){const a=n/16*Math.PI*2,r=3*U,x=p.x+Math.sin(a)*r,z=p.z+(Math.cos(a)-1)*r;if(!livre(v,x,z)||Math.abs(piso(x,z)-p.y)>1.1*U)return null;pts.push([x,z]);}return criarPercurso(pts);}
 function monta(v){S.vila=v;for(const [i,d]of GAUCHOS_1950.filter(d=>d.vila===v.id).entries()){const pos=posicao(v,i);if(!pos)continue;let p=S.cache.get(d.id);if(!p){p={...criarGaucho(M.H,d),d};M.cen.grupo.add(p.g);S.cache.set(d.id,p);}p.home=pos;p.percurso=passeio(v,pos,i);p.s=0;p.conversa=0;p.fala=0;p.g.position.set(pos.x,pos.y,pos.z);p.g.visible=true;S.pessoas.push(p);const h={id:'gaucho-1950-'+d.id,x:pos.x,z:pos.z,r:3*U,rotulo:()=>d.nome+' · '+d.papel,acao(){p.conversa=S.t+6;M.terminal?.msg('info',d.nome+': “'+PROSAS[v.id][p.fala++%3]+'”');M.ctx?.mostraAviso(d.nome+' · '+d.papel);}};p.hotspot=h;S.hotspots.push(h);M.cen.hotspots.push(h);}}
 function tick(dt,J){S.t+=dt;if(!J||M.lugares.epoca()!=='1950'){if(S.vila)limpa();return;}const v=locais().sort((a,b)=>Math.hypot(a.centro[0]-J.x,a.centro[1]-J.z)-Math.hypot(b.centro[0]-J.x,b.centro[1]-J.z))[0];if(!v||(!dentroPoli(v.pts,J.x,J.z)&&Math.hypot(v.centro[0]-J.x,v.centro[1]-J.z)>170*U)){if(S.vila)limpa();return;}if(S.vila?.id!==v.id){limpa();monta(v);}for(const [i,p]of S.pessoas.entries()){
  const perto=Math.hypot(J.x-p.g.position.x,J.z-p.g.position.z)<4*U,conversa=S.t<p.conversa,anda=!!p.percurso&&!perto&&!conversa&&S.t%(16+i*3)>3;
  if(anda)p.s+=Math.min(dt,.25)*(1+i*.08)*U;const q=p.percurso?p.percurso.ponto(p.s):{x:p.home.x,z:p.home.z,yaw:p.g.rotation.y};
  p.home.y=piso(p.home.x,p.home.z);p.g.position.set(q.x,piso(q.x,q.z)+.025,q.z);p.g.rotation.y=giraPara(p.g.rotation.y,perto||conversa?Math.atan2(J.x-q.x,J.z-q.z):q.yaw,dt,4);p.tick(S.t+i,anda,{conversa:perto||conversa});apoiaPes(p.rig,piso);p.hotspot.x=q.x;p.hotspot.z=q.z;
 }}
 return{S,locais,tick,desliga:limpa};
}

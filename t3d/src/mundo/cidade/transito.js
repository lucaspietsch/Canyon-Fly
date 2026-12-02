import {pontoReal,desviaIlha} from './areas-reais.js';
import {U,CIDADE} from '../config.js';
import {idaEVolta,giraPara} from '../historico/percursos.js';
import {ruaMaisProxima} from './ruas.js';
import {criarCarroBrasileiro,apoiaVeiculo} from './veiculos.js';
export function criarTransito(M){
 const S={carros:[],zona:null,t:0},leve=M.H.desempenho?.leve;
 function limpa(){S.carros.forEach(c=>c.dispose());S.carros=[];S.zona=null;}
 function monta(u){limpa();S.zona=u;const centro=u.praca,medida=L=>L.reduce((s,p,i)=>s+(i?Math.hypot(p[0]-L[i-1][0],p[1]-L[i-1][1]):0),0),ruas=(u.ruas||[]).filter(L=>medida(L)>80*U);
  const avenida=u.avenidaGetulio||ruas.slice().sort((a,b)=>medida(b)-medida(a))[0];if(!avenida)return;
  const perto=ruas.filter(L=>L!==avenida).sort((a,b)=>ruaMaisProxima([a],...centro).d-ruaMaisProxima([b],...centro).d).slice(0,leve?3:5);
  [avenida,...perto].forEach((L,k)=>{const p=idaEVolta(L,Math.min(2.6,CIDADE.ruas.larguraM/4)*U),original=p.ponto.bind(p),ilha=pontoReal('rotula',u);p.ponto=s=>{const a=original(s),q=desviaIlha(a,ilha);if(q===a)return q;const b=desviaIlha(original(s+.25*U),ilha);return{...q,yaw:Math.atan2(b.x-q.x,b.z-q.z)};};for(let lado=0;lado<2;lado++){const id=S.carros.length,c=criarCarroBrasileiro(id%4,[0x63313a,0xe1d7bf,0x244b65,0x5a6a42][id%4]);Object.assign(c,{id,percurso:p,s:p.comprimento*(lado*.5+.16),v:(k?5:7)*U});M.cen.grupo.add(c.g);S.carros.push(c);}});
 }
 function tick(dt,J){S.t+=dt;const u=M.zonas.urbano.find(u=>u.tipo==='cidade'&&!u.item?.regiao&&M.cidade.S.zonas.has(u.nome)&&Math.hypot(J?.x-u.praca[0],J?.z-u.praca[1])<1500*U);
  if(!u||M.lugares.epoca()!=='2026'){if(S.zona)limpa();return;}if(S.zona!==u)monta(u);dt=Math.min(dt,.1);
  const poses=S.carros.map(c=>c.percurso.ponto(c.s));
  for(const [i,c]of S.carros.entries()){const p=poses[i],d=Math.hypot(J.x-p.x,J.z-p.z);c.g.visible=d<450*U;if(!c.g.visible){if(!c.g.userData.nanoInterferido)c.s+=c.v*dt;continue;}
   const nx=p.x+Math.sin(p.yaw)*4*U,nz=p.z+Math.cos(p.yaw)*4*U;
   const bloqueado=Math.hypot(J.x-nx,J.z-nz)<3*U&&Math.abs(J.y-c.g.position.y)<4*U||poses.some((b,j)=>j<i&&Math.hypot(b.x-nx,b.z-nz)<5*U)||M.npcsCentro?.S.pessoas.some(b=>Math.hypot(b.x-nx,b.z-nz)<2*U);
   const v=bloqueado||c.g.userData.nanoInterferido?0:c.v;c.s+=v*dt;const q=c.percurso.ponto(c.s);c.g.position.set(q.x,c.g.position.y,q.z);c.g.rotation.y=giraPara(c.g.rotation.y,q.yaw,dt,10);apoiaVeiculo(c.g,M.cen);c.tick(dt,v);
  }
 }
 return{S,tick,desliga:limpa};
}

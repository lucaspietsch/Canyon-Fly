import {U} from '../config.js';
import {RIO} from '../../visual-config.js';
import {fbm1} from '../../paredoes.js';
/* ==========================================================================================================
   TRAÇADO DO RIO (Etapa 2): parte da drenagem D8 do DEM (dados/drenagem-itaimbezinho.js), mantém o eixo longe do
   pé dos paredões, no meio do fundo do vale, e soma curvas irregulares cuja amplitude depende do espaço livre.
   `indice` é o índice das bordas (proximo(x,z) → {lado, s, t, itaim}); tudo em unidades do mundo.
   ========================================================================================================== */
const suaviza=(P,n)=>{for(let k=0;k<n;k++){const Q=P.map(p=>[p[0],p[1]]);for(let i=1;i<P.length-1;i++){P[i][0]=(Q[i-1][0]+2*Q[i][0]+Q[i+1][0])/4;P[i][1]=(Q[i-1][1]+2*Q[i][1]+Q[i+1][1])/4;}}return P;};
export function reamostra(P,passo){const out=[[...P[0]]];let falta=passo;for(let i=1;i<P.length;i++){let ax=P[i-1][0],az=P[i-1][1];const bx=P[i][0],bz=P[i][1];let l=Math.hypot(bx-ax,bz-az);while(l>=falta){const t=falta/l;ax+=(bx-ax)*t;az+=(bz-az)*t;out.push([ax,az]);l-=falta;falta=passo;}falta-=l;}return out;}
export const normal2=(P,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dx=(b.x??b[0])-(a.x??a[0]),dz=(b.z??b[1])-(a.z??a[1]),l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l];};
function centraliza(P,indice,alvo,voltas,limite){for(let k=0;k<voltas;k++){for(const p of P){const q=indice.proximo(p[0],p[1]);if(!q)continue;const falta=Math.min(alvo,limite?limite(p[0],p[1]):Infinity)*U-q.lado;if(falta<=0)continue;const a=q.s.a,b=q.s.b,nx=a.nx+(b.nx-a.nx)*q.t,nz=a.nz+(b.nz-a.nz)*q.t;p[0]+=nx*falta*.35;p[1]+=nz*falta*.35;}suaviza(P,2);}return P;}
export function tracaRio(pontos,indice,cfg=RIO,limite=null){
 /* trecho contínuo coberto pelo vale do cânion */
 let P=reamostra(pontos,25*U),melhor=[],atual=[];for(const p of P){const q=indice.proximo(p[0],p[1]);if(q&&q.itaim&&q.lado>-120*U)atual.push(p);else{if(atual.length>melhor.length)melhor=atual;atual=[];}}if(atual.length>melhor.length)melhor=atual;
 P=melhor;if(P.length<4)return P;centraliza(P,indice,cfg.afastaParedeM,14,limite);suaviza(P,3);P=reamostra(P,cfg.passoM*U);
 /* curvas: duas escalas de ruído (nunca um seno repetido), amplitude pelo espaço livre até a parede mais próxima */
 const amp=P.map(p=>{const q=indice.proximo(p[0],p[1]);return q?Math.max(0,Math.min(cfg.curvaMaxM,(q.lado/U-cfg.folgaParedeM)*.55)):0;});for(let k=0;k<12;k++)for(let i=1;i<amp.length-1;i++)amp[i]=Math.min(amp[i],(amp[i-1]+amp[i]+amp[i+1])/3);
 const N=P.map((_,i)=>normal2(P,i)),Q=P.map((p,i)=>{const s=i*cfg.passoM,o=amp[i]*(1.25*fbm1(s/170,201,2)+.5*fbm1(s/62,202,2))*U;return[p[0]+N[i][0]*o,p[1]+N[i][1]*o];});
 suaviza(Q,4);return reamostra(Q,cfg.passoM*U);}

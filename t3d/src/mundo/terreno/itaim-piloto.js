import {EIXO_ITAIM,ARROIO_PERDIZES} from '../dados/drenagem-itaimbezinho.js';
import {PILOTO_ITAIM} from '../dados/bordas-itaimbezinho.js';
import {latLonParaMundo} from '../resgate/kml.js';
import {U} from '../config.js';
import {ITAIM} from '../../visual-config.js';
/* ==========================================================================================================
   PILOTO DO ITAIMBEZINHO: do vértice (km 0) a 500 m depois das Andorinhas. O DEM tem a fenda entupida; aqui ficam a
   cota do fundo pedida pelo dono (300 m nas Andorinhas), a emenda com o cânion atual e o recorte do arroio na borda.
   ========================================================================================================== */
const sst=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export const EIXO=EIXO_ITAIM.map(([lo,la,s,meia])=>{const[x,z]=latLonParaMundo(la,lo);return{x,z,s,meia};});
export const FIM_M=EIXO.at(-1).s;
/** metros desde o vértice, no ponto do eixo mais perto (só o trecho com eixo; longe dele devolve Infinity) */
export function eixoPerto(x,z){let m=1e18,k=0;for(let i=0;i<EIXO.length;i++){const p=EIXO[i],d=(p.x-x)**2+(p.z-z)**2;if(d<m){m=d;k=i;}}
 const p=EIXO[k],viz=[k-1,k+1].filter(i=>EIXO[i]);let s=p.s,d=Math.sqrt(m),meia=p.meia;for(const i of viz){const q=EIXO[i],dx=q.x-p.x,dz=q.z-p.z,t=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz))),e=Math.hypot(x-p.x-dx*t,z-p.z-dz*t);if(e<d){d=e;s=p.s+(q.s-p.s)*t;meia=p.meia+(q.meia-p.meia)*t;}}
 return{s:k===EIXO.length-1&&d>200*U?Infinity:s,d:d/U,meia};}
/** teste rápido: o ponto está na caixa do eixo até `ate` metros? (evita procurar o eixo longe dele) */
export function eixoCaixa(ate,f=300*U){let a=1e18,b=-1e18,c=1e18,d=-1e18;for(const p of EIXO)if(p.s<=ate){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z);}return(x,z)=>x>a-f&&x<b+f&&z>c-f&&z<d+f;}
/** cota do fundo (m) ao longo do eixo: sempre desce; termina na cota que o rio já tinha */
export function fundoM(s){const P=ITAIM.fundo;if(s<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(s<=P[i][0]){const[a,ya]=P[i-1],[b,yb]=P[i];return ya+(yb-ya)*(s-a)/(b-a);}return Infinity;}
/** quanto o chão da fenda pode ficar acima do rio: no piloto o fundo é estreito; depois devolve o vale atual aos poucos */
export const folgaM=s=>s>ITAIM.solta[1]?Infinity:4+ITAIM.folgaMaxM*Math.pow(sst(ITAIM.pilotoM,ITAIM.solta[1],s),1.5);
/** 1 no piloto, 0 depois da emenda: verticalidade, tálus curto e líquen */
export const pesoVertical=s=>1-sst(ITAIM.pilotoM,ITAIM.pilotoM+350,s);
export const ARROIO=ARROIO_PERDIZES.map(([lo,la])=>latLonParaMundo(la,lo));
export const LABIO=ARROIO.at(-1);
/** acrescenta pontos à borda no piloto, e mais ainda perto da queda (a fenda estreita e o recorte do arroio são mais finos que o passo do KML) */
export function detalhaQueda(P){const o=[];P.forEach((p,i)=>{const a=P[i-1];if(a){const l=Math.hypot(p[0]-a[0],p[1]-a[1]),t=Math.max(0,Math.min(1,((LABIO[0]-a[0])*(p[0]-a[0])+(LABIO[1]-a[1])*(p[1]-a[1]))/(l*l||1))),d=Math.hypot(a[0]+(p[0]-a[0])*t-LABIO[0],a[1]+(p[1]-a[1])*t-LABIO[1]);const e=eixoPerto(p[0],p[1]),n=d<60*U?Math.ceil(l/(5*U)):e.s<ITAIM.pilotoM+100&&e.d<160?Math.ceil(l/(9*U)):1;for(let k=1;k<n;k++)o.push([a[0]+(p[0]-a[0])*k/n,a[1]+(p[1]-a[1])*k/n]);}o.push(p);});return o;}
/** rebaixo do lábio (m) no ponto da borda onde o arroio passa */
export const recorteM=(x,z)=>ITAIM.andorinhas.recorteM*(1-sst(4,ITAIM.andorinhas.meiaLarguraM,Math.hypot(x-LABIO[0],z-LABIO[1])/U));
export const coneQueda=(x,z)=>1-sst(6,56,Math.hypot(x-LABIO[0],z-LABIO[1])/U);
export {PILOTO_ITAIM};

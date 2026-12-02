import {AREAS_REAIS} from '../dados/areas-reais-centro.js';
import {latLonParaMundo} from '../resgate/kml.js';
import {U} from '../config.js';
export const LOCAIS_REAIS={
 rotula:{nome:'Rótula da Rua Osvaldo Kroeff',lat:-29.047581,lon:-50.142999},
 scab:{nome:'QG SCAB · Bombeiros Civis',lat:-29.048385,lon:-50.13959,frente:9,w:17,d:11},
 parquinho:{nome:'Parquinho de crianças',lat:-29.048425,lon:-50.13920,frente:10,w:32,d:26},
 turista:{nome:'Casa do Turista',lat:-29.04823,lon:-50.13870,frente:327,w:27,d:10}
};
export function noPoligono(P,x,z){let on=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [ax,az]=P[i],[bx,bz]=P[j];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)on=!on;}return on;}
export function retangulo(x,z,w,d,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+c*i*w/2+s*j*d/2,z-s*i*w/2+c*j*d/2]);}
export function loteCruzaArea(l,P,folga=0){const c=Math.cos(l.yaw),s=Math.sin(l.yaw),hx=l.w/2+folga,hz=l.d/2+folga;
 const Q=P.map(([x,z])=>[(x-l.x)*c-(z-l.z)*s,(x-l.x)*s+(z-l.z)*c]);
 if(Q.some(([x,z])=>Math.abs(x)<=hx&&Math.abs(z)<=hz))return true;
 if(retangulo(0,0,2*hx,2*hz).some(([x,z])=>noPoligono(Q,x,z)))return true;
 for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];let lo=0,hi=1;for(let j=0;j<2;j++){const v=b[j]-a[j],h=j?hz:hx;if(Math.abs(v)<1e-9){if(Math.abs(a[j])>h){hi=-1;break;}}else{const v0=(-h-a[j])/v,v1=(h-a[j])/v;lo=Math.max(lo,Math.min(v0,v1));hi=Math.min(hi,Math.max(v0,v1));}}if(lo<=hi)return true;}return false;
}
export function pontoReal(id,u={}){const a=LOCAIS_REAIS[id],T=u.T||[0,0],p=latLonParaMundo(a.lat,a.lon),n=latLonParaMundo(a.lat+Math.cos((a.frente||0)*Math.PI/180)*10/110540,a.lon+Math.sin((a.frente||0)*Math.PI/180)*10/97316);return{...a,id,x:p[0]+T[0],z:p[1]+T[1],yaw:Math.atan2(n[0]-p[0],n[1]-p[1])};}
const cache=new WeakMap();
export function areasUrbanasReais(u){if(cache.has(u))return cache.get(u);const T=u.T||[0,0],areas=AREAS_REAIS.map(a=>{const pts=a.coordenadas.slice(0,-1).map(([lo,la])=>{const p=latLonParaMundo(la,lo);return[p[0]+T[0],p[1]+T[1]];});return{...a,pts};});
 const cem=areas.find(a=>a.id==='cemiterio'),[A,B,C]=cem.pts.slice(2,5);areas.push({id:'patio-cemiterio',nome:'Pátio de acesso ao cemitério',pts:[A,B,C,[A[0]+C[0]-B[0],A[1]+C[1]-B[1]]]});
 const campus=[[-50.13980,-29.04861],[-50.13967,-29.04811],[-50.13840,-29.04799],[-50.13843,-29.04849]].map(([lo,la])=>{const p=latLonParaMundo(la,lo);return[p[0]+T[0],p[1]+T[1]];});areas.push({id:'campus',nome:'SCAB, parquinho e Casa do Turista',pts:campus});
 const r=pontoReal('rotula',u);areas.push({id:'rotula',pts:retangulo(r.x,r.z,7*U,7*U)});cache.set(u,areas);return areas;
}
// Margem da ilha + meia largura do veículo; aproximação contínua antes de entrar na rótula.
export function desviaIlha(p,c){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),lim=7*U;if(d>=lim)return p;const r=4*U+d*(1-4*U/lim),nx=d>1e-6?dx/d:Math.cos(p.yaw),nz=d>1e-6?dz/d:-Math.sin(p.yaw);return{...p,x:c.x+nx*r,z:c.z+nz*r};}

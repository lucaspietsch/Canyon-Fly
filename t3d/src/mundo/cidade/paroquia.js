import {loteNaRua,ruaMaisProxima} from './ruas.js';
import {PREDIOS_CENTRO,ORIGEM_CENTRO as O} from '../dados/cidade-centro.js';
import {latLonParaMundo} from '../resgate/kml.js';
import {U,CIDADE} from '../config.js';

const NOMES=new Set(['Igreja Matriz São José','Casa paroquial (térrea)','Salão Paroquial']);
// Estas três referências compõem um único conjunto, já conferido nas fotos do centro.
export function lotesParoquia(u){
 const T=u.T||[0,0],mundo=(x,y)=>{const p=latLonParaMundo(O.lat+y/O.mLat,O.lon+x/O.mLon);return[p[0]+T[0],p[1]+T[1]];};
 return PREDIOS_CENTRO.filter(p=>NOMES.has(p[0])).map(([nome,x,y,w,d,,,ang])=>{const a=ang*Math.PI/180,p=mundo(x,y),b=mundo(x+Math.cos(a),y+Math.sin(a)),ex=[b[0]-p[0],b[1]-p[1]],le=Math.hypot(...ex);return{nome,x:p[0],z:p[1],w:w*le*1.1,d:d*le*1.1,yaw:Math.atan2(-ex[1],ex[0]),fixo:'paroquia'};});
}
export function lotesSobrepostos(a,b,folga=0){
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),cb=Math.cos(b.yaw),sb=Math.sin(b.yaw),ax=[[c,-s],[s,c]],bx=[[cb,-sb],[sb,cb]],dx=b.x-a.x,dz=b.z-a.z;
 for(const [x,z]of [...ax,...bx]){const ra=Math.abs(x*ax[0][0]+z*ax[0][1])*a.w/2+Math.abs(x*ax[1][0]+z*ax[1][1])*a.d/2,rb=Math.abs(x*bx[0][0]+z*bx[0][1])*b.w/2+Math.abs(x*bx[1][0]+z*bx[1][1])*b.d/2;if(Math.abs(dx*x+dz*z)>=ra+rb+folga)return false;}return true;
}
// Mantém o KML original e adapta apenas o pavimento junto ao conjunto restaurado.
// Os pontos compartilhados das esquinas recebem a mesma correção em todas as vias.
export function protegeEntornoParoquia(ruas,u){
 const fixos=lotesParoquia(u),recuo=(CIDADE.ruas.larguraM/2+CIDADE.ruas.calcadaM+1)*U;
 const perto=(x,z)=>fixos.some(b=>Math.hypot(x-b.x,z-b.z)<Math.hypot(b.w,b.d)/2+recuo+4*U);
 function corrige(p){let [x,z]=p;for(let i=0;i<2;i++)for(const b of fixos){const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z,lx=dx*c-dz*s,lz=dx*s+dz*c,hx=b.w/2+recuo,hz=b.d/2+recuo,px=Math.max(-hx,Math.min(hx,lx)),pz=Math.max(-hz,Math.min(hz,lz));let nx=lx-px,nz=lz-pz;const d=Math.hypot(nx,nz);if(d>=U)continue;let mx=0,mz=0;if(d<1e-6){if(hx-Math.abs(lx)<hz-Math.abs(lz))mx=(Math.sign(lx)||1)*(hx+U)-lx;else mz=(Math.sign(lz)||1)*(hz+U)-lz;}else{mx=nx/d*(U-d);mz=nz/d*(U-d);}x+=mx*c+mz*s;z+=-mx*s+mz*c;}return[x,z];}

 return ruas.map(L=>{const P=[];for(let i=0;i<L.length;i++){if(!i){P.push(corrige(L[i]));continue;}const a=L[i-1],b=L[i],n=perto(...a)||perto(...b)||fixos.some(f=>ruaMaisProxima([[a,b]],f.x,f.z).d<Math.hypot(f.w,f.d)/2+recuo+4*U)?Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(2*U))):1;for(let k=1;k<=n;k++)P.push(corrige([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]));}let R=P;for(let n=0;n<6;n++){let mudou=false;const Q=[R[0]];for(let i=1;i<R.length;i++){const a=R[i-1],b=R[i];if(fixos.some(f=>loteNaRua([[a,b]],f,recuo))){Q.push(corrige([(a[0]+b[0])/2,(a[1]+b[1])/2]));mudou=true;}Q.push(b);}R=Q;if(!mudou)break;}return R;});
}

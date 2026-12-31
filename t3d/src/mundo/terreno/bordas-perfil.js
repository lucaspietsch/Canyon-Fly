import Delaunator from 'delaunator';
import {talusM} from './paredao-basalto.js';
import {ruido2} from '../../paredoes.js';
import {PAREDOES} from '../../visual-config.js';
import {perfilDem} from './borda-dem.js';
const mix=(a,b,t)=>a+(b-a)*t;
export const suave=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Densificar ANTES de arredondar limita o corte das quinas a 12 m. Extremos abertos preservados.
export function suavizaBorda(P,passo=35){
 let a=[];for(let i=1;i<P.length;i++){const p=P[i-1],q=P[i],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/passo));for(let k=0;k<n;k++)a.push([mix(p[0],q[0],k/n),mix(p[1],q[1],k/n)]);}a.push([...P.at(-1)]);
 for(let k=0;k<2;k++){const b=[a[0]];for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i];b.push([mix(p[0],q[0],.25),mix(p[1],q[1],.25)],[mix(p[0],q[0],.75),mix(p[1],q[1],.75)]);}b.push(a.at(-1));a=b;}
 const out=[a[0]];for(let i=1;i<a.length-1;i++){const u=[a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]],v=[a[i+1][0]-a[i][0],a[i+1][1]-a[i][1]],curva=Math.abs(u[0]*v[1]-u[1]*v[0])/(Math.hypot(...u)*Math.hypot(...v)||1);if(curva>.01||Math.hypot(a[i][0]-out.at(-1)[0],a[i][1]-out.at(-1)[1])>=passo*.6)out.push(a[i]);}out.push(a.at(-1));return out;
}
export function juntaBordas(linhas,gap=294){const out=[];for(const l of linhas){const a=out.at(-1);if(a&&Math.hypot(a.at(-1)[0]-l[0][0],a.at(-1)[1]-l[0][1])<=gap)a.push(...l);else out.push(l.map(p=>[...p]));}return out;}
export function indiceBordas(linhas,raio=2200,cel=1200){
 const grade=new Map(),segmentos=[];for(const pts of linhas)for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;if(l2<1e-8)continue;const s={a,b,dx,dz,l2,id:segmentos.length};segmentos.push(s);
  for(let x=Math.floor((Math.min(a.x,b.x)-raio)/cel);x<=Math.floor((Math.max(a.x,b.x)+raio)/cel);x++)for(let z=Math.floor((Math.min(a.z,b.z)-raio)/cel);z<=Math.floor((Math.max(a.z,b.z)+raio)/cel);z++){const k=x+','+z;if(!grade.has(k))grade.set(k,[]);grade.get(k).push(s);}
 }
 function proximo(x,z){let q=null,d2=raio*raio;for(const s of grade.get(Math.floor(x/cel)+','+Math.floor(z/cel))||[]){const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.l2)),px=s.a.x+s.dx*t,pz=s.a.z+s.dz*t,d=(x-px)**2+(z-pz)**2;if(d<d2){d2=d;const nx=mix(s.a.nx,s.b.nx,t),nz=mix(s.a.nz,s.b.nz,t);q={s,t,x:px,z:pz,d:Math.sqrt(d),lado:(x-px)*nx+(z-pz)*nz,topo:mix(s.a.topo,s.b.topo,t),base:mix(s.a.base,s.b.base,t),itaim:s.a.itaim||s.b.itaim,vert:mix(s.a.vert||0,s.b.vert||0,t),cone:mix(s.a.cone||0,s.b.cone||0,t),sArc:s.a.s===undefined?undefined:mix(s.a.s,s.b.s,t)};if(s.a.par!==undefined&&s.b.par!==undefined)for(const k of['par','topoR','baseR','peR','larg','tan','velho','topoV','baseV'])q[k]=mix(s.a[k],s.b[k],t);}}return q;}
 return{grade,segmentos,proximo};
}
/* tálus (Etapa 1 dos paredões): rampa de blocos caídos no pé da parede, faz parte do chão (colisão coerente) */
export function talusBorda(q,d,U=2.94){if(!PAREDOES.ligado||q.sArc===undefined||d<=5)return 0;const T=talusM(q.sArc,(q.topo-q.base)/U,PAREDOES,q);if(T.H<=0)return 0;const x=(d-5)/T.L;if(x>=1)return 0;const k=1-x;return U*(T.H*Math.pow(k,1.7)+1.1*ruido2(q.sArc/6,d/5,54)*k);}
/* `velho` = 1 só no piloto do Itaimbezinho (perfil aprovado, com a fenda que o DEM não tem); no resto a escarpa é a do DEM */
export function perfilBorda(q,dem,U=2.94){if(q?.par===undefined||q.velho>=1)return perfilAntigo(q,dem,U);const h=perfilDem(q,dem,U);return q.velho>0?mix(h,perfilAntigo({...q,topo:q.topoV,base:q.baseV},dem,U),q.velho):h;}
function perfilAntigo(q,dem,U){if(!q)return dem;const d=q.lado/U;if(d<0)return mix(q.topo,dem,suave(20,170,-d));const parede=mix(q.topo,q.base,suave(0,5,d));if(q.itaim){if(d<=5){const t=suave(0,5,d),fratura=(1-(q.vert||0))*Math.sin(q.x*.035+q.z*.018)*Math.sin(t*31)*2.4*U*Math.sin(t*Math.PI);return mix(q.topo,q.base,t)+fratura;}const v=suave(30,140,d);return mix(q.base,dem,v)+(Math.sin(q.x*.009)*Math.sin(q.z*.011))*suave(8,35,d)*.5*U+talusBorda(q,d,U)*(1-v);}const k=suave(70,450,d);return mix(parede,dem,k)+talusBorda(q,d,U)*(1-k);}
// Nuvem triangulada inclui ambos os lábios (0 / 5 m) e todas as interseções com as bordas das células.
// As duas células vizinhas recebem os mesmos vértices na divisa, sem frestas de carregamento.
export function triangulaCelula(ix,iz,tamanho,passo,segmentos,altura,extras=[]){
 const x0=ix*tamanho,z0=iz*tamanho,x1=x0+tamanho,z1=z0+tamanho,pts=[],keys=new Set();const add=(x,z)=>{if(x<x0-1e-4||x>x1+1e-4||z<z0-1e-4||z>z1+1e-4)return;const k=Math.round((x-x0)*1000)+','+Math.round((z-z0)*1000);if(!keys.has(k)){keys.add(k);pts.push([x,z]);}};
 const n=Math.ceil(tamanho/passo);/* ponto da grade colado no lábio puxava dentes de campo sobre a rocha: ali só valem as fileiras da própria borda (fora do piloto) */
 const rente=(x,z)=>segmentos.some(s=>{if(s.a.par===undefined||s.a.velho>0||s.b.velho>0||!(s.a.par>0||s.b.par>0))return false;const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.l2)),px=x-s.a.x-s.dx*t,pz=z-s.a.z-s.dz*t;return px*px+pz*pz<2300;});
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=x0+tamanho*i/n,z=z0+tamanho*j/n;if((i%n||j%n)&&rente(x,z))continue;add(x,z);}
 for(const s of segmentos){if(Math.max(s.a.x,s.b.x)<x0-520||Math.min(s.a.x,s.b.x)>x1+520||Math.max(s.a.z,s.b.z)<z0-520||Math.min(s.a.z,s.b.z)>z1+520)continue;for(const d of [-400,-80,0,1.5,3,5,7,10,15,55,160,380]){const a=[s.a.x+s.a.nx*d,s.a.z+s.a.nz*d],b=[s.b.x+s.b.nx*d,s.b.z+s.b.nz*d];add(...a);add(...b);for(const [axis,bound]of [[0,x0],[0,x1],[1,z0],[1,z1]]){const den=b[axis]-a[axis];if(Math.abs(den)<1e-9)continue;const t=(bound-a[axis])/den;if(t>=0&&t<=1)add(mix(a[0],b[0],t),mix(a[1],b[1],t));}}}
 for(const p of extras)add(p[0],p[1]);
 const tris=Delaunator.from(pts).triangles,pos=new Float32Array(pts.length*3);for(let i=0;i<pts.length;i++){pos[i*3]=pts[i][0];pos[i*3+1]=altura(...pts[i]);pos[i*3+2]=pts[i][1];}
 // Buckets de triângulos tornam apoio/colisão independente do número total de vértices.
 const buckets=new Map(),bin=tamanho/n;for(let i=0;i<tris.length;i+=3){const p=[tris[i],tris[i+1],tris[i+2]].map(k=>[pos[k*3],pos[k*3+2]]);for(let x=Math.floor((Math.min(...p.map(v=>v[0]))-x0)/bin);x<=Math.floor((Math.max(...p.map(v=>v[0]))-x0)/bin);x++)for(let z=Math.floor((Math.min(...p.map(v=>v[1]))-z0)/bin);z<=Math.floor((Math.max(...p.map(v=>v[1]))-z0)/bin);z++){const k=x+','+z;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);}}
 function piso(x,z){for(const i of buckets.get(Math.floor((x-x0)/bin)+','+Math.floor((z-z0)/bin))||[]){const a=tris[i]*3,b=tris[i+1]*3,c=tris[i+2]*3,ax=pos[a],az=pos[a+2],bx=pos[b],bz=pos[b+2],cx=pos[c],cz=pos[c+2],den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-10)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,w=1-u-v;if(Math.min(u,v,w)>=-1e-5)return u*pos[a+1]+v*pos[b+1]+w*pos[c+1];}return altura(x,z);}
 return{pos,tris,pts,piso};
}

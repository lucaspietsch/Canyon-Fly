import {U} from '../config.js';
/* A vazão da queda segue rio abaixo: na seca o riacho baixa e perde a espuma; na cheia sobe, alarga e corre branco. */
const NIVEL=[-.2,0,.2],ESPUMA=[.12,1,1.75],mix=(a,b,t)=>a+(b-a)*t,tres=(T,v)=>v<1?mix(T[0],T[1],v):mix(T[1],T[2],Math.min(1,v-1));
/** raizes = grupos com malhas marcadas (userData.vazao); v = 0 seca, 1 normal, 2 cheia */
export function aplicaVazao(raizes,v){const dy=tres(NIVEL,v),e=tres(ESPUMA,v);for(const raiz of raizes)raiz.traverse(m=>{const d=m.userData.vazao;if(!d||Math.abs((d.v??-1)-v)<.02)return;d.v=v;const P=m.geometry.attributes.position,L=m.geometry.attributes.cfLeito;
  for(let i=0;i<P.count;i++){const k=d.alem(i),y=dy*k*d.peso(i)*d.fecho(i);P.array[i*3+1]=d.base[i*3+1]+y*U;L.array[i*2]=Math.max(0,d.leito[i*2]+y/1.5);L.array[i*2+1]=d.leito[i*2+1]*mix(1,e,k)+(v>1?.35*(v-1)*k*d.peso(i):0);}
  P.needsUpdate=L.needsUpdate=true;});}

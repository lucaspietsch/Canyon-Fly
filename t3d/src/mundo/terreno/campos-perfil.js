export const U_CAMPO=2.94;
// Cores dos campos (lineares) e da mata das encostas, compartilhadas por todas as malhas de campo.
export const CORES_CAMPO={campo:[.30,.40,.17],floresta:[.15,.27,.12],banhado:[.16,.29,.20],turfeira:[.29,.30,.15]},COR_MATA=[.085,.16,.075];
const lerp=(a,b,t)=>a+(b-a)*t;
export const suaviza=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export const hashCampo=(x,z,seed=0)=>{let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(seed,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
export function ruidoCampo(x,z,seed=0){const i=Math.floor(x),j=Math.floor(z),a=suaviza(x-i),b=suaviza(z-j);return lerp(lerp(hashCampo(i,j,seed),hashCampo(i+1,j,seed),a),lerp(hashCampo(i,j+1,seed),hashCampo(i+1,j+1,seed),a),b);}
// Ondulações suaves, em metros, sem picos nem passos aleatórios entre células.
export const cochilhaCampo=(x,z)=>(ruidoCampo(x/(350*U_CAMPO),z/(350*U_CAMPO),31)-.5)*6*U_CAMPO+(ruidoCampo(x/(140*U_CAMPO),z/(140*U_CAMPO),53)-.5)*1.4*U_CAMPO;
export function biomaCampo(x,z,inclinacao=0){const umidade=ruidoCampo(x/(190*U_CAMPO),z/(190*U_CAMPO),77),mata=ruidoCampo(x/(330*U_CAMPO),z/(330*U_CAMPO),9);return inclinacao<.18&&umidade>.66?'banhado':inclinacao<.24&&umidade>.56?'turfeira':mata>.57?'floresta':'campo';}
// Piso interpola exatamente os mesmos dois triângulos de cada quadrícula desenhada.
export function* prepararGradeCampo(ix,iz,tamanho,passo,altura,protege=()=>false){const n=Math.ceil(tamanho/passo),d=tamanho/n,x0=ix*tamanho,z0=iz*tamanho,pos=new Float32Array((n+1)*(n+1)*3),reservado=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const k=j*(n+1)+i,x=x0+i*d,z=z0+j*d;pos[k*3]=x;pos[k*3+1]=altura(x,z);pos[k*3+2]=z;reservado.push(protege(x,z));if((k+1)%8===0)yield;}
 const indices=[];for(let j=0;j<n;j++){for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,e=c+1;if(!reservado[a]||!reservado[b]||!reservado[c])indices.push(a,c,b);if(!reservado[b]||!reservado[c]||!reservado[e])indices.push(b,c,e);}yield;}
 function piso(x,z){const fx=Math.max(0,Math.min(n-1e-8,(x-x0)/d)),fz=Math.max(0,Math.min(n-1e-8,(z-z0)/d)),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,a=(j*(n+1)+i)*3,b=a+3,c=a+(n+1)*3,e=c+3;return u+v<=1?pos[a+1]*(1-u-v)+pos[b+1]*u+pos[c+1]*v:pos[b+1]*(1-v)+pos[c+1]*(1-u)+pos[e+1]*(u+v-1);}
 return{pos,indices,piso,n};
}
export function gradeCampo(...args){const tarefa=prepararGradeCampo(...args);let r;do{r=tarefa.next();}while(!r.done);return r.value;}

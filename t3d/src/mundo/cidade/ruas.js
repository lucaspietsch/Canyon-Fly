// Um único eixo para pavimento, lotes, pedestres e veículos (unidades do mundo).
export function amostraRuas(ruas,passo=18){return ruas.filter(L=>L.length>1).map(L=>{const out=[L[0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/passo));for(let k=1;k<=n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}return out;});}
export function ruaMaisProxima(ruas,x,z){let best=null;for(const L of ruas)for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<1e-6)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(l*l))),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);if(!best||d<best.d)best={x:px,z:pz,d,tx:dx/l,tz:dz/l,linha:L,i,t};}return best;}
// Segmento contra retângulo orientado, expandido pela faixa livre de rua/calçada.
const indices=new WeakMap();
function segmentosPerto(ruas,x,z,raio){let I=indices.get(ruas);const cel=96;if(!I){const grid=new Map();for(const L of ruas)for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],s={a,b};for(let ix=Math.floor(Math.min(a[0],b[0])/cel);ix<=Math.floor(Math.max(a[0],b[0])/cel);ix++)for(let iz=Math.floor(Math.min(a[1],b[1])/cel);iz<=Math.floor(Math.max(a[1],b[1])/cel);iz++){const k=ix+','+iz;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s);}}I={grid};indices.set(ruas,I);}const out=new Set();for(let ix=Math.floor((x-raio)/cel);ix<=Math.floor((x+raio)/cel);ix++)for(let iz=Math.floor((z-raio)/cel);iz<=Math.floor((z+raio)/cel);iz++)for(const s of I.grid.get(ix+','+iz)||[])out.add(s);return out;}
export function loteNaRua(ruas,{x,z,w,d,yaw},recuo){const c=Math.cos(yaw),s=Math.sin(yaw),hx=w/2+recuo,hz=d/2+recuo;for(const seg of segmentosPerto(ruas,x,z,hx+hz)){
 const local=p=>[(p[0]-x)*c-(p[1]-z)*s,(p[0]-x)*s+(p[1]-z)*c],a=local(seg.a),b=local(seg.b);let lo=0,hi=1,ok=true;
 for(let k=0;k<2;k++){const h=k?hz:hx,v=b[k]-a[k];if(Math.abs(v)<1e-9){if(Math.abs(a[k])>=h){ok=false;break;}}else{const q=[(-h-a[k])/v,(h-a[k])/v].sort((a,b)=>a-b);lo=Math.max(lo,q[0]);hi=Math.min(hi,q[1]);if(lo>=hi){ok=false;break;}}}if(ok&&hi>lo)return true;
 }return false;}
export function encaixaLote(ruas,lote,recuo,{livre=()=>true,passo=3,max=150,alinhar=true}={}){
 const p=ruaMaisProxima(ruas,lote.x,lote.z);if(!p)return lote;
 const a=Math.atan2(-p.tz,p.tx),delta=Math.atan2(Math.sin(2*(a-lote.yaw)),Math.cos(2*(a-lote.yaw)))/2;
 const yaw=alinhar?lote.yaw+delta:lote.yaw,base={...lote,yaw},nx=-p.tz,nz=p.tx,sd=Math.sign((lote.x-p.x)*nx+(lote.z-p.z)*nz)||1;
 const valida=q=>!loteNaRua(ruas,q,recuo)&&livre(q);
 if(valida(base))return base;
 for(let off=passo;off<=max;off+=passo)for(const t of [0,passo,-passo,passo*2,-passo*2]){const q={...base,x:lote.x+nx*sd*off+p.tx*t,z:lote.z+nz*sd*off+p.tz*t};if(valida(q))return q;}
 return null;
}

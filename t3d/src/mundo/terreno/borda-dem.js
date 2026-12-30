/* ==========================================================================================================
   LINHA DA PAREDE PELO DEM. O KML diz por onde a borda passa; o DEM diz onde a escarpa está. Em cada ponto da borda:
     1. procura no perfil do DEM, a até 270 m para cada lado, a quebra mais íngreme (contínua ao longo da borda);
     2. topo e pé saem só da faixa íngreme em volta dela; a parede fica na parte de cima da faixa e o resto é tálus;
     3. onde o DEM não tem escarpa, `par` vai a 0: não há parede e o chão é a encosta do DEM.
   Trabalha em unidades do mundo (u); distâncias e altitudes das opções em metros. Quem tem `fixo` = 1 não sai do lugar.
   ========================================================================================================== */
export const ESCARPA={alcanceM:270,passoM:10,anguloMin:35,quedaMinM:25,faixaTan:.5,atrasM:45,comprimentoMinM:120,talusTan:[.58,.78]};
const mix=(a,b,t)=>a+(b-a)*t,prende=(v,a,b)=>Math.max(a,Math.min(b,v));
const sst=(a,b,x)=>{const t=prende((x-a)/(b-a),0,1);return t*t*(3-2*t);};
/** normal (para o vão) pela geometria da própria linha, com a tangente medida em ±k pontos */
function normais(L,sinal,k=3){return L.map((p,i)=>{const a=L[Math.max(0,i-k)],b=L[Math.min(L.length-1,i+k)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;return[-(b.z-a.z)/l*sinal,(b.x-a.x)/l*sinal];});}
/** média móvel por distância ao longo da linha (janela triangular de ±r metros), com peso por ponto */
function media(V,s,r,peso){return V.map((v,i)=>{let t=0,w=0;for(const dir of[-1,1])for(let j=dir<0?i:i+1;j>=0&&j<V.length;j+=dir){const g=1-Math.abs(s[j]-s[i])/r;if(g<=0)break;const p=g*(peso?peso[j]:1);t+=V[j]*p;w+=p;}return w>1e-6?t/w:v;});}
const normal=(p,N)=>{const k=p.fixo||0;if(k>=1)return{nx:p.nx,nz:p.nz};const x=mix(N[0],p.nx,k),z=mix(N[1],p.nz,k),l=Math.hypot(x,z)||1;return{nx:x/l,nz:z/l};};
const arco=(L,U)=>{let s=0;return L.map((p,i)=>i?s+=Math.hypot(p.x-L[i-1].x,p.z-L[i-1].z)/U:0);};
/** tira os laços que o deslocamento cria nas curvas fechadas */
function semLacos(L,max=70){const O=[];for(let i=0;i<L.length;i++){O.push(L[i]);if(i+1>=L.length)break;const a=L[i],b=L[i+1];for(let j=Math.min(L.length-2,i+max);j>i+1;j--){const c=L[j],d=L[j+1],rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,den=rx*sz-rz*sx;if(Math.abs(den)<1e-9)continue;const t=((c.x-a.x)*sz-(c.z-a.z)*sx)/den,u=((c.x-a.x)*rz-(c.z-a.z)*rx)/den;if(t<0||t>1||u<0||u>1)continue;let preso=false;for(let k=i;k<=j;k++)if(L[k].fixo>0)preso=true;if(preso)continue;i=j;break;}}return O;}
/** passo regular (~12 m) e quinas arredondadas; os pontos fixos ficam onde estão */
function regulariza(L,U,passo=12,voltas=6){const O=[L[0]];let r=0;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i];if(a.fixo>=1||b.fixo>=1){if(O.at(-1)!==a)O.push(a);O.push(b);r=0;continue;}const l=Math.hypot(b.x-a.x,b.z-a.z)/U;let d=passo-r;while(d<=l){const t=d/l,q={...(t<.5?a:b)};for(const k in q)if(typeof q[k]==='number'&&typeof a[k]==='number'&&typeof b[k]==='number')q[k]=mix(a[k],b[k],t);O.push(q);d+=passo;}r=l-(d-passo);}if(O.at(-1)!==L.at(-1))O.push(L.at(-1));
 for(let v=0;v<voltas;v++){const X=O.map(p=>p.x),Z=O.map(p=>p.z);for(let i=1;i<O.length-1;i++){const k=1-(O[i].fixo||0);if(k<=0)continue;O[i].x=mix(X[i],(X[i-1]+2*X[i]+X[i+1])/4,k);O[i].z=mix(Z[i],(Z[i-1]+2*Z[i]+Z[i+1])/4,k);}}return semLacos(O);}
/** faixa íngreme em volta de `d0`: { ang, dT, dB, topo, pe } a partir do perfil H(d) em metros */
export function faixaEscarpa(H,d0=0,volta=60,op=ESCARPA){
 let m=-9,c=d0;for(let d=d0-volta;d<=d0+volta;d+=op.passoM){const v=(H(d-30)-H(d+30))/60;if(v>m){m=v;c=d;}}
 const inc=d=>(H(d-op.passoM)-H(d+op.passoM))/(2*op.passoM);let dT=c,dB=c;
 while(dT>c-50&&(inc(dT-5)>op.faixaTan||inc(dT-20)>op.faixaTan))dT-=op.passoM;while(dB<c+260&&(inc(dB+5)>op.faixaTan||inc(dB+20)>op.faixaTan))dB+=op.passoM;
 return{ang:Math.atan(m)*180/Math.PI,c,dT,dB,topo:H(dT),pe:H(dB)};}
/** L: pontos {x,z,nx,nz,fixo?}; alt(x,z) em metros. Devolve a linha nova com par, topoR, baseR, peR, larg (altitudes em metros). */
export function ajustaBorda(L,alt,U,op=ESCARPA){
 const n=L.length;if(n<8)return L.map(p=>({...p,par:0,topoR:alt(p.x,p.z),baseR:alt(p.x,p.z),peR:alt(p.x,p.z),larg:60}));
 const sinal=(()=>{const k=n>>1,a=L[k-1],b=L[k+1];return-(b.z-a.z)*L[k].nx+(b.x-a.x)*L[k].nz>=0?1:-1;})();
 /* 1. quebra do DEM: melhor caminho contínuo de deslocamentos, em nós de ~35 m */
 let s=arco(L,U);const N0=normais(L,sinal,4),nos=[];for(let i=0,u=-1e9;i<n;i++)if(s[i]-u>=35||i===n-1){nos.push(i);u=s[i];}
 const D=[];for(let d=-op.alcanceM;d<=op.alcanceM;d+=op.passoM)D.push(d);const nd=D.length;let ant=null;const volta=[];
 for(let k=0;k<nos.length;k++){const i=nos[k],p=L[i],[nx,nz]=N0[i],H=[];for(let q=-3;q<nd+3;q++){const d=(q*op.passoM-op.alcanceM)*U;H.push(alt(p.x+nx*d,p.z+nz*d));}
  const nota=D.map((d,q)=>{if(p.fixo>=1)return d===0?0:-1e6;const inc=(H[q]-H[q+6])/60;return Math.min(1.6,Math.max(0,inc))-.12*Math.abs(d)/op.alcanceM-(p.fixo?p.fixo*Math.abs(d)/30:0);});
  if(!ant){ant=nota;volta.push(null);continue;}const passo=Math.max(1,Math.round((s[i]-s[nos[k-1]])*.9/op.passoM)),at=[],vt=[];
  for(let q=0;q<nd;q++){let m=-1e18,b=q;for(let r=Math.max(0,q-passo);r<=Math.min(nd-1,q+passo);r++){const v=ant[r]-.02*Math.abs(r-q);if(v>m){m=v;b=r;}}at.push(m+nota[q]);vt.push(b);}ant=at;volta.push(vt);}
 let q=ant.indexOf(Math.max(...ant));const des=new Array(n).fill(0);const off=[];for(let k=nos.length-1;k>=0;k--){off[k]=D[q];if(volta[k])q=volta[k][q];}
 for(let k=0;k<nos.length-1;k++)for(let i=nos[k];i<=nos[k+1];i++)des[i]=mix(off[k],off[k+1],(s[i]-s[nos[k]])/(s[nos[k+1]]-s[nos[k]]||1));
 let R=L.map((p,i)=>({...p})),d1=media(des,s,60);const anda=(V)=>{const N=normais(R,sinal,4);R=regulariza(semLacos(R.map((p,i)=>{const v=V[i]*(1-(p.fixo||0))*U;return{...p,x:p.x+N[i][0]*v,z:p.z+N[i][1]*v};})),U);};anda(d1);
 /* 2. a parede fica na parte de cima da faixa íngreme (o DEM de 30 m deita a rocha: o que sobra embaixo é o tálus) */
 const perfil=(p,[nx,nz])=>{const V=new Map();return d=>{let h=V.get(d);if(h===undefined)V.set(d,h=alt(p.x+nx*d*U,p.z+nz*d*U));return h;};},posicao=f=>f.dT+Math.min(op.atrasM,(f.dB-f.dT)*.3);
 for(let v=0;v<2;v++){s=arco(R,U);const N=normais(R,sinal,4),F=R.map((p,i)=>i%3&&!p.fixo&&i<R.length-1?null:faixaEscarpa(perfil(p,N[i]),0,v?40:60,op));for(let i=0;i<F.length;i++)F[i]??=F[i-1];anda(media(F.map(f=>prende(posicao(f),-90,90)),s,45,F.map(f=>f.ang>=op.anguloMin?1:.05)));}
 /* 3. medidas finais, no lugar definitivo */
 s=arco(R,U);const N=normais(R,sinal,3),PF=R.map((p,i)=>perfil(p,N[i])),usa=PF.map((_,i)=>i-i%3),F=PF.map((H,i)=>usa[i]===i?faixaEscarpa(H,0,45,op):null);F.forEach((f,i)=>{F[i]=f||F[usa[i]];});const ok=F.map((f,i)=>{if(usa[i]!==i)return null;const H=PF[i];let atras=-1e9;for(let d=150;d<=300;d+=30)atras=Math.max(atras,H(-d));const invertido=(H(45)+H(90)+H(150)-H(-45)-H(-90)-H(-150))/3>10;return R[i].fixo>=1||f.ang>=op.anguloMin&&f.topo-f.pe>=op.quedaMinM&&!invertido&&f.topo-atras<=60&&f.dT>-75&&f.dB>10?1:0;});
 ok.forEach((v,i)=>{if(v===null)ok[i]=R[i].fixo>=1?1:ok[usa[i]];});
 /* trechos curtos demais não viram parede (nem buraco) */
 const limpa=(v,min)=>{for(let i=0;i<ok.length;){let j=i;while(j<ok.length&&ok[j]===ok[i])j++;if(ok[i]===v&&s[j-1]-s[i]<min&&(v===1||i>0&&j<ok.length))for(let k=i;k<j;k++)if(!(R[k].fixo>=1))ok[k]=1-v;i=j;}};limpa(0,45);limpa(1,op.comprimentoMinM);
 const par=ok.map((v,i)=>{if(!v)return 0;if(R[i].fixo>=1)return 1;let d=1e9;for(let j=i;j>=0&&s[i]-s[j]<60;j--)if(!ok[j]||j===0){d=s[i]-s[j];break;}for(let j=i;j<ok.length&&s[j]-s[i]<60;j++)if(!ok[j]||j===ok.length-1){d=Math.min(d,s[j]-s[i]);break;}return sst(0,55,d);});
 const m=(f,r=35)=>media(F.map(f),s,r,ok.map(v=>v||.001)),topo=m(f=>f.topo,28),pe=m(f=>f.pe),larg=m(f=>prende(f.dB,18,260));
 return R.map((p,i)=>{const H=PF[i],D0=H(0),D5=H(5),tan=mix(op.talusTan[0],op.talusTan[1],.5+.5*Math.sin((p.s??s[i])/173+Math.sin((p.s??s[i])/67)));
  const t=Math.max(topo[i],D0),b=Math.min(pe[i]+tan*(larg[i]-5),D5,t-(t-pe[i])*.55);return{...p,...normal(p,N[i]),par:par[i],topoR:t,baseR:Math.max(b,Math.min(pe[i],b)),peR:Math.min(pe[i],b),larg:larg[i],D0,D5};});
}
/** altura (u) do terreno em volta da borda; q.lado em u, dem em u */
export function perfilDem(q,dem,U=2.94){if(!(q.par>0))return dem;const d=q.lado/U;let h;
 if(d<0)h=mix(q.topoR,dem,sst(4,75,-d));else if(d<=5)h=mix(q.topoR,q.baseR,sst(0,5,d));
 else{const W=q.larg,t=Math.min(1,(d-5)/Math.max(1,W-5)),rav=Math.sin(t*Math.PI)*1.6*(Math.sin(q.sArc/11)+.6*Math.sin(q.sArc/4.3+1.7));h=mix(mix(q.baseR,q.peR,t)+rav*U*Math.min(1,W/90),dem,sst(.6*W,1.05*W+4,d));}
 return mix(dem,h,q.par);}

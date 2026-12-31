/* ==========================================================================================================
   LINHA DA PAREDE PELO DEM. O KML diz por onde a borda passa; o DEM diz onde a escarpa está. Em cada ponto da borda:
     1. procura no perfil do DEM, a até 270 m para cada lado, a quebra mais íngreme (contínua ao longo da borda);
     2. dali sobe até a QUEBRA SUPERIOR, onde o planalto começa a cair (o DEM de 30 m deita a rocha, e a parte mais íngreme
        fica no meio da escarpa): é lá que passa o topo da parede;
     3. a rocha desce na vertical e o resto, até o pé da escarpa no DEM, é tálus de 30 a 45°. A divisão (cerca de 2/3 e 1/3)
        muda com a inclinação que o DEM tem ali. O tálus nunca passa por cima do DEM;
     4. onde o DEM não tem escarpa funda, `par` vai a 0: não há parede e o chão é a encosta do DEM.
   Trabalha em unidades do mundo (u); distâncias e altitudes das opções em metros. Quem tem `fixo` = 1 não sai do lugar.
   ========================================================================================================== */
export const ESCARPA={alcanceM:270,passoM:10,anguloMin:35,quedaMinM:60,peM:450,peTan:.5,atrasM:150,sobeM:110,comprimentoMinM:150,pontaM:110,rochaMin:.45,rochaMax:.72,talusTan:[.6,.86]};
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
/** melhor caminho contínuo: notas[k][q] do nó k no deslocamento q; no máximo `passo(k)` casas de um nó ao seguinte */
function caminho(notas,passo,custo){let ant=notas[0];const volta=[null],nd=ant.length;for(let k=1;k<notas.length;k++){const P=passo(k),at=[],vt=[];
  for(let q=0;q<nd;q++){let m=-1e18,b=q;for(let r=Math.max(0,q-P);r<=Math.min(nd-1,q+P);r++){const v=ant[r]-custo*Math.abs(r-q);if(v>m){m=v;b=r;}}at.push(m+notas[k][q]);vt.push(b);}ant=at;volta.push(vt);}
 let q=ant.indexOf(Math.max(...ant));const R=[];for(let k=notas.length-1;k>=0;k--){R[k]=q;if(volta[k])q=volta[k][q];}return R;}
const nosDe=(s,m)=>{const R=[];let u=-1e9;s.forEach((v,i)=>{if(v-u>=m||i===s.length-1){R.push(i);u=v;}});return R;};
/** valores nos nós → um valor por ponto */
const espalha=(nos,V,s)=>{const R=new Array(s.length).fill(0);for(let k=0;k<nos.length-1;k++)for(let i=nos[k];i<=nos[k+1];i++)R[i]=mix(V[k],V[k+1],(s[i]-s[nos[k]])/(s[nos[k+1]]-s[nos[k]]||1));return R;};
/** a escarpa vista da linha, pelo perfil H(d) em metros: ângulo mais íngreme logo à frente, planalto atrás, topo e pé */
export function escarpaEm(H,op=ESCARPA){let m=-9;for(let d=-20;d<=60;d+=op.passoM)m=Math.max(m,(H(d)-H(d+60))/60);let alto=-1e9;for(let d=0;d<=op.atrasM;d+=op.passoM)alto=Math.max(alto,H(-d));
 const topo=Math.max(H(0),H(-10),H(-20),H(-30));let v=-1e9,dB=60;for(let d=60;d<=op.peM;d+=15){const k=topo-H(d)-op.peTan*d;if(k>v){v=k;dB=d;}}   // pé: até onde a encosta cai mais que peTan
 return{ang:Math.atan(m)*180/Math.PI,alto,topo,dB,pe:H(dB),chao:Math.min(H(60),H(120),H(190))};}
/** L: pontos {x,z,nx,nz,fixo?}; alt(x,z) em metros. Devolve a linha nova com par, topoR, baseR, peR, larg, tan (altitudes em metros). */
export function ajustaBorda(L,alt,U,op=ESCARPA){
 const n=L.length;if(n<8)return L.map(p=>({...p,par:0,topoR:alt(p.x,p.z),baseR:alt(p.x,p.z),peR:alt(p.x,p.z),larg:60,tan:.7}));
 const sinal=(()=>{const k=n>>1,a=L[k-1],b=L[k+1];return-(b.z-a.z)*L[k].nx+(b.x-a.x)*L[k].nz>=0?1:-1;})();
 const perfil=(p,[nx,nz])=>{const V=new Map();return d=>{let h=V.get(d);if(h===undefined)V.set(d,h=alt(p.x+nx*d*U,p.z+nz*d*U));return h;};};
 let R=L.map(p=>({...p})),s=arco(R,U);
 const anda=(V)=>{const N=normais(R,sinal,4);R=regulariza(semLacos(R.map((p,i)=>{const v=V[i]*(1-(p.fixo||0))*U;return{...p,x:p.x+N[i][0]*v,z:p.z+N[i][1]*v};})),U);s=arco(R,U);};
 /* 1. quebra mais íngreme do DEM, em nós de ~35 m; 2. dela para a quebra superior, em nós de ~24 m */
 const etapa=(de,ate,espaco,custo,nota,alisa)=>{const N=normais(R,sinal,4),nos=nosDe(s,espaco),D=[];for(let d=de;d<=ate;d+=op.passoM)D.push(d);
  const notas=nos.map(i=>{const H=perfil(R[i],N[i]);return D.map(d=>R[i].fixo>=1?(d===0?0:-1e6):nota(H,d)-(R[i].fixo?R[i].fixo*Math.abs(d)/30:0));});
  const Q=caminho(notas,k=>Math.max(1,Math.round((s[nos[k]]-s[nos[k-1]])*.9/op.passoM)),custo);anda(media(espalha(nos,Q.map(q=>D[q]),s),s,alisa));};
 etapa(-op.alcanceM,op.alcanceM,35,.02,(H,d)=>Math.min(1.6,Math.max(0,(H(d-30)-H(d+30))/60))-.12*Math.abs(d)/op.alcanceM,60);
 const superior=(H,d)=>{let m=-9,alto=-1e9;for(let e=0;e<=60;e+=op.passoM)m=Math.max(m,(H(d+e)-H(d+e+60))/60);for(let k=0;k<=op.atrasM;k+=op.passoM)alto=Math.max(alto,H(d-k));return 1.3*Math.min(1,m)-3.5*Math.max(0,.76-m)-Math.min(80,alto-H(d))/22-.03*Math.abs(d)/100;};
 etapa(-op.sobeM,40,24,.05,superior,50);etapa(-40,30,24,.05,superior,40);
 /* 3. medidas finais, no lugar definitivo */
 const N=normais(R,sinal,4),PF=R.map((p,i)=>perfil(p,N[i])),usa=PF.map((_,i)=>i-i%3),F=[];PF.forEach((H,i)=>{F[i]=usa[i]===i?escarpaEm(H,op):F[usa[i]];});
 const ok=F.map((f,i)=>{if(R[i].fixo>=1)return 1;const H=PF[usa[i]],invertido=(H(45)+H(90)+H(150)-H(-45)-H(-90)-H(-150))/3>10;return f.ang>=op.anguloMin&&f.topo-f.pe>=op.quedaMinM&&!invertido&&f.alto-f.topo<=80?1:0;});
 /* trechos curtos demais não viram parede (nem buraco) */
 const limpa=(v,min)=>{for(let i=0;i<ok.length;){let j=i;while(j<ok.length&&ok[j]===ok[i])j++;if(ok[i]===v&&s[j-1]-s[i]<min&&(v===1||i>0&&j<ok.length))for(let k=i;k<j;k++)if(!(R[k].fixo>=1))ok[k]=1-v;i=j;}};limpa(0,45);limpa(1,op.comprimentoMinM);
 const par=ok.map((v,i)=>{if(!v)return 0;if(R[i].fixo>=1)return 1;const P=op.pontaM;let d=1e9;for(let j=i;j>=0&&s[i]-s[j]<P;j--)if(!ok[j]||j===0){d=s[i]-s[j];break;}for(let j=i;j<ok.length&&s[j]-s[i]<P;j++)if(!ok[j]||j===ok.length-1){d=Math.min(d,s[j]-s[i]);break;}return sst(0,P,d);});
 const peso=ok.map(v=>v||.001),m=(f,r)=>media(F.map(f),s,r,peso),topo=media(m(f=>f.topo,110),s,60,peso),baixo=F.map((_,i)=>{let v=1e9;for(let j=Math.max(0,i-4);j<=Math.min(F.length-1,i+4);j++)v=Math.min(v,F[j].alto);return v;}),alto=media(baixo,s,40,peso),pe=m(f=>f.pe,70),larg=m(f=>f.dB,70),chao=m(f=>f.chao,40);
 return R.map((p,i)=>{const H=PF[i],D0=H(0),D5=H(5.5),on=p.s??s[i],t=Math.max(Math.min(topo[i],alto[i]),D0-12),q=Math.max(1,t-pe[i]),W=larg[i];
  /* fração de rocha: a que o DEM pede com tálus de 32°, puxada para 2/3 (o DEM deita a escarpa) e variando ao longo da borda */
  /* a rocha não desce mais de 15 m abaixo do DEM dos 190 m à frente: numa encosta longa o corte ia a 128 m */
  const f=prende(mix(1-.625*W/q,.68,.7)+.05*Math.sin(on/211+Math.sin(on/83)),op.rochaMin,op.rochaMax),b=Math.min(Math.max(t-f*q,chao[i]-15),D5,H(12)),pr=Math.min(pe[i],b),tan=prende((b-pr)/Math.max(20,W-5),...op.talusTan);
  return{...p,...normal(p,N[i]),par:par[i],topoR:t,baseR:b,peR:pr,larg:W,tan,D0,D5};});
}
/** altura (u) do terreno em volta da borda; q.lado em u, dem em u */
export function perfilDem(q,dem,U=2.94){if(!(q.par>0))return dem;const d=q.lado/U;let h;
 if(d<0)h=mix(q.topoR,dem,sst(3,110,-d));else if(d<=5)h=mix(q.topoR,q.baseR,sst(0,5,d));
 else{const W=Math.max(q.larg,30),T=(q.baseR-q.peR)/U,k=(d-5)*(q.tan||.7),r=T*.3,c=k<T-r?T-k:r*Math.exp(-(k-T+r)/r),rav=Math.sin(Math.min(1,k/(T+1))*Math.PI)*Math.min(3,T*.05)*(Math.sin(q.sArc/11)+.6*Math.sin(q.sArc/4.3+1.7));   // reto e, no fim, encosta no vale em curva
  h=mix(Math.min(q.peR+(c+rav)*U,dem+U),dem,sst(.75*W,1.15*W+10,d));}
 return mix(dem,h,q.par);}

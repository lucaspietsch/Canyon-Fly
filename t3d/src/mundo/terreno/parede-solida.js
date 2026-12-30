import {U} from '../config.js';
/* ==========================================================================================================
   PAREDE SÓLIDA PARA QUEM ANDA: o chão termina a 5 m da borda, mas a rocha desenhada avança mais (contrafortes, derrames e
   pé da parede), e quem andava contra o paredão entrava nela. Aqui o corpo é comparado com as MESMAS colunas da malha,
   na altura em que ele está: no fundo ele para antes da rocha; caindo do lábio, desce por fora dela.
   ========================================================================================================== */
export const FOLGA_M=1.8,CORPO_M=[.25,1.9];                                      // do centro do corpo à rocha; faixa de altura conferida
const ALCANCE=34*U,CEL=60*U;
/** W = criarParedoesBasalto(M); linhas = as devolvidas por adicionaLinha */
export function criarParedeSolida(W,linhas){
 const grade=new Map(),segs=[];
 for(const L of linhas){let s=0;for(let i=1;i<L.pts.length;i++){const a=L.pts[i-1],b=L.pts[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1e-6)continue;const g={L,a,b,s0:s/U,l:l/U,id:segs.length};segs.push(g);s+=l;
  for(let x=Math.floor((Math.min(a.x,b.x)-ALCANCE)/CEL);x<=Math.floor((Math.max(a.x,b.x)+ALCANCE)/CEL);x++)for(let z=Math.floor((Math.min(a.z,b.z)-ALCANCE)/CEL);z<=Math.floor((Math.max(a.z,b.z)+ALCANCE)/CEL);z++){const k=x+','+z;if(!grade.has(k))grade.set(k,[]);grade.get(k).push(g);}}}
 /** avanço da rocha (m a partir da borda, na normal) no metro s da linha, entre as alturas y0 e y1 (u) */
 function avanco(L,s,y0,y1){const no=W.noEm(L,s),m=no&&W.malhaDe(no);if(!m)return null;const C=m.s,nr=m.nr;let lo=0,hi=C.length-1;while(hi-lo>1){const k=(lo+hi)>>1;if(C[k]<=s)lo=k;else hi=k;}
  const t=Math.max(0,Math.min(1,(s-C[lo])/(C[hi]-C[lo]||1))),em=(i,y)=>{let a=0,b=nr-1;const o=i*nr;while(b-a>1){const k=(a+b)>>1;if(m.pos[(o+k)*3+1]>=y)a=k;else b=k;}const ya=m.pos[(o+a)*3+1],yb=m.pos[(o+b)*3+1],f=ya-yb>1e-6?Math.max(0,Math.min(1,(ya-y)/(ya-yb))):0;return m.lados[o+a]+(m.lados[o+b]-m.lados[o+a])*f;};
  let v=-1e9;for(let k=0;k<=4;k++){const y=y0+(y1-y0)*k/4;v=Math.max(v,em(lo,y)*(1-t)+em(hi,y)*t);}return v;}
 /** trechos de borda perto do ponto: um por mínimo local da distância (cantos e fendas estreitas têm mais de um) */
 function perto(x,z){const V=(grade.get(Math.floor(x/CEL)+','+Math.floor(z/CEL))||[]).map(g=>{const dx=g.b.x-g.a.x,dz=g.b.z-g.a.z,t=Math.max(0,Math.min(1,((x-g.a.x)*dx+(z-g.a.z)*dz)/(dx*dx+dz*dz)));return{g,t,d:Math.hypot(x-g.a.x-dx*t,z-g.a.z-dz*t)};});
  const viz=(a,b)=>b&&Math.abs(a.g.id-b.g.id)===1&&a.g.L===b.g.L?b.d:Infinity;return V.filter((c,i)=>c.d<ALCANCE&&viz(c,V[i-1])>=c.d&&viz(c,V[i+1])>c.d);}
 const relativo=(L,s,x,z)=>{const a=L.amostra(s),dx=(x-a.x)/U,dz=(z-a.z)/U,lado=dx*a.nx+dz*a.nz;return{a,lado,tang:(dx-a.nx*lado)*a.tx+(dz-a.nz*lado)*a.tz};};
 /** colunas da parede cuja normal passa pelo ponto (num canto fechado há mais de uma): quanto falta (m) para o corpo sair da rocha em cada uma */
 function faltas(c,x,z,y){const L=c.g.L,s0=c.g.s0+c.g.l*c.t,R=[],lim=v=>Math.max(0,Math.min(L.comp,v));let sa=lim(s0-30),A=relativo(L,sa,x,z);
  for(let k=1;k<=20;k++){const sb=lim(s0-30+3*k);if(sb<=sa)continue;const B=relativo(L,sb,x,z);if(A.tang>=0&&B.tang<0||A.tang<0&&B.tang>=0){let l=sa,h=sb,T=A.tang,r=A;for(let i=0;i<8;i++){const m=(l+h)/2;r=relativo(L,m,x,z);if(r.tang>=0===T>=0)l=m;else h=m;}
    if(r.lado>=0&&y<=r.a.topo-3*U){let v=-1e9;for(const e of[-.6,0,.6]){const w=avanco(L,lim(l+e),y+CORPO_M[0]*U,y+CORPO_M.at(-1)*U);if(w!==null)v=Math.max(v,w);}R.push({m:v+FOLGA_M-r.lado,nx:r.a.nx,nz:r.a.nz,rocha:v,lado:r.lado});}}
   sa=sb;A=B;}return R;}
 /** leva o ponto (pés em y) para fora da rocha; `passoM` limita o empurrão (queda livre). null = não há saída por aqui */
 function afasta(x,z,y,passoM=Infinity){for(let k=0;k<8;k++){let p=null;for(const c of perto(x,z))for(const f of faltas(c,x,z,y))if(f.m>.01&&(!p||f.m>p.m))p=f;if(!p)return[x,z];const m=Math.min(p.m,passoM);x+=p.nx*m*U;z+=p.nz*m*U;passoM-=m;if(passoM<.01)return[x,z];}return null;}
 return{linhas,segs,avanco,perto,faltas,afasta};
}

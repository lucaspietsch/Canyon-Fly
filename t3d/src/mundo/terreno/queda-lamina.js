import {U} from '../config.js';
/* LÂMINA DAS QUEDAS: a água passa por fora da rocha DESENHADA. O avanço da parede é lido das malhas de perto e de meia
   distância, ponto a ponto na largura da lâmina; onde a rocha recua, a água continua solta no ar (não volta para dentro). */
const DX=.5,DY=.5,FOLGA=.45,LARG=1.3;                                            // m: grade de leitura e folga até a rocha; LARG = sobra lateral, onde a borda se desfaz
/** q = queda {x,z,nx,nz,topo,largM}; H = altura (m). Devolve a grade de avanço máximo (m) por [descida][lado] */
function leRocha(W,linhas,q,H,meiaMax){
 const nu=Math.ceil(2*meiaMax/DX)+3,ny=Math.ceil(H/DY)+3,V=new Float32Array(nu*ny).fill(-1e9),yT=q.topo/U,feitos=new Set();
 const poe=(u,v,d)=>{const i=Math.round((u+meiaMax)/DX)+1,j=Math.round(d/DY);if(i>=0&&i<nu&&j>=0&&j<ny&&v>V[j*nu+i])V[j*nu+i]=v;};
 for(const L of linhas){let s=0,m=(60*U)**2,sm=-1;L.pts.forEach((p,i)=>{if(i)s+=Math.hypot(p.x-L.pts[i-1].x,p.z-L.pts[i-1].z)/U;const d=(p.x-q.x)**2+(p.z-q.z)**2;if(d<m){m=d;sm=s;}});if(sm<0)continue;
  for(const nivel of[0,1])for(let e=-45;e<=45;e+=15){const no=W.noEm(L,Math.max(0,Math.min(L.comp,sm+e)),nivel);if(!no||feitos.has(no))continue;feitos.add(no);const a=W.malhaDe(no);if(!a)continue;const nc=a.s.length,nr=a.nr,P=a.pos,X=[];
   for(let k=0;k<nc*nr;k++){const dx=(P[k*3]-q.x)/U,dz=(P[k*3+2]-q.z)/U;X.push([dz*q.nx-dx*q.nz,dx*q.nx+dz*q.nz,yT-P[k*3+1]/U]);}
   const tri=(A,B,C)=>{if(Math.min(A[0],B[0],C[0])>meiaMax+1||Math.max(A[0],B[0],C[0])<-meiaMax-1||Math.min(A[2],B[2],C[2])>H+1||Math.max(A[1],B[1],C[1])<-4)return;const n=Math.max(1,Math.ceil(Math.max(Math.abs(A[0]-B[0]),Math.abs(A[0]-C[0]),Math.abs(B[0]-C[0]),Math.abs(A[2]-B[2]),Math.abs(A[2]-C[2]),Math.abs(B[2]-C[2]))/(DX*.9)));
    for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const b=i/n,c=j/n,o=1-b-c;poe(A[0]*o+B[0]*b+C[0]*c,A[1]*o+B[1]*b+C[1]*c,A[2]*o+B[2]*b+C[2]*c);}};
   for(let i=0;i<nc-1;i++)for(let j=0;j<nr-1;j++){const A=X[i*nr+j],B=X[(i+1)*nr+j],C=X[i*nr+j+1],D=X[(i+1)*nr+j+1];tri(A,C,B);tri(B,C,D);}}}
 return{max(u0,u1,d0,d1){let m=-1e9;const a=Math.max(0,Math.floor((u0+meiaMax)/DX)+1),b=Math.min(nu-1,Math.ceil((u1+meiaMax)/DX)+1),c=Math.max(0,Math.floor(d0/DY)),e=Math.min(ny-1,Math.ceil(d1/DY));for(let j=c;j<=e;j++)for(let i=a;i<=b;i++)m=Math.max(m,V[j*nu+i]);return m;}};}
/** pontos, atributo cfQueda (lado, metros caídos, 0..1) e índices da lâmina */
export function geraLamina(W,linhas,q,H){
 const NL=10,D=[0,.6,1.6];while(D.at(-1)<H-4.6)D.push(D.at(-1)+3.4);D.push(H);const meia=d=>q.largM*(.42+.75*d/H)*LARG,G=leRocha(W,linhas,q,H,meia(H)+1),pos=[],at=[],idx=[];let ant=null;
 D.forEach((d,j)=>{const m=meia(d),passo=2*m/NL,v=[];for(let k=0;k<=NL;k++){const u=-m+passo*k,lim=j?G.max(u-passo,u+passo,D[j-1]-.5,Math.min(H,(D[j+1]??H)+.5)):G.max(u-passo,u+passo,0,.5);v.push(Math.max(lim>-1e8?lim+FOLGA:0,ant?ant[k]:.3));}
  for(let r=0;r<2;r++)for(let k=1;k<NL;k++)v[k]=Math.max(v[k],(v[k-1]+v[k+1])/2);                                                           // sem dobra para dentro entre dois ressaltos
  v.forEach((e,k)=>{const u=-m+passo*k;pos.push(q.x+(q.nx*e-q.nz*u)*U,j?q.topo-d*U:q.topo+.12*U,q.z+(q.nz*e+q.nx*u)*U);at.push((k/NL*2-1)*LARG,d,d/H);});
  if(j)for(let k=0;k<NL;k++){const a=(j-1)*(NL+1)+k,b=j*(NL+1)+k;idx.push(a,b,a+1,a+1,b,b+1);}ant=v;});
 return{pos,at,idx,avancoPe:Math.max(...ant)};}

import {Group,Mesh,BufferGeometry,Float32BufferAttribute,InstancedMesh,IcosahedronGeometry,Object3D} from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {U} from '../config.js';
import {indicePiso} from '../superficie.js';
import {suave} from './bordas-perfil.js';
/* POÇO DAS ANDORINHAS: a queda cai num poço entre matacões molhados; dele sai o Rio do Boi, em três degraus. */
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
const mix=(a,b,t)=>a+(b-a)*t;
const V0=15,RAIO=10.5,FUNDO=2.3,MEIA=2.4,BICA=24.5;                              // m: centro do poço até a parede, raio, profundidade, meia largura e início da saída
const raioEm=a=>RAIO*(1+.12*Math.sin(2*a+1)+.08*Math.sin(3*a+2));
const geoMat={};
/* faces gastas do matacão: normal e distância ao centro */
const CORTES=[[.8,.35,.48,.8],[-.62,.5,.6,.84],[-.3,-.2,-.93,.78],[.45,.2,-.87,.86],[.1,.96,-.25,.8],[-.94,.05,-.33,.82],[.55,.75,.36,.85]];
/** matacão molhado: arredondado pela água, com faces gastas; o uv recebe o mapa de normais do basalto (sem ele ficava liso como argila) */
export function geoMatacao(det=2){if(geoMat[det])return geoMat[det];const b=new IcosahedronGeometry(1,det);b.deleteAttribute('uv');b.deleteAttribute('normal');const g=mergeVertices(b),p=g.attributes.position,n=p.count;
 for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.1*Math.sin(x*2.3+1)+.09*Math.sin(y*2.9+z*1.7)+.05*Math.sin(z*5.1+x*3.7);let a=x*k,b=y*k,c=z*k;for(const[u,v,w,h]of CORTES){const e=a*u+b*v+c*w-h;if(e>0){a-=u*e*.85;b-=v*e*.85;c-=w*e*.85;}}p.setXYZ(i,a*1.2,b*.82,c);}g.computeVertexNormals();
 const r=new Float32Array(n*4),v=new Float32Array(n);for(let i=0;i<n;i++){r[i*4]=.7+.25*Math.sin(p.getX(i)*3+p.getZ(i)*2);v[i]=.16*suave(.75,1,g.attributes.normal.getY(i));}const uv=new Float32Array(n*2);for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv[i*2]=(x*.8+z*.55)*.42;uv[i*2+1]=(y*1.1+z*.5-x*.3)*.42;}g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('color',new Float32BufferAttribute(new Float32Array(n*3).fill(.62),3));g.setAttribute('cfRocha',new Float32BufferAttribute(r,4));g.setAttribute('cfVeg',new Float32BufferAttribute(v,1));return geoMat[det]=g;}
/** q = queda (x, z, nx, nz), nivel = altura da água (u), saida = primeiro ponto do rio {x,z,y} */
export function criarPoco(q,nivel,saida){
 const local=(x,z)=>{const dx=(x-q.x)/U,dz=(z-q.z)/U;return[dz*q.nx-dx*q.nz,dx*q.nx+dz*q.nz];},mundo=(u,v)=>[q.x+(q.nx*v-q.nz*u)*U,q.z+(q.nz*v+q.nx*u)*U];
 const[su,sv]=local(saida.x,saida.z),lx=su,lv=sv-BICA,comp=Math.hypot(lx,lv),rio=t=>{const s=Math.min(2.999,t*3),k=Math.floor(s);return nivel+(saida.y-nivel)*Math.min(1,(k+suave(.3,.85,s-k))/3);};
 const eixo=(u,v)=>{const t=Math.max(0,Math.min(1,(u*lx+(v-BICA)*lv)/(comp*comp)));return{t,d:Math.hypot(u-lx*t,v-BICA-lv*t)};};
 /** metros para fora da margem do poço (negativo = dentro d'água) */
 const fora=(u,v)=>Math.hypot(u/1.12,v-V0)-raioEm(Math.atan2(u,v-V0));
 function cava(x,z,h,ladoM){const[u,v]=local(x,z);if(ladoM<5||Math.abs(u)>48||v>sv+12)return h;const e=fora(u,v);let y=h;
  if(e<0){const k=1+e/RAIO;y=nivel-(.12+FUNDO*Math.pow(Math.max(0,1-k*k),.7))*U;}
  else y=Math.max(h,nivel+.5*Math.min(1,e/1.5)*U)*(1-suave(3,26,e))+h*suave(3,26,e);
  if(e>-1.5){const s=eixo(u,v),b=s.d-MEIA;if(b<9&&s.t<1||b<0){const a=rio(s.t);if(b<0)y=Math.min(e<0?y:1e9,a-(.1+.3*(1-(s.d/MEIA)**2))*U);else if(e>0){const k=suave(1.5,9,b);y=(a+.4*Math.min(1,b/1.2)*U)*(1-k)+y*k;}}}
  return y;}
 const ancoras=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2,R=raioEm(a);for(const e of[-R*.65,-R*.3,-.6,.6,2.5,6,12,19,27])ancoras.push(mundo(Math.sin(a)*(R+e)*1.12,V0+Math.cos(a)*(R+e)));}ancoras.push(mundo(0,V0));
 for(let i=0;i<=15;i++)for(const o of[-9,-5,-MEIA-1.2,-MEIA,-MEIA*.5,0,MEIA*.5,MEIA,MEIA+1.2,5,9]){const t=i/15;ancoras.push(mundo(lx*t+lv/comp*o,BICA+lv*t-lx/comp*o));}
 /** 1 na rocha molhada em volta do poço e da saída, 0 no chão comum */
 const molhado=(x,z)=>{const[u,v]=local(x,z);if(Math.abs(u)>48||v>sv+20||v<0)return 0;return Math.max(1-suave(7,24,fora(u,v)),1-suave(3,11,eixo(u,v).d));};
 const livre=(x,z,m=0)=>{const[u,v]=local(x,z);return Math.abs(u)>60||v>sv+20||fora(u,v)>m&&eixo(u,v).d>MEIA+m;};
 function constroi(altura,matAgua,matRocha,leve){const G=new Group();G.name='poco-andorinhas';const pos=[],flu=[],lei=[],idx=[],NA=32,NR=5;
  const ponto=(u,v,y,s,t,rap)=>{const[x,z]=mundo(u,v);pos.push(x,y,z);flu.push(s,t);lei.push(Math.max(0,(y-altura(x,z))/U)/1.5,rap);};
  for(let r=0;r<=NR;r++)for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2,R=raioEm(a)*1.05*r/NR,u=Math.sin(a)*R*1.12,v=V0+Math.cos(a)*R;ponto(u,v,nivel,v*.35,.5+u/30,1-suave(2,9,Math.hypot(u,v-7)));}
  for(let r=0;r<NR;r++)for(let i=0;i<NA;i++){const a=r*(NA+1)+i,b=a+NA+1;idx.push(a,b,a+1,a+1,b,b+1);}
  const[pu,pv]=local(saida.x+(saida.rx||0)*U,saida.z+(saida.rz||0)*U),sg=((pu-su)*lv-(pv-sv)*lx)<0?-1:1,ru=(pu-su)*sg,rv=(pv-sv)*sg,larg=(saida.largura||2*MEIA)/2+1.2;
  const n0=pos.length/3,NS=24;for(let i=0;i<=NS;i++)for(let k=0;k<=4;k++){const t=i/NS,o=(k/2-1)*(MEIA+1);const f=suave(.72,1,t),l=(k/2-1)*larg;ponto(lx*t+mix(lv/comp*o,ru*l,f),BICA+lv*t+mix(-lx/comp*o,rv*l,f),rio(t)+.025*U,t*comp,k/4,.85);}   // no fim, a mesma seção do rio: sem corte reto
  for(let i=0;i<NS;i++)for(let k=0;k<4;k++){const a=n0+i*5+k,b=a+5;idx.push(a,a+1,b,a+1,b+1,b);}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('cfFluxo',new Float32BufferAttribute(flu,2));g.setAttribute('cfLeito',new Float32BufferAttribute(lei,2));g.setIndex(idx);g.computeVertexNormals();if(g.attributes.normal.getY(NA+2)<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals();}
  const agua=new Mesh(g,matAgua);agua.name='agua-poco';agua.userData.vazao={base:Float32Array.from(pos),leito:Float32Array.from(lei),peso:i=>i<n0?0:Math.min(1,(i-n0)/15),fecho:i=>i<n0?1:suave(1,.75,Math.floor((i-n0)/5)/NS),alem:()=>1};G.add(agua);
  const B=[];for(let i=0;i<46;i++){const h=hash(i,3),a=.42+(i+.7*hash(i,1))/46*(Math.PI*2-.84),r=.7+2.9*h*h+(i%9===4?1:0),e=(i%4===3?5+6*hash(i,5):-.2+r*.55),R=raioEm(a)+e;B.push([Math.sin(a)*R*1.12,V0+Math.cos(a)*R,r,i]);}
  /* saída: grupos soltos de matacões, de seixo grande a bloco de 3 m, uns na água e outros longe dela; nada em fila */
  for(let i=0,t=.02;i<34&&t<1;i++){const h=hash(i,71),grupo=1+Math.floor(3.4*hash(i,72)**2),lado=hash(i,73)>.52?1:-1;for(let m=0;m<grupo;m++){const k=i*7+m,g=hash(k,74),r=m?.28+.75*g:.4+2.5*g**3,o=lado*(MEIA*(.35+.75*hash(k,75))+r*.55+6.5*hash(k,76)**2.2),tt=Math.min(.99,t+(hash(k,77)-.5)*.07);if(Math.abs(o)<1.1&&r>.7)continue;B.push([lx*tt+lv/comp*o,BICA+lv*tt-lx/comp*o,r,k+200]);}t+=.015+.085*h*h;}
  for(const[u,v,r]of[[-6,19,1.5],[5,21,1.1],[7.5,12,1.8]])B.push([u,v,r,90+B.length]);
  const P=B.filter(b=>b[1]>4.5&&altura(...mundo(b[0],b[1]))<nivel+1.2*U),I=new InstancedMesh(geoMatacao(),matRocha,P.length),o=new Object3D();G.userData.rochas=[];
  P.forEach(([u,v,r,s],i)=>{const[x,z]=mundo(u,v),y=altura(x,z)+r*.22*U;o.position.set(x,y,z);o.rotation.set((hash(s,11)-.5)*.5,hash(s,12)*6.28,(hash(s,13)-.5)*.5);o.scale.set(r*U,r*U*(.85+.3*hash(s,14)),r*U);o.updateMatrix();I.setMatrixAt(i,o.matrix);
   const c=new Mesh(geoMatacao(),matRocha);c.position.copy(o.position);c.rotation.copy(o.rotation);c.scale.copy(o.scale);G.userData.rochas.push({x,z,y,r:r*U,piso:indicePiso(c,10*U)});});
  I.name='matacoes-poco';I.castShadow=!leve;I.receiveShadow=true;I.computeBoundingSphere();G.add(I);return G;}
 const centro=mundo(0,V0);return{cava,ancoras,molhado,livre,constroi,nivel,centro,impacto:mundo(0,8),rio,local};
}

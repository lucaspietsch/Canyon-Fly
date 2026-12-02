import {Group,Mesh,InstancedMesh,BoxGeometry,CylinderGeometry,ConeGeometry,IcosahedronGeometry,SphereGeometry,TubeGeometry,CatmullRomCurve3,MeshStandardMaterial,Vector3,BufferGeometry,Float32BufferAttribute} from 'three';
import {compactaGrupo} from '../compactacao.js';
import {U} from '../config.js';
import {ruaMaisProxima} from './ruas.js';
import {mundoParaLatLon} from '../resgate/kml.js';
import {ORIGEM_CENTRO as O} from '../dados/cidade-centro.js';

// Trechos interrompidos nos cruzamentos. A faixa de 1,4 m deixa duas pistas de 5,3 m.
export function planejaCanteiros(avenida,outras,{passo=2*U,afastamento=10*U,permitido=()=>true}={}){
 const runs=[];let run=[];const fecha=()=>{if(run.length>=3)runs.push(run);run=[];};
 for(let i=1;i<avenida.length;i++){const a=avenida[i-1],b=avenida[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/passo));for(let k=i===1?0:1;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,p=ruaMaisProxima(outras,x,z);if(permitido(x,z)&&(!p||p.d>afastamento))run.push([x,z]);else fecha();}}fecha();return runs;
}
export function criarCanteiroAvenida(M,u,avenida,outras){
 const G=new Group();G.name='canteiro-getulio-vargas';const T=u.T||[0,0];
 const trechos=planejaCanteiros(avenida,outras,{permitido:(x,z)=>{const [lat,lon]=mundoParaLatLon(x-T[0],z-T[1]);const leste=(lon-O.lon)*O.mLon;return leste>=20&&leste<=650&&x>=u.bb[0]&&x<=u.bb[1]&&z>=u.bb[2]&&z<=u.bb[3];}});
 const mats=new Map(),m=c=>{if(!mats.has(c))mats.set(c,new MeshStandardMaterial({color:c,roughness:.9}));return mats.get(c);},lampadas=new Group();G.add(lampadas);
 const luz=new MeshStandardMaterial({color:0xece2be,emissive:0xffd391,emissiveIntensity:.08,roughness:.35});
 const metal=0x515954,pedra=0x85867d,terra=0x556832,guia=0xd5cbb9;
 const box=(x,y,z,w,h,d,cor,p=G)=>{const o=new Mesh(new BoxGeometry(w,h,d),m(cor));o.position.set(x,y,z);p.add(o);return o;};
 const cyl=(x,y,z,rt,rb,h,cor,p=G)=>{const o=new Mesh(new CylinderGeometry(rt,rb,h,8),m(cor));o.position.set(x,y,z);p.add(o);return o;};
 const geoQuad=(A,B,largura,altura,cor)=>{const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),nx=-dz/L*largura/2,nz=dx/L*largura/2,pts=[];for(const [x,z]of [[A[0]+nx,A[1]+nz],[A[0]-nx,A[1]-nz],[B[0]+nx,B[1]+nz],[B[0]-nx,B[1]-nz]])pts.push(x,M.cen.relevo(x,z)+altura,z);const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pts,3));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();G.add(new Mesh(g,m(cor)));};
 const bases=[],postes=[],superficie=[];let plantas=0;
 function poste(x,z,yaw){const p=new Group();p.position.set(x,M.cen.relevo(x,z)+.17*U,z);p.rotation.y=yaw;G.add(p);postes.push({x,z});
  box(0,.18*U,0,.48*U,.36*U,.48*U,pedra,p);cyl(0,.48*U,0,.15*U,.23*U,.25*U,metal,p);cyl(0,2.28*U,0,.075*U,.105*U,3.5*U,metal,p);cyl(0,4.03*U,0,.11*U,.13*U,.12*U,metal,p);
  for(const s of [-1,1]){const pts=[[0,3.9,0],[s*.22,4.24,0],[s*.65,4.15,0],[s*.85,3.82,0]].map(q=>new Vector3(...q).multiplyScalar(U)),curva=new Mesh(new TubeGeometry(new CatmullRomCurve3(pts),8,.035*U,5,false),m(metal));p.add(curva);const enfeite=new Mesh(new TubeGeometry(new CatmullRomCurve3([[s*.10,3.55,0],[s*.28,3.60,0],[s*.18,3.77,0],[s*.09,3.68,0]].map(q=>new Vector3(...q).multiplyScalar(U))),7,.021*U,4,false),m(metal));p.add(enfeite);}
  for(const [x,h]of [[0,4.4],[-.85,3.58],[.85,3.58]]){cyl(x*U,(h-.15)*U,0,.15*U,.09*U,.13*U,metal,p);const corpo=new Mesh(new CylinderGeometry(.17*U,.11*U,.38*U,4),luz);corpo.rotation.y=Math.PI/4;corpo.position.set(x*U,h*U,0);p.updateMatrixWorld(true);corpo.applyMatrix4(p.matrixWorld);lampadas.add(corpo);
   for(const s of [-1,1])for(const f of [-1,1]){cyl((x+s*.095)*U,h*U,f*.095*U,.012*U,.012*U,.4*U,metal,p);}
   const teto=new Mesh(new ConeGeometry(.25*U,.20*U,4),m(metal));teto.rotation.y=Math.PI/4;teto.position.set(x*U,(h+.27)*U,0);p.add(teto);cyl(x*U,(h+.40)*U,0,.02*U,.04*U,.12*U,metal,p);}
 }
 for(const L of trechos){let acum=0,ultPoste=-99,ultPlanta=-99;const total=L.reduce((s,p,i)=>s+(i?Math.hypot(p[0]-L[i-1][0],p[1]-L[i-1][1]):0),0);for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),nx=dz/len,nz=-dx/len,x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;geoQuad(a,b,1.4*U,.17*U,terra);superficie.push([a,b]);
   for(const lado of [-1,1]){const ax=a[0]+nx*.7*U*lado,az=a[1]+nz*.7*U*lado,bx=b[0]+nx*.7*U*lado,bz=b[1]+nz*.7*U*lado,ya=M.cen.relevo(ax,az),yb=M.cen.relevo(bx,bz),o=box((ax+bx)/2,(ya+yb)/2+.1*U,(az+bz)/2,.11*U,.21*U,len+.02*U,guia);o.rotation.order='YXZ';o.rotation.y=yaw;o.rotation.x=-Math.atan2(yb-ya,len);}
   if(acum>4*U&&acum<total-4*U&&acum-ultPoste>30*U){poste(x,z,yaw+Math.PI/2);ultPoste=acum;}
   if(acum-ultPlanta>5*U&&postes.every(p=>Math.hypot(p.x-x,p.z-z)>2*U)){const y=M.cen.relevo(x,z)+.17*U;for(const [j,s]of [[0,-1],[1,1]]){const arb=new Mesh(new IcosahedronGeometry(.30*U,1),m(j?0x617239:0x3e5838));arb.scale.set(1,.75,1.15);arb.position.set(x+nx*s*.22*U,y+.22*U,z+nz*s*.22*U);G.add(arb);}for(let k=0;k<5;k++){const f=new Mesh(new SphereGeometry(.075*U,5,3),m([0xe8d695,0xbe697d,0xe6ddd2][k%3]));f.position.set(x+nx*(k-2)*.19*U,y+.50*U,z+nz*(k-2)*.19*U);G.add(f);}plantas++;ultPlanta=acum;}
   acum+=len;
  }}
 for(const p of postes){const k={x0:p.x-.25*U,x1:p.x+.25*U,z0:p.z-.25*U,z1:p.z+.25*U,peca:'poste-getulio-vargas'};M.cen.colisores.push(k);bases.push(k);}
 const piso=(x,z)=>{for(const [a,b]of superficie){if(x<Math.min(a[0],b[0])-U||x>Math.max(a[0],b[0])+U||z<Math.min(a[1],b[1])-U||z>Math.max(a[1],b[1])+U)continue;const p=ruaMaisProxima([[a,b]],x,z);if(p.d<.73*U)return M.cen.relevo(x,z)+.21*U;}return null;};piso.pisoFixo=true;
 M.cen.extraChao?.superficies?.push(piso);
 if(lampadas.children.length){const itens=[...lampadas.children],geo=itens[0].geometry,im=new InstancedMesh(geo,luz,itens.length);im.userData.eletronico={nome:'Lanterna da avenida',tipo:'iluminacao',instancias:true};itens.forEach((o,i)=>{o.updateMatrix();im.setMatrixAt(i,o.matrix);if(i)o.geometry.dispose();});lampadas.clear();lampadas.add(im);im.onBeforeRender=()=>{const h=M.ciclo?.hora?.()??12;luz.emissiveIntensity=h<6||h>=18?.85:.06;};}
 const compacto=compactaGrupo(G,[lampadas]);mats.forEach(m=>m.dispose());G.userData.postes=postes;G.userData.trechos=trechos;G.userData.plantas=plantas;G.userData.larguraM=1.4;
 G.userData.descartar=()=>{for(const k of bases){const i=M.cen.colisores.indexOf(k);if(i>=0)M.cen.colisores.splice(i,1);}const L=M.cen.extraChao?.superficies,i=L?.indexOf(piso);if(i>=0)L.splice(i,1);luz.dispose();compacto?.dispose();};return G;
}

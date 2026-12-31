import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,InstancedMesh,BoxGeometry,Object3D,Points,PointsMaterial,DataTexture,RGBAFormat,LinearFilter,Color} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {TRILHA_VERTICE} from '../dados/bordas-itaimbezinho.js';
import {latLonParaMundo} from '../resgate/kml.js';
import {U} from '../config.js';
import {geoBloco} from './paredao-basalto.js';
import {reamostra} from './itaim-tracado.js';
import {ARROIO,LABIO} from './itaim-piloto.js';
/* Trilha do Vértice (KML do dono, 1:1), mirantes do Vértice e das Andorinhas, lajes do arroio e névoa no pé da queda. */
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
const PONTOS=[{id:'vertice',nome:'Mirante do Vértice',lat:-29.159891,lon:-50.078408},{id:'andorinhas',nome:'Mirante das Andorinhas',lat:-29.159622,lon:-50.079108,desloca:8.6,recuo:.6,folga:15}];
const RECUO=1.9,MX=3.4,MZ=2.4,ALT=.22;                                        // m: centro do deque até a borda, meia largura, meia profundidade, altura
const distSeg=(x,z,P)=>{let m=1e18;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,(x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2);}return Math.sqrt(m);};
export function criarTrilhaVertice(M,indice,chao){
 const kml=TRILHA_VERTICE.map(([lo,la])=>latLonParaMundo(la,lo)),mirantes=[];
 for(const m of PONTOS){const q=indice.proximo(...latLonParaMundo(m.lat,m.lon));if(!q)continue;const a=q.s.a,b=q.s.b;let nx=a.nx+(b.nx-a.nx)*q.t,nz=a.nz+(b.nz-a.nz)*q.t;const l=Math.hypot(nx,nz);nx/=l;nz/=l;
  let x=q.x-nx*RECUO*U,z=q.z-nz*RECUO*U;
  /* Andorinhas: na borda a queda ficava 72° para o lado; o deque anda alguns metros e gira para ela (fica 15° do eixo, com mais da metade do piso no campo) */
  if(m.desloca){const s=q.sArc+m.desloca;let e=null;for(const g of indice.segmentos)if(g.a.s<=s&&g.b.s>s&&Math.hypot(g.a.x-q.x,g.a.z-q.z)<40*U){e=g;break;}
   if(e){const t=(s-e.a.s)/(e.b.s-e.a.s);x=e.a.x+e.dx*t-e.a.nx*m.recuo*U;z=e.a.z+e.dz*t-e.a.nz*m.recuo*U;const ang=Math.atan2(LABIO[0]-x,LABIO[1]-z)+m.folga*Math.PI/180;nx=Math.sin(ang);nz=Math.cos(ang);}}
  mirantes.push({...m,x,z,nx,nz,yaw:Math.atan2(LABIO[0]-x,LABIO[1]-z)});}
 const linhas=[kml];for(const m of mirantes){const p=kml.reduce((a,b)=>Math.hypot(b[0]-m.x,b[1]-m.z)<Math.hypot(a[0]-m.x,a[1]-m.z)?b:a);linhas.push([p,[m.x-m.nx*MZ*U,m.z-m.nz*MZ*U]]);}
 const L=linhas.map(P=>reamostra(P,2.5*U)),ancoras=[];
 for(const P of L)P.forEach((p,i)=>{if(i%3)return;const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,rx=-(b[1]-a[1])/l,rz=(b[0]-a[0])/l;for(const o of [-2,2])ancoras.push([p[0]+rx*o*U,p[1]+rz*o*U]);});
 const local=(m,x,z)=>{const dx=(x-m.x)/U,dz=(z-m.z)/U;return[dx*-m.nz+dz*m.nx,dx*m.nx+dz*m.nz];};                       // [ao longo da borda, para o vão]
 for(const m of mirantes){for(const[u,v]of[[-1,-1],[1,-1],[0,-1]])ancoras.push([m.x+(-m.nz*u*MX+m.nx*v*MZ)*U,m.z+(m.nx*u*MX+m.nz*v*MZ)*U]);}
 function prontos(){for(const m of mirantes){let y=-1e9;for(const u of[-1,0,1])for(const v of[-1,0,1])y=Math.max(y,chao(m.x+(-m.nz*u*MX+m.nx*v*MZ)*U,m.z+(m.nx*u*MX+m.nz*v*MZ)*U));m.y=y+ALT*U;}}
 /** piso do deque (null fora dele) */
 const piso=(x,z)=>{for(const m of mirantes){if(m.y===undefined||Math.abs(x-m.x)>6*U||Math.abs(z-m.z)>6*U)continue;const[u,v]=local(m,x,z);if(Math.abs(u)<=MX&&Math.abs(v)<=MZ)return m.y;}return null;};
 const caixa=kml.concat(mirantes.map(m=>[m.x,m.z]),ARROIO).reduce((c,p)=>[Math.min(c[0],p[0]),Math.max(c[1],p[0]),Math.min(c[2],p[1]),Math.max(c[3],p[1])],[1e9,-1e9,1e9,-1e9]),B=45*U;
 /** falso onde uma árvore taparia a trilha, a vista dos mirantes ou o arroio */
 const livreArvore=(x,z)=>{if(x<caixa[0]-B||x>caixa[1]+B||z<caixa[2]-B||z>caixa[3]+B)return true;if(mirantes.some(m=>Math.hypot(x-m.x,z-m.z)<26*U)||Math.hypot(x-LABIO[0],z-LABIO[1])<34*U||distSeg(x,z,ARROIO)<13*U)return false;return linhas.every(P=>distSeg(x,z,P)>3.2*U);};
 const mt=new MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function monta(c,tam,altura){const x0=c.ix*tam,z0=c.iz*tam,pos=[],cor=[],idx=[],dentro=(x,z)=>x>=x0&&x<x0+tam&&z>=z0&&z<z0+tam;
  for(const P of L){let ant=-1;for(let i=0;i<P.length;i++){const p=P[i],viz=P[i-1]&&dentro(...P[i-1]);if(!dentro(...p)&&!viz){ant=-1;continue;}
    const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,rx=-(b[1]-a[1])/l,rz=(b[0]-a[0])/l,w=(.75+.25*hash(i,5))*U,n=pos.length/3;
    for(const o of[-1,-.4,.4,1]){const x=p[0]+rx*o*w,z=p[1]+rz*o*w,k=.8+.35*hash(i,o*10+20),g=Math.abs(o)===1?.55:0;pos.push(x,altura(x,z)+.07*U,z);cor.push((.27*(1-g)+.17*g)*k,(.19*(1-g)+.2*g)*k,(.115*(1-g)+.09*g)*k);}
    if(ant>=0)for(let k=0;k<3;k++)idx.push(ant+k,ant+k+1,n+k,ant+k+1,n+k+1,n+k);ant=n;}}
  if(!idx.length)return null;const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('color',new Float32BufferAttribute(cor,3));g.setIndex(idx);g.computeVertexNormals();
  if(g.attributes.normal.getY(0)<0){const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t;}g.computeVertexNormals();}
  const m=new Mesh(g,mt);m.name='trilha-vertice';m.receiveShadow=true;return m;}
 /** madeira dos mirantes numa malha só, com colisão no guarda-corpo */
 function constroi(){const madeira=new MeshStandardMaterial({vertexColors:true,roughness:.9}),pecas=[],o=new Object3D();
  for(const m of mirantes){const r=Math.atan2(-m.nx,-m.nz)+Math.PI,add=(u,v,y,sx,sy,sz,tom)=>{const g=new BoxGeometry(sx*U,sy*U,sz*U);o.position.set(m.x+(-m.nz*u+m.nx*v)*U,m.y+y*U,m.z+(m.nx*u+m.nz*v)*U);o.rotation.set(0,r,0);o.updateMatrix();g.applyMatrix4(o.matrix);g.deleteAttribute('uv');const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=.27*tom;c[i*3+1]=.185*tom;c[i*3+2]=.115*tom;}g.setAttribute('color',new Float32BufferAttribute(c,3));pecas.push(g);};
   for(let k=0;k<17;k++)add(-MX+.2+k*.4,0,-.04,.37,.08,MZ*2,.8+.4*hash(k,3));for(const u of[-MX+.3,0,MX-.3])for(const v of[-MZ+.4,-.2,MZ-.5]){const px=m.x+(-m.nz*u+m.nx*v)*U,pz=m.z+(m.nx*u+m.nz*v)*U,e=indice.proximo(px,pz);if(e&&e.lado<-.4*U)add(u,v,-.6,.18,1.1,.18,.6);}for(const u of[-MX+.5,0,MX-.5])add(u,0,-.17,.16,.2,MZ*2,.55);for(const v of[-MZ+.4,MZ-.4])add(0,v,-.2,MX*2,.2,.16,.55);
   for(let k=0;k<=4;k++)add(-MX+k*MX/2,MZ,.55,.1,1.15,.1,.75);for(const s of[-1,1]){add(s*MX,0,.55,.1,1.15,.1,.75);add(s*MX,-MZ,.55,.1,1.15,.1,.75);for(const y of[.35,.7,1.1])add(s*MX,0,y,.07,.08,MZ*2,.9);}
   for(const y of[.35,.7,1.1])add(0,MZ,y,MX*2,.08,.07,.9);
   const col=(u,v)=>{const x=m.x+(-m.nz*u+m.nx*v)*U,z=m.z+(m.nx*u+m.nz*v)*U,e=.2*U;M.cen.colisores?.push({x0:x-e,x1:x+e,z0:z-e,z1:z+e,y1:m.y+1.2*U,peca:'mirante'});};
   for(let u=-MX;u<=MX+.01;u+=.4)col(u,MZ);for(let v=-MZ;v<MZ;v+=.4){col(-MX,v);col(MX,v);}}
  const g=mergeGeometries(pecas);pecas.forEach(p=>p.dispose());const mesh=new Mesh(g,madeira);mesh.name='mirantes-itaim';mesh.castShadow=mesh.receiveShadow=true;return mesh;}
 /** lajes e degraus de rocha no leito e nas margens do arroio */
 function lajes(rio,altura){const Q=[];rio.L.forEach((p,i)=>{for(let k=0;k<5;k++){const h=hash(i,k+40),lado=(hash(i,k+60)-.5)*2,o=lado*(2.2+6*hash(i,k+80)),x=p.x+p.rx*o*U,z=p.z+p.rz*o*U;Q.push({x,z,y:altura(x,z),r:(.6+1.9*h*h)*(Math.abs(o)<2.5?.7:1),h});}});
  const I=new InstancedMesh(geoBloco(),M.paredoesBasalto.material,Q.length),o=new Object3D();Q.forEach((b,i)=>{o.position.set(b.x,b.y-b.r*.12*U,b.z);o.rotation.set((b.h-.5)*.25,b.h*50,(hash(i,9)-.5)*.25);o.scale.set(b.r*1.5*U,b.r*.42*U,b.r*U);o.updateMatrix();I.setMatrixAt(i,o.matrix);});I.name='lajes-perdizes';I.receiveShadow=true;I.computeBoundingSphere();return I;}
 /** névoa e respingo da queda (uma chamada de desenho): vapor macio que cresce, sobe e deriva com o vento, e gotas que saltam do poço; a vazão regula os dois */
 function nevoa(q,nivel,vazao){const NV=42,N=NV+48,pos=new Float32Array(N*3),n=new Float32Array(N*2),d=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const r=Math.hypot(x-31.5,y-31.5)/31.5,k=(y*64+x)*4;d[k]=d[k+1]=d[k+2]=255;d[k+3]=255*Math.pow(Math.max(0,1-r),1.8);}
  const t=new DataTexture(d,64,64,RGBAFormat);t.magFilter=t.minFilter=LinearFilter;t.needsUpdate=true;const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('cfNevoa',new Float32BufferAttribute(n,2));
  const mat=new PointsMaterial({map:t,color:0xe3ecee,size:U,transparent:true,depthWrite:false,sizeAttenuation:true});mat.onBeforeCompile=s=>{s.vertexShader='attribute vec2 cfNevoa;varying float vNv;\n'+s.vertexShader.replace('gl_PointSize = size;',`gl_PointSize = size*cfNevoa.x;
  { float dm=-mvPosition.z/${U.toFixed(2)}; vNv=cfNevoa.y*(cfNevoa.x<4.0?1.0:smoothstep(3.0,40.0,dm)); if(vNv<.006)gl_PointSize=0.0; }   // de dentro da nuvem ela se abre: nunca vira mancha branca`);s.fragmentShader='varying float vNv;\n'+s.fragmentShader.replace('#include <map_particle_fragment>','#include <map_particle_fragment>\n diffuseColor.a*=vNv;if(diffuseColor.a<.004)discard;');};mat.customProgramCacheKey=()=>'nevoa-andorinhas-4';
  mat.userData.semCiclo=true;const m=new Points(g,mat);m.name='nevoa-andorinhas';m.renderOrder=3;m.frustumCulled=false;let T=0;
  const atual=dt=>{T+=dt;const P=g.attributes.position,A=g.attributes.cfNevoa,v=vazao?vazao.v:1,forca=v<1?.3+.7*v:1+.45*(v-1),w=M.vento?.vec?.(.5)||[0,0],luz=M.ciclo?.estado?.lum??1;mat.color.setRGB(.77*luz+.03,.84*luz+.035,.855*luz+.05);
   for(let i=0;i<N;i++){const vapor=i<NV,dur=vapor?9+8*hash(i,1):1.1+1.3*hash(i,1),f=(T/dur+hash(i,2))%1;
    if(vapor){const u=(hash(i,3)-.5)*(12+44*f)+Math.sin(T*.13+i)*4*f,z=6+hash(i,4)*(10+40*f),h=1.5+Math.pow(f,1.3)*62*(.25+.75*hash(i,5))*(.7+.3*forca);
     P.setXYZ(i,q.x+(q.nx*z-q.nz*u)*U+Math.max(-20,Math.min(20,w[0]*f*2))*U,nivel+h*U,q.z+(q.nz*z+q.nx*u)*U+Math.max(-20,Math.min(20,w[1]*f*2))*U);A.setXY(i,17+27*f,.22*forca*Math.pow(Math.sin(Math.PI*Math.min(1,f*1.02)),1.2)*(1-.4*f));}
    else{const s=f*dur,a=hash(i,3)*6.283,r=1.5+(1.2+4.2*hash(i,4))*s,sobe=4+7*hash(i,5),h=.3+sobe*s-4.9*s*s,z=8+Math.cos(a)*r;P.setXYZ(i,q.x+(q.nx*z-q.nz*Math.sin(a)*r)*U,nivel+Math.max(.1,h)*U,q.z+(q.nz*z+q.nx*Math.sin(a)*r)*U);A.setXY(i,(.5+1.6*hash(i,6))*(1+f),h>0?.5*Math.min(1,forca)*(1-f*.7):0);}}
   P.needsUpdate=A.needsUpdate=true;};atual(0);
  return{m,tick(dt,J){m.visible=!!J&&Math.hypot(J.x-q.x,J.z-q.z)<1500*U;if(m.visible)atual(dt);}};}
 return{linhas,mirantes,ancoras,prontos,piso,livreArvore,monta,constroi,lajes,nevoa};}

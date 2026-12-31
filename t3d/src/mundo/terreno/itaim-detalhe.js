import {InstancedMesh,Sphere,Vector3} from 'three';
import {U} from '../config.js';
/* ==========================================================================================================
   DETALHE POR DISTÂNCIA DAS PEÇAS PEQUENAS DO ITAIMBEZINHO (blocos, matacões, seixos, samambaias e xaxins).
   Cada célula entrega aqui as suas instâncias. O que está perto da câmera vai para UMA malha por tipo, com a geometria
   completa e sombra; o que está longe fica na malha da célula em geometria simples (blocos) ou não é desenhado (menos de
   ~3 pixels). O limite cresce com o tamanho da peça: a troca nunca é visível de perto.
   ========================================================================================================== */
const TIPOS={
 'blocos-talus-itaim':{raio:r=>Math.min(240,28+36*r),max:240,longe:true},
 'lajes-perdizes':{tipo:'blocos-talus-itaim'},
 'rocha-itaim-rio':{raio:r=>Math.min(200,28+36*r),max:200,longe:true},
 'matacoes-poco':{raio:r=>Math.min(170,25+40*r),max:170,longe:true},
 'seixos-rio':{raio:r=>30+260*r,max:120},
 'vegetacao-rasteira-itaim-samambaia':{raio:()=>150,max:150},
 'vegetacao-rasteira-itaim-xaxim':{raio:()=>240,max:240}
};
export function criarDetalhe(M,g,geoLonge){
 const T=new Map(),ant=new Vector3(1e12,0,0),p=new Vector3();let sujo=false;
 function captura(k,raiz){const L=[];raiz.traverse(o=>{if(o.isInstancedMesh&&TIPOS[o.name])L.push(o);});
  for(const I of L){const nome=TIPOS[I.name].tipo||I.name,cfg=TIPOS[nome];let t=T.get(nome);if(!t)T.set(nome,t={cfg,geo:I.geometry,mat:I.material,sombra:false,cels:new Map(),malha:null});t.sombra||=I.castShadow;
   I.computeBoundingSphere();const c={A:I.instanceMatrix.array.slice(),C:I.instanceColor?.array.slice()||null,n:I.count,centro:I.boundingSphere.center.clone(),raio:I.boundingSphere.radius,malha:null,em:null};
   if(cfg.longe){I.geometry=geoLonge[nome];I.castShadow=false;I.boundingSphere.radius+=U;c.malha=I;}else{I.removeFromParent();I.dispose();}
   t.cels.set(k+'|'+I.name,c);sujo=true;}}
 function solta(k){for(const t of T.values())for(const c of t.cels.keys())if(c.startsWith(k+'|')){t.cels.delete(c);sujo=true;}}
 const copia=(A,i,B,j,n)=>{for(let e=0;e<n;e++)B[j*n+e]=A[i*n+e];};
 function tick(J){if(M.cam){const e=M.cam.matrixWorld.elements;p.set(e[12],e[13],e[14]);}else p.set(J.x,J.y||0,J.z);const andou=p.distanceTo(ant);if(!sujo&&andou<10*U)return;sujo=false;ant.copy(p);
  for(const t of T.values()){const dentro=[];let total=0;
   for(const c of t.cels.values()){const d=Math.max(0,p.distanceTo(c.centro)-c.raio),perto=d<t.cfg.max*U;if(!perto&&(!c.malha||c.em&&p.distanceTo(c.em)<Math.max(10*U,d*.15)))continue;
    const F=c.malha?.instanceMatrix.array,Fc=c.malha?.instanceColor?.array;let nf=0;
    for(let i=0;i<c.n;i++){const o=i*16,A=c.A,r=Math.hypot(A[o],A[o+1],A[o+2])/U,di=Math.hypot(A[o+12]-p.x,A[o+13]-p.y,A[o+14]-p.z)/U;
     if(di<t.cfg.raio(r)){dentro.push(c,i);total++;}else if(F&&di<300*r){copia(A,i,F,nf,16);if(Fc)copia(c.C,i,Fc,nf,3);nf++;}}
    if(c.malha){c.malha.count=nf;c.malha.visible=nf>0;c.malha.instanceMatrix.needsUpdate=true;if(Fc)c.malha.instanceColor.needsUpdate=true;(c.em||=new Vector3()).copy(p);}}
   if(!t.malha||t.malha.instanceMatrix.count<total){if(!total)continue;const cor=[...t.cels.values()].some(c=>c.C);if(t.malha){g.remove(t.malha);t.malha.dispose();}
    const m=t.malha=new InstancedMesh(t.geo,t.mat,Math.ceil(total*1.4)+32);if(cor)m.setColorAt(0,{toArray(a,o){a[o]=a[o+1]=a[o+2]=1;}});m.name='perto-'+[...T].find(e=>e[1]===t)[0];m.castShadow=t.sombra;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.semCorte=true;m.boundingSphere=new Sphere();g.add(m);}
   const m=t.malha,B=m.instanceMatrix.array,Bc=m.instanceColor?.array;for(let j=0;j<total;j++){const c=dentro[j*2],i=dentro[j*2+1];copia(c.A,i,B,j,16);if(Bc){if(c.C)copia(c.C,i,Bc,j,3);else Bc[j*3]=Bc[j*3+1]=Bc[j*3+2]=1;}}
   m.count=total;m.visible=total>0;m.instanceMatrix.needsUpdate=true;if(Bc)m.instanceColor.needsUpdate=true;m.boundingSphere.center.copy(p);m.boundingSphere.radius=(t.cfg.max+12)*U;}}
 function desliga(){for(const t of T.values())if(t.malha){g.remove(t.malha);t.malha.dispose();}T.clear();sujo=true;}
 return{captura,solta,tick,desliga,tipos:T};
}

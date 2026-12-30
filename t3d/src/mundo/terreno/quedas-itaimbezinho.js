import {Mesh,Group,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,DoubleSide} from 'three';
import {U} from '../config.js';
import {RIO} from '../../visual-config.js';
import {texRuido} from '../ruido.js';
import {perfilColuna,perfilLinha,deslocamentoRapido,deslocamentoVertical,colunaVertical,empena,talusM} from './paredao-basalto.js';
/* ==========================================================================================================
   QUEDAS-D'ÁGUA (Etapa 2): só onde a drenagem do DEM cruza a borda. Cada fita acompanha a rocha deslocada, solta-se
   dela nos tetos (a água não volta para dentro) e se desfaz em névoa perto do pé. A rocha em volta fica molhada
   porque a posição entra na geologia do paredão (G.quedas).
   ========================================================================================================== */
export function criarQuedas(M,S,pontos){
 const W=M.paredoesBasalto,G=new Group(),lista=[],uni={qdT:{value:0},qdRuido:{value:texRuido()}};G.name='quedas-itaimbezinho';
 if(!RIO.quedas||!W)return{lista,tick(){}};
 for(const p of pontos){const q=S.indice.proximo(p.x,p.z);if(!q||!q.itaim||Math.abs(q.lado)>170*U||q.topo-q.base<100*U)continue;if(lista.some(l=>Math.abs(l.s-q.sArc)<140))continue;const a=q.s.a,b=q.s.b,nx=a.nx+(b.nx-a.nx)*q.t,nz=a.nz+(b.nz-a.nz)*q.t,l=Math.hypot(nx,nz)||1;lista.push({s:q.sArc,x:q.x,z:q.z,nx:nx/l,nz:nz/l,topo:q.topo,base:q.base,vert:q.vert||0,cone:q.cone||0,nome:p.nome,km2:p.km2,largM:p.largM||Math.min(9,3+3.4*Math.sqrt(p.km2))});}
 W.G.quedas=lista;
 const mat=new MeshStandardMaterial({color:0xe9f2f4,roughness:.55,transparent:true,depthWrite:false,side:DoubleSide});mat.userData.semDetalhe=true;
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uni);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 cfQueda;varying vec3 vQd;').replace('#include <begin_vertex>','#include <begin_vertex>\n vQd=cfQueda;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vQd;uniform float qdT;uniform sampler2D qdRuido;').replace('#include <color_fragment>',`#include <color_fragment>
  { // vQd: x = lado (-1..1), y = metros caídos, z = 0 no topo, 1 no pé
    float v=vQd.y*(1.0-0.35*vQd.z);
    float a=texture2D(qdRuido,vec2(vQd.x*0.16+0.3,v/46.0-qdT*0.34)).r,b=texture2D(qdRuido,vec2(vQd.x*0.45,v/17.0-qdT*0.62)).g;
    float borda=1.0-smoothstep(0.35,1.0,abs(vQd.x)+(a-0.5)*0.7),fios=smoothstep(0.34,0.72,a*0.55+b*0.5);
    diffuseColor.a*=borda*mix(0.35+0.6*fios,0.32*fios+0.12,smoothstep(0.45,1.0,vQd.z));
  }`);};
 for(const q of lista){const H=(q.topo-q.base)/U-talusM(q.s,(q.topo-q.base)/U,undefined,q).H*.8,n=Math.ceil(H/3.5),NL=4,pos=[],at=[],idx=[],PC=[-.5,0,.5].map(k=>perfilColuna(q.s+k*q.largM,undefined,lista)),PV=[-.5,0,.5].map(k=>colunaVertical(q.s+k*q.largM,lista)),e=empena(q.s);let sai=-1e9;
  for(let j=0;j<=n;j++){const d=H*j/n,yM=q.topo/U-d,LR=perfilLinha(yM);let o=-1e9;PC.forEach((C,i)=>{o=Math.max(o,(q.vert>0?deslocamentoVertical(W.G,C.s,lista,LR,yM,yM+e,d,(q.topo-q.base)/U,{talusH:0},q.vert,C,PV[i]):deslocamentoRapido(W.G,C,LR,yM,yM+e,d,(q.topo-q.base)/U,{talusH:0})).o);});
   sai=j?Math.max(o+.7,sai-.25):o+.4;const lado=sai+5*d/H,meia=q.largM*(.42+.75*d/H);
   for(let k=0;k<=NL;k++){const t=k/NL*2-1,x=q.x+q.nx*(lado-.5*t*t)*U+q.nz*t*meia*U,z=q.z+q.nz*(lado-.5*t*t)*U-q.nx*t*meia*U;pos.push(x,j?yM*U:q.topo+.12*U,z);at.push(t,d,d/H);}
   if(j)for(let k=0;k<NL;k++){const a=(j-1)*(NL+1)+k,b=j*(NL+1)+k;idx.push(a,b,a+1,a+1,b,b+1);}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('cfQueda',new Float32BufferAttribute(at,3));g.setIndex(idx);g.computeVertexNormals();const m=new Mesh(g,mat);m.name='queda-dagua';m.renderOrder=2;m.matrixAutoUpdate=false;m.updateMatrix();G.add(m);q.mesh=m;}
 M.cen.grupo.add(G);
 return{lista,grupo:G,tick(dt,J){uni.qdT.value=(uni.qdT.value+dt)%1000;if(J)for(const q of lista)q.mesh.visible=Math.hypot(q.x-J.x,q.z-J.z)<3600*U;}};}

import {Mesh,Group,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,DoubleSide} from 'three';
import {U} from '../config.js';
import {ITAIM,RIO} from '../../visual-config.js';
import {texRuido} from '../ruido.js';
import {perfilColuna,perfilLinha,deslocamentoRapido,deslocamentoVertical,colunaVertical,empena,talusM} from './paredao-basalto.js';
/* ==========================================================================================================
   QUEDAS-D'ÁGUA (Etapa 2): só onde a drenagem do DEM cruza a borda. Cada fita acompanha a rocha deslocada, solta-se
   dela nos tetos (a água não volta para dentro) e se desfaz em névoa perto do pé. A rocha em volta fica molhada
   porque a posição entra na geologia do paredão (G.quedas).
   ========================================================================================================== */
export const VAZAO={seca:0,normal:1,cheia:2};
export const nivelVazao=h=>h<ITAIM.vazao.cheiaH?'cheia':h<ITAIM.vazao.secaH?'normal':'seca';
/** 0..1 pela distância (m) e pela vazão; silêncio além de 900 m */
export const volumeQueda=(d,v)=>Math.pow(Math.max(0,1-d/900),2.2)*(.35+.65*Math.min(1,v)+.35*Math.max(0,v-1))/1.35;
export function criarQuedas(M,S,pontos){
 const W=M.paredoesBasalto,G=new Group(),lista=[],uni={qdT:{value:0},qdRuido:{value:texRuido()},qdVaz:{value:1}},vz={horas:ITAIM.vazao.inicioH,nivel:'normal',v:1,forcada:null};G.name='quedas-itaimbezinho';
 if(!RIO.quedas||!W)return{lista,tick(){}};
 for(const p of pontos){const q=S.indice.proximo(p.x,p.z);if(!q||!q.itaim||Math.abs(q.lado)>170*U||q.topo-q.base<100*U)continue;if(lista.some(l=>Math.abs(l.s-q.sArc)<140))continue;const a=q.s.a,b=q.s.b,nx=a.nx+(b.nx-a.nx)*q.t,nz=a.nz+(b.nz-a.nz)*q.t,l=Math.hypot(nx,nz)||1;lista.push({s:q.sArc,x:q.x,z:q.z,nx:nx/l,nz:nz/l,topo:q.topo,base:q.base,vert:q.vert||0,cone:q.cone||0,nome:p.nome,peM:p.peM,km2:p.km2,largM:p.largM||Math.min(9,3+3.4*Math.sqrt(p.km2))});}
 W.G.quedas=lista;
 const mat=new MeshStandardMaterial({color:0xe9f2f4,roughness:.55,transparent:true,depthWrite:false,side:DoubleSide});mat.userData.semDetalhe=true;
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uni);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 cfQueda;varying vec3 vQd;').replace('#include <begin_vertex>','#include <begin_vertex>\n vQd=cfQueda;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vQd;uniform float qdT,qdVaz;uniform sampler2D qdRuido;').replace('#include <color_fragment>',`#include <color_fragment>
  { // vQd: x = lado (-1..1), y = metros caídos, z = 0 no topo, 1 no pé
    float v=vQd.y*(1.0-0.35*vQd.z);
    float a=texture2D(qdRuido,vec2(vQd.x*0.16+0.3,v/46.0-qdT*0.34)).r,b=texture2D(qdRuido,vec2(vQd.x*0.45,v/17.0-qdT*0.62)).g;
    float seca=1.0-min(qdVaz,1.0),cheia=max(qdVaz-1.0,0.0);
    float borda=1.0-smoothstep(0.35,1.0,abs(vQd.x)*(1.0+1.1*seca-0.22*cheia)+(a-0.5)*0.7),fios=smoothstep(0.34+0.1*seca-0.1*cheia,0.72,a*0.55+b*0.5);
    diffuseColor.a*=borda*mix(0.35+0.6*fios,0.32*fios+0.12,smoothstep(0.45+0.3*cheia,1.0+0.6*cheia,vQd.z))*(1.0-0.45*seca+0.3*cheia);
  }`);};
 for(const q of lista){const H=(q.topo-q.base)/U-(q.peM??talusM(q.s,(q.topo-q.base)/U,undefined,q).H*.8),n=Math.ceil(H/3.5),NL=4,pos=[],at=[],idx=[],PC=[-.5,0,.5].map(k=>perfilColuna(q.s+k*q.largM,undefined,lista)),PV=[-.5,0,.5].map(k=>colunaVertical(q.s+k*q.largM,lista)),e=empena(q.s);let sai=-1e9;
  for(let j=0;j<=n;j++){const d=H*j/n,yM=q.topo/U-d,LR=perfilLinha(yM);let o=-1e9;PC.forEach((C,i)=>{o=Math.max(o,(q.vert>0?deslocamentoVertical(W.G,C.s,lista,LR,yM,yM+e,d,(q.topo-q.base)/U,{talusH:0},q.vert,C,PV[i]):deslocamentoRapido(W.G,C,LR,yM,yM+e,d,(q.topo-q.base)/U,{talusH:0})).o);});
   sai=j?Math.max(o+.7,sai-.25):o+.4;const lado=sai+5*d/H,meia=q.largM*(.42+.75*d/H);
   for(let k=0;k<=NL;k++){const t=k/NL*2-1,x=q.x+q.nx*(lado-.5*t*t)*U+q.nz*t*meia*U,z=q.z+q.nz*(lado-.5*t*t)*U-q.nx*t*meia*U;pos.push(x,j?yM*U:q.topo+.12*U,z);at.push(t,d,d/H);}
   if(j)for(let k=0;k<NL;k++){const a=(j-1)*(NL+1)+k,b=j*(NL+1)+k;idx.push(a,b,a+1,a+1,b,b+1);}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('cfQueda',new Float32BufferAttribute(at,3));g.setIndex(idx);g.computeVertexNormals();const m=new Mesh(g,mat);m.name='queda-dagua';m.renderOrder=2;m.matrixAutoUpdate=false;m.updateMatrix();G.add(m);q.mesh=m;}
 M.cen.grupo.add(G);
  /* vazão em 3 níveis, pela chuva do jogo (tempestade das lendas): durante a chuva e por algumas horas, cheia; muito tempo sem chuva, seca */
 let som=null,tSom=0;
 function vazao(dt){if(M.lendas?.tempestade>0)vz.horas=0;else vz.horas+=dt*(M.ciclo?.segJogoPorSeg?.()??0)/3600;vz.nivel=vz.forcada||nivelVazao(vz.horas);vz.v+=(VAZAO[vz.nivel]-vz.v)*Math.min(1,dt*.25);uni.qdVaz.value=vz.v;}
 /* som: voz própria no motor da cascata do Gravatá (mesmo contexto: dorme na pausa com ele), pela distância 3D ao pé e à lâmina */
 function soa(dt,J){const q=lista.find(l=>l.nome);if(!q||(tSom-=dt)>0)return;tSom=.12;const y=Math.max(q.topo-H0(q)*U,Math.min(q.topo,J.y??q.topo)),d=Math.hypot(q.x-J.x,q.z-J.z,((J.y??y)-y))/U;vz.som=volumeQueda(d,vz.v);if(vz.som>0||som)(som||=M.cascata?.voz?.())?.ajusta(vz.som,Math.max(0,1-d/900));}
 const H0=q=>(q.topo-q.base)/U-(q.peM||0);
 return{lista,grupo:G,vazao:vz,tick(dt,J){uni.qdT.value=(uni.qdT.value+dt)%1000;vazao(dt);if(J)soa(dt,J);if(J)for(const q of lista)q.mesh.visible=Math.hypot(q.x-J.x,q.z-J.z)<3600*U;}};}

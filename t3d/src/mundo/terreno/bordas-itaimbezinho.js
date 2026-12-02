import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,DoubleSide,InstancedMesh,CylinderGeometry,IcosahedronGeometry,Object3D,Color} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BORDAS_ITAIMBEZINHO} from '../dados/bordas-itaimbezinho.js';
import {latLonParaMundo,mundoParaLatLon} from '../resgate/kml.js';
import {U} from '../config.js';
import {suavizaBorda,juntaBordas,indiceBordas,perfilBorda,suave,triangulaCelula} from './bordas-perfil.js';
const TAM=450*U,RAIO=750*U;
const hash=(x,z,s=0)=>{let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
function arvore(araucaria){const a=[],tronco=new CylinderGeometry(.18,.34,araucaria?18:9,5);tronco.translate(0,araucaria?9:4.5,0);a.push(tronco);if(araucaria){for(let i=0;i<5;i++){const t=i*Math.PI*2/5,g=new IcosahedronGeometry(3.6,0);g.scale(1,.28,1);g.translate(Math.cos(t)*3.5,17+i%2,Math.sin(t)*3.5);a.push(g);}const g=new IcosahedronGeometry(4,0);g.scale(1,.32,1);g.translate(0,19,0);a.push(g);}else{for(let i=0;i<3;i++){const g=new IcosahedronGeometry(4,0);g.scale(1,1.2,1);g.translate(Math.sin(i*2)*2,9+i,Math.cos(i*2)*2);a.push(g);}}const b=a.map(g=>{const h=g.index?g.toNonIndexed():g;h.deleteAttribute("uv");return h;}),g=mergeGeometries(b);new Set([...a,...b]).forEach(h=>h.dispose());return g;}
export function criarBordasItaimbezinho(M){
 const g=new Group();g.name='bordas-fortaleza-itaimbezinho';M.cen.grupo.add(g);
 const S={pronto:false,indice:null,linhas:[],vivos:new Map(),fila:[],filaLonge:[],distantes:new Map(),gruposLonge:new Map(),celulas:new Map(),tempo:0,erro:null};
 const original={chao:M.cen.chao,relevo:M.cen.relevo,limite:M.cen.extraChao.limite};
 const terraOriginal=(x,z)=>{const C=M.cen.campo;return C.emPoli(C.terraPoli,x,z)||C.emPoli(C.NORTE_POLI,x,z);};
 let materiais=null,geos=null;
 function prepara(){
  if(S.pronto||!M.dem?.pronto||!Number.isFinite(M.estrada.S.altRef))return;
  const dem=(x,z)=>M.dem.altReal(x,z),y=(x,z)=>(dem(x,z)-M.estrada.S.altRef)*U+M.cen.campo.chao;
  const fonte=BORDAS_ITAIMBEZINHO.map(b=>b.coordenadas.map(([lo,la])=>latLonParaMundo(la,lo))),linhas=juntaBordas(fonte).map(p=>suavizaBorda(p));
  S.linhas=linhas.map(P=>{let score=0;for(let i=5;i<P.length-5;i+=20){const a=P[i-1],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;score+=dem(P[i][0]+nx*120*U,P[i][1]+nz*120*U)-dem(P[i][0]-nx*120*U,P[i][1]-nz*120*U);}const sinal=score>0?-1:1;
   return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*sinal,nz=(b[0]-a[0])/l*sinal;
    const topo=Math.max(...[0,35,80,140].map(d=>y(p[0]-nx*d*U,p[1]-nz*d*U))),base=Math.min(...[30,65,110,180,260,350].map(d=>y(p[0]+nx*d*U,p[1]+nz*d*U)));
    const [lat,lon]=mundoParaLatLon(...p),itaim=lat< -29.158&&lat> -29.221&&lon< -50.059,prof=itaim?(350+350*suave(29.168,29.213,-lat))*U:0;
    return{x:p[0],z:p[1],nx,nz,topo,itaim,base:Math.min(topo-prof,base)};});});
  S.mapa=S.linhas.map(L=>L.filter((p,i)=>i%10===0||i===L.length-1).map(p=>[p.x,p.z]));S.indice=indiceBordas(S.linhas,RAIO);S.pronto=true;
  // Só descritores leves de células; nenhuma geometria distante é montada no carregamento.
  for(const s of S.indice.segmentos)for(let ix=Math.floor((s.a.x-RAIO)/TAM);ix<=Math.floor((s.a.x+RAIO)/TAM);ix++)for(let iz=Math.floor((s.a.z-RAIO)/TAM);iz<=Math.floor((s.a.z+RAIO)/TAM);iz++){const k=ix+','+iz;S.celulas.set(k,{ix,iz,k,x:(ix+.5)*TAM,z:(iz+.5)*TAM});}
 }
 function analitica(x,z){const q=S.indice?.proximo(x,z);if(!q||terraOriginal(x,z))return null;const base=(M.dem.altReal(x,z)-M.estrada.S.altRef)*U+M.cen.campo.chao;return perfilBorda(q,base);}
 function altura(x,z){if(!S.pronto||!S.indice.proximo(x,z)||terraOriginal(x,z))return null;const v=S.vivos.get(Math.floor(x/TAM)+','+Math.floor(z/TAM));return v?v.userData.dados.piso(x,z):analitica(x,z);}
 M.cen.relevo=(x,z)=>altura(x,z)??original.relevo(x,z);
 M.cen.chao=(x,z,y=1e9)=>{const h=altura(x,z);return h===null?original.chao(x,z,y):h;};
 const limite=(x,z)=>analitica(x,z)!==null?[x,z]:original.limite?original.limite(x,z):[x,z];M.cen.extraChao.limite=limite;
 function materiaisCompartilhados(){if(materiais)return;const mt=new MeshStandardMaterial({vertexColors:true,roughness:1,side:DoubleSide});mt.onBeforeCompile=s=>{s.vertexShader='varying vec3 cfBordaP;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncfBordaP=position;');s.fragmentShader='varying vec3 cfBordaP;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float faixa=.92+.08*sin(cfBordaP.y*.028+sin(cfBordaP.x*.003)*2.0);float fenda=pow(1.0-abs(sin((cfBordaP.x+cfBordaP.z)*.056+sin(cfBordaP.y*.001)*.25)),18.0);float rocha=step(diffuseColor.g*.98,diffuseColor.r);float mancha=sin(cfBordaP.x*.012+sin(cfBordaP.z*.008))*sin(cfBordaP.y*.005)+sin(cfBordaP.z*.017+cfBordaP.y*.003);float musgo=smoothstep(.35,1.1,mancha)*rocha*.78;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.18,.075),musgo)*mix(1.0,faixa*(1.0-.24*fenda),rocha);`);};mt.customProgramCacheKey=()=> 'bordas-basalticas-v1';materiais={terreno:mt,mata:new MeshStandardMaterial({color:0x244529,roughness:1}),araucaria:new MeshStandardMaterial({color:0x304f32,roughness:1})};geos={mata:arvore(false),araucaria:arvore(true)};}
 function monta(c,longe=false){materiaisCompartilhados();const posDem=(x,z)=>analitica(x,z)??original.chao(x,z,1e9),segments=S.indice.segmentos.filter(s=>Math.max(s.a.x,s.b.x)>=c.ix*TAM-520&&Math.min(s.a.x,s.b.x)<=(c.ix+1)*TAM+520&&Math.max(s.a.z,s.b.z)>=c.iz*TAM-520&&Math.min(s.a.z,s.b.z)<=(c.iz+1)*TAM+520),d=triangulaCelula(c.ix,c.iz,TAM,45*U,segments,posDem);
  const a=new Group();a.name='borda-celula-'+c.k;a.userData.dados=d;const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(d.pos,3));const cores=[];
  for(let i=0;i<d.pos.length;i+=3){const x=d.pos[i],z=d.pos[i+2],q=S.indice.proximo(x,z),t=q?.lado/U,drop=(q?.topo||0)-(q?.base||0),rock=t>0&&t<7&&drop>30,shade=.92+hash(Math.floor(x/12),Math.floor(z/12))*.16;cores.push(...(rock?[.54*shade,.53*shade,.48*shade]:[.15*shade,.25*shade,.13*shade]));}
  geo.setAttribute('color',new Float32BufferAttribute(cores,3));geo.setIndex(Array.from(d.tris));geo.computeVertexNormals();const mesh=new Mesh(geo,materiais.terreno);mesh.name='paredao-e-piso-itaimbezinho';mesh.userData.pisoCaminhavel=true;a.add(mesh);
  a.userData.c=c;
  if(longe){S.distantes.set(c.k,a);atualizaGrupo(c);return a;}
  // Araucárias apenas no planalto. Abaixo do lábio, somente folhosas da mata úmida.
  const grupos={mata:[],araucaria:[]},passo=(M.H.desempenho?.leve?34:26)*U,n=Math.floor(TAM/passo);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=c.ix*TAM+(i+.15+.7*hash(c.ix*n+i,c.iz*n+j))*passo,z=c.iz*TAM+(j+.15+.7*hash(c.iz*n+j,c.ix*n+i,8))*passo,q=S.indice.proximo(x,z);if(!q||terraOriginal(x,z)||q.lado>0&&q.lado<15*U)continue;
   const h=d.piso(x,z),slope=Math.max(Math.abs(d.piso(x+U,z)-h),Math.abs(d.piso(x,z+U)-h))/U;if(slope>.9)continue;const topo=q.lado<-20*U&&h>q.topo-90*U,esp=topo&&hash(i+c.ix*n,j+c.iz*n,7)>.58?'araucaria':'mata',esc=.8+hash(i+c.ix*n,j+c.iz*n,9)*.6;grupos[esp].push({x,z,y:h,esc,topo});}
  const o=new Object3D(),cor=new Color();a.userData.arvores=[];for(const esp of ['mata','araucaria']){const P=grupos[esp];if(!P.length)continue;const inst=new InstancedMesh(geos[esp],materiais[esp],P.length);for(let i=0;i<P.length;i++){const p=P[i];o.position.set(p.x,p.y,p.z);o.scale.setScalar(p.esc*U);o.rotation.y=hash(i,c.ix+c.iz,3)*6.28;o.updateMatrix();inst.setMatrixAt(i,o.matrix);cor.setRGB(1,.94+hash(i,3)*.12,.9+hash(i,4)*.12);inst.setColorAt(i,cor);a.userData.arvores.push({...p,especie:esp});}inst.computeBoundingSphere();a.add(inst);}
  g.add(a);S.vivos.set(c.k,a);atualizaGrupo(c);return a;
 }
 function atualizaGrupo(c){const id=Math.floor(c.ix/3)+','+Math.floor(c.iz/3),old=S.gruposLonge.get(id);if(old){g.remove(old);old.geometry.dispose();S.gruposLonge.delete(id);}const A=[];for(const[k,a]of S.distantes){const t=a.userData.c;if(!S.vivos.has(k)&&Math.floor(t.ix/3)+','+Math.floor(t.iz/3)===id)A.push(a.children[0].geometry);}if(A.length){const mesh=new Mesh(mergeGeometries(A),materiais.terreno);mesh.name='borda-distante-'+id;g.add(mesh);S.gruposLonge.set(id,mesh);}}
 function remove(k,a){a.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});g.remove(a);S.vivos.delete(k);if(a.userData.c)atualizaGrupo(a.userData.c);}
 function tick(dt,J){prepara();if(!S.pronto||!J)return;S.tempo-=dt;const raio=(M.H.desempenho?.leve?700:1050)*U,raioLonge=(M.H.desempenho?.leve?2200:3100)*U;
  if(S.tempo<=0){S.tempo=.35;for(const[k,a]of S.vivos)if(Math.hypot((a.userData.cx||0)-J.x,(a.userData.cz||0)-J.z)>raio+TAM*1.4)remove(k,a);
   for(const[k,a]of S.distantes){const c=a.userData.c;if(Math.hypot(c.x-J.x,c.z-J.z)>raioLonge+TAM){a.children[0].geometry.dispose();S.distantes.delete(k);atualizaGrupo(c);}}
   const candidatos=[...S.celulas.values()].map(c=>({...c,d:Math.hypot(c.x-J.x,c.z-J.z)})).sort((a,b)=>a.d-b.d);S.fila=candidatos.filter(c=>c.d<raio+TAM*.7&&!S.vivos.has(c.k));S.filaLonge=candidatos.filter(c=>c.d<raioLonge+TAM*.7&&!S.vivos.has(c.k)&&!S.distantes.has(c.k));}
  // Uma célula por quadro: o voo não dispara uma montagem de toda a região.
  if(S.fila.length){const c=S.fila.shift();if(Math.hypot(c.x-J.x,c.z-J.z)<raio+TAM*.7&&!S.vivos.has(c.k)){const a=monta(c);a.userData.cx=c.x;a.userData.cz=c.z;}return;}
  if(S.filaLonge.length){const c=S.filaLonge.shift();if(Math.hypot(c.x-J.x,c.z-J.z)<raioLonge+TAM*.7&&!S.vivos.has(c.k)&&!S.distantes.has(c.k))monta(c,true);}
 }
 function desliga(){for(const[k,a]of S.vivos)remove(k,a);S.fila=[];S.filaLonge=[];for(const a of S.distantes.values())a.children[0].geometry.dispose();S.distantes.clear();for(const a of S.gruposLonge.values()){g.remove(a);a.geometry.dispose();}S.gruposLonge.clear();}
 function destino(){prepara();if(!S.pronto)return null;const [x,z]=latLonParaMundo(-29.16876103,-50.09767819),q=S.indice.proximo(x,z);if(!q)return null;const {nx,nz}=q.s.a;return{x:q.x-nx*35*U,z:q.z-nz*35*U,yaw:Math.atan2(nx,nz)};}
 return{S,g,tick,prepara,altura,analitica,desliga,destino,info:()=>S.vivos.size?'Itaimbezinho · '+S.vivos.size+' trechos próximos':null};
}

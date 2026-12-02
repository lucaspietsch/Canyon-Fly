import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,InstancedMesh,Object3D,ConeGeometry} from 'three';
import {GEOMETRIAS_FLORESTA} from '../veg/arvores.js';
import {U} from '../config.js';
import {gradeCampo,cochilhaCampo,biomaCampo,hashCampo,ruidoCampo,suaviza} from './campos-perfil.js';
const TAM=384*U,PASSO=24*U,CORES={campo:[.30,.40,.17],floresta:[.15,.27,.12],banhado:[.16,.29,.20],turfeira:[.29,.30,.15]};
export function criarCampos(M){
 const g=new Group();g.name='campos-banhados-turfeiras';M.cen.grupo.add(g);const S={vivos:new Map(),fila:[],t:0},orig={chao:M.cen.chao,relevo:M.cen.relevo,limite:M.cen.extraChao.limite};let materiais=null,geometrias=null,distante=null,preparandoDistante=null;
 const distCaixa=(x,z,b)=>Math.hypot(Math.max(b[0]-x,0,x-b[1]),Math.max(b[2]-z,0,z-b[3]));
 function parqueReservado(x,z){const C=M.cen.campo;if(C.emPoli(C.terraPoli,x,z)||C.emPoli(C.NORTE_POLI,x,z))return true;if(distCaixa(x,z,[-12600,11000,-11000,2100])===0)return true;return !!M.bordasItaimbezinho?.S.celulas?.has(Math.floor(x/(450*U))+','+Math.floor(z/(450*U)));}
 function peso(x,z){if(!M.dem?.pronto||parqueReservado(x,z))return 0;let d=distCaixa(x,z,[-12600,11000,-11000,2100]);
  for(const u of M.zonas.urbano){const b=u.bb,v=distCaixa(x,z,b);if(v===0)return 0;d=Math.min(d,v);}
  const q=M.estrada.proximo(x,z);if(q)d=Math.min(d,q.d-M.estrada.CW-M.estrada.BORDA);if(d<=0)return 0;
  return suaviza(d/(180*U));
 }
 function baseReal(x,z){const T=M.zonas.Tde(x,z)||[0,0],rx=x-T[0],rz=z-T[1],D=M.dem;
  if(!Number.isFinite(M.estrada.S.altRef))return orig.relevo(x,z);
  const a=(dx,dz)=>(D.altRealVizinha||D.altReal)(rx+dx,rz+dz),r=75*U;return((a(0,0)*2+a(r,0)+a(-r,0)+a(0,r)+a(0,-r))/6-M.estrada.S.altRef)*U+M.cen.campo.chao;
 }
 function analitica(x,z){const w=peso(x,z);if(w<=0)return orig.chao(x,z,1e9);const a=orig.relevo(x,z),b=baseReal(x,z)+cochilhaCampo(x,z);return a+(b-a)*w;}
 function altura(x,z){if(peso(x,z)<=0)return null;const a=S.vivos.get(Math.floor(x/TAM)+','+Math.floor(z/TAM));return a?a.userData.grade.piso(x,z):analitica(x,z);}
 M.cen.relevo=(x,z)=>altura(x,z)??orig.relevo(x,z);
 M.cen.chao=(x,z,y=1e9)=>{let h=altura(x,z);if(h===null)return orig.chao(x,z,y);const fixo=M.cen.pisoEstrutural?.(x,z,y);if(fixo!==null&&fixo!==undefined&&fixo<=y+7)h=Math.max(h,fixo);for(const f of M.cen.extraChao.superficies||[])if(f.pisoFixo){const v=f(x,z,y);if(v!==null&&v!==undefined&&v<=y+7)h=Math.max(h,v);}return h;};
 M.cen.extraChao.limite=(x,z)=>M.dem?.pronto&&!parqueReservado(x,z)?[x,z]:orig.limite?orig.limite(x,z):[x,z];
 function materiaisComuns(){if(materiais)return;materiais={solo:new MeshStandardMaterial({vertexColors:true,roughness:1}),arvores:new MeshStandardMaterial({vertexColors:true,roughness:1}),juncos:new MeshStandardMaterial({color:0x708349,roughness:1})};geometrias={folhosa:GEOMETRIAS_FLORESTA.folhosa(1),araucaria:GEOMETRIAS_FLORESTA.araucaria(1),junco:new ConeGeometry(.13,1.2,3)};geometrias.junco.translate(0,.6,0);}
 function monta(ix,iz){const grade=gradeCampo(ix,iz,TAM,PASSO,analitica,(x,z)=>peso(x,z)===0);if(!grade.indices.length)return null;materiaisComuns();const a=new Group(),col=[];a.name='campo-'+ix+','+iz;a.userData.grade=grade;a.userData.ix=ix;a.userData.iz=iz;a.userData.biomas=new Set();a.userData.plantas=[];
  for(let i=0;i<grade.pos.length;i+=3){const x=grade.pos[i],z=grade.pos[i+2],h=grade.pos[i+1],decl=Math.max(Math.abs(grade.piso(x+U,z)-h),Math.abs(grade.piso(x,z+U)-h))/U,tipo=biomaCampo(x,z,decl),c=CORES[tipo],k=.88+ruidoCampo(x/(30*U),z/(30*U),21)*.24;col.push(c[0]*k,c[1]*k,c[2]*k);a.userData.biomas.add(tipo);}
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(grade.pos,3));geo.setAttribute('color',new Float32BufferAttribute(col,3));geo.setIndex(grade.indices);geo.computeVertexNormals();const mesh=new Mesh(geo,materiais.solo);mesh.userData.pisoCaminhavel=true;a.add(mesh);
  // Vegetação em instâncias compartilhadas; áreas molhadas recebem juncos, sem obstáculos invisíveis.
  const grupos={folhosa:[],araucaria:[],junco:[]};for(let j=0;j<8;j++)for(let i=0;i<8;i++){const x=(ix+(i+.2+.6*hashCampo(ix*8+i,iz*8+j,2))/8)*TAM,z=(iz+(j+.2+.6*hashCampo(ix*8+i,iz*8+j,3))/8)*TAM;if(peso(x,z)<.2)continue;const h=grade.piso(x,z),slope=Math.max(Math.abs(grade.piso(x+U,z)-h),Math.abs(grade.piso(x,z+U)-h))/U,tipo=biomaCampo(x,z,slope);if(slope>.5)continue;
   const esp=tipo==='floresta'?(h+M.estrada.S.altRef*U-M.cen.campo.chao>850*U&&slope<.18&&hashCampo(i,j,ix+iz)>.82?'araucaria':'folhosa'):tipo==='banhado'||tipo==='turfeira'?'junco':null;if(!esp)continue;const escala=(esp==='junco'?.7:10)+hashCampo(i,j,9)*(esp==='junco'?.8:7);grupos[esp].push({x,z,y:h,escala});}
  const o=new Object3D();for(const esp of Object.keys(grupos)){const P=grupos[esp];if(!P.length)continue;const inst=new InstancedMesh(geometrias[esp],esp==='junco'?materiais.juncos:materiais.arvores,P.length);for(let i=0;i<P.length;i++){const p=P[i];o.position.set(p.x,p.y,p.z);o.rotation.y=hashCampo(i,ix+iz,17)*6.28;o.scale.setScalar(p.escala*U);o.updateMatrix();inst.setMatrixAt(i,o.matrix);a.userData.plantas.push({...p,especie:esp});}inst.name=esp==='junco'?'campo-junco':'floresta-'+esp;inst.computeBoundingSphere();a.add(inst);}
  g.add(a);S.vivos.set(ix+','+iz,a);return a;
 }
 function tickDistante(J,raio){
  const x=Math.floor(J.x/TAM)*TAM,z=Math.floor(J.z/TAM)*TAM;
  if(!preparandoDistante&&(!distante||Math.hypot(J.x-distante.userData.cx,J.z-distante.userData.cz)>TAM*1.5))preparandoDistante={x,z,x0:x-4096*U,z0:z-4096*U,n:64,linha:0,pos:new Float32Array(65*65*3),cores:[],valido:[]};
  const F=preparandoDistante;if(!F)return;const passo=8192*U/F.n;
  // Fatias pequenas: a paisagem de fundo não bloqueia o carregamento nem a movimentação.
  for(let l=0;l<2&&F.linha<=F.n;l++,F.linha++)for(let i=0;i<=F.n;i++){const k=F.linha*(F.n+1)+i,px=F.x0+i*passo,pz=F.z0+F.linha*passo,w=peso(px,pz),h=analitica(px,pz);F.pos[k*3]=px;F.pos[k*3+1]=h-6*U;F.pos[k*3+2]=pz;const c=CORES[biomaCampo(px,pz)];F.cores.push(...c);F.valido.push(!parqueReservado(px,pz)&&Math.hypot(px-F.x,pz-F.z)>raio*.55);}
  if(F.linha<=F.n)return;const idx=[];for(let j=0;j<F.n;j++)for(let i=0;i<F.n;i++){const a=j*(F.n+1)+i,b=a+1,c=a+F.n+1,d=c+1;if(F.valido[a]&&F.valido[b]&&F.valido[c])idx.push(a,c,b);if(F.valido[b]&&F.valido[c]&&F.valido[d])idx.push(b,c,d);}
  materiaisComuns();const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(F.pos,3));geo.setAttribute('color',new Float32BufferAttribute(F.cores,3));geo.setIndex(idx);geo.computeVertexNormals();if(distante){g.remove(distante);distante.geometry.dispose();}distante=new Mesh(geo,materiais.solo);distante.name='campos-paisagem-distante';distante.userData.cx=F.x;distante.userData.cz=F.z;g.add(distante);preparandoDistante=null;
 }
 function remove(k,a){a.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});g.remove(a);S.vivos.delete(k);}
 function tick(dt,J){if(!J||!M.dem?.pronto)return;S.t-=dt;const raio=(M.H.desempenho?.leve?850:1250)*U;tickDistante(J,raio);if(S.t<=0){S.t=.4;for(const[k,a]of S.vivos){const{ix,iz}=a.userData;if(Math.hypot((ix+.5)*TAM-J.x,(iz+.5)*TAM-J.z)>raio+TAM)remove(k,a);}const n=Math.ceil(raio/TAM)+1,cx=Math.floor(J.x/TAM),cz=Math.floor(J.z/TAM),fila=[];for(let iz=cz-n;iz<=cz+n;iz++)for(let ix=cx-n;ix<=cx+n;ix++){const d=Math.hypot((ix+.5)*TAM-J.x,(iz+.5)*TAM-J.z);if(d>raio+TAM*.7||S.vivos.has(ix+','+iz))continue;if(![[.1,.1],[.5,.5],[.9,.9],[.1,.9],[.9,.1]].some(([x,z])=>peso((ix+x)*TAM,(iz+z)*TAM)>0))continue;fila.push({ix,iz,d});}S.fila=fila.sort((a,b)=>a.d-b.d);}
  if(S.fila.length){const p=S.fila.shift();if(!S.vivos.has(p.ix+','+p.iz))monta(p.ix,p.iz);}
 }
 function desliga(){for(const[k,a]of S.vivos)remove(k,a);S.fila=[];preparandoDistante=null;if(distante){g.remove(distante);distante.geometry.dispose();distante=null;}}
 return{S,g,tick,desliga,peso,altura,analitica,bioma:biomaCampo};
}

import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,InstancedMesh,Object3D,ConeGeometry} from 'three';
import {GEOMETRIAS_FLORESTA} from '../veg/arvores.js';
import {U} from '../config.js';
import {prepararGradeCampo,cochilhaCampo,biomaCampo,hashCampo,ruidoCampo,suaviza} from './campos-perfil.js';
const TAM=384*U,PASSO=24*U,CORES={campo:[.30,.40,.17],floresta:[.15,.27,.12],banhado:[.16,.29,.20],turfeira:[.29,.30,.15]};
export function criarCampos(M){
 const g=new Group();g.name='campos-banhados-turfeiras';M.cen.grupo.add(g);const S={vivos:new Map(),fila:[],t:0},orig={chao:M.cen.chao,relevo:M.cen.relevo,limite:M.cen.extraChao.limite};let materiais=null,geometrias=null,distante=null,preparandoDistante=null;
 const leves = !!M.H.desempenho?.leve;
 const vazios = new Set(), cacheDistante = new Map();
 let preparando = null, ultimoX = null, ultimoZ = null, vx = 0, vz = 0;
 let planoX = Infinity, planoZ = Infinity;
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
 function analitica(x,z,w=peso(x,z)){if(w<=0)return orig.chao(x,z,1e9);const b=baseReal(x,z)+cochilhaCampo(x,z);if(w===1)return b;const a=orig.relevo(x,z);return a+(b-a)*w;}
 function altura(x,z){if(peso(x,z)<=0)return null;const a=S.vivos.get(Math.floor(x/TAM)+','+Math.floor(z/TAM));return a?a.userData.grade.piso(x,z):analitica(x,z);}
 M.cen.relevo=(x,z)=>altura(x,z)??orig.relevo(x,z);
 M.cen.chao=(x,z,y=1e9)=>{let h=altura(x,z);if(h===null)return orig.chao(x,z,y);const fixo=M.cen.pisoEstrutural?.(x,z,y);if(fixo!==null&&fixo!==undefined&&fixo<=y+7)h=Math.max(h,fixo);for(const f of M.cen.extraChao.superficies||[])if(f.pisoFixo){const v=f(x,z,y);if(v!==null&&v!==undefined&&v<=y+7)h=Math.max(h,v);}return h;};
 M.cen.extraChao.limite=(x,z)=>M.dem?.pronto&&!parqueReservado(x,z)?[x,z]:orig.limite?orig.limite(x,z):[x,z];
 function materiaisComuns(){if(materiais)return;materiais={solo:new MeshStandardMaterial({vertexColors:true,roughness:1}),arvores:new MeshStandardMaterial({vertexColors:true,roughness:1}),juncos:new MeshStandardMaterial({color:0x708349,roughness:1})};materiais.solo.userData.terreno='solo';materiais.arvores.userData.folhagem=true;materiais.arvores.userData.balanco=1;geometrias={folhosa:GEOMETRIAS_FLORESTA.folhosa(1),araucaria:GEOMETRIAS_FLORESTA.araucaria(1),junco:new ConeGeometry(.13,1.2,3)};geometrias.junco.translate(0,.6,0);}
 function* monta(ix,iz){
  const key = ix+','+iz;
  if(![[.1,.1],[.5,.5],[.9,.9],[.1,.9],[.9,.1]].some(([x,z])=>peso((ix+x)*TAM,(iz+z)*TAM)>0))return null;
  // As duas consultas consecutivas de cada vértice compartilham a máscara.
  let ultimoPesoX, ultimoPesoZ, ultimoPeso;
  const mascara = (x,z) => {
    if(x!==ultimoPesoX||z!==ultimoPesoZ){ultimoPesoX=x;ultimoPesoZ=z;ultimoPeso=peso(x,z);}
    return ultimoPeso;
  };
  const solo = (x,z) => analitica(x,z,mascara(x,z));
  const grade=yield* prepararGradeCampo(ix,iz,TAM,PASSO,solo,(x,z)=>mascara(x,z)===0);
  if(!grade.indices.length)return null;materiaisComuns();const a=new Group(),col=[];a.name='campo-'+ix+','+iz;a.userData.grade=grade;a.userData.ix=ix;a.userData.iz=iz;a.userData.biomas=new Set();a.userData.plantas=[];let anexado=false;
  try {
  for(let i=0;i<grade.pos.length;i+=3){const x=grade.pos[i],z=grade.pos[i+2],h=grade.pos[i+1],decl=Math.max(Math.abs(grade.piso(x+U,z)-h),Math.abs(grade.piso(x,z+U)-h))/U,tipo=biomaCampo(x,z,decl),c=CORES[tipo],k=.88+ruidoCampo(x/(30*U),z/(30*U),21)*.24;col.push(c[0]*k,c[1]*k,c[2]*k);a.userData.biomas.add(tipo);if(i%96===0)yield;}
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(grade.pos,3));geo.setAttribute('color',new Float32BufferAttribute(col,3));geo.setIndex(grade.indices);geo.computeVertexNormals();const mesh=new Mesh(geo,materiais.solo);mesh.userData.pisoCaminhavel=true;a.add(mesh);
  // Vegetação em instâncias compartilhadas; áreas molhadas recebem juncos, sem obstáculos invisíveis.
  const grupos={folhosa:[],araucaria:[],junco:[]};for(let j=0;j<8;j++){yield;for(let i=0;i<8;i++){const x=(ix+(i+.2+.6*hashCampo(ix*8+i,iz*8+j,2))/8)*TAM,z=(iz+(j+.2+.6*hashCampo(ix*8+i,iz*8+j,3))/8)*TAM;if(peso(x,z)<.2)continue;const h=grade.piso(x,z),slope=Math.max(Math.abs(grade.piso(x+U,z)-h),Math.abs(grade.piso(x,z+U)-h))/U,tipo=biomaCampo(x,z,slope);if(slope>.5)continue;
   const esp=tipo==='floresta'?(h+M.estrada.S.altRef*U-M.cen.campo.chao>850*U&&slope<.18&&hashCampo(i,j,ix+iz)>.82?'araucaria':'folhosa'):tipo==='banhado'||tipo==='turfeira'?'junco':null;if(!esp)continue;const escala=(esp==='junco'?.7:10)+hashCampo(i,j,9)*(esp==='junco'?.8:7);grupos[esp].push({x,z,y:h,escala});}}
  const o=new Object3D();for(const esp of Object.keys(grupos)){const P=grupos[esp];if(!P.length)continue;const inst=new InstancedMesh(geometrias[esp],esp==='junco'?materiais.juncos:materiais.arvores,P.length);for(let i=0;i<P.length;i++){const p=P[i];o.position.set(p.x,p.y,p.z);o.rotation.y=hashCampo(i,ix+iz,17)*6.28;o.scale.setScalar(p.escala*U);o.updateMatrix();inst.setMatrixAt(i,o.matrix);a.userData.plantas.push({...p,especie:esp});}inst.name=esp==='junco'?'campo-junco':'floresta-'+esp;inst.computeBoundingSphere();a.add(inst);}
  g.add(a);S.vivos.set(key,a);anexado=true;return a;
  } finally { if(!anexado)descarta(a); }
 }
 function* preparaDistante(x,z){
  const n=leves?32:48, passo=8192*U/n, pos=new Float32Array((n+1)**2*3);
  const cores=new Float32Array(pos.length),valido=new Uint8Array((n+1)**2);
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i,px=x-4096*U+i*passo,pz=z-4096*U+j*passo,key=px+','+pz;
    let amostra=cacheDistante.get(key);
    if(!amostra){
      const valido=!parqueReservado(px,pz),h=valido?analitica(px,pz):0;
      amostra={h,c:CORES[biomaCampo(px,pz)],valido};
      if(cacheDistante.size>=3500)cacheDistante.delete(cacheDistante.keys().next().value);
      cacheDistante.set(key,amostra);
    }
    pos[k*3]=px;pos[k*3+1]=amostra.h-6*U;pos[k*3+2]=pz;
    cores.set(amostra.c,k*3);valido[k]=amostra.valido;
    if((k+1)%8===0)yield;
  }
  const idx=[];
  for(let j=0;j<n;j++){
    for(let i=0;i<n;i++){
      const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
      if(valido[a]&&valido[b]&&valido[c])idx.push(a,c,b);
      if(valido[b]&&valido[c]&&valido[d])idx.push(b,c,d);
    }
    yield;
  }
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new Float32BufferAttribute(cores,3));geo.setIndex(idx);geo.computeVertexNormals();
  if(distante){g.remove(distante);distante.geometry.dispose();}
  distante=new Mesh(geo,materiais.solo);distante.name='campos-paisagem-distante';
  distante.userData.cx=x;distante.userData.cz=z;g.add(distante);
  // O fundo cobre também a área próxima enquanto os blocos detalhados são preparados.
 }
 function descarta(a){a.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});a.removeFromParent();}
 function remove(k,a){descarta(a);S.vivos.delete(k);}
 function planeja(J, raio, adiante) {
  const velocidade = Math.hypot(vx, vz);
  const fx = J.x + (velocidade ? vx / velocidade * adiante : 0);
  const fz = J.z + (velocidade ? vz / velocidade * adiante : 0);
  const n = Math.ceil((raio + adiante) / TAM) + 1;
  const cx = Math.floor(J.x / TAM), cz = Math.floor(J.z / TAM), fila = [];
  for (let iz = cz - n; iz <= cz + n; iz++) {
   for (let ix = cx - n; ix <= cx + n; ix++) {
    const key = ix + ',' + iz;
    const distancia = Math.hypot((ix + .5) * TAM - J.x, (iz + .5) * TAM - J.z);
    const distanciaFrente = Math.hypot((ix + .5) * TAM - fx, (iz + .5) * TAM - fz);
    if ((distancia > raio + TAM * .7 && distanciaFrente > raio * .65 + TAM * .7) ||
        S.vivos.has(key) || vazios.has(key) || preparando?.key === key) continue;
    fila.push({ ix, iz, key, d: Math.min(distancia, distanciaFrente + TAM * .4) });
   }
  }
  S.fila = fila.sort((a, b) => a.d - b.d);
  S.t = .2;
  planoX = J.x;
  planoZ = J.z;
 }
 function tick(dt, J) {
  if (!J || !M.dem?.pronto) return;
  const delta = ultimoX === null ? 0 : Math.hypot(J.x - ultimoX, J.z - ultimoZ);
  vx = dt > 0 && delta < 1500 * U ? (J.x - ultimoX) / dt : 0;
  vz = dt > 0 && delta < 1500 * U ? (J.z - ultimoZ) / dt : 0;
  if (ultimoX === null) vx = vz = 0;
  ultimoX = J.x;
  ultimoZ = J.z;
  const raio = (leves ? 850 : 1250) * U;
  const adiante = Math.min(TAM * 2, Math.hypot(vx, vz) * .7);
  if (preparando && Math.hypot((preparando.ix + .5) * TAM - J.x,
      (preparando.iz + .5) * TAM - J.z) > raio + adiante + TAM) {
   preparando.tarefa.return();
   preparando = null;
  }
  if (preparandoDistante && Math.hypot(preparandoDistante.x - J.x,
      preparandoDistante.z - J.z) > 4096 * U) {
   preparandoDistante.tarefa.return();
   preparandoDistante = null;
  }
  S.t -= dt;
  if (S.t <= 0 || Math.hypot(J.x - planoX, J.z - planoZ) > TAM * .5) planeja(J, raio, adiante);
  let removidos = 0;
  for (const [key, bloco] of S.vivos) {
   if (removidos >= 2) break;
   const { ix, iz } = bloco.userData;
   if (Math.hypot((ix + .5) * TAM - J.x, (iz + .5) * TAM - J.z) > raio + TAM * 2) {
    remove(key, bloco);
    removidos++;
   }
  }
  if (!preparandoDistante && (!distante ||
      Math.hypot(J.x - distante.userData.cx, J.z - distante.userData.cz) > TAM * 2.5)) {
   const x = Math.floor((J.x + vx * .65) / (TAM * 2)) * TAM * 2;
   const z = Math.floor((J.z + vz * .65) / (TAM * 2)) * TAM * 2;
   preparandoDistante = { x, z, tarefa: preparaDistante(x, z) };
  }
  const fim = performance.now() + (leves ? 1.5 : 3);
  const maxPassos = leves ? 48 : 96;
  let concluidos = 0;
  for (let passo = 0; passo < maxPassos && performance.now() < fim; passo++) {
   const fundo = preparandoDistante && ((!distante && passo % 2 === 0) || passo % 4 === 3);
   if (fundo) {
    if (preparandoDistante.tarefa.next().done) preparandoDistante = null;
    continue;
   }
   if (!preparando && S.fila.length) {
    const proximo = S.fila.shift();
    if (!S.vivos.has(proximo.key)) preparando = { ...proximo, tarefa: monta(proximo.ix, proximo.iz) };
   }
   if (!preparando) {
    if (preparandoDistante) {
     if (preparandoDistante.tarefa.next().done) preparandoDistante = null;
     continue;
    }
    break;
   }
   const resultado = preparando.tarefa.next();
   if (resultado.done) {
    if (!S.vivos.has(preparando.key)) {
     vazios.add(preparando.key);
     if (vazios.size > 128) vazios.delete(vazios.values().next().value);
    }
    preparando = null;
    if (resultado.value && ++concluidos >= 2) break;
   }
  }
 }
 function desliga() {
  preparando?.tarefa.return();
  preparando = null;
  preparandoDistante?.tarefa.return();
  preparandoDistante = null;
  vazios.clear();
  cacheDistante.clear();
  ultimoX = ultimoZ = null;
  planoX = planoZ = Infinity;
  S.t = 0;
  for (const [key, bloco] of S.vivos) remove(key, bloco);
  S.fila = [];
  if (distante) {
   g.remove(distante);
   distante.geometry.dispose();
   distante = null;
  }
 }
 materiaisComuns();
 M.estrada.aoMudar?.(desliga);
 M.dem?.aoCarregar?.(desliga);
 return { S, g, tick, desliga, peso, altura, analitica, bioma: biomaCampo };
}

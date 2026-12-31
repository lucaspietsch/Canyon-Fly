import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,InstancedMesh,Object3D,ConeGeometry} from 'three';
import {GEOMETRIAS_FLORESTA} from '../veg/arvores.js';
import {U} from '../config.js';
import {BORDAS_ITAIMBEZINHO} from '../dados/bordas-itaimbezinho.js';
import {latLonParaMundo} from '../resgate/kml.js';
import {prepararGradeCampo,cochilhaCampo,biomaCampo,hashCampo,ruidoCampo,suaviza,CORES_CAMPO,COR_MATA} from './campos-perfil.js';
const TAM=384*U,PASSO=24*U,CORES=CORES_CAMPO;
export function criarCampos(M){
 const g=new Group();g.name='campos-banhados-turfeiras';M.cen.grupo.add(g);const S={vivos:new Map(),fila:[],t:0},orig={chao:M.cen.chao,relevo:M.cen.relevo,limite:M.cen.extraChao.limite};let materiais=null,geometrias=null,distante=null,preparandoDistante=null;
 const leves = !!M.H.desempenho?.leve;
 const vazios = new Set(), cacheDistante = new Map();
 let preparando = null, ultimoX = null, ultimoZ = null, vx = 0, vz = 0;
 let planoX = Infinity, planoZ = Infinity;
 const distCaixa=(x,z,b)=>Math.hypot(Math.max(b[0]-x,0,x-b[1]),Math.max(b[2]-z,0,z-b[3]));
 const distParque=(x,z)=>{const J=M.cen.campo.janelas;return J?Math.min(...J.map(b=>distCaixa(x,z,b))):distCaixa(x,z,[-12600,11000,-11000,2100]);};
 function parqueReservado(x,z){const C=M.cen.campo;if(C.emPoli(C.terraPoli,x,z)||C.emPoli(C.NORTE_POLI,x,z))return true;if(distParque(x,z)===0)return true;return !!M.bordasItaimbezinho?.S.celulas?.has(Math.floor(x/(450*U))+','+Math.floor(z/(450*U)));}
 function peso(x,z){if(!M.dem?.pronto||parqueReservado(x,z))return 0;let d=distParque(x,z);
  for(const u of M.zonas.urbano){const b=u.bb,v=distCaixa(x,z,b);if(v===0)return 0;d=Math.min(d,v);}
  const q=M.estrada.proximo(x,z);if(q)d=Math.min(d,q.d-M.estrada.CW-M.estrada.BORDA);if(d<=0)return 0;
  return suaviza(d/(180*U));
 }
 /* DUAS REFERÊNCIAS DO MAPA. Em volta dos cânions cada ponto do jogo é o ponto real do KML (deslocamento zero: zona fiel).
    Cambará, as vilas e as outras cidades foram aproximadas pela estrada encurtada e carregam um deslocamento próprio.
    Entre uma e outra fica a zona de ligação: quanto mais perto do cânion, mais vale o DEM do próprio lugar. */
 const FIEIS=[...(M.cen.campo.janelas||[]),...BORDAS_ITAIMBEZINHO.map(b=>{const P=b.coordenadas.map(([lo,la])=>latLonParaMundo(la,lo)),X=P.map(p=>p[0]),Z=P.map(p=>p[1]);return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)];})];
 function ligacao(x,z){let a=Infinity,b=Infinity;for(const c of FIEIS)a=Math.min(a,distCaixa(x,z,c));if(a<=0)return 0;for(const u of M.zonas.urbano)b=Math.min(b,distCaixa(x,z,u.bb));return b===Infinity?0:suaviza((a/(a+b)-.35)/.4);}
 function baseReal(x,z){if(!Number.isFinite(M.estrada.S.altRef))return orig.relevo(x,z);
  const k=ligacao(x,z);if(k<=0)return baseEm(x,z);const d=baseUrbana(x,z);return k>=1?d:baseEm(x,z)*(1-k)+d*k;
 }
 /* cada município ou grupo de vilas tem o próprio deslocamento: entre eles o relevo passa de um para o outro pela distância (antes trocava de uma vez e abria um degrau na divisa) */
 let grupos=null,nGrupos=-1;
 function baseUrbana(x,z){const V=M.zonas.urbano;if(nGrupos!==V.length){const m=new Map();for(const u of V){const T=u.T||[0,0],c=Math.round(T[0])+','+Math.round(T[1]);if(!m.has(c))m.set(c,{T,bbs:[]});m.get(c).bbs.push(u.bb);}grupos=[...m.values()];nGrupos=V.length;}
  if(!grupos.length)return baseEm(x,z);let menor=Infinity;const D=grupos.map(q=>{const d=Math.min(...q.bbs.map(b=>distCaixa(x,z,b)));menor=Math.min(menor,d);return d;});if(menor<=0){const q=grupos[D.indexOf(menor)];return baseEm(x-q.T[0],z-q.T[1]);}
  let soma=0,pesos=0;grupos.forEach((q,i)=>{const w=suaviza(((menor/D[i])**2-.03)/.97);if(w<=0)return;soma+=baseEm(x-q.T[0],z-q.T[1])*w;pesos+=w;});return soma/pesos;
 }
 function baseEm(rx,rz){const D=M.dem;
  const a=(dx,dz)=>(D.altRealVizinha||D.altReal)(rx+dx,rz+dz),r=75*U;return((a(0,0)*2+a(r,0)+a(-r,0)+a(0,r)+a(0,-r))/6-M.estrada.S.altRef)*U+M.cen.campo.chao;
 }
 /* altura de onde o campo parte, na faixa de 180 m em volta de cada vizinho: a do próprio vizinho na divisa (cânion, cidade ou estrada), pesada pela distância */
 function emenda(x,z){const F=180*U;let soma=0,pesos=0;const junta=(h,d)=>{if(d>=F||!Number.isFinite(h))return;const w=((F-d)/(d+U))**2;soma+=h*w;pesos+=w;};
  const dp=distParque(x,z);if(dp<F)junta(M.cen.campo.emendaFora?.(x,z)??orig.relevo(x,z),dp);
  if(M.cidade?.onda)for(const u of M.zonas.urbano){const b=u.bb,d=distCaixa(x,z,b);if(d<F)junta(M.cen.campo.chao+M.cidade.onda(Math.max(b[0],Math.min(b[1],x)),Math.max(b[2],Math.min(b[3],z))),d);}
  const q=M.estrada.proximo(x,z);if(q)junta(orig.relevo(x,z),Math.max(0,q.d-M.estrada.CW-M.estrada.BORDA));
  return pesos>0?soma/pesos:orig.relevo(x,z);
 }
 function analitica(x,z,w=peso(x,z)){if(w<=0)return orig.chao(x,z,1e9);const b=baseReal(x,z)+cochilhaCampo(x,z);if(w===1)return b;return emenda(x,z)*(1-w)+b*w;}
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
  for(let i=0;i<grade.pos.length;i+=3){const x=grade.pos[i],z=grade.pos[i+2],h=grade.pos[i+1],decl=Math.max(Math.abs(grade.piso(x+U,z)-h),Math.abs(grade.piso(x,z+U)-h))/U,tipo=biomaCampo(x,z,decl),c=corEm(x,z,h,tipo);col.push(...c);a.userData.biomas.add(tipo);if(i%96===0)yield;}
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(grade.pos,3));geo.setAttribute('color',new Float32BufferAttribute(col,3));geo.setIndex(grade.indices);geo.computeVertexNormals();const mesh=new Mesh(geo,materiais.solo);mesh.userData.pisoCaminhavel=true;a.add(mesh);
  // Vegetação em instâncias compartilhadas; áreas molhadas recebem juncos, sem obstáculos invisíveis.
  const grupos={folhosa:[],araucaria:[],junco:[]};for(let j=0;j<8;j++){yield;for(let i=0;i<8;i++){const x=(ix+(i+.2+.6*hashCampo(ix*8+i,iz*8+j,2))/8)*TAM,z=(iz+(j+.2+.6*hashCampo(ix*8+i,iz*8+j,3))/8)*TAM;if(peso(x,z)<.2)continue;const h=grade.piso(x,z),slope=Math.max(Math.abs(grade.piso(x+U,z)-h),Math.abs(grade.piso(x,z+U)-h))/U,tipo=biomaCampo(x,z,slope);if(slope>.5)continue;
   const esp=tipo==='floresta'?(h+M.estrada.S.altRef*U-M.cen.campo.chao>850*U&&slope<.18&&hashCampo(i,j,ix+iz)>.82?'araucaria':'folhosa'):tipo==='banhado'||tipo==='turfeira'?'junco':null;if(!esp)continue;const escala=(esp==='junco'?.7:10)+hashCampo(i,j,9)*(esp==='junco'?.8:7);grupos[esp].push({x,z,y:h,escala});}}
  const o=new Object3D();for(const esp of Object.keys(grupos)){const P=grupos[esp];if(!P.length)continue;const inst=new InstancedMesh(geometrias[esp],esp==='junco'?materiais.juncos:materiais.arvores,P.length);for(let i=0;i<P.length;i++){const p=P[i];o.position.set(p.x,p.y,p.z);o.rotation.y=hashCampo(i,ix+iz,17)*6.28;o.scale.setScalar(p.escala*U);o.updateMatrix();inst.setMatrixAt(i,o.matrix);a.userData.plantas.push({...p,especie:esp});}inst.name=esp==='junco'?'campo-junco':'floresta-'+esp;inst.computeBoundingSphere();a.add(inst);}
  g.add(a);S.vivos.set(key,a);anexado=true;return a;
  } finally { if(!anexado)descarta(a); }
 }
 /* CÉLULAS DOS CÂNIONS NA MALHA DISTANTE: longe elas ainda não estão montadas, e antes o chão delas faltava (rasgos e picos
    soltos além de 3 km). Agora a malha distante passa por todas: na altura certa onde a célula não está montada e, onde está,
    por baixo do ponto mais baixo dela em volta do vértice. Muda junto com a montagem das células. */
 const CEL=450*U;
 function porCelula(x,z,p){const m=new Map();for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const a=x+i*p/2,b=z+j*p/2,k=Math.floor(a/CEL)+','+Math.floor(b/CEL);if(!M.bordasItaimbezinho.S.celulas.has(k))continue;const h=orig.relevo(a,b);m.set(k,Math.min(m.get(k)??Infinity,h));}return[...m];}
 function assentaDivisa(malha){const B=M.bordasItaimbezinho?.S,D=malha?.userData.divisa;if(!B||!D||malha.userData.celV===B.celV)return;malha.userData.celV=B.celV;const P=malha.geometry.attributes.position;let mudou=false;
  for(const{k,h,cel}of D){let y=h;for(const[c,b]of cel)if(B.vivos.has(c)||B.distantes.has(c))y=Math.min(y,b);y-=6*U;if(Math.abs(P.array[k*3+1]-y)>.01){P.array[k*3+1]=y;mudou=true;}}
  if(mudou)P.needsUpdate=true;}
 function* preparaDistante(x,z){
  const n=leves?32:48, passo=8192*U/n, pos=new Float32Array((n+1)**2*3);
  const cores=new Float32Array(pos.length),valido=new Uint8Array((n+1)**2),divisa=[];
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i,px=x-4096*U+i*passo,pz=z-4096*U+j*passo,key=px+','+pz;
    let amostra=cacheDistante.get(key);
    if(!amostra){
      let valido=!parqueReservado(px,pz),h=valido?analitica(px,pz):0;if(!valido&&M.bordasItaimbezinho?.S.celulas.has(Math.floor(px/(450*U))+','+Math.floor(pz/(450*U)))&&distParque(px,pz)>passo){h=orig.relevo(px,pz);valido=2;}
      const cel=valido&&M.bordasItaimbezinho?porCelula(px,pz,passo):[];
      amostra={h,c:CORES[biomaCampo(px,pz)],valido,cel};
      if(cacheDistante.size>=3500)cacheDistante.delete(cacheDistante.keys().next().value);
      cacheDistante.set(key,amostra);
    }
    if(amostra.cel.length)divisa.push({k,h:amostra.h,cel:amostra.cel});
    pos[k*3]=px;pos[k*3+1]=amostra.h-6*U;pos[k*3+2]=pz;
    cores.set(corAltitude(amostra.c,amostra.h),k*3);valido[k]=amostra.valido;
    if((k+1)%8===0)yield;
  }
  const idx=[],liga=(a,b,c)=>valido[a]&&valido[b]&&valido[c];   // 1 = campo; 2 = célula de borda
  for(let j=0;j<n;j++){
    for(let i=0;i<n;i++){
      const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
      if(liga(a,b,c))idx.push(a,c,b);
      if(liga(b,c,d))idx.push(b,c,d);
    }
    yield;
  }
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new Float32BufferAttribute(cores,3));geo.setIndex(idx);geo.computeVertexNormals();
  if(distante){g.remove(distante);distante.geometry.dispose();}
  distante=new Mesh(geo,materiais.solo);distante.name='campos-paisagem-distante';distante.renderOrder=3;
  distante.userData.cx=x;distante.userData.cz=z;distante.userData.divisa=divisa;assentaDivisa(distante);g.add(distante);
  // O fundo cobre também a área próxima enquanto os blocos detalhados são preparados.
 }
 /* vegetação por altitude: o campo é do planalto; abaixo de ~900 m a encosta é toda mata fechada, na cor do vale do Fortaleza */
 const MATA=COR_MATA;
 function corAltitude(c,y){const m=M.estrada.S.altRef+(y-M.cen.campo.chao)/U,k=1-suaviza((m-780)/150);return k<=0?c:c.map((v,i)=>v+(MATA[i]-v)*k);}
 /* SAIA DA JANELA DO FORTALEZA: a malha distante é larga (500 u) e não encosta na janela; esta faixa fina fecha o vão, logo abaixo dos campos detalhados */
 let saia=null;
 function montaSaia(){const J=M.cen.campo.janelas;if(saia||!J||!M.dem?.pronto||!Number.isFinite(M.estrada.S.altRef))return;const E=J[1],N=J[0],L=1100,p=100,pos=[],cor=[],idx=[];
  /* a fileira encostada na janela entra 4 u por baixo do planalto: sem fresta na emenda */
  const faixa=(x0,x1,z0,z1)=>{const nx=Math.round((x1-x0)/p),nz=Math.round((z1-z0)/p),o=pos.length/3;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*p,z=z0+j*p,d=distParque(x,z);const pista=x<400&&!!M.estrada.proximo(x,z),y=analitica(x,z,Math.max(1e-6,pista?peso(x,z):suaviza(d/(180*U))))-(pista?26:Math.min(9,d*.03));if(d===0)pos.push(x===N[0]?x+4:x,y-.35,z===N[2]?z+4:z===N[3]&&x<=E[0]?z-4:z);else pos.push(x,y,z);const c=corAltitude(CORES[biomaCampo(x,z)],y);cor.push(c[0],c[1],c[2]);}
   const w=nx+1;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=o+j*w+i;idx.push(a,a+w,a+1,a+1,a+w,a+w+1);}};
  faixa(E[1],E[1]+L,N[2]-L,E[3]+L);faixa(400,E[1],E[3],E[3]+L);faixa(N[0],E[1],N[2]-L,N[2]);faixa(N[0],E[0],N[3],N[3]+L);faixa(E[0],400,E[3],E[3]+L);faixa(E[0]-L,E[0],N[3]+L,E[3]+L);faixa(N[0]-L,N[0],N[2]-L,N[3]+L);
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));geo.setAttribute('color',new Float32BufferAttribute(cor,3));geo.setIndex(idx);geo.computeVertexNormals();materiaisComuns();saia=new Mesh(geo,materiais.solo);saia.name='fortaleza-saia';saia.renderOrder=3;g.add(saia);}
 function corEm(x,z,h,tipo=biomaCampo(x,z)){const c=corAltitude(CORES[tipo],h),k=.88+ruidoCampo(x/(30*U),z/(30*U),21)*.24;return[c[0]*k,c[1]*k,c[2]*k];}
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
  if (!saia) montaSaia();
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
  assentaDivisa(distante);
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
 return { S, g, tick, desliga, peso, altura, analitica, corEm, bioma: biomaCampo };
}

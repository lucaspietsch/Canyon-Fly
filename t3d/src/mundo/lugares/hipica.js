import {consome} from '../portal/trabalho.js';
import {criarPareo} from '../historico/pareo.js';
import {criarPercurso,giraPara} from '../historico/percursos.js';
import {prepararPublicoRaia} from './publico-raia.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, MeshStandardMaterial, BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Euler, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { placaLegivel, texPlacaHD } from "../../lib.js";
import { U } from "../config.js";
import { latLonParaMundo } from "../resgate/kml.js";

/* ============================================================================================================
   RAIA (hípica antiga, anos 1950) — dentro da antiga "Vila Santana", que no jogo passa a se chamar RAIA (raia = hípica, pedido do Lucas).
   Linha da raia do KML do Lucas (docs/cidade/kml/raia-hipica.kml): pista RETA de ~476 m, de leste para oeste.
   Fotos de referência: pista de terra entre cercas brancas de madeira, tapume alto de tábuas atrás do público, poste de chegada listrado,
   público de chapéu e roupa de época encostado na cerca, cavalos com jóqueis correndo em dupla.
   Montagem: pista + cercas + tapume + poste de chegada + torre dos juízes + arquibancada de madeira + público (blocos) + 2 cavalos com jóquei
   que correm a raia de ponta a ponta, voltam a trote pela lateral e largam de novo (quem ganha muda a cada páreo).
   ============================================================================================================ */
export const RAIA = { linha: [[-28.97058280124434, -50.05583938985868], [-28.97252156369331, -50.06020832545227]],   // [lat, lon] leste → oeste (chegada no leste)
  larguraM: 11, cercaAltM: 1.15, tapumeAltM: 3, tapumeCompM: 140, velGaloteM: 15, velTroteM: 4.5 };

/* CAVALO / MULA low-poly (usado na hípica, no rebanho em volta e pelos tropeiros da vila).
   opc: pelo, crina, joquei {blusa, bone} (opcional), mula (orelhas compridas, menor, rabo fino), carga (cangalha com dois fardos), mancha (faixa branca na cara) */
const geosQuadrupedes=new Map();
const TIPOS_GEO={esfera:SphereGeometry,caixaSuave:RoundedBoxGeometry,cilindro:CylinderGeometry,caixa:BoxGeometry};
function geometriaQuadrupede(tipo,...args){const key=tipo+JSON.stringify(args);if(!geosQuadrupedes.has(key)){const g=new TIPOS_GEO[tipo](...args);g.userData.compartilhada=true;geosQuadrupedes.set(key,g);}return geosQuadrupedes.get(key);}
export const diagnosticoGeometriasQuadrupedes=()=>({quantidade:geosQuadrupedes.size,bytes:[...geosQuadrupedes.values()].reduce((s,g)=>s+Object.values(g.attributes).reduce((a,b)=>a+b.array.byteLength,0)+(g.index?.array.byteLength||0),0)});
export function quadrupede(opc = {}){
  const e = opc.mula ? .86 : 1, g = new Group(), mP = new MeshStandardMaterial({ color: opc.pelo ?? 0x6b3a1e, roughness: .8 }), mE = new MeshStandardMaterial({ color: opc.crina ?? 0x1a120c, roughness: .8 });
  const corpo = new Mesh(geometriaQuadrupede('esfera',1,20,14), mP); corpo.scale.set(.46*U,.48*U,1.15*U);corpo.position.y = 1.45 * U; g.add(corpo);
  const pesc = new Mesh(geometriaQuadrupede('caixaSuave',.50*U,1.15*U,.65*U,2,.18*U), mP); pesc.position.set(0, 2.0 * U, 1.05 * U); pesc.rotation.x = .55; g.add(pesc);
  const cabG = new Group(); cabG.position.set(0, 2.38 * U, 1.55 * U); g.add(cabG);
  const cab = new Mesh(geometriaQuadrupede('caixaSuave',.36*U,.40*U,.90*U,2,.13*U), mP); cab.rotation.x = .35; cabG.add(cab);
  if(opc.mancha){ const m = new Mesh(geometriaQuadrupede('caixa',.1 * U, .05 * U, .7 * U), new MeshStandardMaterial({ color: 0xf0ece0 })); m.position.set(0, .19 * U, .05 * U); m.rotation.x = .35; cabG.add(m); }
  for(const sx of [-1, 1]){ const o = new Mesh(geometriaQuadrupede('caixa',.07 * U, (opc.mula ? .48 : .2) * U, .07 * U), mP); o.position.set(sx * .12 * U, (opc.mula ? .38 : .27) * U, -.22 * U); o.rotation.z = sx * (opc.mula ? .35 : .15); cabG.add(o); }
  if(!opc.mula){ const crina = new Mesh(geometriaQuadrupede('caixa',.1 * U, .9 * U, .25 * U), mE); crina.position.set(0, 2.1 * U, .9 * U); crina.rotation.x = .55; g.add(crina); }
  const rabo = new Mesh(geometriaQuadrupede('caixa',(opc.mula ? .07 : .14) * U, .9 * U, (opc.mula ? .1 : .2) * U), mE); rabo.position.set(0, 1.3 * U, -1.15 * U); rabo.rotation.x = -.5; g.add(rabo);
  const pernas=[],joelhos=[];
  for(const [px,pz] of [[-.25,.8],[.25,.8],[-.25,-.8],[.25,-.8]]){
    const piv=new Group();piv.position.set(px*U,1.15*U,pz*U);
    const coxa=new Mesh(geometriaQuadrupede('cilindro',.13*U,.08*U,.55*U,10),mP);coxa.position.y=-.275*U;piv.add(coxa);
    const jn=new Group();jn.position.y=-.55*U;piv.add(jn);
    const canela=new Mesh(geometriaQuadrupede('cilindro',.08*U,.065*U,.50*U,10),mP);canela.position.y=-.25*U;jn.add(canela);
    const casco=new Mesh(geometriaQuadrupede('caixaSuave',.19*U,.14*U,.24*U,2,.035*U),mE);casco.position.set(0,-.53*U,.025*U);jn.add(casco);g.add(piv);pernas.push(piv);joelhos.push(jn);
  }
  // Olhos laterais, narinas e peito dão leitura da anatomia mesmo de perto.
  for(const lado of [-1,1]){const olho=new Mesh(geometriaQuadrupede('esfera',.045*U,8,6),mE);olho.position.set(lado*.18*U,.08*U,-.17*U);cabG.add(olho);const narina=olho.clone();narina.scale.set(.8,.7,1);narina.position.set(lado*.15*U,-.13*U,.38*U);cabG.add(narina);}
  let j = null; if(opc.joquei){ j = new Group(); j.position.set(0, 1.95 * U, .15 * U); g.add(j);
    const tronco = new Mesh(geometriaQuadrupede('caixaSuave',.42*U,.6*U,.32*U,2,.09*U), new MeshStandardMaterial({ color: opc.joquei.blusa, roughness: .7 })); tronco.position.y = .3 * U; tronco.rotation.x = .7; j.add(tronco);
    const cabeca = new Mesh(geometriaQuadrupede('esfera',.15 * U, 8, 6), new MeshStandardMaterial({ color: 0xd9b38c })); cabeca.position.set(0, .62 * U, .3 * U); j.add(cabeca);
    const bon = new Mesh(geometriaQuadrupede('esfera',.17 * U, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), new MeshStandardMaterial({ color: opc.joquei.bone })); bon.position.copy(cabeca.position); bon.position.y += .03 * U; j.add(bon);
    for(const sx of [-1, 1]){ const perna = new Mesh(geometriaQuadrupede('caixa',.14 * U, .5 * U, .16 * U), new MeshStandardMaterial({ color: 0xeeeae0 })); perna.position.set(sx * .3 * U, -.05 * U, .05 * U); perna.rotation.x = -1; j.add(perna); } }
  if(j)for(const sx of [-1,1]){const br=new Mesh(geometriaQuadrupede('cilindro',.065*U,.055*U,.52*U,8),j.children[0].material);br.position.set(sx*.24*U,.30*U,.33*U);br.rotation.x=-.9;j.add(br);}
  if(opc.carga){ const pano = new Mesh(geometriaQuadrupede('caixa',.85 * U, .12 * U, 1.1 * U), new MeshStandardMaterial({ color: 0x7c3a2a })); pano.position.set(0, 1.9 * U, 0); g.add(pano);
    for(const sx of [-1, 1]){ const f = new Mesh(geometriaQuadrupede('caixa',.38 * U, .55 * U, .8 * U), new MeshStandardMaterial({ color: sx > 0 ? 0xb8a27a : 0xa08a62, roughness: 1 })); f.position.set(sx * .58 * U, 1.65 * U, 0); g.add(f); } }
  g.name="quadrupede";g.scale.setScalar(e); g.traverse(o => { if(o.isMesh) o.castShadow = true; });
  let passo=Math.random()*Math.PI*2,tempo=0;
  function anima(dt,vel){const v=Math.abs(vel)/U;tempo+=dt;passo+=v*dt*(v>8?1.5:v>2?2.0:2.8);const amp=v>8?.75:v>.15?.34:0;
    const fases=v>8?[0,.6,Math.PI,Math.PI+.6]:v>2?[0,Math.PI,Math.PI,0]:[0,Math.PI,Math.PI*.5,Math.PI*1.5];
    pernas.forEach((p,i)=>{const a=passo+fases[i];p.rotation.x=Math.sin(a)*amp;joelhos[i].rotation.x=Math.max(0,-Math.sin(a))*(v>8?.8:.42)*(amp>0?1:0);});
    if(j)j.position.y=1.95*U+(v>.15?Math.abs(Math.sin(passo))*(v>8?.12:.04)*U:0);
    cabG.rotation.x+=((v<.15?.75:0)-cabG.rotation.x)*(1-Math.exp(-dt*2));rabo.rotation.z=Math.sin(tempo*1.6)*.10;
  }
  return{g,pernas,joelhos,j,anima,dispose(){g.removeFromParent();const geos=new Set(),mats=new Set();g.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);}});geos.forEach(g=>{if(!g.userData.compartilhada)g.dispose();});mats.forEach(m=>m.dispose());}};

}

export function criarHipica(M){return consome(prepararHipica(M));}
export function* prepararHipica(M){
  const { cen } = M, G = new Group(), Y = (x, z) => cen.relevo(x, z);
  M.preparacao?.grupos.push(G);
  const u = M.zonas && M.zonas.S && M.zonas.S.urbano && M.zonas.S.urbano.find(q => /santana/i.test(q.nome)), T = (u && u.T) || [0, 0];
  const mundo = ([la, lo]) => { const p = latLonParaMundo(la, lo); return [p[0] + T[0], p[1] + T[1]]; };
  const A = mundo(RAIA.linha[0]), B = mundo(RAIA.linha[1]), Lw = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / Lw, tz = (B[1] - A[1]) / Lw, nx = -tz, nz = tx;
  const Lm = Lw / U, W = RAIA.larguraM * U, yaw = Math.atan2(tx, tz);
  const P = (s, o) => [A[0] + tx * s + nx * o, A[1] + tz * s + nz * o];                                      // s = ao longo da raia (u, 0 = chegada), o = lateral (u)
  const geos = new Map(), add = (cor, g) => { if(!geos.has(cor)) geos.set(cor, []); geos.get(cor).push(g); };
  const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), sc = new Vector3(), po = new Vector3();
  const caixa = (cor, s, o, h, comp, larg, alt, giro = 0) => { const [x, z] = P(s, o); const g = new BoxGeometry(larg, alt, comp); e.set(0, yaw + giro, 0); q.setFromEuler(e); po.set(x, Y(x, z) + h + alt / 2, z); sc.set(1, 1, 1); m4.compose(po, q, sc); g.applyMatrix4(m4); add(cor, g); };
  const colisores = [];

  /* pista de terra (fita que acompanha o relevo) */
  { const pos = [], idx = []; const N = Math.ceil(Lm / 4); for(let i = 0; i <= N; i++){ const s = Lw * i / N; for(const o of [-W / 2, W / 2]){ const [x, z] = P(s, o); pos.push(x, Y(x, z) + .12, z); } if(i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(0x9b7b55, g);
    /* faixa de grama gasta entre a pista e a cerca */
    for(const lado of [-1, 1]){ const p2 = [], i2 = []; for(let i = 0; i <= N; i++){ const s = Lw * i / N; for(const o of [lado * W / 2, lado * (W / 2 + 2.2 * U)]){ const [x, z] = P(s, o); p2.push(x, Y(x, z) + .1, z); } if(i){ const k = i * 2; i2.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
      const g2 = new BufferGeometry(); g2.setAttribute("position", new Float32BufferAttribute(p2, 3)); g2.setIndex(i2); g2.computeVertexNormals(); add(0x8a8a52, g2); } }

  /* cercas brancas dos dois lados: postes a cada 3 m + 2 réguas */
  const cAlt = RAIA.cercaAltM * U, oc = W / 2 + 2.4 * U;
  for(const lado of [-1, 1]){ for(let s = 0; s <= Lw; s += 3 * U){if(Math.round(s/(3*U))%24===0)yield {fase:'cercas'}; caixa(0xf2efe6, s, lado * oc, 0, .16 * U, .16 * U, cAlt); }
    for(let s = 0; s < Lw; s += 12 * U){ const comp = Math.min(12 * U, Lw - s); for(const h of [.45, 1.0]) caixa(0xf6f3ea, s + comp / 2, lado * oc, h * U, comp, .1 * U, .14 * U); } }

  /* tapume alto de tábuas (atrás do público, lado norte) perto da chegada */
  const oTap = oc + 9 * U, compTap = Math.min(RAIA.tapumeCompM * U, Lw);
  for(let s = 0; s < compTap; s += .32 * U){if(Math.round(s/(.32*U))%24===0)yield {fase:'tapumes'}; const tom = [0xd9d4c4, 0xcfc8b6, 0xe3ddcc][Math.floor(s / (.32 * U)) % 3]; caixa(tom, s + .15 * U, oTap, 0, .3 * U, .1 * U, RAIA.tapumeAltM * U * (.96 + .08 * ((s * 7.3) % 1))); }
  for(const h of [.6, 2.2]) caixa(0xb7ae98, compTap / 2, oTap - .1 * U, h * U, compTap, .08 * U, .18 * U);

  /* poste de chegada listrado (preto e branco) + espelho */
  for(let k = 0; k < 8; k++) caixa(k % 2 ? 0x161616 : 0xf4f4f0, 0, oc + .6 * U, k * .45 * U, .3 * U, .3 * U, .45 * U);
  caixa(0xf4f4f0, 0, oc + .6 * U, 3.6 * U, .9 * U, .1 * U, .9 * U);

  /* torre dos juízes (casinha de madeira sobre pilares) do outro lado, na chegada */
  { const o = -(oc + 5 * U); for(const [ds, dd] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) caixa(0x5b4128, ds * U, o + dd * U, 0, .3 * U, .3 * U, 3.2 * U);
    caixa(0xe8dcc0, 0, o, 3.2 * U, 3.2 * U, 3.2 * U, 2.4 * U); caixa(0x6f2a20, 0, o, 5.6 * U, 3.8 * U, 3.8 * U, .3 * U); caixa(0x23282c, 0, o + 1.62 * U, 4.1 * U, 2.2 * U, .05 * U, .9 * U);
    const [x, z] = P(0, o); colisores.push({ x0: x - 2 * U, x1: x + 2 * U, z0: z - 2 * U, z1: z + 2 * U, peca: "torre dos juízes" }); }

  /* arquibancada de madeira (4 degraus) no lado sul, perto da chegada */
  { const o0 = -(oc + 3.5 * U), comp = 34 * U; for(let k = 0; k < 4; k++) caixa(0x7a5a38, 40 * U, o0 - k * 1.1 * U, 0, comp, 1.1 * U, (k + 1) * .55 * U);
    caixa(0x5b4128, 40 * U, o0 - 4.6 * U, 0, comp, .2 * U, 3.6 * U); caixa(0x6f2a20, 40 * U, o0 - 2.4 * U, 3.6 * U, comp + 1 * U, 5.4 * U, .2 * U);
    const [x, z] = P(40 * U, o0 - 2 * U), r = comp / 2; colisores.push({ x0: x - r, x1: x + r, z0: z - r * .25, z1: z + r * .25, peca: "arquibancada" }); }

  yield {fase:'publico'};const publico=yield* prepararPublicoRaia(M,G,{P,Y,oc,yaw});yield {fase:'placas'};

  /* placa RAIA na cabeceira oeste (largada) */
  { const tex = texPlacaHD(512, 160, (c, w, h) => { c.fillStyle = "#3d2a17"; c.fillRect(0, 0, w, h); c.strokeStyle = "#d9c08a"; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = "#f0dca8"; c.textAlign = "center"; c.font = "bold 78px Georgia"; c.fillText("RAIA", w / 2, 96); c.font = "italic 26px Georgia"; c.fillText("corridas de cavalo · 1950", w / 2, 136); });
    const pl = placaLegivel(tex, 5 * U, 1.6 * U, { verso: tex, cor: 0x2a1c0e }); const [x, z] = P(Lw + 6 * U, oc + 3 * U); pl.position.set(x, Y(x, z) + 2.6 * U, z); pl.rotation.y = yaw + Math.PI / 2; G.add(pl);
    for(const d of [-2.3, 2.3]) caixa(0x5b4128, Lw + 6 * U + d * U * Math.cos(0), oc + 3 * U, 0, .25 * U, .25 * U, 2.6 * U); }

  for(const [cor,lista]of geos){yield {fase:'malhas-raia'}; const g = mergeGeometries(lista); lista.forEach(x => x.dispose()); const m = new Mesh(g, new MeshStandardMaterial({ color: cor, roughness: .92 })); m.castShadow = cor !== 0x9b7b55 && cor !== 0x8a8a52; m.receiveShadow = true;if(cor===0x9b7b55||cor===0x8a8a52)m.userData.pisoCaminhavel=true; G.add(m); }

  /* cavalos com jóquei (low-poly) */
  function cavalo(pelo, blusa, bone){ const c = quadrupede({ pelo, joquei: { blusa, bone } }); G.add(c.g); return c; }
  const corredores = [cavalo(0x6b3a1e, 0xc0302a, 0xf2f2f2), cavalo(0x2a1c14, 0x2a4fa0, 0xf2d040)];
  /* REBANHO em volta da hípica (pedido do Lucas): 10 cavalos e 2 mulas. Uns pastam parados; outros andam em dupla ao redor da pista, do lado de fora das cercas. */
  let semR = 2603; const rndR = () => (semR = (semR * 16807) % 2147483647) / 2147483647, entR = (a, b) => a + rndR() * (b - a);
  const PELOS = [0x6b3a1e, 0x2a1c14, 0x8a5a2a, 0xd8d0c0, 0x5a3a28, 0xa86a3a, 0x3a2a20, 0xc9b08a, 0x7a4a2a, 0x4a3020];
  const rebanho = [];
  for(let k = 0; k < 12; k++){yield {fase:'cavalos',unidade:k,total:12}; const mula = k >= 10, q = quadrupede({ pelo: mula ? 0x6a5a4a : PELOS[k], crina: mula ? 0x3a3028 : (k === 3 ? 0xd8d0c0 : 0x1a120c), mula, mancha: !mula && k % 3 === 0 }); G.add(q.g);
    const anda = k % 3 !== 0, lado = k % 2 ? 1 : -1, oo = lado * (oc + entR(14, 34) * U), s0 = entR(.05, .95) * Lw;
    rebanho.push({ q, anda, lado, o: oo, s: s0, dir: rndR() < .5 ? 1 : -1, vel: anda ? entR(1.1, 1.6) * U : 0, t: entR(0, 20), par: anda && k % 3 === 2 ? rebanho[rebanho.length - 1] : null }); }
  // Circuitos fechados, afastados do público: cada dupla mantém a ordem por distância.
  for(const a of rebanho){if(a.par){a.percurso=a.par.percurso;a.dist=a.par.dist-3*U;a.vel=a.par.vel;continue;}
    const pts=[];for(let i=0;i<64;i++){const t=i/64*Math.PI*2;pts.push(P(Lw/2+Math.cos(t)*Math.max(20*U,Lw*.38),a.lado*(oc+29*U)+Math.sin(t)*4*U));}a.percurso=criarPercurso(pts);a.dist=a.s;}
  function poeAnimal(a,dt){const p=a.anda?a.percurso.ponto(a.dist):{x:P(a.s,a.o)[0],z:P(a.s,a.o)[1],yaw:yaw+Math.sin(a.t*.1)};
    a.q.g.position.set(p.x,cen.chao(p.x,p.z,1e9)+.10,p.z);a.q.g.rotation.y=giraPara(a.q.g.rotation.y,p.yaw,dt||1,4);a.q.anima(dt,a.anda&&!a.pausa?a.vel:0);}
  rebanho.forEach(a=>poeAnimal(a,0));
  const pareo=criarPareo(Lm,{galope:RAIA.velGaloteM,trote:RAIA.velTroteM,cerca:oc/U}),S=pareo.S;
  function poeCorrida(c,k,dt){const q=corredores[k],[x,z]=P(c.s*U,c.o*U),dx=tx*Math.cos(c.yaw)+nx*Math.sin(c.yaw),dz=tz*Math.cos(c.yaw)+nz*Math.sin(c.yaw);
    q.g.position.set(x,cen.chao(x,z,1e9)+.12,z);q.g.rotation.y=giraPara(q.g.rotation.y,Math.atan2(dx,dz),dt||1,10);
    const h0=cen.chao(x-dx*U,z-dz*U,1e9),h1=cen.chao(x+dx*U,z+dz*U,1e9);q.g.rotation.x=Math.max(-.18,Math.min(.18,-Math.atan2(h1-h0,2*U)));q.anima(dt,c.v*U);}
  S.cavalos.forEach((c,k)=>poeCorrida(c,k,0));
  function tick(dt,J){
    if(!J||Math.hypot(J.x-(A[0]+B[0])/2,J.z-(A[1]+B[1])/2)>Lw*1.4+300*U)return;
    dt=Math.min(dt,.25);for(const a of rebanho){a.t+=dt;if(a.anda){if(a.par){a.dist=a.par.dist-3*U;a.pausa=a.par.pausa;}else if(a.pausa)a.pausa=Math.max(0,a.pausa-dt);else{a.dist+=a.vel*dt;if(rndR()<dt*.025)a.pausa=entR(3,8);}}poeAnimal(a,dt);}
    pareo.tick(dt);S.cavalos.forEach((c,k)=>poeCorrida(c,k,dt));
    for(const e of pareo.eventos.splice(0)){if(e.tipo==='largada')M.terminal?.msg('info','Raia: foi dada a largada!');else{S.festaAte=S.t+6;M.terminal?.msg('info','Raia: chegou na frente o '+(e.vencedor===0?'alazão de blusa vermelha':'preto de blusa azul')+'!');}}
    publico.tick(dt,J,S,corredores);
  }
  colisores.forEach(k => cen.colisores.push(k));
  /* sem capim/samambaia/árvore na pista, entre as cercas, no público e na arquibancada: faixa de ±(cerca + 16 m) ao longo da raia */
  const VB = M.vegetacao && M.vegetacao.base, faixa = oc + 16 * U, semMato = (x, z) => { const dx = x - A[0], dz = z - A[1], s = dx * tx + dz * tz, o = dx * nx + dz * nz; return s > -42 * U && s < Lw + 42 * U && Math.abs(o) < faixa; };
  if(VB && VB.excluir){ VB.excluir.push(semMato);if(M.vegetacao.solicitaRegeneracao)M.vegetacao.solicitaRegeneracao();else try{ ["capim", "samambaias", "arvores"].forEach(k => { const p = M.vegetacao[k]; if(p && p.regenera) p.regenera(); }); }catch(err){ console.warn("raia: mato", err); } }
  const dispose = () => { publico.dispose();corredores.forEach(q=>q.dispose());rebanho.forEach(a=>a.q.dispose());colisores.forEach(k => { const i = cen.colisores.indexOf(k); if(i >= 0) cen.colisores.splice(i, 1); }); if(VB && VB.excluir){ const i = VB.excluir.indexOf(semMato); if(i >= 0) VB.excluir.splice(i, 1); } G.traverse(o => { if(o.geometry&&!o.geometry.userData.compartilhada) o.geometry.dispose(); }); };
  return { g: G, tick, dispose, S, chegada: A, largada: B, rebanho,corredores,publico,pareo };
}

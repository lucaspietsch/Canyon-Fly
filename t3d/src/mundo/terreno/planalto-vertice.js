import { BufferGeometry, Float32BufferAttribute } from "three";
import { biomaCampo, ruidoCampo, suaviza, hashCampo, CORES_CAMPO, COR_MATA } from "./campos-perfil.js";
import { ALT_CHAO_M } from "./relevo-fortaleza.js";
import { VERTICE } from "../../visual-config.js";

/* ============================================================================================================
   PLANALTO EM VOLTA DO VÉRTICE DO FORTALEZA: cor do campo, abertura da malha sob a estrada e capões.
   A mesma função de cor pinta o planalto e a faixa moldada da estrada: as duas malhas se encontram sem emenda visível.
   ============================================================================================================ */
const U = 2.94, mistura = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** cor do campo no ponto; h = altura (u) sobre o chão do recebimento; dTerra = distância ao planalto do parque (u); dBeira = distância à beira da área (u): lá as manchas ficam iguais às dos campos vizinhos */
export function corDoPlanalto(x, z, h, dTerra, dBeira = 1e9){
  const V = VERTICE, esc = 1 - suaviza((ALT_CHAO_M + h / U - 780) / 150), k = .88 + ruidoCampo(x / (30 * U), z / (30 * U), 21) * .24;
  const manchas = V.manchas + (1 - V.manchas) * (1 - suaviza(dBeira / V.beiraU)), seco = ruidoCampo(x / (90 * U), z / (90 * U), 37) * V.capimSeco;
  const campo = mistura(mistura(mistura(CORES_CAMPO.campo, V.corSeca, seco), CORES_CAMPO[biomaCampo(x, z)], manchas), COR_MATA, esc).map(v => v * k);
  const perto = Math.max(1 - suaviza(dTerra / V.transicaoParqueU), suaviza((x - V.transicaoLeste[0]) / (V.transicaoLeste[1] - V.transicaoLeste[0])));     // 1 = capim claro do parque
  return perto <= 0 ? campo : mistura(campo, V.capimParque.map(v => v * (.92 + (k - .88) * .7)), perto);
}

/** tira da malha (sem índice) os triângulos com os três cantos dentro da faixa, ou com dois cantos e o centro (um canto só do lado de fora deixava a ponta do triângulo sobre a pista): ali entra a faixa moldada da estrada */
export function tiraTriangulos(ge, dentro){
  const A = ge.attributes, n = A.position.count, fica = []; for(let i = 0; i < n; i += 3){ let k = 0; for(let j = 0; j < 3; j++) if(dentro(A.position.getX(i + j), A.position.getZ(i + j))) k++; const meio = (e) => (e(i) + e(i + 1) + e(i + 2)) / 3; if(k < 2 || (k === 2 && !dentro(meio(v => A.position.getX(v)), meio(v => A.position.getZ(v))))) fica.push(i); }
  const o = new BufferGeometry(); for(const [nome, a] of Object.entries(A)){ const s = a.itemSize * 3, v = new Float32Array(fica.length * s); fica.forEach((i, q) => v.set(a.array.subarray(i * a.itemSize, i * a.itemSize + s), q * s)); o.setAttribute(nome, new Float32BufferAttribute(v, a.itemSize)); }
  return o;
}

/** capões de araucária e mata nos campos do vértice (polígonos de mata: as árvores, o LOD e a colisão são os do sistema de árvores) */
export function capoesPlanalto(cen, livre){
  const C = cen.campo, K = VERTICE.capoes, o = []; if(!C.NORTE_POLI) return o;
  for(let i = Math.floor(-14000 / K.passoU); i <= Math.floor(K.xMax / K.passoU); i++) for(let j = Math.floor(-12000 / K.passoU); j <= Math.floor(2000 / K.passoU); j++){
    const x = (i + .15 + .7 * hashCampo(i, j, 61)) * K.passoU, z = (j + .15 + .7 * hashCampo(i, j, 62)) * K.passoU, bio = biomaCampo(x, z);
    if(hashCampo(i, j, 63) > (bio === "floresta" ? K.chanceMata : bio === "campo" ? K.chanceCampo : 0)) continue;
    const R = (K.raioM[0] + (K.raioM[1] - K.raioM[0]) * hashCampo(i, j, 64)) * U, giro = hashCampo(i, j, 65) * Math.PI, pts = [];
    for(let a = 0; a < 14; a++){ const t = a / 14 * Math.PI * 2, r = R * (.72 + .5 * hashCampo(i * 14 + a, j, 66)), px = Math.cos(t) * r * 1.35, pz = Math.sin(t) * r * .85; pts.push([x + px * Math.cos(giro) - pz * Math.sin(giro), z + px * Math.sin(giro) + pz * Math.cos(giro)]); }
    if(!livre(x, z, R * 1.7) || pts.some(p => !C.emPoli(C.NORTE_POLI, p[0], p[1]))) continue;
    const X = pts.map(p => p[0]), Z = pts.map(p => p[1]); o.push({ nome: "capão do planalto", tipo: "mata", pts, bb: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], gerado: true });
  }
  return o;
}

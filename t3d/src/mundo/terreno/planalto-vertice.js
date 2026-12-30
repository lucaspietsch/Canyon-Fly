import { BufferGeometry, Float32BufferAttribute } from "three";
import { biomaCampo, ruidoCampo, suaviza, CORES_CAMPO, COR_MATA } from "./campos-perfil.js";
import { ALT_CHAO_M } from "./relevo-fortaleza.js";
import { VERTICE, RECEBIMENTO } from "../../visual-config.js";
import { classeEm, MATA, ROCHA } from "./mascara-fortaleza.js";

/* ============================================================================================================
   PLANALTO EM VOLTA DO VÉRTICE DO FORTALEZA: cor do campo e abertura da malha sob a estrada.
   A mesma função de cor pinta o planalto e a faixa moldada da estrada: as duas malhas se encontram sem emenda visível.
   ============================================================================================================ */
const U = 2.94, mistura = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** cor do campo no ponto; h = altura (u) sobre o chão do recebimento; dBeira = distância à beira da área (u): lá as manchas ficam iguais às dos campos vizinhos */
export function corDoPlanalto(x, z, h, dBeira = 1e9){
  const V = VERTICE, esc = 1 - suaviza((ALT_CHAO_M + h / U - 780) / 150), k = .88 + ruidoCampo(x / (30 * U), z / (30 * U), 21) * .24;
  const manchas = V.manchas + (1 - V.manchas) * (1 - suaviza(dBeira / V.beiraU)), seco = ruidoCampo(x / (90 * U), z / (90 * U), 37) * V.capimSeco;
  /* campo nativo do Fortaleza: palha e oliva, como no recebimento; na beira da área volta a cor dos campos vizinhos */
  const nativo = mistura(RECEBIMENTO.corPalha, RECEBIMENTO.corOliva, suaviza((ruidoCampo(x / 210, z / 210, 41) * .6 + ruidoCampo(x / 520, z / 520, 43) * .4 - .28) / .45)).map(v => v * (k + .06));
  const verde = mistura(mistura(mistura(CORES_CAMPO.campo, V.corSeca, seco), CORES_CAMPO[biomaCampo(x, z)], manchas), COR_MATA, esc).map(v => v * k);
  return mistura(verde, nativo, suaviza(dBeira / V.beiraU));
}

/** tira da malha (sem índice) os triângulos com os três cantos dentro da faixa, ou com dois cantos e o centro (um canto só do lado de fora deixava a ponta do triângulo sobre a pista): ali entra a faixa moldada da estrada */
export function tiraTriangulos(ge, dentro){
  const A = ge.attributes, n = A.position.count, fica = []; for(let i = 0; i < n; i += 3){ let k = 0; for(let j = 0; j < 3; j++) if(dentro(A.position.getX(i + j), A.position.getZ(i + j))) k++; const meio = (e) => (e(i) + e(i + 1) + e(i + 2)) / 3; if(k < 2 || (k === 2 && !dentro(meio(v => A.position.getX(v)), meio(v => A.position.getZ(v))))) fica.push(i); }
  const o = new BufferGeometry(); for(const [nome, a] of Object.entries(A)){ const s = a.itemSize * 3, v = new Float32Array(fica.length * s); fica.forEach((i, q) => v.set(a.array.subarray(i * a.itemSize, i * a.itemSize + s), q * s)); o.setAttribute(nome, new Float32BufferAttribute(v, a.itemSize)); }
  return o;
}

/** a cor da faixa moldada da estrada: a do planalto com a máscara (mata e rocha) misturada na conta, porque a faixa não usa o shader do campo */
export function corComMascara(cor, x, z){
  let m = 0, r = 0; for(const [a, b] of [[0, 0], [15, 15], [-15, 15], [15, -15], [-15, -15]]){ const c = classeEm(x + a, z + b); if(c === MATA) m += .2; else if(c === ROCHA) r += .2; }
  return mistura(mistura(cor, [.19, .175, .155], r * .8), [.039, .062, .025], m * .9);
}

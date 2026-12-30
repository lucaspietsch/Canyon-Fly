import { DataTexture, RGFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping, Vector3 } from "three";
import { MASCARA_FORTALEZA as G, MASCARA_FORTALEZA_B64 } from "../dados/mascara-fortaleza.js";
import { mundoParaLatLon } from "../resgate/kml.js";

/* ============================================================================================================
   MÁSCARA DE COBERTURA DO FORTALEZA: mata, campo, rocha, solo (10 m), na grade lat/lon da fonte.
   É a única autoridade sobre onde nasce árvore dentro da área do Fortaleza (planalto e vale). Fora da área nada muda.
   Para corrigir: data/mascaras/correcao-fortaleza.json + tools/topografo/gera_mascara.py.
   ============================================================================================================ */
export const MATA = 0, CAMPO = 1, ROCHA = 2, SOLO = 3, PIXEL_M = 8.7;
/* a conversão jogo → lat/lon é linear: três pontos dão a matriz jogo → pixel */
const px = (x, z) => { const [la, lo] = mundoParaLatLon(x, z); return [(lo - G.lon0) / G.dlon, (G.lat0 - la) / G.dlat]; };
const [o, ex, ez] = [px(0, 0), px(1e4, 0), px(0, 1e4)], A = [(ex[0] - o[0]) / 1e4, (ez[0] - o[0]) / 1e4, o[0], (ex[1] - o[1]) / 1e4, (ez[1] - o[1]) / 1e4, o[1]];
export const paraPixel = (x, z) => [A[0] * x + A[1] * z + A[2], A[3] * x + A[4] * z + A[5]];
export const paraMundo = (i, j) => { const d = A[0] * A[4] - A[1] * A[3], a = i - A[2], b = j - A[5]; return [(a * A[4] - b * A[1]) / d, (b * A[0] - a * A[3]) / d]; };

let M = null, dist = null, TOPO = null;                                                    // TOPO: a máscara como o planalto do jogo a usa (ver ajustaBorda)
function dados(){
  if(M) return M; const s = atob(MASCARA_FORTALEZA_B64), m = new Uint8Array(G.nx * G.nz); let k = 0, v = 0, d = 0;
  for(let i = 0; i < s.length; i++){ const c = s.charCodeAt(i); v += (c & 127) * 2 ** d; if(c & 128){ d += 7; continue; } const n = Math.floor(v / 4); m.fill(v & 3, k, k + n); k += n; v = d = 0; }
  if(k !== m.length) throw new Error("máscara do Fortaleza incompleta"); return (M = m);
}
/**
 * A borda do jogo fica até ~50 m para dentro do vão real em alguns trechos: ali a fonte mostra a encosta (mata ou parede), não o campo de cima.
 * Onde o DEM já está `quedaM` abaixo do planalto do jogo, ou já inclina como encosta, o topo recebe a classe do planalto real mais próximo. A leitura do vale não muda.
 * relevo = o devolvido por criarRelevoFortaleza; dem(x, z) em metros.
 */
export function ajustaBorda(relevo, dem, quedaM = 5, alcanceU = 520, decliveMax = .32){
  const m = dados(), { nx, nz } = G, R = relevo.G, falso = new Uint8Array(m.length), fila = [], feitos = []; TOPO = m.slice(); dist = null; let n = 0;
  for(let j = 0, k = 0; j < nz; j++) for(let i = 0; i < nx; i++, k++){ const [x, z] = paraMundo(i, j), a = Math.round((x - R.x0) / R.passo), b = Math.round((z - R.z0) / R.passo); if(a < 0 || b < 0 || a >= R.nx || b >= R.nz) continue;
    const q = b * R.nx + a; if(relevo.dist[q] > alcanceU + 150) continue; if(relevo.dist[q] > alcanceU){ if(relevo.tipo[q]){ falso[k] = 2; fila.push(k); } continue; }
    if(!relevo.tipo[q] && relevo.dist[q] > 90) continue; const e = 45, vao = !relevo.tipo[q] || m[k] === ROCHA || relevo.altM(relevo.planalto(x, z)) - dem(x, z) > quedaM || Math.hypot(dem(x + e, z) - dem(x - e, z), dem(x, z + e) - dem(x, z - e)) * 2.94 / (2 * e) > decliveMax; if(vao) falso[k] = 1; else { falso[k] = 2; fila.push(k); } }
  for(let q = 0; q < fila.length; q++){ const k = fila[q], i = k % nx; for(const v of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if(v >= 0 && v < m.length && falso[v] === 1){ falso[v] = 2; TOPO[v] = TOPO[k]; feitos.push(v); fila.push(v); } }
  /* o mais próximo desenha faixas retas até a borda: a maioria da vizinhança (~45 m), três vezes, devolve um contorno natural */
  for(let it = 0; it < 3; it++){ const L = TOPO.slice(); for(const k of feitos){ let mata = 0, t = 0; for(let b = -5; b <= 5; b++) for(let a = -5; a <= 5; a++){ const v = k + b * nx + a; if(a * a + b * b > 27 || v < 0 || v >= L.length || falso[v] !== 2) continue; t++; mata += L[v] === MATA; } TOPO[k] = mata * 2 > t ? MATA : CAMPO; } }
  for(const k of feitos) n += TOPO[k] !== m[k];
  return n;
}
/** classe no ponto do jogo (vale = true: leitura direta da fonte, para o fundo e as encostas), ou -1 fora da grade */
export function classeEm(x, z, vale = false){ const i = Math.round(A[0] * x + A[1] * z + A[2]), j = Math.round(A[3] * x + A[4] * z + A[5]); return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -1 : (vale || !TOPO ? dados() : TOPO)[j * G.nx + i]; }

/** distância (m, até ~250) de um ponto de mata até a beira da mancha */
export function dentroDaMataM(x, z){
  if(!dist){ const m = TOPO || dados(), { nx, nz } = G; dist = new Uint8Array(m.length); for(let k = 0; k < m.length; k++) dist[k] = m[k] === MATA ? 80 : 0;                              // terços de pixel (chamfer 3-4)
    const p = (k, a, c) => { const v = dist[a] + c; if(v < dist[k]) dist[k] = v; };
    for(let j = 1; j < nz - 1; j++) for(let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) if(dist[k]){ p(k, k - 1, 3); p(k, k - nx, 3); p(k, k - nx - 1, 4); p(k, k - nx + 1, 4); }
    for(let j = nz - 2; j > 0; j--) for(let i = nx - 2, k = j * nx + i; i > 0; i--, k--) if(dist[k]){ p(k, k + 1, 3); p(k, k + nx, 3); p(k, k + nx + 1, 4); p(k, k + nx - 1, 4); } }
  const i = Math.round(A[0] * x + A[1] * z + A[2]), j = Math.round(A[3] * x + A[4] * z + A[5]); return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? 0 : dist[j * G.nx + i] / 3 * PIXEL_M;
}

/** textura (R = mata, G = rocha) e as duas linhas da matriz jogo → uv, para os shaders do campo */
let tex = null;
export function texturaMascara(){
  if(tex) return tex; const m = TOPO || dados(), d = new Uint8Array(m.length * 2); for(let k = 0; k < m.length; k++){ if(m[k] === MATA) d[k * 2] = 255; else if(m[k] === ROCHA) d[k * 2 + 1] = 255; }
  tex = new DataTexture(d, G.nx, G.nz, RGFormat, UnsignedByteType); tex.magFilter = tex.minFilter = LinearFilter; tex.wrapS = tex.wrapT = ClampToEdgeWrapping; tex.unpackAlignment = 1; tex.needsUpdate = true; return tex;
}
export const UV_MASCARA = [new Vector3(A[0] / G.nx, A[1] / G.nx, (A[2] + .5) / G.nx), new Vector3(A[3] / G.nz, A[4] / G.nz, (A[5] + .5) / G.nz)];

/** imagem da mata para o mapa (canvas) */
let img = null;
export function imagemMata(cor = [46, 118, 46, 165]){
  if(img || typeof document === "undefined") return img; const c = document.createElement("canvas"); c.width = G.nx; c.height = G.nz; const x = c.getContext("2d"), I = x.createImageData(G.nx, G.nz), m = TOPO || dados();
  for(let k = 0; k < m.length; k++) if(m[k] === MATA) I.data.set(cor, k * 4); x.putImageData(I, 0, 0); return (img = c);
}
export const TAMANHO_MASCARA = [G.nx, G.nz];

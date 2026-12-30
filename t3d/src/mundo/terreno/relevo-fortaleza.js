import { RELEVO_FORTALEZA as G, RELEVO_FORTALEZA_B64 } from "../dados/relevo-fortaleza.js";
import { leitoPlanalto } from "./rio-fortaleza.js";

/* ============================================================================================================
   RELEVO REAL DO CÂNION FORTALEZA
   As altitudes vêm do DEM do projeto (data/terrain), já amostradas na grade do jogo por tools/gera_relevo_fortaleza.py.
   Daqui saem as duas superfícies usadas por TUDO (malha, colisão, mata, paredões, rio, tirolesa):
     • planalto(x, z)  altura do campo em cima da borda;
     • vale(x, z)      altura do fundo e das encostas dentro do vão.
   As duas em unidades do jogo, relativas ao chão do recebimento (1 m = 2,94 u, na vertical e na horizontal: sem exagero).
   Por que duas: a célula do DEM (30 m) borra a parede vertical em ~70 m para cada lado. Nessa faixa o planalto continua a altura
   medida terra adentro, o vale continua a medida vão adentro, e a parede de basalto liga os dois na linha da borda do KML.
   ============================================================================================================ */

export const ALT_CHAO_M = 1032.35;                     // altitude do chão do recebimento no jogo: o mesmo nível de referência da estrada e da cidade (estrada.altRef)
const U = 2.94;
const sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

let bruto = null;
function decodifica(){
  if(bruto) return bruto; const s = atob(RELEVO_FORTALEZA_B64), n = s.length >> 1, a = new Int16Array(n);
  for(let i = 0; i < n; i++){ const v = s.charCodeAt(i * 2) | (s.charCodeAt(i * 2 + 1) << 8); a[i] = v > 32767 ? v - 65536 : v; }
  return (bruto = a);
}
/* leitura da grade em triângulos, com a mesma diagonal das malhas (a, c, b)(b, c, d): o que se pisa é o que se vê */
const leitor = (g) => (x, z) => {
  const fx = Math.max(0, Math.min(G.nx - 1.0001, (x - G.x0) / G.passo)), fz = Math.max(0, Math.min(G.nz - 1.0001, (z - G.z0) / G.passo)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * G.nx + i;
  const a = g[k], b = g[k + 1], c = g[k + G.nx], d = g[k + G.nx + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};
/** altitude do DEM (m) num ponto do jogo */
export const demFortaleza = (x, z) => { const g = decodifica(); return leitor(g)(x, z) / G.escala; };

const densa = (pts, passo) => { const o = []; for(let i = 0; i < pts.length - 1; i++){ const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); for(let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } o.push(pts[pts.length - 1]); return o; };

/**
 * sul, norte: (x, z) → bool (dentro do planalto) · distBorda: (x, z) → u até a linha da borda · rios: [{ pts, deságua? }] na ordem em que a água corre (o principal primeiro)
 * peso: (x, z) → 0–1, quanto do relevo real vale no planalto (0 nas áreas construídas à mão) · pads: [{ x0, x1, z0, z1, margem }] áreas niveladas (deck)
 */
export function criarRelevoFortaleza({ sul, norte, distBorda, rios, peso, pads = [], pico = null, riosTopo = [] }){
  const D = decodifica(), { nx, nz, passo, x0, z0 } = G, N = nx * nz, X = (i) => x0 + i * passo, Z = (j) => z0 + j * passo;
  const P = new Float32Array(N), V = new Float32Array(N), tipo = new Uint8Array(N), dist = new Float32Array(N);       // tipo: 1 sul · 2 norte · 0 vão
  for(let j = 0, k = 0; j < nz; j++) for(let i = 0; i < nx; i++, k++){ const x = X(i), z = Z(j); tipo[k] = sul(x, z) ? 1 : norte(x, z) ? 2 : 0; dist[k] = distBorda(x, z); }
  const alt = (k) => (D[k] / G.escala - ALT_CHAO_M) * U;
  const decl = (i, j) => { const a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(nz - 1, j + 1); return Math.hypot((alt(j * nx + b) - alt(j * nx + a)) / ((b - a) * passo), (alt(d * nx + i) - alt(c * nx + i)) / ((d - c) * passo)); };
  /* preenche os nós sem medida confiável com a continuação suave dos vizinhos (Laplace) */
  const completa = (g, valido, quer) => {
    const fila = [], feito = Uint8Array.from(valido); for(let k = 0; k < N; k++) if(valido[k]) fila.push(k);
    for(let q = 0; q < fila.length; q++){ const k = fila[q], i = k % nx; for(const n of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if(n >= 0 && n < N && !feito[n] && quer[n]){ feito[n] = 1; g[n] = g[k]; fila.push(n); } }
    const L = []; for(let k = 0; k < N; k++) if(!valido[k] && quer[k] && feito[k]) L.push(k);
    for(let it = 0; it < 80; it++) for(const k of L){ const i = k % nx; let s = 0, n = 0; if(i > 0 && feito[k - 1]){ s += g[k - 1]; n++; } if(i < nx - 1 && feito[k + 1]){ s += g[k + 1]; n++; } if(k >= nx && feito[k - nx]){ s += g[k - nx]; n++; } if(k + nx < N && feito[k + nx]){ s += g[k + nx]; n++; } if(n) g[k] += (s / n - g[k]) * 1.3; }
  };
  /* ---- planalto: mede onde há terra firme e o terreno não é a parede borrada (declive < 35 %) ---- */
  { const ok = new Uint8Array(N), quer = new Uint8Array(N); for(let k = 0; k < N; k++){ const terra = tipo[k] > 0; quer[k] = terra || dist[k] < 260 ? 1 : 0; if(terra && dist[k] > 40 && decl(k % nx, (k / nx) | 0) < .35){ ok[k] = 1; P[k] = alt(k); } }
    completa(P, ok, quer); }
  /* ---- vale: mede a mais de 70 m da borda ---- */
  { const ok = new Uint8Array(N), quer = new Uint8Array(N); for(let k = 0; k < N; k++){ quer[k] = tipo[k] === 0 || dist[k] < 420 ? 1 : 0; if(tipo[k] === 0 && dist[k] > 205){ ok[k] = 1; V[k] = alt(k); } }
    completa(V, ok, quer); }
  for(const p of pads){ let s = 0, n = 0; for(let k = 0; k < N; k++){ const x = X(k % nx), z = Z((k / nx) | 0); if(x >= p.x0 - 1 && x <= p.x1 + 1 && z >= p.z0 - 1 && z <= p.z1 + 1){ s += alt(k); n++; } }
    const h = p.altM !== undefined ? (p.altM - ALT_CHAO_M) * U : s / n; p.h = h;
    for(let k = 0; k < N; k++){ const x = X(k % nx), z = Z((k / nx) | 0), d = Math.hypot(Math.max(p.x0 - x, 0, x - p.x1), Math.max(p.z0 - z, 0, z - p.z1)); if(d < p.margem) P[k] = h + (P[k] - h) * sst(0, p.margem, d); } }

  /* ---- rios: a cota sempre desce no sentido da água ---- */
  const lerV = leitor(V);
  const R = rios.map(r => { const L = densa(r.pts, 40), h = L.map(([x, z]) => { let m = Infinity; for(let dx = -120; dx <= 120; dx += 60) for(let dz = -120; dz <= 120; dz += 60) m = Math.min(m, lerV(x + dx, z + dz)); return m; });
    return { L, h, r }; });
  const nivelEm = (o, x, z) => { let m = Infinity, h = 0; for(let i = 0; i < o.L.length; i++){ const d = (o.L[i][0] - x) ** 2 + (o.L[i][1] - z) ** 2; if(d < m){ m = d; h = o.h[i]; } } return { d: Math.sqrt(m), h }; };
  R.forEach((o, n) => {
    const { h } = o; for(let i = 1; i < h.length; i++) h[i] = Math.min(h[i], h[i - 1] - .05);
    for(let it = 0; it < 6; it++) for(let i = 1; i < h.length - 1; i++) h[i] = (h[i - 1] + h[i] * 2 + h[i + 1]) / 4;                 // média mantém a descida
    if(n > 0){ const fim = nivelEm(R[0], ...o.L[o.L.length - 1]).h; for(let i = 0; i < h.length; i++) h[i] = Math.max(h[i], fim + (h.length - 1 - i) * .05); }   // o afluente chega na cota do rio principal
  });
  for(let n = R.length - 1; n >= 0; n--) for(let k = 0; k < N; k++){ if(tipo[k] && dist[k] > 420) continue; const q = nivelEm(R[n], X(k % nx), Z((k / nx) | 0)); if(q.d >= 520) continue;
    if(q.d <= 155) V[k] = q.h; else V[k] = Math.max(q.h, Math.min(V[k], q.h + (q.d - 155) * 1.1 + Math.max(0, V[k] - q.h) * sst(155, 520, q.d))); }

  /* ---- áreas construídas à mão ---- */
  for(let k = 0; k < N; k++){ P[k] *= peso(X(k % nx), Z((k / nx) | 0), tipo[k]);
    if(dist[k] < 420) V[k] = Math.min(V[k], P[k] - 9); }                                                                              // a borda fica sempre acima do pé da parede
  /* leito dos rios sobre o planalto: várzea rasa que só desce e termina na cota da borda, sem mudar a altura da queda */
  for(const L of riosTopo){ const p0 = leitor(P), D = densa(L, 40), h = leitoPlanalto(D.map(q => p0(q[0], q[1])));
    for(let k = 0; k < N; k++){ if(!tipo[k]) continue; const x = X(k % nx), z = Z((k / nx) | 0); let m = Infinity, c = 0; for(let i = 0; i < D.length; i++){ const d = (D[i][0] - x) ** 2 + (D[i][1] - z) ** 2; if(d < m){ m = d; c = h[i]; } } const d = Math.sqrt(m); if(d < 380) P[k] = c + (P[k] - c) * sst(75, 380, d); } }
  const chaoP = leitor(P), topo = pico && pico(chaoP), planalto = topo ? (x, z) => chaoP(x, z) + topo.delta(x, z) : chaoP, vale = leitor(V);
  return { planalto, pico: topo, vale, P, V, tipo, dist, G, rios: R, pads, nivelRio: (n, x, z) => nivelEm(R[n], x, z).h, altM: (h) => ALT_CHAO_M + h / U };
}

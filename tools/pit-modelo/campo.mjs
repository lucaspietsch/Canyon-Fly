/* Motor de modelagem: campos de distância (volume) → malha contínua (surface nets) → simplificação.
   Unidades em metros. Cada função de campo recebe (x,y,z) e devolve distância (negativa = dentro). */
import { MeshoptSimplifier } from "meshoptimizer";
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c);
  if(k0 < 1e-6) return -Math.min(rx, ry, rz); const a2 = a / rx, b2 = b / ry, c2 = c / rz; return k0 * (k0 - 1) / Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2); };
export const cone = (x, y, z, A, B, r1, r2) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h); };
export const caixa = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };

const h3 = (i, j, k) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function ruido(x, y, z){ const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(i, j, k), h3(i + 1, j, k), u), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); }

export function grad(f, x, y, z, e = .0015){ const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; }
/** leva um ponto até a superfície f = off */
export function projeta(f, p, off = 0, n = 12){ let [x, y, z] = p; for(let i = 0; i < n; i++){ const d = f(x, y, z) - off; if(Math.abs(d) < 2e-5) break; const g = grad(f, x, y, z), s = clamp(d / Math.max(g[3], .4), -.03, .03); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; } return [x, y, z]; }

/** campo → malha contínua. caixaLim = [x0,y0,z0,x1,y1,z1], h = passo da grade */
export function malha(f, L, h, { eps } = {}){
  const nx = Math.ceil((L[3] - L[0]) / h) + 1, ny = Math.ceil((L[4] - L[1]) / h) + 1, nz = Math.ceil((L[5] - L[2]) / h) + 1, V = new Float32Array(nx * ny * nz), B = 6, id = (i, j, k) => i + nx * (j + ny * k);
  for(let k0 = 0; k0 < nz; k0 += B) for(let j0 = 0; j0 < ny; j0 += B) for(let i0 = 0; i0 < nx; i0 += B){
    const i1 = Math.min(nx, i0 + B), j1 = Math.min(ny, j0 + B), k1 = Math.min(nz, k0 + B), c = f(L[0] + (i0 + B / 2) * h, L[1] + (j0 + B / 2) * h, L[2] + (k0 + B / 2) * h), longe = Math.abs(c) > h * B * 1.9;
    for(let k = k0; k < k1; k++) for(let j = j0; j < j1; j++) for(let i = i0; i < i1; i++) V[id(i, j, k)] = longe ? c : f(L[0] + i * h, L[1] + j * h, L[2] + k * h); }
  const mapa = new Map(), P = [], I = [];
  for(let k = 0; k < nz - 1; k++) for(let j = 0; j < ny - 1; j++) for(let i = 0; i < nx - 1; i++){
    let n = 0, sx = 0, sy = 0, sz = 0; const o = id(i, j, k), s0 = V[o] < 0; let misto = false;
    for(let c = 1; c < 8 && !misto; c++) if((V[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny] < 0) !== s0) misto = true;
    if(!misto) continue;
    for(let c = 0; c < 8; c++) for(let b = 0; b < 3; b++){ if(c >> b & 1) continue; const d = c | 1 << b, a0 = V[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny], a1 = V[o + (d & 1) + (d >> 1 & 1) * nx + (d >> 2) * nx * ny];
      if((a0 < 0) === (a1 < 0)) continue; const t = a0 / (a0 - a1); sx += (c & 1) + (b === 0 ? t : 0); sy += (c >> 1 & 1) + (b === 1 ? t : 0); sz += (c >> 2) + (b === 2 ? t : 0); n++; }
    mapa.set(o, P.length / 3); P.push(L[0] + (i + sx / n) * h, L[1] + (j + sy / n) * h, L[2] + (k + sz / n) * h);
  }
  const face = (a, b, c, d, inv) => { if([a, b, c, d].some(v => v === undefined)) return; inv ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for(let k = 1; k < nz - 1; k++) for(let j = 1; j < ny - 1; j++) for(let i = 1; i < nx - 1; i++){ const o = id(i, j, k), s = V[o] < 0, X = 1, Y = nx, Z = nx * ny, m = (d) => mapa.get(o - d);
    if((V[o + X] < 0) !== s) face(m(Y + Z), m(Z), m(0), m(Y), !s);
    if((V[o + Y] < 0) !== s) face(m(X + Z), m(X), m(0), m(Z), !s);
    if((V[o + Z] < 0) !== s) face(m(X + Y), m(Y), m(0), m(X), !s); }
  return ajusta({ p: new Float32Array(P), i: new Uint32Array(I) }, f, h, eps);
}
/* encosta os vértices na superfície (devolve as quinas) e tira a normal do próprio campo */
function ajusta(M, f, h, eps = h * .6){ const N = new Float32Array(M.p.length);
  for(let v = 0; v < M.p.length; v += 3){ for(let t = 0; t < 2; t++){ const d = f(M.p[v], M.p[v + 1], M.p[v + 2]), g = grad(f, M.p[v], M.p[v + 1], M.p[v + 2], h * .3), s = clamp(d / Math.max(g[3], .5), -h * .5, h * .5) * .9; M.p[v] -= g[0] * s; M.p[v + 1] -= g[1] * s; M.p[v + 2] -= g[2] * s; }
    const g = grad(f, M.p[v], M.p[v + 1], M.p[v + 2], eps); N[v] = g[0]; N[v + 1] = g[1]; N[v + 2] = g[2]; }
  M.n = N; return M; }

/** reduz para ~tri triângulos guardando a silhueta e o relevo (normais) */
export function simplifica(M, tri, peso = .6){
  if(M.i.length / 3 <= tri) return M;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(M.i, M.p, 3, M.n, 3, [peso, peso, peso], null, Math.floor(tri) * 3, 1, []);
  return compacta({ p: M.p, n: M.n, i: idx });
}
export function compacta(M){ const novo = new Int32Array(M.p.length / 3).fill(-1), P = [], N = [], I = new Uint32Array(M.i.length); let c = 0;
  for(let q = 0; q < M.i.length; q++){ const v = M.i[q]; if(novo[v] < 0){ novo[v] = c++; P.push(M.p[v * 3], M.p[v * 3 + 1], M.p[v * 3 + 2]); N.push(M.n[v * 3], M.n[v * 3 + 1], M.n[v * 3 + 2]); } I[q] = novo[v]; }
  return { p: new Float32Array(P), n: new Float32Array(N), i: I }; }

/* CAPACETE DE RESGATE do Pit: casco laranja, entradas de ar pretas, faixas preta e vermelha. Desenho próprio, sem marca nem texto. */
import { smin, smax, elip, ss, clamp } from "./campo.mjs";
export const LIM = [-.125, 1.655, -.155, .125, 1.862, .150];
/* casca externa: abaulada, com nervura larga no topo e uma dobra suave sobre as têmporas */
const F = (x, y, z) => { const a = Math.abs(x); let d = elip(a, y, z, 0, 1.722, -.008, .1035, .1165, .1255); d = smax(d, y - 1.8395 + a * a * 1.2 + (z + .01) ** 2 * .9, .02); d -= .0030 * ss(.040, .030, a) * ss(1.775, 1.80, y); return d - .0018 * ss(.004, 0, Math.abs(y - 1.748 - .12 * z) - .004) * ss(.05, .09, a); };
/* borda de baixo: aba curta na testa, sobe em arco sobre a orelha e desce na nuca */
const borda = (x, z) => { const o = ss(.052, .006, Math.abs(z + .004)) * ss(.05, .08, Math.abs(x)); return 1.719 + .10 * Math.max(0, z - .05) + .030 * o - .034 * ss(-.045, -.10, z); }, corte = (x, y, z) => borda(x, z) - y;
export function casco(x, y, z){ const f = F(x, y, z), aba = .006 * ss(.012, .001, y - borda(x, z)) * ss(.05, .10, z); let d = smax(f - aba, -(f + .0115), .003); d = smax(d, corte(x, y, z), .005); return smax(d, -Math.max(entrada(x, y, z) + .0008, -(f + .0032)), .002); }
export const forro = (x, y, z) => { const f = F(x, y, z); return smax(smax(f + .0105, -(f + .0185), .003), corte(x, y, z) - .003, .003); };
export const aro = (x, y, z) => { const f = F(x, y, z), aba = .007 * ss(.05, .10, z); return Math.hypot(f + .0055 - aba, corte(x, y, z) * .9) - .0064; };
/* entradas de ar: painel trapezoidal no topo-frente e um de cada lado, com colmeia */
const topo = (x, y, z) => { const a = Math.abs(x); return y < 1.79 ? 1 : Math.max(a - .030 - .012 * ss(.06, .0, z), z - .066, -.012 - z); }, lado = (x, y, z) => { const a = Math.abs(x), u = z + .022, v = y - 1.783 - .10 * u; return a < .055 ? 1 : Math.max(Math.abs(u) - .034 + .35 * Math.abs(v), Math.abs(v) - .0145 - .10 * u); }, baixoL = (x, y, z) => { const a = Math.abs(x), u = z + .010, v = y - 1.7605 - .10 * u; return a < .055 ? 1 : Math.max(Math.abs(u) - .026, Math.abs(v) - .0045 + .05 * u); };
const entrada = (x, y, z) => Math.min(topo(x, y, z), lado(x, y, z));
/* painel liso com três frisos rebaixados: a esta distância lê melhor que uma colmeia recortada */
export const entradas = (x, y, z) => { const f = F(x, y, z), t = topo(x, y, z) < .004, e = Math.min(entrada(x, y, z), baixoL(x, y, z)), d = smax(smax(f - .0012, -(f + .0060), .001), e, .003); const u = t ? z : y - .10 * (z + .022), m = t ? topo(x, y, z) + .006 : lado(x, y, z) + .005; return smax(d, -Math.max(Math.abs(((u * 1000 + 700) % 7) - 3.5) * .001 - .0011, m, -(f + .0018)), .0008); };
const adesivo = (x, y, z, m, h) => { const f = F(x, y, z); return smax(smax(f - h, -(f + .003), .0008), m, .0008); }, faixaM = (x, y, z) => { const ang = Math.atan2(Math.abs(x), z + .01), v = y - 1.7555 - .02 * Math.max(0, z); return Math.max(Math.abs(v) - .0150, (ang - 1.12) * .1, .012 - z); };
export const faixaPreta = (x, y, z) => adesivo(x, y, z, faixaM(x, y, z), .0024);
export const faixaVermelha = (x, y, z) => { const ang = Math.atan2(Math.abs(x), z + .01), v = y - 1.7555 - .02 * Math.max(0, z); return adesivo(x, y, z, Math.max(Math.abs(v) - .0068, Math.abs(ang - .74) * .1 - .026, .012 - z), .0032); };
void smin; void clamp;

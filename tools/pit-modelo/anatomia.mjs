/* Formas do Pit: corpo, rosto, roupa e equipamento, como campos de distância. Metros, olhando para +Z, pose em A. */
import { clamp, mix, ss, smin, smax, elip, cone, caixa, ruido } from "./campo.mjs";

/* articulações do lado esquerdo (+X); o direito é o espelho */
export const J = { quadril: [0, 1.0, 0], coluna: [0, 1.10, -.005], coluna1: [0, 1.23, -.012], peito: [0, 1.36, -.018], pescoco: [0, 1.52, -.022], cabeca: [0, 1.61, -.008],
  clavicula: [.03, 1.47, -.01], ombro: [.183, 1.452, -.018], cotovelo: [.3845, 1.2505, -.022], punho: [.563, 1.070, .004],
  coxa: [.095, .95, 0], joelho: [.107, .53, .012], tornozelo: [.112, .115, -.022], dedos: [.122, .035, .10] };
const { ombro: S, cotovelo: C, punho: W, coxa: H, joelho: K, tornozelo: T } = J;
const uni = (a, b) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l, l]; };
export const dBraco = uni(S, C), dAnte = uni(C, W);
const ao = (x, y, z, A, d) => (x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2];

/* ---------- corpo ---------- */
export function tronco(x, y, z){ const a = Math.abs(x);
  let d = elip(a, y, z, 0, 1.345, -.012, .163, .185, .112);
  d = smin(d, elip(a, y, z, 0, 1.15, .002, .146, .17, .104), .06);
  d = smin(d, elip(a, y, z, 0, .985, -.006, .165, .125, .115), .07);
  d = smin(d, cone(a, y, z, [.0, 1.545, -.035], [.155, 1.468, -.025], .05, .052), .06);
  d = smin(d, elip(a, y, z, .078, 1.365, .066, .085, .062, .042), .04);
  d = smin(d, elip(a, y, z, .115, 1.30, -.045, .06, .13, .062), .05);
  d = smin(d, elip(a, y, z, .078, .935, -.062, .085, .085, .075), .05);
  return d + .006 * ss(.03, 0, a) * ss(-.02, -.1, z) * ss(1.0, 1.15, y) * ss(1.5, 1.4, y); }
export function bracos(x, y, z){ const a = Math.abs(x);
  let d = elip(a, y, z, S[0] + .004, S[1] - .004, S[2], .062, .064, .062);
  d = smin(d, cone(a, y, z, S, C, .053, .042), .03);
  d = smin(d, elip(a, y, z, mix(S[0], C[0], .5), mix(S[1], C[1], .5), S[2] + .016, .05, .05, .036), .04);
  d = smin(d, cone(a, y, z, C, W, .043, .030), .02);
  return smin(d, cone(a, y, z, [mix(C[0], W[0], .12), mix(C[1], W[1], .12), C[2]], [mix(C[0], W[0], .4), mix(C[1], W[1], .4), C[2]], .046, .038), .03); }
export function pernas(x, y, z){ const a = Math.abs(x);
  let d = cone(a, y, z, H, K, .087, .058);
  d = smin(d, elip(a, y, z, .10, .78, .022, .075, .17, .078), .05);
  d = smin(d, cone(a, y, z, K, T, .055, .040), .03);
  d = smin(d, elip(a, y, z, .110, .385, -.032, .052, .125, .05), .04);
  return smin(d, elip(a, y, z, .107, .535, .042, .042, .05, .03), .03); }

/* dobras de tecido: cristas de ruído esticadas ao longo de um eixo, mais fortes perto das juntas */
const crista = (n) => { const v = 1 - Math.abs(2 * n - 1); return v * v; };
export const cfg = { dobras: 1 };
function dobraBraco(a, y, z){ const t = ao(a, y, z, S, dBraco), env = .35 + .9 * Math.exp(-(((t - .285) / .09) ** 2)) + .5 * Math.exp(-(((t - .5) / .06) ** 2)) + .5 * Math.exp(-((t / .07) ** 2));
  const u = a * .7071 + y * .7071; return .0085 * env * (crista(ruido(t * 24 + 3 * ruido(u * 12, z * 12, 4), u * 9 + 7, z * 11 + 2)) - .45); }
function dobraTronco(x, y, z){ const env = .35 + .9 * ss(1.24, 1.05, y) + .5 * ss(.10, .17, Math.abs(x)) * ss(1.25, 1.38, y);
  return .0075 * env * (crista(ruido(x * 9 + 20, y * 21 + 5 * ruido(x * 8 + 3, y * 5, z * 8), z * 9 + 11)) - .45); }
function dobraPerna(x, y, z){ const s = Math.sign(x) * 5, env = .3 + 1.0 * Math.exp(-(((y - .52) / .08) ** 2)) + 1.1 * Math.exp(-(((y - .20) / .06) ** 2)) + .75 * Math.exp(-(((y - .86) / .07) ** 2));
  return .0092 * env * (crista(ruido(x * 11 + s, y * 21 + 4 * ruido(x * 9 + s, y * 6, z * 9 + 1), z * 11 + 5)) - .45); }

/* ---------- roupa ---------- */
export function jaqueta(x, y, z){ const a = Math.abs(x);
  const tr = tronco(x, y, z) - .013 - .009 * Math.exp(-(((y - 1.075) / .035) ** 2)) + (y < 1.03 ? .004 : 0) * ss(1.05, 1.02, y) - cfg.dobras * dobraTronco(x, y, z);
  const br = bracos(x, y, z) - .0125 - cfg.dobras * dobraBraco(a, y, z);
  let d = smin(tr, br, .035);
  const tp = ao(a, y, z, W, dAnte);
  d = smax(d, a > .4 ? tp + .012 : -1, .006);                                                                                   // punho
  d = smax(d, .962 - y, .008);                                                                                                  // barra
  const rp = Math.hypot(x, (z + .018 - (y - 1.5) * .12) * .96), gola = Math.max(Math.abs(rp - .074 - (y - 1.5) * .10) - .0055, Math.abs(y - 1.525 + z * .18) - .040);
  const aberta = a - .016 - Math.max(0, y - 1.49) * .55;                                                                        // gola aberta na frente
  d = smax(d, -(rp - .066), .008); d = smin(d, z > 0 ? smax(gola, -aberta, .006) : gola, .012);
  let capuz = elip(x, y, z + .55 * (y - 1.47), 0, 1.478, -.112, .108, .062, .040); capuz = smax(capuz, -elip(x, y, z, 0, 1.545, -.085, .07, .042, .040), .014);
  return smin(d, capuz - cfg.dobras * .006 * crista(ruido(x * 16, y * 34, z * 14)), .016); }
export function calca(x, y, z){ const a = Math.abs(x);
  let d = smin(tronco(x, y, z) - .009 + ss(1.06, .98, y) * .0, pernas(x, y, z) - .0145 - .006 * ss(.50, .28, y), .03);
  d -= cfg.dobras * dobraPerna(x, y, z);
  const lx = a - .188 + (.72 - y) * .035; let bolso = caixa(lx, y, z, 0, .715, -.004, .017, .083, .062, .010), aba = caixa(lx, y, z, .003, .786, -.004, .018, .022, .066, .007);
  bolso = Math.max(bolso, -(caixa(Math.abs(lx), y, z + .004, .02, .70, 0, .0045, .07, .004, .001)));                              // prega do bolso
  d = smin(d, Math.min(bolso, aba), .008);
  const jo = Math.max(caixa(a, y, z, .107, .525, .07, .052, .085, .06, .02)); d -= .0032 * ss(.004, -.004, jo);                  // reforço do joelho
  d = smax(d, y - 1.03, .01); return smax(d, .135 - y - .012 * (z > 0 ? 1 : 0), .012); }
export const punhoLaranja = (x, y, z) => { const a = Math.abs(x), t = ao(a, y, z, W, dAnte); return smax(smax(jaqueta(x, y, z) - .0035, -(jaqueta(x, y, z) + .004), .003), a > .4 ? Math.abs(t + .040) - .015 : .1, .004); };
/* painel laranja da frente, costurado por cima da jaqueta */
export const larguraPainel = (y) => y < 1.40 ? mix(.098, .134, ss(1.02, 1.38, y)) : mix(.134, .088, ss(1.40, 1.50, y));
export const painel = (x, y, z) => { const j = jaqueta(x, y, z), a = Math.abs(x); let m = a - larguraPainel(y); m = smax(m, y - 1.492, .02); m = smax(m, 1.018 - y, .01); m = Math.max(m, .02 - z);
  const cost = .0018 * Math.exp(-(((m + .010) / .0025) ** 2)) + .0022 * Math.exp(-((((y - 1.345) + a * .25) / .0022) ** 2)); return smax(smax(j - .0068 - .010 * ss(.040, .005, a) * ss(1.19, 1.13, y) + cost, -(j + .004), .003), m, .005); };

/* bloco laranja das costas */
export const painelCostas = (x, y, z) => { const j = jaqueta(x, y, z), a = Math.abs(x); let m = a - mix(.112, .142, ss(1.10, 1.34, y)); m = smax(m, y - 1.385 - a * .10, .02); m = smax(m, 1.075 - y, .01); m = Math.max(m, z + .02);
  const cost = .0018 * Math.exp(-(((m + .010) / .0025) ** 2)) + .0020 * Math.exp(-((((y - 1.24)) / .0022) ** 2)); return smax(smax(j - .0068 - .010 * ss(.040, .005, a) * ss(1.19, 1.13, y) + cost, -(j + .004), .003), m, .005); };

/* forro laranja da gola */
export const forroGola = (x, y, z) => { const a = Math.abs(x), rp = Math.hypot(x, (z + .018 - (y - 1.5) * .12) * .96), g = Math.max(Math.abs(rp - .0672 - (y - 1.5) * .10) - .0028, Math.abs(y - 1.529 + z * .18) - .039); return z > 0 ? smax(g, -(a - .013 - Math.max(0, y - 1.49) * .55), .003) : g; };

/* ---------- mãos (luvas) ---------- */
const N = [.7071, .7071, 0], D = dAnte, e = (o, d, n, z) => [o[0] + D[0] * d + N[0] * n, o[1] + D[1] * d + N[1] * n, o[2] + D[2] * d + z];
const DEDOS = [[.029, .078, .0098, .036, .026, .022], [.0095, .083, .0102, .040, .029, .023], [-.0105, .080, .0098, .037, .027, .022], [-.029, .071, .0088, .030, .021, .019]].map(([z, d, r, l1, l2, l3], i) => {
  const b = e(W, d, 0, z), curva = .30 + i * .07, seg = [b]; let ang = curva * .7, q = b; for(const l of [l1, l2, l3]){ q = [q[0] + (D[0] * Math.cos(ang) - N[0] * Math.sin(ang)) * l, q[1] + (D[1] * Math.cos(ang) - N[1] * Math.sin(ang)) * l, q[2] + z * .06]; seg.push(q); ang += curva * 1.25; } return { r, seg }; });
const POL = [e(W, .022, -.006, .020), e(W, .050, -.018, .046), e(W, .080, -.026, .056), e(W, .103, -.031, .056)];
export function luva(x, y, z){ const a = Math.abs(x); if(a < .4) return .4 - a + .05;
  const n = (a - W[0]) * N[0] + (y - W[1]) * N[1], t = ao(a, y, z, W, D), pz = z - W[2] - D[2] * t;
  let d = caixa(t, n, pz, .046, 0, .0, .043, .0165, .042, .0155);
  d = smin(d, cone(a, y, z, e(W, -.035, 0, 0), e(W, .02, 0, 0), .0365, .029), .018);
  let dd = 1; for(const f of DEDOS) for(let s = 0; s < 3; s++) dd = Math.min(dd, cone(a, y, z, f.seg[s], f.seg[s + 1], f.r - s * .0006, f.r - (s + 1) * .0006));
  d = smin(d, dd, .008); let p = 1; for(let s = 0; s < 3; s++) p = smin(p, cone(a, y, z, POL[s], POL[s + 1], .0155 - s * .0018, .0137 - s * .0018), .004);
  d = smin(d, p, .012);
  d -= .0018 * ss(.003, -.003, Math.max(Math.abs(t - .052) - .024, Math.abs(pz) - .031, -n));                                    // reforço no dorso
  d -= .0022 * ss(.0025, -.0025, Math.abs(t + .004) - .010);                                                                    // tira do punho
  return smax(d, -.034 - t, .006); }

/* ---------- botas ---------- */
const pe2 = (a, z) => { const cx = .112 + .010 * ss(-.05, .12, z); return smin(smin(Math.hypot(a - .110, z + .042) - .040, Math.hypot(a - .121, z - .085) - .049, .10), Math.hypot(a - .121, z - .137) - .040, .05) + (cx - cx); };
export function bota(x, y, z){ const a = Math.abs(x);
  let d = cone(a, y, z, [T[0], .27, -.024], [T[0], .10, -.026], .058, .050);
  d = smin(d, cone(a, y, z, [.110, .062, -.040], [.119, .058, .085], .043, .044), .045);
  d = smin(d, elip(a, y, z, .121, .050, .125, .045, .042, .058), .03);
  d = smin(d, cone(a, y, z, [.113, .125, .010], [.119, .080, .085], .036, .030), .03);
  d -= .0026 * ss(.004, -.004, .118 - z + (y - .05) * .3) + .0024 * ss(.004, -.004, z + .045 - (y - .06) * .2) * ss(.13, .10, y);    // biqueira e contraforte
  d -= .0035 * ss(.006, -.006, Math.abs(y - .262) - .010);
  return smax(smax(d, .026 - y, .004), y - .275, .006); }
export function sola(x, y, z){ const a = Math.abs(x); let d = smax(pe2(a, z) - .006 + (y < .012 ? .0015 : 0), Math.abs(y - .0185) - .0165, .004);
  const s = Math.abs(((z + 10) % .022) - .011) - .0036; d = Math.max(d, -Math.max(s, y - .008, .020 - Math.abs(a - .116)));
  return smax(d, -Math.max(Math.abs(z - .012) - .018 + y * .5, y - .010), .004); }

/* ---------- cabeça ---------- */
export function cabeca(x, y, z){ const a = Math.abs(x);
  let d = elip(a, y, z, 0, 1.726, -.012, .0765, .086, .098);
  d = smin(d, elip(a, y, z, 0, 1.672, .014, .0635, .092, .074), .035);
  d = smin(d, cone(a, y, z, [.054, 1.628, -.004], [.014, 1.594, .058], .021, .021), .035);
  d = smin(d, elip(a, y, z, 0, 1.592, .066, .021, .016, .017), .02);
  d = smin(d, elip(a, y, z, .046, 1.674, .056, .021, .015, .019), .025);
  d = smin(d, cone(a, y, z, [.012, 1.712, .085], [.050, 1.714, .066], .0105, .009), .016);
  d = smax(d, -elip(a, y, z, .0315, 1.694, .099, .019, .0125, .022), .014);
  d = smin(d, cone(a, y, z, [0, 1.706, .083], [0, 1.668, .101], .0085, .0100), .012);
  d = smin(d, elip(a, y, z, 0, 1.6600, .1050, .0098, .0092, .0118), .007);
  d = smin(d, elip(a, y, z, .0110, 1.6572, .0950, .0070, .0070, .0100), .006);
  d = smax(d, -elip(a, y, z, .0068, 1.6500, .1015, .0040, .0048, .0062), .003);
  const lz = .0885 - a * a * 9; d = smin(d, elip(a, y, z, 0, 1.6335, lz - .003, .024, .0052, .0080), .005);
  d = smin(d, elip(a, y, z, 0, 1.6235, lz - .004, .021, .0062, .0088), .005);
  d = smax(d, -elip(a, y, z, 0, 1.6288, lz + .006, .026, .0014, .0085), .002);
  /* pálpebras */
  let olho = Math.hypot(a - .0315, y - 1.694, z - .0705) - .0143; olho = smax(olho, -(elip(a, y, z, .0315, 1.6935, .086, .0128, .0052, .014)), .002); d = smin(d, olho, .005);
  /* orelha */
  const oy = y - 1.683, oz = z + .010 + oy * .25, ox = a - .0775 - Math.max(0, -oz) * .42; let o = elip(ox, oy, oz, 0, 0, 0, .0095, .0315, .0185); o = smax(o, -elip(ox, oy, oz, .009, .003, .002, .0085, .0185, .0100), .004); o = smin(o, elip(ox, oy, oz, .002, -.004, .010, .006, .007, .005), .004);
  d = smin(d, o, .006);
  let p = cone(a, y, z, [0, 1.47, -.026], [0, 1.615, -.016], .0585, .054); p = smin(p, cone(a, y, z, [.018, 1.49, .030], [.058, 1.635, -.022], .010, .010), .02); p = smin(p, elip(a, y, z, 0, 1.553, .036, .010, .012, .010), .012);
  return smin(d, p, .022); }
/* barba, cabelo e sobrancelha: "espessura" de pelo sobre a pele; onde ela some, o pelo mergulha na pele e a borda fica natural */
export function espessuraPelo(x, y, z){ const a = Math.abs(x);
  const frente = ss(-.02, .03, z), topo = mix(1.672, 1.6485 + a * .16, frente) + .004 * (ruido(x * 90, 3, z * 90) - .5);
  let b = ss(0, .020, topo - y) * ss(1.545, 1.572, y + z * .16) * ss(-.032, -.008, z);
  const boca = Math.hypot(a / .0225, (y - 1.6272) / .0088); b *= z > .05 ? ss(.86, 1.12, boca) : 1;
  b *= 1 - (z > .05 ? ss(.012, .009, a) * ss(1.644, 1.650, y) : 0);
  const queixo = Math.exp(-(((y - 1.592) / .026) ** 2)) * ss(.0, .06, z), barba = b * (.0060 + .0085 * queixo + .0015 * ss(.03, .07, z));
  const cab = ss(1.632, 1.665, y - (z + .05) * .25) * ss(.024, .006, z - Math.max(0, y - 1.70) * .55) * mix(.0028, .0075, ss(1.675, 1.712, y)), orel = ss(.004, .014, Math.hypot(y - 1.683, z + .012) - .026);
  const costeleta = ss(.012, .004, Math.abs(z - .010)) * ss(1.655, 1.675, y) * .0045;
  const sob = ss(.0078, .0032, Math.abs(y - (1.7150 + a * .05 - Math.max(0, a - .044) * .42))) * ss(.007, .012, a) * ss(.060, .049, a) * ss(.04, .055, z) * .0053;
  const fio = (ruido(x * 330, y * 60 + z * 40, z * 330) - .5) * .0045 + (ruido(x * 130, y * 34, z * 130) - .5) * .004;
  const m = Math.max(barba, cab * orel, costeleta * orel, sob); return m > .0006 ? m + fio * Math.min(1, m / .005) - .0012 : -.004; }
export const pelo = (x, y, z) => { const c = cabeca(x, y, z); return smax(c - espessuraPelo(x, y, z), -(c + .006), .002); };

/* capacete de resgate */
const corte = (y, z) => (1.7265 + .13 * z + .10 * Math.max(0, z - .06)) - y;
const cascoF = (x, y, z) => { const a = Math.abs(x); let d = elip(a, y, z, 0, 1.728, -.010, .1035, .112, .1235); d -= .0036 * ss(.022, .016, a) * ss(1.76, 1.79, y) + .0028 * ss(.006, 0, Math.abs(a - .060) - .010) * ss(1.765, 1.785, y); return d; };
export function casco(x, y, z){ const a = Math.abs(x), f = cascoF(x, y, z); let d = smax(f, -(f + .0125), .003);
  const aba = .010 * ss(.014, 0, Math.abs(corte(y, z) + .004)) * ss(.05, .11, z); d = smax(d - aba * .6, corte(y, z), .005);
  for(const [ax, z0, z1, r] of [[.036, .020, .070, .0062], [.037, -.070, -.022, .0062], [.078, -.050, .020, .0058]]){ const t = clamp(z, z0, z1); d = smax(d, -Math.max(Math.hypot(a - ax, z - t) - r, 1.765 - y), .003); }
  return d; }
export const aroCasco = (x, y, z) => { const f = cascoF(x, y, z), c = corte(y, z); return Math.hypot(f + .004, Math.max(0, Math.abs(c) - .003)) - .0074; };
/* cavidade do capuz: ali o tecido é o forro laranja */
export const dentroCapuz = (x, y, z) => elip(x, y, z, 0, 1.545, -.085, .076, .049, .047);
const adesivo = (x, y, z, m) => { const f = cascoF(x, y, z); return smax(smax(f - .0011, -(f + .003), .001), m, .001); };
export const marcaVerm = (x, y, z) => { const a = Math.abs(x); return adesivo(x, y, z, Math.max(Math.abs(a - .060 + (y - 1.762) * .3) - .013, Math.abs(y - 1.762) - .008, .03 - z)); };
export const marcaBranca = (x, y, z) => { const a = Math.abs(x), k = Math.min(Math.max(Math.abs(y - 1.758) - .0032, a - .017), Math.max(Math.abs(y - 1.7675) - .0022, a - .012), Math.max(Math.abs(y - 1.776) - .0032, a - .017)); return adesivo(x, y, z, Math.max(k, .03 - z)); };
/* painéis pretos do capacete: topo/laterais, em relevo de 1 mm */
export const marcaPreta = (x, y, z) => { const a = Math.abs(x), f = cascoF(x, y, z), topo = Math.max(caixa(a, 0, z, 0, 0, -.004, .013, 1, .052, .012), 1.79 - y), lado = Math.max(caixa(z + y * .35 - .612, y, 0, -.012, 1.768, 0, .052, .0085, 1, .008), .055 - a), tras = Math.max(caixa(a, y, 0, 0, 1.765, 0, .040, .014, 1, .010), z + .06); return smax(smax(f - .0011, -(f + .003), .001), Math.min(topo, lado, tras), .001); };
export const forro = (x, y, z) => { const f = cascoF(x, y, z); return smax(smax(f + .011, -(f + .020), .003), corte(y, z) + .003, .003); };

/* cinto do cadeirinha (almofadado) */
export const cinto = (x, y, z) => { cfg.dobras = .3; const j = jaqueta(x, y, z); cfg.dobras = 1; const al = Math.abs(x) > .06 ? .030 : .024; return smax(smax(j - .0135, -(j - .001), .008), Math.abs(y - 1.000) - al, .008); };
export const tudo = (x, y, z) => Math.min(jaqueta(x, y, z), calca(x, y, z), luva(x, y, z), bota(x, y, z), y > 1.4 ? Math.min(cabeca(x, y, z), casco(x, y, z)) : 9);

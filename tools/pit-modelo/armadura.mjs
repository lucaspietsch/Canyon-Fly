/* Armadura do Pit: malha técnica escura por baixo e placas soltas por cima (cada uma com espessura, chanfro, fenda e osso próprio).
   Metros, pose em A, olhando para +Z. u, v = coordenadas "desenroladas" sobre o corpo, em metros. */
import { clamp, mix, ss, smin, smax, elip, cone, caixa, ruido } from "./campo.mjs";
import * as A from "./anatomia.mjs";
const { ombro: S, cotovelo: C, punho: W } = A.J, ao = (x, y, z, P, d) => (x - P[0]) * d[0] + (y - P[1]) * d[1] + (z - P[2]) * d[2], N = [.7071, .7071];

/* ---------- superfícies de apoio ---------- */
const baixo = (x, y, z) => smin(smin(A.tronco(x, y, z), A.pernas(x, y, z), .03), y < .32 ? A.bota(x, y, z) : 9, .02);
export function malhaTecnica(x, y, z){ const a = Math.abs(x);
  let d = smin(baixo(x, y, z), A.bracos(x, y, z), .035) - .009;
  d = smin(d, cone(a, y, z, [0, 1.47, -.026], [0, 1.60, -.016], .066, .060), .02);
  d -= .0022 * ss(.0035, 0, Math.abs(((y * 40 + 100) % 1) - .5) / 40 - .002) * ss(.06, .02, Math.abs(y - 1.53));          // anéis do pescoço
  d = Math.max(d, y - 1.605); return Math.min(d, A.luva(x, y, z), A.sola(x, y, z)); }
export const tudo = (x, y, z) => { let d = malhaTecnica(x, y, z); return y > 1.55 ? Math.min(d, elmo(x, y, z)) : d; };

/* ---------- polígono em (u, v): distância com sinal ---------- */
export function poli(u, v, P){ let d = 1e9, dentro = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = u - ax, wy = v - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1); d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t)); if((ay > v) !== (by > v) && u < ex * (v - ay) / ey + ax) dentro = !dentro; } return dentro ? -d : d; }
const oct = (hu, hv, c, u0 = 0, v0 = 0, incl = 0) => [[-hu + c, hv], [hu - c, hv], [hu, hv - c], [hu - incl, -hv + c], [hu - c - incl, -hv], [-hu + c + incl, -hv], [-hu + incl, -hv + c], [-hu, hv - c]].map(([a, b]) => [a + u0, b + v0]);

/* ---------- mapas do corpo ---------- */
const mTronco = (x, y, z) => [Math.atan2(Math.abs(x), z + .012) * .14, y];                                                   // 0 = frente · ±.22 = lado · .44 = coluna
const mBraco = (x, y, z) => { const a = Math.abs(x), t = ao(a, y, z, S, A.dBraco), n = (a - S[0]) * N[0] + (y - S[1]) * N[1]; return [Math.atan2(z - S[2], n) * .055, t]; };   // 0 = fora
const mAnte = (x, y, z) => { const a = Math.abs(x), t = ao(a, y, z, C, A.dAnte), n = (a - C[0]) * N[0] + (y - C[1]) * N[1]; return [Math.atan2(z - C[2] - A.dAnte[2] * t, n) * .048, t]; };
const mMao = (x, y, z) => { const a = Math.abs(x), t = ao(a, y, z, W, A.dAnte); return [z - W[2] - A.dAnte[2] * t, t]; };
const mPerna = (R, cz = 0) => (x, y, z) => [Math.atan2(Math.abs(x) - .102, z - cz) * R, y];                                 // 0 = frente · + fora · - dentro
const mCoxa = mPerna(.085, .004), mCanela = mPerna(.055, -.008), nMao = (x, y) => (Math.abs(x) - W[0]) * N[0] + (y - W[1]) * N[1];
const volta = (m, meio) => (x, y, z) => { const [u, v] = m(x, y, z); return [Math.abs(u) > meio ? u - Math.sign(u) * meio * 2 : u + 9, v]; };    // lado de dentro / de trás do membro

/* ---------- elmo ---------- */
function elmoF(x, y, z){ const a = Math.abs(x); let d = elip(a, y, z, 0, 1.722, -.008, .1125, .134, .137);
  d = smin(d, cone(a, y, z, [0, 1.63, .030], [0, 1.622, .062], .062, .052), .05);
  d = smax(d, a * .955 + (1.70 - y) * .30 - .1035, .02); d = smax(d, z * .93 + (y - 1.70) * .37 - .1235, .012); d = smax(d, z * .90 + (1.665 - y) * .44 - .1235, .012); d = smax(d, (y - 1.72) * .86 + a * .5 - .1125, .018);
  d = smax(d, -z * .97 + (1.70 - y) * .25 - .1300, .02); return smax(d, 1.560 + Math.max(0, -z + .02) * .20 - y, .008); }
export const elmo = elmoF;
const mElmo = (x, y, z) => [Math.abs(x), y];
const VISOR = [[-.05, 1.741], [.030, 1.737], [.080, 1.752], [.0985, 1.732], [.0945, 1.692], [.062, 1.660], [.026, 1.646], [-.05, 1.643]];

/* ---------- lista de placas ----------
   id, osso (pai), grupo do encaixe, campo de apoio, mapa, polígono, altura da base (off), espessura, abaulado, só = condição extra (metros), luz = contorno aceso */
const f = baixo, b = A.bracos, L = [];
const P = (id, osso, grupo, apoio, mapa, pts, off, esp, o = {}) => L.push({ id, osso, grupo, apoio, mapa, pts, off, esp, abaula: .003, par: true, ...o });
const frente = (x, y, z) => -z + .0, meioT = { par: false };
/* pés */
P("bico", "ToeBase", 0, A.bota, (x, y, z) => [Math.abs(x) - .121, z], oct(.052, .036, .016, 0, .148), .003, .009, { so: (x, y, z) => .030 - y, abaula: .004 });
P("peito_pe", "Foot", 0, A.bota, (x, y, z) => [Math.abs(x) - .117, z], oct(.050, .036, .012, 0, .066), .003, .010, { so: (x, y, z) => .055 - y });
P("calcanhar", "Foot", 0, A.bota, (x, y, z) => [Math.atan2(Math.abs(x) - .112, -z - .02) * .05, y], oct(.062, .040, .014, 0, .078), .003, .009, { so: (x, y, z) => z + .035, luz: 1 });
/* pernas */
P("canela", "Leg", 1, f, mCanela, [[-.050, .462], [.050, .462], [.074, .436], [.066, .300], [.046, .150], [-.046, .150], [-.066, .300], [-.074, .436]], .012, .013, { luz: 1, abaula: .006 });
P("panturrilha", "Leg", 1, f, volta(mCanela, .055 * Math.PI / 2 * 1.02), [[-.074, .462], [.074, .462], [.084, .420], [.062, .160], [-.062, .160], [-.084, .420]], .012, .011);
P("joelho", "Leg", 1, f, mCanela, [[-.032, .600], [.032, .600], [.054, .572], [.054, .500], [.030, .468], [-.030, .468], [-.054, .500], [-.054, .572]], .021, .013, { abaula: .010 });
P("coxa_frente", "UpLeg", 1, f, mCoxa, [[-.066, .852], [.050, .880], [.084, .866], [.080, .690], [.052, .604], [-.050, .604], [-.082, .690], [-.082, .826]], .012, .013, { abaula: .005 });
P("coxa_fora", "UpLeg", 1, f, mCoxa, [[.094, .905], [.150, .925], [.200, .905], [.200, .690], [.168, .600], [.098, .600], [.090, .690]], .013, .013, { luz: 1, abaula: .003 });
P("coxa_tras", "UpLeg", 1, f, volta(mCoxa, .085 * Math.PI / 2 * 1.02), [[-.060, .850], [.054, .850], [.074, .820], [.060, .606], [-.056, .606], [-.076, .690], [-.076, .830]], .012, .011);
/* quadril */
P("cinto_frente", "Hips", 2, f, mTronco, [[-.05, 1.080], [.048, 1.080], [.062, 1.064], [.056, 1.026], [.036, 1.012], [-.05, 1.012]], .014, .015, { ...meioT, so: frente });
P("cinto_lado", "Hips", 2, f, mTronco, [[.074, 1.076], [.260, 1.076], [.268, 1.066], [.268, 1.036], [.255, 1.024], [.082, 1.024], [.068, 1.042]], .013, .011);
P("cinto_tras", "Hips", 2, f, mTronco, [[.282, 1.080], [.50, 1.080], [.50, 1.020], [.296, 1.020], [.280, 1.040]], .014, .013, meioT);
P("pelve", "Hips", 2, f, mTronco, [[-.05, 1.000], [.040, 1.000], [.052, .985], [.026, .925], [-.05, .905]], .013, .012, { ...meioT, so: frente });
P("quadril_lado", "Hips", 2, f, mTronco, [[.150, 1.012], [.290, 1.012], [.300, .996], [.282, .950], [.255, .934], [.178, .934], [.146, .965]], .021, .011, { luz: 1 });
P("gluteo", "Hips", 2, f, mTronco, [[.308, 1.012], [.432, 1.012], [.438, .945], [.404, .888], [.326, .888], [.302, .935]], .013, .011);
/* tronco */
P("abd_baixo", "Spine", 3, f, mTronco, [[.0035, 1.144], [.066, 1.144], [.075, 1.134], [.070, 1.094], [.058, 1.086], [.0035, 1.086]], .012, .011, { so: frente });
P("abd_meio", "Spine1", 3, f, mTronco, [[.0035, 1.204], [.070, 1.204], [.079, 1.194], [.076, 1.160], [.067, 1.150], [.0035, 1.150]], .012, .011, { so: frente });
P("abd_alto", "Spine1", 3, f, mTronco, [[.0035, 1.257], [.076, 1.257], [.083, 1.250], [.083, 1.220], [.073, 1.210], [.0035, 1.210]], .012, .012, { so: frente });
P("lado_baixo", "Spine", 3, f, mTronco, [[.085, 1.156], [.170, 1.172], [.258, 1.172], [.270, 1.155], [.266, 1.086], [.078, 1.086]], .012, .010);
P("lado_alto", "Spine1", 3, f, mTronco, [[.091, 1.256], [.130, 1.257], [.166, 1.268], [.194, 1.300], [.255, 1.300], [.270, 1.280], [.270, 1.182], [.172, 1.182], [.087, 1.166]], .012, .011, { luz: 1 });
P("peito", "Spine2", 3, f, mTronco, [[.008, 1.476], [.052, 1.490], [.116, 1.480], [.158, 1.440], [.182, 1.385], [.184, 1.318], [.160, 1.276], [.128, 1.264], [.026, 1.264], [.008, 1.282]], .013, .016, { so: frente, abaula: .003, plano: true });
P("nucleo", "Spine2", 3, f, mTronco, [[-.05, 1.398], [.014, 1.398], [.027, 1.378], [.021, 1.348], [.008, 1.332], [-.05, 1.332]], .024, .010, { ...meioT, so: frente, luz: 2, abaula: 0 });
P("gola", "Spine2", 3, (x, y, z) => Math.hypot(x, (z + .022) * .95) - .082 - Math.max(0, 1.56 - y) * .30, (x, y, z) => [Math.atan2(Math.abs(x), z + .022) * .088, y], [[.024, 1.528], [.080, 1.552], [.30, 1.582], [.30, 1.520], [.10, 1.500], [.060, 1.486], [.024, 1.478]], .003, .010, { ...meioT, luz: 1 });
/* costas */
P("trapezio", "Spine2", 4, f, (x, y, z) => [Math.abs(x), z], [[.088, .034], [.128, .050], [.160, .030], [.166, -.030], [.150, -.078], [.118, -.096], [.086, -.080]], .012, .012, { so: (x, y, z) => 1.43 - y });
P("omoplata", "Spine2", 4, f, mTronco, [[.232, 1.440], [.340, 1.470], [.380, 1.455], [.380, 1.295], [.340, 1.271], [.276, 1.290], [.206, 1.310], [.200, 1.390]], .012, .012, { luz: 1, so: (x, y, z) => z - .012 });
P("dorsal", "Spine1", 4, f, mTronco, [[.278, 1.282], [.330, 1.264], [.400, 1.264], [.410, 1.246], [.404, 1.176], [.278, 1.176]], .012, .011);
P("lombar", "Spine", 4, f, mTronco, [[.274, 1.168], [.404, 1.168], [.412, 1.156], [.408, 1.086], [.274, 1.086]], .012, .010);
P("coluna_baixa", "Spine", 4, f, mTronco, [[.414, 1.166], [.50, 1.166], [.50, 1.092], [.414, 1.092]], .014, .014, { ...meioT, luz: 1 });
P("coluna_alta", "Spine1", 4, f, mTronco, [[.414, 1.256], [.50, 1.256], [.50, 1.180], [.414, 1.180]], .014, .014, meioT);
P("mochila", "Spine2", 4, null, null, null, 0, 0, { par: false, forma: (x, y, z) => { const a = Math.abs(x); let d = smax(caixa(a, y, z, 0, 1.365, -.158, .074, .092, .030, .012), a * .8 + (1.28 - y) * .55 - .066, .008); d = smax(d, -(caixa(a, y, z, .034, 1.375, -.192, .020, .056, .010, .004)), .003); d = smax(d, -(caixa(a, y, z, 0, 1.365, -.190, .005, .080, .006, .002)), .002);
  return smin(d, cone(a, y, z, [.044, 1.300, -.165], [.050, 1.255, -.170], .022, .027), .008); }, lim: [-.10, 1.21, -.22, .10, 1.48, -.10] });
/* ombros */
P("ombro", "Arm", 5, b, mBraco, [[-.104, -.026], [-.076, -.072], [.076, -.072], [.104, -.026], [.098, .046], [.064, .086], [-.064, .086], [-.098, .046]], .021, .014, { luz: 1, abaula: .010 });
P("ombro_baixo", "Arm", 5, b, mBraco, [[-.084, .058], [.084, .058], [.088, .104], [.062, .126], [-.062, .126], [-.088, .104]], .012, .010);
/* braços */
P("biceps", "Arm", 6, b, mBraco, [[-.066, .132], [.066, .132], [.080, .146], [.072, .216], [.052, .234], [-.052, .234], [-.072, .216], [-.080, .146]], .012, .011);
P("triceps", "Arm", 6, b, volta(mBraco, .055 * Math.PI / 2), [[-.056, .118], [.056, .118], [.060, .205], [.044, .220], [-.044, .220], [-.060, .205]], .012, .008);
P("cotovelo", "ForeArm", 6, b, (x, y, z) => { const [u, v] = mAnte(x, y, z); return [u + .048 * Math.PI / 2 - .012, v]; }, oct(.033, .032, .012, 0, .008), .016, .012, { abaula: .008 });
P("antebraco", "ForeArm", 6, b, mAnte, [[-.056, .046], [.056, .046], [.078, .068], [.070, .160], [.050, .232], [-.050, .232], [-.070, .160], [-.078, .068]], .012, .014, { luz: 1, abaula: .006 });
P("ante_dentro", "ForeArm", 6, b, volta(mAnte, .048 * Math.PI / 2), [[-.052, .070], [.052, .070], [.060, .090], [.042, .226], [-.042, .226], [-.060, .090]], .012, .009);
/* mãos */
P("mao", "Hand", 7, A.luva, mMao, [[-.026, .008], [.026, .008], [.038, .024], [.036, .078], [-.036, .078], [-.038, .024]], .002, .008, { so: (x, y) => .004 - nMao(x, y), luz: 1 });
/* capacete */
const casca = (reg, off, esp, k = .003) => (x, y, z) => { const e = elmoF(x, y, z) - off; return smax(smax(e, -(e + esp), k), reg(x, y, z), k); }, visorM = (x, y, z) => Math.max(poli(Math.abs(x), y, VISOR), .030 - z), LE = [-.13, 1.54, -.17, .13, 1.88, .16];
const vinco = (x, y, z) => { const a = Math.abs(x); return Math.min(Math.abs(a - .046 - Math.max(0, z) * .10), Math.abs(y - 1.775 - z * .10 + a * .2)) - .0016; };
const queixoM = (x, y, z) => Math.max(y - 1.672 - Math.abs(x) * .28, .005 - z);
P("elmo", "Head", 8, null, null, null, 0, 0, { par: false, lim: LE, forma: (x, y, z) => { let d = casca((X, Y, Z) => Math.max(-visorM(X, Y, Z) + .0035, -queixoM(X, Y, Z) + .0025), 0, .013)(x, y, z); return y > 1.70 || z < 0 ? smax(d, -Math.max(vinco(x, y, z), -(elmoF(x, y, z) + .0035)), .002) : d; } });
P("crista", "Head", 8, null, null, null, 0, 0, { par: false, lim: [-.035, 1.72, -.16, .035, 1.88, .12], forma: (x, y, z) => { const e = elmoF(x, y, z); return smax(smax(e - .0045 - .004 * ss(.02, -.09, z), -(e + .003), .002), Math.max(Math.abs(x) - .013 - .012 * ss(.07, -.10, z), 1.752 - y, z - .098 + Math.abs(x) * .8), .004); }, luz: 0 });
P("queixo", "Head", 8, null, null, null, 0, 0, { par: false, lim: LE, forma: (x, y, z) => { let d = casca((X, Y, Z) => Math.max(queixoM(X, Y, Z), -visorM(X, Y, Z) + .0035), .004, .016)(x, y, z); const a = Math.abs(x); return smax(d, -Math.max(Math.abs((a * .8 + y - 1.606)) - .0045, a - .030, .05 - z, Math.abs(((a * 100 + 50) % 1.4) - .7) - .40), .002); } });
P("viseira", "Head", 8, null, null, null, 0, 0, { par: false, lim: LE, mat: "Viseira", forma: casca((x, y, z) => visorM(x, y, z) - .003, -.0045, .005, .002) });
P("orelha", "Head", 8, null, null, null, 0, 0, { lim: [.07, 1.63, -.07, .14, 1.75, .06], forma: (x, y, z) => { const r = Math.hypot(y - 1.692, z + .010); return smax(smax(Math.abs(Math.abs(x) - .1035) - .012, r - .031, .004), -Math.max(Math.abs(r - .020) - .0022, .109 - Math.abs(x)), .002); } });
export const PLACAS = L;

/** campo de uma placa: casca com chanfro, degrau de borda e friso */
export function formaPlaca(p){ if(p.forma) return p.forma;
  return (x, y, z) => { const e = p.apoio(x, y, z) - p.off; if(e > .06 || e < -.03) return Math.max(e - p.esp, -e - .012); const [u, v] = p.mapa(x, y, z); let m = poli(u, v, p.pts); if(p.so) m = Math.max(m, p.so(x, y, z));
    const alto = p.esp - .0038 * ss(-.0085, -.0065, m) * (p.esp > .0085 ? 1 : .6) + p.abaula * ss(-.006, -.05, m) - .0022 * ss(.0012, 0, Math.abs(m + .016) - .0009) - (p.plano ? .004 * ss(.0015, 0, Math.abs(v - 1.332 - u * .10) - .0014) : 0);
    return smax(smax(e - alto, -e, .0025), m, .0045); }; }
/** fita de luz no fundo da fenda, contornando a placa (luz 1 = contorno · 2 = contorno grosso) */
export function formaLuz(p){ return (x, y, z) => { const e = p.apoio(x, y, z) - p.off; if(Math.abs(e) > .04) return Math.abs(e); const [u, v] = p.mapa(x, y, z); let m = poli(u, v, p.pts); if(p.so) m = Math.max(m, p.so(x, y, z) - .006);
  return smax(Math.abs(e - .0015) - .0032, Math.abs(m - .0036) - (p.luz > 1 ? .0036 : .0019), .001); }; }
/** limites da caixa de busca de uma placa (lado esquerdo, x ≥ 0) achados por amostragem */
export function limites(fn, h = .012, L0 = [-.02, 0, -.24, .74, 1.90, .24], folga = .012){ const r = [9, 9, 9, -9, -9, -9]; for(let x = L0[0]; x <= L0[3]; x += h) for(let y = L0[1]; y <= L0[4]; y += h) for(let z = L0[2]; z <= L0[5]; z += h) if(fn(x, y, z) < h * .75){ r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.min(r[2], z); r[3] = Math.max(r[3], x); r[4] = Math.max(r[4], y); r[5] = Math.max(r[5], z); } return r.map((v, i) => i < 3 ? v - folga : v + folga); }
export const desgaste = (x, y, z) => .5 * ruido(x * 60, y * 60, z * 60) + .3 * ruido(x * 150, y * 150, z * 150) + .2 * ruido(x * 12, y * 12, z * 12);

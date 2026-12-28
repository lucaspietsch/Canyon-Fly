/* Esqueleto (nomes Mixamo), pesos de pele por posição e animações do Pit */
import * as T from "three";
import { ss, clamp, mix } from "./campo.mjs";
import { J, dBraco, dAnte } from "./anatomia.mjs";
const esp = (p, l) => l === "Left" ? p : [-p[0], p[1], p[2]];
export const OSSOS = [["Hips", null, J.quadril], ["Spine", "Hips", J.coluna], ["Spine1", "Spine", J.coluna1], ["Spine2", "Spine1", J.peito], ["Neck", "Spine2", J.pescoco], ["Head", "Neck", J.cabeca]];
for(const l of ["Left", "Right"]) OSSOS.push([l + "Shoulder", "Spine2", esp(J.clavicula, l)], [l + "Arm", l + "Shoulder", esp(J.ombro, l)], [l + "ForeArm", l + "Arm", esp(J.cotovelo, l)], [l + "Hand", l + "ForeArm", esp(J.punho, l)],
  [l + "UpLeg", "Hips", esp(J.coxa, l)], [l + "Leg", l + "UpLeg", esp(J.joelho, l)], [l + "Foot", l + "Leg", esp(J.tornozelo, l)], [l + "ToeBase", l + "Foot", esp(J.dedos, l)]);
/* ossos-mola: cordins do cinto e fivelas soltas (nome com "alca" = o jogo balança com o vento e o movimento) */
OSSOS.push(["LeftAlca_1", "Hips", [.165, .985, .045]], ["RightAlca_1", "Hips", [-.165, .985, .045]]);
export const IDX = Object.fromEntries(OSSOS.map(([n], i) => [n, i]));
const dot = (x, y, z, A, d) => (x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2];

/** pesos de um ponto (pose de repouso): até 4 ossos */
export function pesos(x, y, z, so){
  if(so) return [[IDX[so], 1]];
  const W = {}, a = Math.abs(x), L = x >= 0 ? "Left" : "Right", soma = (n, w) => { if(w > .002) W[n] = (W[n] || 0) + w; };
  const t = dot(a, y, z, J.ombro, dBraco), px = a - J.ombro[0] - dBraco[0] * t, py = y - J.ombro[1] - dBraco[1] * t, perp = Math.hypot(px, py, (z - J.ombro[2]) * .6);
  let br = ss(-.075, .055, t) * (a > .30 ? 1 : 1 - ss(.075, .150, perp + Math.max(0, .24 - a) * .25)); if(y < 1.02 && a < .30) br = 0;
  const tC = dot(a, y, z, J.cotovelo, dAnte), tP = dot(a, y, z, J.punho, dAnte), co = ss(-.050, .050, tC), pu = ss(-.030, .018, tP);
  soma(L + "Arm", br * (1 - co)); soma(L + "ForeArm", br * co * (1 - pu)); soma(L + "Hand", br * co * pu);
  const resto = 1 - br;
  /* pernas */
  const pe = ss(1.005, .845, y + Math.max(0, -z) * .18), lado = ss(-.030, .030, x) , jo = ss(.60, .465, y), to = ss(.170, .095, y), de = ss(.055, .115, z) * ss(.14, .09, y);
  for(const [l, w] of [["Left", lado], ["Right", 1 - lado]]){ const p = resto * pe * w; soma(l + "UpLeg", p * (1 - jo)); soma(l + "Leg", p * jo * (1 - to)); soma(l + "Foot", p * jo * to * (1 - de)); soma(l + "ToeBase", p * jo * to * de); }
  /* coluna */
  const c = resto * (1 - pe), s1 = ss(1.03, 1.13, y), s2 = ss(1.14, 1.25, y), s3 = ss(1.26, 1.38, y), pc = ss(1.495, 1.560, y) * ss(.115, .075, a), cb = ss(1.565, 1.625, y);
  soma("Hips", c * (1 - s1)); soma("Spine", c * s1 * (1 - s2)); soma("Spine1", c * s2 * (1 - s3)); const om = ss(.06, .15, a) * ss(1.36, 1.46, y) * .5;
  soma("Spine2", c * s3 * (1 - pc) * (1 - om)); soma(L + "Shoulder", c * s3 * (1 - pc) * om); soma("Neck", c * pc * (1 - cb)); soma("Head", c * pc * cb);
  const r = Object.entries(W).sort((p, q) => q[1] - p[1]).slice(0, 4), tot = r.reduce((s, v) => s + v[1], 0); return r.map(([n, w]) => [IDX[n], w / tot]);
}

/* ---------------- animações ---------------- */
const g = Math.PI / 180, X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), q = (e, a) => new T.Quaternion().setFromAxisAngle(e, a * g);
/* curva periódica suave por pontos [fase, valor] */
function curva(pts){ const n = pts.length, at = (i) => { const k = ((i % n) + n) % n; return [pts[k][0] + Math.floor(i / n), pts[k][1]]; };
  return (f) => { f = ((f % 1) + 1) % 1; let i = pts.findIndex(p => p[0] > f); i = i < 0 ? n - 1 : i - 1; const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = p2[0] - p1[0], t = (f - p1[0]) / h, m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * h;
    const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2; }; }
const ANDAR = { quadril: curva([[0, 33], [.15, 20], [.32, -2], [.5, -20], [.6, -9], [.74, 22], [.87, 37]]), joelho: curva([[0, 5], [.12, 17], [.34, 7], [.48, 12], [.6, 40], [.72, 61], [.86, 27], [.95, 5]]),
  pe: curva([[0, 2], [.08, -7], [.25, 5], [.43, 11], [.61, -17], [.74, -2], [.9, 4]]), dedos: curva([[0, 0], [.3, 0], [.45, 14], [.58, 30], [.68, 4], [.85, 0]]) };
const CORRER = { quadril: curva([[0, 42], [.10, 24], [.20, -4], [.30, -27], [.42, -20], [.60, 28], [.76, 58], [.90, 54]]), joelho: curva([[0, 22], [.10, 36], [.20, 26], [.30, 20], [.42, 58], [.58, 108], [.74, 84], [.90, 32]]),
  pe: curva([[0, 4], [.14, 19], [.30, -4], [.40, -26], [.55, -12], [.8, 2]]), dedos: curva([[0, 0], [.22, 6], [.34, 28], [.45, 6], [.6, 0], [.9, 0]]) };
export const hierarquia = () => { const o = {}; for(const [n, p, w] of OSSOS){ const b = new T.Bone(); b.name = n; const pw = p ? OSSOS[IDX[p]][2] : [0, 0, 0]; b.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); if(p) o[p].add(b); o[n] = b; } return o; };
const E = hierarquia(), H0 = E.Hips.position.clone();

/* braço: abaixa da pose em A (45°), balança para frente, gira para dentro, dobra o cotovelo */
function braco(P, l, { baixa = 37, frente = 0, abre = 0, torce = 0, cot = 18, mao = 6, ombro = 0 }){ const s = l === "Left" ? 1 : -1, d = new T.Vector3(s * dBraco[0], dBraco[1], dBraco[2]);
  P[l + "Shoulder"] = q(Z, s * ombro).multiply(q(Y, -s * frente * .06));
  P[l + "Arm"] = q(X, -frente).multiply(q(Z, s * abre)).multiply(q(Z, -s * baixa)).multiply(new T.Quaternion().setFromAxisAngle(d, s * torce * g));
  const e = new T.Vector3(s * dAnte[0], dAnte[1], dAnte[2]).cross(Z).normalize(); P[l + "ForeArm"] = new T.Quaternion().setFromAxisAngle(e, cot * g); P[l + "Hand"] = new T.Quaternion().setFromAxisAngle(e, mao * g); }
function perna(P, l, quad, jo, pe, dedos = 0, abre = 0){ const s = l === "Left" ? 1 : -1; P[l + "UpLeg"] = q(X, -quad).multiply(q(Z, s * abre)).multiply(q(Y, s * 5)); P[l + "Leg"] = q(X, jo); P[l + "Foot"] = q(X, -pe); P[l + "ToeBase"] = q(X, -dedos); }
const SOLA = [["Foot", [.110, .002, -.082]], ["Foot", [.121, .002, .085]], ["ToeBase", [.121, .002, .165]]];
const aplica = (P) => { for(const [n] of OSSOS){ E[n].quaternion.identity(); if(P[n]) E[n].quaternion.copy(P[n]); } E.Hips.position.copy(P.pos || H0); E.Hips.updateMatrixWorld(true); };
/* altura mínima da sola e posição Z do ponto de apoio de cada pé */
function solas(P){ aplica(P); const r = {}; for(const l of ["Left", "Right"]){ r[l] = SOLA.map(([o, p]) => { const w = OSSOS[IDX[l + o]][2]; return new T.Vector3((l === "Left" ? 1 : -1) * p[0] - w[0], p[1] - w[1], p[2] - w[2]).applyMatrix4(E[l + o].matrixWorld); }); } r.min = Math.min(...r.Left.map(v => v.y), ...r.Right.map(v => v.y)); return r; }
function assenta(P, f = 1){ const m = solas(P).min; P.pos = (P.pos || H0.clone()); P.pos.y -= (m - .002) * f; return P; }

function ciclo(C, o){ const n = 32, poses = [];
  for(let i = 0; i < n; i++){ const f = i / n, a = f * 2 * Math.PI, P = {}; P.pos = H0.clone().add(new T.Vector3(Math.sin(a + .5) * -o.gingaX * -1, 0, 0));
    const giro = Math.cos(a) * -o.giro, caiQ = Math.sin(a) * o.cai; P.Hips = q(Y, giro).multiply(q(Z, caiQ)).multiply(q(X, o.inclina * .35));
    P.Spine = q(X, o.inclina * .35).multiply(q(Z, -caiQ * .6)).multiply(q(Y, -giro * .7)); P.Spine1 = q(X, o.inclina * .15).multiply(q(Y, -giro * .8)).multiply(q(Z, -caiQ * .4)); P.Spine2 = q(Y, -giro * .7).multiply(q(X, o.inclina * .15));
    P.Neck = q(Y, giro * .6).multiply(q(X, -o.inclina * .4)); P.Head = q(Y, giro * .6).multiply(q(X, -o.inclina * .5));
    for(const [l, d] of [["Left", 0], ["Right", .5]]){ const h = f + d; perna(P, l, C.quadril(h) + o.inclina * .35, C.joelho(h), C.pe(h), C.dedos(h), 0); const sw = -Math.cos((h - .03) * 2 * Math.PI); braco(P, l, { baixa: o.baixa, frente: sw * o.balanco + o.bracoF, cot: o.cot + (sw + 1) * .5 * o.cotV, torce: 10, mao: 4 }); }
    poses.push(P); }
  /* altura do quadril: a sola de apoio encosta no chão; filtrada para não tremer */
  const need = poses.map(P => -(solas(P).min - .002)), M = need.reduce((s, v) => s + v, 0) / n, c = [], ns = o.harm; let alt = need.map(() => M);
  for(const k of ns){ let A = 0, B = 0; need.forEach((v, i) => { A += v * Math.cos(2 * Math.PI * k * i / n) * 2 / n; B += v * Math.sin(2 * Math.PI * k * i / n) * 2 / n; }); c.push([A, B]); alt = alt.map((v, i) => v + A * Math.cos(2 * Math.PI * k * i / n) + B * Math.sin(2 * Math.PI * k * i / n)); }
  if(o.voo) alt = need.map((v, i) => { /* corrida: apoio encosta no chão; entre um apoio e outro, arco de voo */ const f2 = (i / n) % .5, fim = o.solta; if(f2 <= fim) return v; const t = (f2 - fim) / (.5 - fim), a = need[Math.floor(fim * n)], b = need[0]; return mix(a, b, t) + o.voo * 4 * t * (1 - t); });
  poses.forEach((P, i) => { P.pos.y += alt[i]; });
  /* velocidade do pé apoiado → duração do ciclo para casar com a velocidade do jogo (pé sem deslizar) */
  let desl = 0, cont = 0; for(let i = 0; i < n; i++){ const f = i / n; if(f < o.apoio[0] || f > o.apoio[1]) continue; const u = solas(poses[i]).Left[1].z, v = solas(poses[(i + 1) % n]).Left[1].z; desl += u - v; cont++; }
  const passada = desl / cont * n, dur = passada / o.vel; return { poses, dur, passada, erro: Math.max(...poses.map(P => -solas(P).min)) };
}
function parado(f){ const a = f * 2 * Math.PI, P = {}; P.pos = H0.clone().add(new T.Vector3(.010 + Math.sin(a) * .007, 0, 0)); P.Hips = q(Z, -1.6 - Math.sin(a) * .5).multiply(q(Y, 3)); P.Spine = q(Z, 1.6 + Math.sin(a) * .6); P.Spine1 = q(X, -1.5 + Math.sin(a * 2) * .5); P.Spine2 = q(X, -1 + Math.sin(a * 2 - .3) * .8).multiply(q(Y, -2)); P.Neck = q(X, 2 - Math.sin(a * 2) * .5); P.Head = q(Y, Math.sin(a) * 5 - 1).multiply(q(X, 1 + Math.sin(a * 2 + 1) * 1.2));
  perna(P, "Left", 1, 3, 2, 0, 3.5); perna(P, "Right", 6, 13, 7, 0, 5); braco(P, "Left", { baixa: 39, frente: 2 + Math.sin(a) * 1.2, cot: 20, torce: 8, ombro: Math.sin(a * 2) * .6 }); braco(P, "Right", { baixa: 38, frente: 3 - Math.sin(a) * 1.2, cot: 25, torce: 8, ombro: Math.sin(a * 2) * .6 }); return assenta(P); }
function pulo(t){ const k = Math.sin(Math.min(1, t * 1.15) * Math.PI / 2), P = {}; P.pos = H0.clone(); P.Spine = q(X, 6 * k); P.Spine1 = q(X, 3); P.Head = q(X, -6 * k); perna(P, "Left", 52 * k, 78 * k, -18 * k); perna(P, "Right", 14 * k, 42 * k, -26 * k); braco(P, "Left", { baixa: 28, frente: 5 - 35 * k, abre: 10 * k, cot: 45 }); braco(P, "Right", { baixa: 28, frente: 5 + 55 * k, abre: 8 * k, cot: 60 }); return P; }
function queda(f){ const a = f * 2 * Math.PI, P = {}; P.pos = H0.clone(); P.Spine = q(X, 7); P.Spine1 = q(Z, Math.sin(a) * 1.5); P.Head = q(X, 8); perna(P, "Left", 34 + Math.sin(a) * 5, 48 + Math.sin(a) * 6, -14); perna(P, "Right", 12 - Math.sin(a) * 5, 34 - Math.sin(a) * 6, -18); braco(P, "Left", { baixa: -8 + Math.sin(a) * 4, frente: 16, cot: 32, ombro: 4 }); braco(P, "Right", { baixa: -8 - Math.sin(a) * 4, frente: 16, cot: 32, ombro: 4 }); return P; }
function pouso(t){ const k = Math.sin(Math.pow(t, .55) * Math.PI), P = {}; P.pos = H0.clone().add(new T.Vector3(0, 0, -.05 * k)); P.Hips = q(X, 12 * k); P.Spine = q(X, 14 * k); P.Spine1 = q(X, 6 * k); P.Head = q(X, -18 * k); perna(P, "Left", 2 + 72 * k, 4 + 100 * k, 2 + 30 * k, 0, 4); perna(P, "Right", 4 + 66 * k, 9 + 96 * k, 5 + 30 * k, 0, 5); braco(P, "Left", { baixa: 39 - 24 * k, frente: 3 + 18 * k, cot: 20 + 22 * k, torce: 10 }); braco(P, "Right", { baixa: 39 - 24 * k, frente: 3 + 18 * k, cot: 24 + 22 * k, torce: 10 }); return assenta(P); }

export function animacoes(){
  const walk = ciclo(ANDAR, { vel: 2.2, inclina: 4, giro: 6, cai: 3.5, gingaX: .014, balanco: 24, bracoF: 0, baixa: 41, cot: 14, cotV: 20, harm: [1, 2, 4], apoio: [.12, .42] });
  const run = ciclo(CORRER, { vel: 6, inclina: 13, giro: 10, cai: 3, gingaX: .006, balanco: 42, bracoF: -2, baixa: 36, cot: 72, cotV: 26, harm: [2], voo: .045, solta: .29, apoio: [.06, .26] });
  const amostra = (f, n, fecha) => Array.from({ length: n + 1 }, (_, i) => f(i / n)); const fechado = (c) => [...c.poses, c.poses[0]];
  const L = [["Idle", 4.2, amostra(parado, 24)], ["Walk", walk.dur, fechado(walk)], ["Run", run.dur, fechado(run)], ["Jump", .55, amostra(pulo, 10)], ["Fall", 1.4, amostra(queda, 14)], ["Land", .5, amostra(pouso, 12)]];
  console.log("andar: ciclo", walk.dur.toFixed(2), "s, passada", walk.passada.toFixed(2), "m, erro da sola", (walk.erro * 100).toFixed(1), "cm | correr:", run.dur.toFixed(2), "s, passada", run.passada.toFixed(2), "m");
  return L.map(([nome, dur, poses]) => { const tempos = poses.map((_, i) => dur * i / (poses.length - 1)), faixas = {};
    for(const [n] of OSSOS){ if(!poses.some(P => P[n])) continue; const v = []; let ant = null; for(const P of poses){ const k = (P[n] || new T.Quaternion()).clone(); if(ant && ant.dot(k) < 0) k.set(-k.x, -k.y, -k.z, -k.w); ant = k; v.push(...k.toArray()); } faixas[n] = v; }
    return { nome, tempos, faixas, pos: poses.flatMap(P => (P.pos || H0).toArray()) }; });
}

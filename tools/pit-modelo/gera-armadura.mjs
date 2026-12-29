/* Gera assets/personagens/pit-armadura.glb: malha técnica + placas soltas, uma por osso "P_<placa>_<L|R|C>".
   Mesmo esqueleto do pit.glb (o jogo copia a pose de um para o outro).  Uso: npm run armadura [-- --rapido] */
import * as T from "three";
import { malha, simplifica, projeta, grad, ruido, ss, mix, clamp } from "./campo.mjs"; import * as F from "./armadura.mjs"; import * as A from "./anatomia.mjs";
import { OSSOS as BASE, pesos as pesosBase } from "./esqueleto.mjs"; import { criaFabrica, cor, fxPadrao } from "./fabrica.mjs";
const RAPIDO = process.argv.includes("--rapido"), q = RAPIDO ? 1.6 : 1, SAIDA = new URL("../../assets/personagens/pit-armadura.glb", import.meta.url);
const OLIVA = cor(0x4a5230), OLIVA2 = cor(0x3b4229), MALHA = cor(0x14181a), GRAFITE = cor(0x24292a), ACO = cor(0x8b9296), PO = [.21, .17, .11];
const MATS = { Malha: { nome: "Malha_tecnica", r: .74, m: .1, tex: "trama", tam: .012, ne: .9 }, Placa: { r: .62, m: 0, tex: "couro", tam: .05, ne: .22 }, Metal: { nome: "Metal_armadura", r: .36, m: 1 }, Luz: { nome: "Luz_verde", r: .4, m: 0, semAO: true }, Viseira: { nome: "Viseira", r: .08, m: .2 } };

/* ---------- 1ª passada: malhas das placas e seus ossos ---------- */
const OSSOS = BASE.map(o => [...o]), nomeOsso = (o, l) => /^(Hips|Spine\d?|Neck|Head)$/.test(o) ? o : l + o, feitas = [], pos = Object.fromEntries(BASE.map(([n, , w]) => [n, w]));
const espelha = (M) => { const p = M.p.slice(), n = M.n.slice(), i = M.i.slice(); for(let k = 0; k < p.length; k += 3){ p[k] *= -1; n[k] *= -1; } for(let k = 0; k < i.length; k += 3){ const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } return { p, n, i }; };
const t0 = Date.now(); let soma = 0;
for(const pl of F.PLACAS){
  const fn = F.formaPlaca(pl), so = pl.par ? (x, y, z) => Math.max(fn(x, y, z), -x) : fn, L0 = pl.par ? undefined : [-.24, .85, -.24, .24, 1.90, .24], lim = pl.lim && !pl.par ? pl.lim : F.limites(so, .011, L0);
  const area = (lim[3] - lim[0]) * (lim[4] - lim[1]) * 2, h = (pl.osso === "Head" || pl.osso === "Hand" ? .0021 : .0027) * q, M0 = malha(so, lim, h), M = simplifica(M0, clamp(area * 15000, 220, pl.id === "elmo" ? 2400 : 820), .55);
  if(!M.p.length){ console.log("VAZIA", pl.id); continue; }
  const luz = pl.luz ? (() => { const fl = F.formaLuz(pl), g = pl.par ? (x, y, z) => Math.max(fl(x, y, z), -x) : fl, Ml = malha(g, F.limites(g, .009, L0), .0019 * q); return Ml.p.length ? simplifica(Ml, clamp(area * 4000, 90, 260), .2) : null; })() : null;
  const c = [0, 0, 0]; for(let k = 0; k < M.p.length; k++) c[k % 3] += M.p[k] / (M.p.length / 3); soma += M.i.length / 3 * (pl.par ? 2 : 1);
  for(const l of pl.par ? ["Left", "Right"] : ["C"]){ const n = "P_" + pl.id + "_" + l[0], s = l === "Right" ? -1 : 1, w = [c[0] * s, c[1], c[2]]; OSSOS.push([n, nomeOsso(pl.osso, l), w]); feitas.push({ pl, n, s, fn, M: s < 0 ? espelha(M) : M, luz: luz && (s < 0 ? espelha(luz) : luz) }); }
}
console.log(F.PLACAS.length, "desenhos,", feitas.length, "placas,", soma | 0, "triângulos,", ((Date.now() - t0) / 1000).toFixed(0) + " s");
const IDX = Object.fromEntries(OSSOS.map(([n], i) => [n, i])), pesos = (x, y, z, so) => so ? [[IDX[so], 1]] : pesosBase(x, y, z);
const hierarquia = () => { const o = {}; for(const [n, p, w] of OSSOS){ const b = new T.Bone(), pw = p ? OSSOS[IDX[p]][2] : [0, 0, 0]; b.name = n; b.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); if(p) o[p].add(b); o[n] = b; } return o; };
/* brilho que cada ponto recebe da luz das fendas (quem está perto acende junto) */
const CEL = .02, grade = new Map(); for(const P of feitas) if(P.luz) for(let k = 0; k < P.luz.p.length; k += 3){ const c = [P.luz.p[k], P.luz.p[k + 1], P.luz.p[k + 2]], id = c.map(v => Math.floor(v / CEL)).join(); if(!grade.has(id)) grade.set(id, []); grade.get(id).push(c); }
const perto = (x, y, z) => { let m = .03; const a = Math.floor(x / CEL), b = Math.floor(y / CEL), c = Math.floor(z / CEL); for(let i = -1; i < 2; i++) for(let j = -1; j < 2; j++) for(let k = -1; k < 2; k++) for(const p of grade.get([a + i, b + j, c + k].join()) || []) m = Math.min(m, Math.hypot(p[0] - x, p[1] - y, p[2] - z)); return m; };
const fx = (x, y, z) => { const f = fxPadrao(x, y, z); f[0] = Math.exp(-perto(x, y, z) / .008); return f; };
const { campo, poe, solto, grava } = criaFabrica({ nome: "Armadura", MATS, OSSOS, IDX, pesos, hierarquia, tudo: F.tudo, base: F.malhaTecnica, q, fx, lods: [[0, 1], [1, .34], [2, .12]] });

/* ---------- malha técnica: painéis e costuras ---------- */
campo("malha técnica", F.malhaTecnica, [-.72, -.002, -.20, .72, 1.61, .21], .0046, 9000, "Malha", (x, y, z) => { const k = .75 + .5 * ruido(x * 30, y * 30, z * 30), li = ss(.0028, .0010, Math.abs(((y * 26 + 90) % 1) - .5) / 26); return MALHA.map((v, i) => mix(v * k, GRAFITE[i], li * .5)); });
/* ---------- placas: oliva fosco, quinas gastas até o metal (alfa da cor), poeira embaixo ---------- */
const corPlaca = (P) => (x, y, z, nx, ny, nz) => { const c0 = P.pl.id === "crista" || P.pl.id === "queixo" || P.pl.id === "mochila" || P.pl.id === "cotovelo" || P.pl.id === "ombro_baixo" || P.pl.id === "nucleo" ? OLIVA2 : OLIVA, f = P.s < 0 ? (X, Y, Z) => P.fn(-X, Y, Z) : P.fn, n = F.desgaste(x, y, z);
  const fundo = f(x - nx * .0045, y - ny * .0045, z - nz * .0045), quina = ss(-.0036, -.0014, fundo) * ss(.34, .62, n), risco = ss(.80, .90, ruido(x * 26 + y * 90, y * 14 - x * 60, z * 40)) * ss(.45, .6, ruido(x * 9, y * 9, z * 9)) * .8, gasto = clamp(Math.max(quina, risco), 0, 1);
  const v = .82 + .36 * ruido(x * 11, y * 11, z * 11), po = .45 * ss(.55, .02, y) * (.3 + ruido(x * 18, y * 18, z * 18)) + .10 * ss(.3, .9, ny) * ruido(x * 30, y * 30, z * 30); return [...c0.map((k, i) => mix(mix(k * v, ACO[i] * .75, gasto), PO[i], clamp(po, 0, .6))), 1 - gasto]; };
const corLuz = (x, y, z) => [clamp(Math.hypot(x, y - 1.37, z * .6) / 1.35, 0, 1), 1, 0];
for(const P of feitas){ const mat = P.pl.mat || "Placa"; poe(P.M, mat, mat === "Viseira" ? cor(0x0c2a17) : corPlaca(P), { so: P.n }); if(P.luz) poe(P.luz, "Luz", corLuz, { so: P.n }); }

/* ---------- parafusos nas placas ---------- */
const hex = new T.CylinderGeometry(.0040, .0044, .0032, 6).rotateX(Math.PI / 2).translate(0, 0, .0004), furo = new T.CylinderGeometry(.0018, .0018, .0010, 6).rotateX(Math.PI / 2).translate(0, 0, .0020);
for(const P of feitas){ const pl = P.pl; if(!pl.pts || /^abd|coluna|nucleo|gola|bico|mao/.test(pl.id)) continue; const n = pl.pts.length, U = pl.pts.map(p => Math.max(p[0], pl.par ? -9 : .004)), cu = U.reduce((s, v) => s + v, 0) / n, cv = pl.pts.reduce((s, p) => s + p[1], 0) / n, passo = n >= 7 ? 2 : 1;
  for(let k = 0; k < n; k += passo){ const pu = U[k], pv = pl.pts[k][1], r = Math.hypot(pu - cu, pv - cv), t = 1 - .0155 / r, alvo = [mix(cu, pu, t), mix(cv, pv, t)]; if(F.poli(alvo[0], alvo[1], pl.pts) > -.0095) continue;
    let mel = null, dm = .0052; for(let v = 0; v < P.M.p.length; v += 3){ const x = P.M.p[v], y = P.M.p[v + 1], z = P.M.p[v + 2]; if(pl.apoio(x, y, z) - pl.off < pl.esp * .55) continue; const [u, w] = pl.mapa(x, y, z), d = Math.hypot(u - alvo[0], w - alvo[1]); if(d < dm){ dm = d; mel = v; } }
    if(mel === null) continue; const nn = [P.M.n[mel], P.M.n[mel + 1], P.M.n[mel + 2]]; solto([[hex, "Metal", ACO], [furo, "Metal", GRAFITE]], 0, 0, [P.M.p[mel], P.M.p[mel + 1], P.M.p[mel + 2]], { so: P.n, nor: nn, f: null, detalhe: true }); } }

/* ---------- pistões e juntas (cilindro + haste, presos à placa vizinha) ---------- */
const v3 = (p) => new T.Vector3(...p), cil = (a, b, r, l = 12) => { const d = v3(b).sub(v3(a)), g = new T.CylinderGeometry(r, r, d.length(), l); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); const m = v3(a).add(v3(b)).multiplyScalar(.5); return g.translate(m.x, m.y, m.z); };
const { deGeo } = { deGeo: (g, mat, c, so) => { const M = { p: new Float32Array(g.attributes.position.array), n: new Float32Array(g.attributes.normal.array), i: new Uint32Array(g.index.array) }; poe(M, mat, c, { so }); } };
const pistao = (a, b, so, r = .0062) => { const m = a.map((v, i) => mix(v, b[i], .56)); deGeo(cil(a, m, r), "Metal", GRAFITE, so); deGeo(cil(m, b, r * .52), "Metal", cor(0xb9c0c4), so); for(const p of [a, b]){ const g = new T.SphereGeometry(r * 1.12, 10, 8); g.translate(...p); deGeo(g, "Metal", ACO, so); } deGeo(cil(m.map((v, i) => v - (b[i] - a[i]) * .02), m.map((v, i) => v + (b[i] - a[i]) * .03), r * 1.22), "Metal", ACO, so); };
const sobre = (p, fora) => projeta(F.malhaTecnica, p, fora);
for(const s of [-1, 1]){ const l = s > 0 ? "L" : "R", m = (p) => [p[0] * s, p[1], p[2]], S = (p, d = .008) => m(sobre(p, d));
  pistao(S([.178, .455, .0]), S([.168, .235, -.02]), "P_canela_" + l); pistao(S([.03, .44, -.01]), S([.06, .25, -.02]), "P_canela_" + l, .005);
  pistao(S([.03, 1.255, -.13], .007), S([.045, 1.10, -.12], .007), "P_coluna_" + (s > 0 ? "baixa" : "baixa") + "_C", .0050);
  { const d = A.dAnte, C = A.J.cotovelo, e = (t, z) => [C[0] + d[0] * t, C[1] + d[1] * t, C[2] + d[2] * t + z]; pistao(S(e(.060, -.06)), S(e(.190, -.05)), "P_antebraco_" + l, .0048); }
  { const d = A.dBraco, C = A.J.ombro, e = (t, z) => [C[0] + d[0] * t, C[1] + d[1] * t, C[2] + z]; pistao(S(e(.125, .07)), S(e(.225, .06)), "P_biceps_" + l, .0046); }
  /* bocais dos propulsores da mochila */
  { const g = new T.CylinderGeometry(.020, .026, .030, 20, 1, true); const g2 = new T.TorusGeometry(.0255, .0030, 8, 24).rotateX(Math.PI / 2).translate(0, -.015, 0), M4 = new T.Matrix4().makeRotationX(-.12).setPosition(.0505 * s, 1.243, -.172); for(const [k, c] of [[g, GRAFITE], [g2, ACO]]){ const h = k.clone().applyMatrix4(M4); deGeo(h, "Metal", c, "P_mochila_C"); }
    const d = new T.CircleGeometry(.0185, 20).rotateX(Math.PI / 2).applyMatrix4(M4); deGeo(d, "Luz", [.12, .6, 1], "P_mochila_C"); }
}
await grava(SAIDA);

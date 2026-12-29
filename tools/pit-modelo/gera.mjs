/* Gera assets/personagens/pit.glb: corpo e roupa em superfície contínua, esqueleto e animações.
   Tudo é código deste repositório (sem modelo, foto ou textura de terceiros).  Uso: npm install && npm run gera */
import * as T from "three";
import { projeta, ruido, ss, mix } from "./campo.mjs"; import * as A from "./anatomia.mjs"; import { OSSOS, IDX, pesos, hierarquia, animacoes } from "./esqueleto.mjs"; import { criaFabrica, cor, vario, RB, tubo } from "./fabrica.mjs";
const RAPIDO = process.argv.includes("--rapido"), q = RAPIDO ? 1.7 : 1, SAIDA = new URL("../../assets/personagens/pit.glb", import.meta.url);

/* ---------- materiais ---------- cor vem por vértice (linear); a textura é só relevo fino que repete */
const MATS = { Pele: { r: .56, tex: "poro", tam: .035, ne: .35 }, Cabelo: { nome: "Cabelo_barba", r: .62, tex: "fio", tam: .035, ne: .9 }, Tecido: { nome: "Roupa_tecido", r: .86, tex: "trama", tam: .020, ne: .55 },
  Couro: { r: .66, tex: "couro", tam: .045, ne: .7 }, Borracha: { r: .8, tex: "trama", tam: .009, ne: .6 }, Casco: { r: .36, m: 0 }, Metal: { r: .34, m: 1 }, Lente: { r: .10, m: .25 } };

const VERDE = cor(0x2a443c), CALCA = cor(0x25352f), LARANJA = cor(0xbd6a26), PELE = cor(0xac7f60), PELO = cor(0x2a201a), COURO = cor(0x23282a), BOTA = cor(0x2c2723), PRETO = cor(0x15191b), CASCO = cor(0xdf7d1e), ACO = cor(0x9ba2a8), CORDA = cor(0xa69878);

const base = (x, y, z) => Math.min(A.jaqueta(x, y, z), A.calca(x, y, z), A.painel(x, y, z), z < 0 ? A.painelCostas(x, y, z) : 9);
const { campo, fita, solto, deGeo, grava } = criaFabrica({ nome: "Pit", MATS, OSSOS, IDX, pesos, hierarquia, tudo: A.tudo, base, q });

/* ---------- corpo e roupa ---------- */

const poeira = (c, x, y, z) => { const k = .42 * ss(.42, .03, y) * (.4 + .9 * ruido(x * 16, y * 16, z * 16)); const t = [.20, .13, .08]; return c.map((v, i) => mix(v, t[i], k)); };
const vj = vario(VERDE, .22, 9), vc = vario(CALCA, .26, 9);
campo("jaqueta", A.jaqueta, [-.62, .94, -.19, .62, 1.61, .19], .0048, 8000, "Tecido", (x, y, z) => { const k = ss(.012, .001, A.dentroCapuz(x, y, z)), c = vj(x, y, z); return c.map((v, i) => mix(v, LARANJA[i], k)); });
campo("forro gola", A.forroGola, [-.10, 1.47, -.12, .10, 1.60, .09], .0024, 900, "Tecido", vario(LARANJA, .1, 14));
campo("calça", A.calca, [-.24, .10, -.17, .24, 1.05, .17], .0046, 6000, "Tecido", (x, y, z) => { const c = vc(x, y, z), a = Math.abs(x), jo = ss(.004, -.004, Math.max(Math.abs(a - .107) - .05, Math.abs(y - .525) - .083, .03 - z)); return poeira(c.map(v => v * (1 - .25 * jo)), x, y, z); });
campo("painel", A.painel, [-.15, 1.0, .02, .15, 1.51, .19], .0030, 1900, "Tecido", vario(LARANJA, .14, 14), { fora: true });
campo("painel costas", A.painelCostas, [-.17, 1.05, -.19, .17, 1.42, 0], .0032, 2000, "Tecido", vario(LARANJA, .14, 14), { fora: true });
campo("punhos", A.punhoLaranja, [-.62, 1.02, -.08, .62, 1.16, .09], .0030, 1000, "Tecido", LARANJA);
campo("luvas", A.luva, [-.72, .84, -.07, .72, 1.12, .10], .0022, 3800, "Couro", (x, y, z) => { const k = .8 + .5 * ruido(x * 40, y * 40, z * 40); return COURO.map(v => v * k); });
campo("botas", A.bota, [-.19, .02, -.11, .19, .28, .20], .0030, 2400, "Couro", (x, y, z) => poeira(BOTA, x, y, z));
campo("solas", A.sola, [-.19, -.002, -.11, .19, .04, .20], .0030, 1100, "Borracha", (x, y, z) => poeira(PRETO, x, y + .08, z));
campo("cinto", A.cinto, [-.23, .96, -.18, .23, 1.04, .18], .0032, 1400, "Borracha", PRETO, { fora: true });
/* ---------- cabeça ---------- */
const corPele = (x, y, z) => { const a = Math.abs(x); let [r, g, b] = PELE; const verm = Math.max(Math.exp(-(((a - .043) / .018) ** 2 + ((y - 1.667) / .016) ** 2)) * ss(.02, .05, z) * .55, Math.exp(-((a / .016) ** 2 + ((y - 1.659) / .014) ** 2)) * ss(.08, .1, z) * .7, ss(.072, .082, a) * .55);
  const labio = ss(1.35, .85, Math.hypot(a / .024, (y - 1.6278) / .0098)) * ss(.06, .075, z), sombra = ss(.03, .008, Math.hypot(a - .0315, (y - 1.692) * 1.2)) * ss(.05, .065, z) * .25, n = 1 + (ruido(x * 160, y * 160, z * 160) - .5) * .12;
  g *= 1 - .16 * verm; b *= 1 - .20 * verm; r = mix(r, 0.33, labio * .55); g = mix(g, .13, labio * .55); b = mix(b, .10, labio * .55); const s = n * (1 - sombra); return [r * s, g * s, b * s]; };
campo("cabeça", A.cabeca, [-.11, 1.47, -.13, .11, 1.83, .13], .0019, 5200, "Pele", corPele, { peso: .9 });
campo("barba/cabelo", A.pelo, [-.105, 1.53, -.13, .105, 1.76, .13], .0016, 5200, "Cabelo", (x, y, z) => { const k = .55 + .8 * ruido(x * 260, y * 50, z * 260), f = .42 * ss(1.708, 1.668, y) * ss(.03, .005, z) * ss(1.60, 1.64, y); return PELO.map((v, i) => mix(v * k, PELE[i] * .55, f)); }, { so: "Head", peso: .35 });
campo("capacete", A.casco, [-.12, 1.69, -.15, .12, 1.86, .14], .0024, 2600, "Casco", (x, y, z) => { const k = .96 + .08 * ruido(x * 30, y * 30, z * 30); return CASCO.map(v => v * k); }, { so: "Head", peso: .9 });
campo("forro", A.forro, [-.12, 1.69, -.15, .12, 1.86, .14], .0045, 500, "Borracha", PRETO, { so: "Head" });
campo("aro", A.aroCasco, [-.13, 1.68, -.15, .13, 1.78, .15], .0026, 900, "Borracha", PRETO, { so: "Head" });
campo("marcas verm.", A.marcaVerm, [-.10, 1.74, .02, .10, 1.79, .13], .0013, 260, "Casco", cor(0xa72c2b), { so: "Head" });
campo("marcas pretas", A.marcaPreta, [-.12, 1.74, -.14, .12, 1.86, .10], .0018, 700, "Borracha", PRETO, { so: "Head" });
campo("marcas br.", A.marcaBranca, [-.03, 1.74, .06, .03, 1.79, .13], .0011, 300, "Casco", cor(0xd8d9d0), { so: "Head" });
{ for(const s of [-1, 1]){ const g = new T.SphereGeometry(.0124, 14, 10); g.translate(s * .0315, 1.694, .0705); deGeo(g, "Lente", (x, y, z) => { const d = Math.hypot(x - s * .0315, y - 1.694); return z < .074 || d > .0070 ? [.50, .46, .42] : d > .0032 ? cor(0x2a180d) : [.01, .01, .01]; }, { so: "Head" }); } }

/* ---------- fitas (tirantes) assentadas no tecido ---------- */

/* tirantes do cadeirinha: ombros, pernas e ligação */
for(const s of [-1, 1]){
  fita([[s * .010, 1.292, .17], [s * .040, 1.335, .17], [s * .078, 1.395, .15], [s * .098, 1.455, .095], [s * .102, 1.530, .040], [s * .102, 1.572, -.025], [s * .098, 1.545, -.085], [s * .088, 1.450, -.140], [s * .060, 1.33, -.15], [s * .034, 1.18, -.15], [s * .030, 1.02, -.15]], .036, .0040, "Borracha", PRETO, { n: 64, alto: .0022 });
  const c = [s * .108, .85, .0], r = .125, P = []; for(let k = 0; k < 10; k++){ const a = k / 10 * Math.PI * 2; P.push([c[0] + Math.cos(a) * r * s, c[1] + .035 * Math.cos(a), c[2] + Math.sin(a) * r]); }
  fita(P, .040, .0048, "Borracha", PRETO, { f: (x, y, z) => A.calca(x * s < .012 ? s * .012 : x, y, z), fecha: true, n: 44, alto: .0025 });
  fita([[s * .10, .86, .13], [s * .085, .93, .14], [s * .055, 1.0, .15]], .026, .0036, "Borracha", PRETO, { n: 12, alto: .003 });
  fita([[s * .115, .87, -.12], [s * .110, .93, -.15], [s * .095, .99, -.15]], .022, .0034, "Borracha", PRETO, { n: 12, alto: .003 });
  /* jugular do capacete */
  fita([[s * .092, 1.735, .030], [s * .088, 1.700, .034], [s * .080, 1.655, .038], [s * .058, 1.612, .046], [s * .026, 1.585, .055], [0, 1.578, .058]], .012, .0018, "Borracha", PRETO, { f: (x, y, z) => Math.min(A.cabeca(x, y, z), A.pelo(x, y, z)), n: 26, alto: .0012, so: "Head" });
  fita([[s * .096, 1.72, -.035], [s * .090, 1.69, -.020], [s * .083, 1.655, .030]], .010, .0018, "Borracha", PRETO, { f: (x, y, z) => Math.min(A.cabeca(x, y, z), A.pelo(x, y, z)), n: 12, alto: .0012, so: "Head" });
}
fita([[0, 1.03, .16], [0, 1.2, .16], [0, 1.36, .16], [0, 1.485, .11]], .026, .0022, "Borracha", PRETO, { n: 40, alto: .0006 });
fita([[-.10, 1.355, -.15], [0, 1.35, -.16], [.10, 1.355, -.15]], .030, .004, "Borracha", PRETO, { n: 16, alto: .003 });
/* cadarços */
for(const s of [-1, 1]) for(let k = 0; k < 6; k++){ const t = k / 5, y = mix(.108, .238, t), z = mix(.083, .036, Math.min(1, t * 1.25)); fita([[s * .112 - .024, y - .004, z - .006], [s * .112, y + .003, z + .02], [s * .112 + .024, y - .004, z - .006]], .0052, .0024, "Borracha", cor(0x6a6655), { f: A.bota, n: 8, alto: .0008 }); }

/* ---------- ferragens (rígidas, presas a um osso) ---------- */
for(const s of [-1, 1]){
  solto([[RB(.046, .012, .006, .002, 0, .016, .003), "Metal", ACO], [RB(.046, .012, .006, .002, 0, -.016, .003), "Metal", ACO], [RB(.009, .042, .006, .002, .0205, 0, .003), "Metal", ACO], [RB(.009, .042, .006, .002, -.0205, 0, .003), "Metal", ACO], [RB(.036, .010, .007, .002, 0, 0, .004), "Metal", ACO]], 0, 0, [s * .052, 1.354, .17], { fora: .006, rolo: s * -.62 });
  solto([[RB(.050, .030, .008, .003, 0, 0, .004), "Metal", ACO], [RB(.030, .014, .010, .002, 0, 0, .005), "Borracha", PRETO]], 0, 0, [s * .110, .868, .13], { so: (s > 0 ? "Left" : "Right") + "UpLeg", fora: .007 });
}
solto([[RB(.060, .036, .008, .003, 0, 0, .004), "Metal", ACO], [RB(.036, .018, .011, .002, 0, 0, .005), "Metal", cor(0x6d747a)]], 0, 0, [0, 1.0, .16], { so: "Hips", f: A.cinto, fora: .001 });
/* (a corrente central de mosquetões fica abaixo, junto dos outros) */
/* rádio no peito esquerdo */
solto([[RB(.048, .098, .028, .006, 0, 0, .014), "Borracha", cor(0x1a1f21)], [RB(.032, .024, .004, .001, 0, .022, .029), "Lente", cor(0x5c796d)], [RB(.034, .003, .003, .001, 0, -.006, .029), "Borracha", cor(0x3b4246)], [RB(.034, .003, .003, .001, 0, -.014, .029), "Borracha", cor(0x3b4246)], [RB(.034, .003, .003, .001, 0, -.022, .029), "Borracha", cor(0x3b4246)],
  [new T.CylinderGeometry(.0055, .0055, .012, 12).translate(.014, .054, .014), "Borracha", PRETO], [new T.CylinderGeometry(.0032, .0046, .105, 10).translate(-.014, .100, .014), "Borracha", PRETO], [RB(.054, .020, .032, .004, 0, -.030, .014), "Borracha", PRETO]], 0, 0, [.110, 1.385, .13], { fora: .004, rolo: -.06 });
/* mosquetões e cordins no cinto: balançam (ossos "alca") */
const mosq = (r = .0042) => { const P = []; for(let k = 0; k < 24; k++){ const a = k / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push([.019 * Math.sign(c) * Math.pow(Math.abs(c), .75) * (1 + s * .16), .040 * Math.sign(s) * Math.pow(Math.abs(s), .85) - .034, 0]); } return tubo(P, r, 48, true); };
for(const s of [-1, 1]){ const L = (s > 0 ? "Left" : "Right") + "Alca_1", o = [s * .172, .985, .050];
  solto([[new T.TorusGeometry(.010, .0032, 8, 18), "Metal", ACO]], 0, 0, o, { so: "Hips", f: A.cinto, fora: .003 });
  const n = [s * .85, 0, .5], pr = projeta(base, [o[0], .93, .055], .012); solto([[mosq(), "Metal", ACO], [new T.CylinderGeometry(.0066, .0066, .026, 12).translate(.0195, -.030, 0), "Metal", s > 0 ? cor(0xc9742c) : cor(0x8a9198)]], 0, 0, [pr[0], .975, pr[2]], { so: L, nor: n, f: null });
  const c = projeta(base, [s * .15, .86, .10], .010), P = [[0, 0, 0], [.004, -.05, .004], [.010, -.105, .006], [.030, -.140, .008], [.052, -.120, .008], [.050, -.065, .006], [.026, -.030, .004], [.004, -.004, .003]].map(([x, y, z]) => [x * -1, y, z]);
  solto(tubo(P, .0048, 44, false, 7), "Tecido", (x, y, z) => { const k = .75 + .5 * ruido(x * 300, y * 300, z * 300); return CORDA.map(v => v * k); }, [c[0], .925, c[2] + .004], { so: L, nor: n, f: null }); }
/* corrente central: mosquetões encadeados do peito ao cinto, com o dourado na ponta */
{ const DOURADO = cor(0xb9822a), L = [[1.305, "Spine2", ACO, .10, .95], [1.232, "Spine1", ACO, -.12, .95], [1.160, "Spine1", ACO, .08, .9], [1.090, "Spine", ACO, -.10, .95], [1.018, "Hips", DOURADO, .22, 1.05]];
  L.forEach(([y, so, c, rolo, k], i) => { const p = projeta(base, [i % 2 ? .003 : -.003, y - .03, .17], i % 2 ? .015 : .010); solto([[mosq(.0046).scale(k, k, 1), "Metal", c], [new T.CylinderGeometry(.0068, .0068, .024, 12).translate(.0195 * k, -.030, 0), "Metal", i === 4 ? cor(0xd2a24a) : cor(0x7d848a)]], 0, 0, [p[0], y, p[2]], { so, rolo, nor: [0, 0, 1], f: null }); }); }
/* alargador preto na orelha */
for(const s of [-1, 1]){ const g = new T.CylinderGeometry(.0052, .0052, .006, 16).rotateZ(Math.PI / 2); g.translate(s * .0835, 1.6590, -.008); deGeo(g, "Borracha", PRETO, { so: "Head" }); }
await grava(SAIDA, animacoes());

import { CatmullRomCurve3, Vector3 } from "three";

/* ============================================================================================================
   RIOS DO FORTALEZA: uma linha suave por rio, a mesma para o 3D, o relevo (que cava o leito nela) e o mapa.
   Os pontos do KML continuam sendo os pontos de passagem; a curva só arredonda o caminho entre eles.
   ============================================================================================================ */
const PASSO = 25;

/** curva pelos pontos de passagem, em passos iguais (u) */
export function curvaRio(pontos, passo = PASSO){
  const cv = new CatmullRomCurve3(pontos.map(q => new Vector3(q[0], 0, q[1])), false, "centripetal"); cv.arcLengthDivisions = Math.max(200, pontos.length * 60);
  return cv.getSpacedPoints(Math.max(2, Math.round(cv.getLength() / passo))).map(v => [v.x, v.z]);
}
export const indicePerto = (L, p) => { let k = 0, m = Infinity; L.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if(d < m){ m = d; k = i; } }); return k; };

/** onde o segmento iC → iC+1 cruza a borda (emTerra(x, z) = ainda no planalto) */
export function cruzaBorda(pontos, iC, emTerra){ const A = pontos[iC], B = pontos[iC + 1], pt = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; let lo = 0, hi = 1; for(let k = 0; k < 40; k++){ const m = (lo + hi) / 2; if(emTerra(...pt(m))) lo = m; else hi = m; } return pt(hi); }

/** rio que corre no planalto até o ponto iC, cai na borda e segue no vale: { pts, iq (índice da queda), queda, rumo } */
export function rioComQueda(pontos, iC, emTerra){
  const queda = cruzaBorda(pontos, iC, emTerra), pts = curvaRio([...pontos.slice(0, iC + 1), queda, ...pontos.slice(iC + 1)]), iq = indicePerto(pts, queda), a = pontos[iC], b = pontos[iC + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); pts[iq] = queda;
  return { pts, iq, queda, rumo: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}

/** ponto do rio principal onde o afluente entra: um pouco abaixo do ponto mais próximo, para a água chegar no sentido da corrente */
export const encontro = (principal, fim, adiante = 70) => principal[Math.min(principal.length - 1, indicePerto(principal, fim) + Math.round(adiante / PASSO))].slice();

/** cotas que só descem no sentido da água: sobe o que ficou abaixo do trecho seguinte (a água nunca entra no chão) */
export function sempreDesce(y, minimo = .004){ const o = Array.from(y); for(let i = o.length - 2; i >= 0; i--) o[i] = Math.max(o[i], o[i + 1] + minimo); return o; }

/** leito no planalto: metade corta os altos, metade preenche os baixos, terminando na cota da borda (a queda não muda de altura) */
export function leitoPlanalto(h){ const n = h.length, corta = []; let m = Infinity; for(let i = 0; i < n; i++) corta.push(m = Math.min(m, h[i])); const enche = sempreDesce(h, 0); return sempreDesce(h.map((_, i) => { const w = Math.max(.35, (i / (n - 1)) ** 2); return corta[i] * (1 - w) + enche[i] * w; }), .03); }

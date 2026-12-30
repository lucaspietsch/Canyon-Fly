import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import { RELEVO_FORTALEZA as G } from "../dados/relevo-fortaleza.js";

/* Topo do planalto do Fortaleza: a grade do relevo real recortada pelo contorno da borda. Cada célula vira dois triângulos com a mesma diagonal
   da leitura de altura; nas células cortadas pela borda, cada triângulo é recortado pelo contorno (assim a malha termina exatamente no lábio). */
const corta = (P, f) => { const o = []; for(let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if(fa >= 0) o.push(a); if((fa > 0 && fb < 0) || (fa < 0 && fb > 0)){ const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };

/* fino: { perto(x0, x1, z0, z1), n } divide em n × n as células onde a altura não é mais a da grade (cume do Pico da Jararaca) */
export function malhaPlanalto(poli, altura, furo = null, fino = null){
  const S = G.passo, pos = [], nor = [], uv = [];
  let ax = 1e9, bx = -1e9, az = 1e9, bz = -1e9; for(const [x, z] of poli){ ax = Math.min(ax, x); bx = Math.max(bx, x); az = Math.min(az, z); bz = Math.max(bz, z); }
  const i0 = Math.floor(ax / S), i1 = Math.ceil(bx / S), j0 = Math.floor(az / S), j1 = Math.ceil(bz / S);
  const corte = new Set(), K = (i, j) => i * 100003 + j;                                            // células por onde a borda passa
  for(let n = 0; n < poli.length; n++){ const a = poli[n], b = poli[(n + 1) % poli.length], q = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (S * .2))); for(let k = 0; k <= q; k++){ const x = a[0] + (b[0] - a[0]) * k / q, z = a[1] + (b[1] - a[1]) * k / q; for(const ex of [-S * .11, S * .11]) for(const ez of [-S * .11, S * .11]) corte.add(K(Math.floor((x + ex) / S), Math.floor((z + ez) / S))); } }
  let e = 55; const vert = (x, z) => { const nx = altura(x - e, z) - altura(x + e, z), nz = altura(x, z - e) - altura(x, z + e), l = Math.hypot(nx, 2 * e, nz); pos.push(x, altura(x, z), z); nor.push(nx / l, 2 * e / l, nz / l); uv.push(x, -z); };
  const tri = (a, b, c) => { const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if(Math.abs(s) < 1e-4) return; vert(...a); if(s < 0){ vert(...b); vert(...c); } else { vert(...c); vert(...b); } };   // normal para cima
  const emite = (P) => { if(P.length < 3) return; if(P.length === 3) return tri(...P); for(const [a, b, c] of ShapeUtils.triangulateShape(P.map(p => new Vector2(p[0], p[1])), [])) tri(P[a], P[b], P[c]); };
  for(let j = j0; j < j1; j++){
    const z = j * S; let faixa = null;
    /* cruzamentos do contorno com o meio da linha de células: dizem quais células inteiras estão dentro */
    const zm = z + S / 2, cr = []; for(let n = 0, m = poli.length - 1; n < poli.length; m = n++){ const a = poli[n], b = poli[m]; if((a[1] > zm) !== (b[1] > zm)) cr.push(a[0] + (b[0] - a[0]) * (zm - a[1]) / (b[1] - a[1])); } cr.sort((a, b) => a - b);
    for(let i = i0; i < i1; i++){
      const x = i * S, cortada = corte.has(K(i, j)); let dentro = false; if(!cortada){ const xm = x + S / 2; let n = 0; while(n < cr.length && cr[n] < xm) n++; dentro = n % 2 === 1; if(!dentro) continue; }
      let ret = [[x, x + S, z, z + S]];
      if(furo && x < furo[1] && x + S > furo[0] && z < furo[3] && z + S > furo[2]){ const [a, b, c, d] = furo, u = Math.max(x, a), v = Math.min(x + S, b); ret = [[x, u, z, z + S], [v, x + S, z, z + S], [u, v, z, Math.max(z, c)], [u, v, Math.min(z + S, d), z + S]].filter(r => r[1] - r[0] > .01 && r[3] - r[2] > .01); }
      const den = fino && fino.perto(x, x + S, z, z + S), s = den ? S / fino.n : S; e = den ? 14 : 55;
      if(den){ ret = []; for(let b = 0; b < fino.n; b++) for(let a = 0; a < fino.n; a++) ret.push([x + a * s, x + (a + 1) * s, z + b * s, z + (b + 1) * s]); }
      for(const [xa, xb, za, zb] of ret){
        if(den){ if(cortada && !faixa) faixa = corta(corta(poli, p => p[1] - z), p => z + S - p[1]);
          const q = cortada ? corta(corta(corta(corta(faixa, p => p[0] - xa), p => xb - p[0]), p => p[1] - za), p => zb - p[1]) : [[xa, za], [xb, za], [xb, zb], [xa, zb]]; for(const lado of [1, -1]) emite(corta(q, p => lado * (s - (p[0] - xa) - (p[1] - za)))); continue; }
        const inteira = !cortada && xa === x && xb === x + S && za === z && zb === z + S;
        if(inteira){ const a = [x, z], b = [x + S, z], c = [x, z + S], d = [x + S, z + S]; tri(a, c, b); tri(b, c, d); continue; }
        let base; if(cortada){ if(!faixa) faixa = corta(corta(poli, p => p[1] - z), p => z + S - p[1]); base = corta(corta(faixa, p => p[0] - xa), p => xb - p[0]); if(za > z) base = corta(base, p => p[1] - za); if(zb < z + S) base = corta(base, p => zb - p[1]); } else base = [[xa, za], [xb, za], [xb, zb], [xa, zb]];
        for(const lado of [1, -1]) emite(corta(base, p => lado * (S - (p[0] - x) - (p[1] - z))));
      }
    }
  }
  const ge = new BufferGeometry(); ge.setAttribute("position", new Float32BufferAttribute(pos, 3)); ge.setAttribute("normal", new Float32BufferAttribute(nor, 3)); ge.setAttribute("uv", new Float32BufferAttribute(uv, 2)); return ge;
}

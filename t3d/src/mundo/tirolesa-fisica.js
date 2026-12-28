import { PORT, cabY } from "../portico.js";

/* DESCIDA DA TIROLESA pela física: gravidade ao longo da catenária, atrito das roldanas e arrasto do ar.
   Trabalha em metros e segundos; o cabo é o mesmo que se vê (cabY). A rampa inicial é forte, o meio é o mais rápido
   e o fim do cabo quase não tem declive: o próprio cabo e o ar reduzem a velocidade antes das molas. */
const U = 2.94, G = 9.81;
export const DESCIDA = { massaKg: 92, arrastoM2: .46, atrito: .011, densidadeAr: 1.09, freioFinalM: 60, chegadaMs: 13 };       // chegadaMs: velocidade ao tocar nas molas (a cena do recebimento começa nela)

export function simulaDescida(xIni = PORT.lanca + 3, xFim = 90, o = {}){
  const c = { ...DESCIDA, ...o }, dt = 1 / 60, pos = [0], vel = [0]; let x = Math.min(xIni, PORT.lanca), v = .6, s = 0, t = 0; const total = (xIni - xFim) / U;
  while(x > xFim && t < 240){
    const i = (cabY(0, x + 3) - cabY(0, x - 3)) / 6, cs = 1 / Math.hypot(1, i), a = G * i * cs - c.atrito * G * cs - .5 * c.densidadeAr * c.arrastoM2 * v * v / c.massaKg, falta = (x - xFim) / U;
    v = Math.max(1.5, v + a * dt); if(falta < c.freioFinalM){ const lim = Math.sqrt(c.chegadaMs ** 2 + 2 * 2.2 * falta); if(v > lim) v = lim; }                 // freio progressivo (2,2 m/s²) só se ainda vier rápido
    x -= v * cs * dt * U; s += v * dt; t += dt; pos.push(Math.min(1, (xIni - x) / U / total)); vel.push(v);
  }
  pos[pos.length - 1] = 1; const le = (L, q) => { const k = Math.max(0, Math.min(L.length - 1, q / dt)), n = Math.floor(k), f = k - n; return n + 1 < L.length ? L[n] * (1 - f) + L[n + 1] * f : L[n]; };
  return { duracao: t, comprimento: s, maxima: Math.max(...vel), chegada: vel[vel.length - 1], fracao: (q) => le(pos, q), velocidade: (q) => le(vel, q) };
}

/* GUARDA DO SAVE: enquanto o modo de teste está ligado, o localStorage vira uma cópia em memória.
   O jogo lê o save real como ele estava ao abrir, mas nada do que grava, apaga ou limpa chega ao disco. sessionStorage segue normal. */
export function protegeSave(w){
  let real = null; try{ real = w.localStorage; }catch(_){ /* navegador sem armazenamento */ }
  const P = w.Storage && w.Storage.prototype; if(!real || !P) return { memoria: () => ({}), desfaz(){} };
  const nomes = ["getItem", "setItem", "removeItem", "clear", "key", "length"], orig = Object.fromEntries(nomes.map(n => [n, Object.getOwnPropertyDescriptor(P, n)]));
  const inicio = new Map(); for(let i = 0; i < real.length; i++){ const k = real.key(i); inicio.set(k, real.getItem(k)); }
  const copia = new Map(inicio), meu = (s) => s === real;
  const troca = (n, f) => Object.defineProperty(P, n, { ...orig[n], value: function(...a){ return meu(this) ? f(...a) : orig[n].value.apply(this, a); } });
  troca("getItem", (k) => copia.has(String(k)) ? copia.get(String(k)) : null);
  troca("setItem", (k, v) => { copia.set(String(k), String(v)); });
  troca("removeItem", (k) => { copia.delete(String(k)); });
  troca("clear", () => { copia.clear(); });
  troca("key", (i) => [...copia.keys()][i] ?? null);
  Object.defineProperty(P, "length", { ...orig.length, get(){ return meu(this) ? copia.size : orig.length.get.call(this); } });
  /* só o que mudou em relação ao save real: null = apagado no teste */
  const memoria = () => { const o = {}; for(const [k, v] of copia) if(inicio.get(k) !== v) o[k] = v; for(const k of inicio.keys()) if(!copia.has(k)) o[k] = null; return o; };
  return { memoria, desfaz(){ for(const n of nomes) Object.defineProperty(P, n, orig[n]); } };
}

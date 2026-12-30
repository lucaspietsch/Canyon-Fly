/* SEED FIXA: troca Math.random por um gerador repetível (mulberry32) e devolve o original com fixa(null). */
export function criarSemente(alvo = Math){
  const original = alvo.random; let atual = null;
  function fixa(n){
    if(n === null || n === undefined){ if(atual !== null) alvo.random = original; atual = null; return null; }
    const v = Number(n); if(!Number.isFinite(v)) throw new Error("Semente inválida: " + n);
    let a = v >>> 0;
    alvo.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return (atual = v);
  }
  return { fixa, get atual(){ return atual; } };
}

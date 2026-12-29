/* RELÓGIO FIXO: com ele ligado o tempo só anda quando avanca(ms) é chamado. Controla requestAnimationFrame, performance.now, Date.now,
   setTimeout/setInterval e as animações CSS. Desligado, tudo segue no navegador; o que estava pendente passa de um modo para o outro. */
export function criarRelogioFixo(w){
  const perf = w.performance, agoraReal = perf.now.bind(perf), dataReal = w.Date.now.bind(w.Date), nat = {};
  for(const n of ["requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout", "clearInterval"]) nat[n] = w[n].bind(w);
  let ligado = false, virtual = 0, folga = 0, quadros = 0, prox = 1e9; const quadro = new Map(), espera = new Map(), animadas = new Set(), dif = dataReal() - agoraReal();
  const agora = () => ligado ? virtual : agoraReal() + folga;                                                // folga: ao desligar, o tempo do jogo nunca volta para trás
  const erro = (e) => nat.setTimeout(() => { throw e; }, 0), chama = (f, ...a) => { try{ f(...a); }catch(e){ erro(e); } };   // um erro do jogo aparece no console como sempre, sem parar o avanço
  function armaQuadro(e){ e.nat = nat.requestAnimationFrame(t => { quadro.delete(e.id); e.f(t + folga); }); }
  function armaEspera(e){ e.nat = nat.setTimeout(() => { if(e.rep){ e.em = agora() + e.ms; armaEspera(e); } else espera.delete(e.id); e.f(...e.a); }, Math.max(0, e.em - agora())); }
  const agenda = (rep) => (f, ms, ...a) => { if(typeof f !== "function") throw new Error("O relógio de teste só aceita funções"); const e = { id: ++prox, f, a, rep, ms: Math.max(rep ? 1 : 0, +ms || 0) }; e.em = agora() + e.ms; espera.set(e.id, e); if(!ligado) armaEspera(e); return e.id; };
  const cancela = (id) => { const e = espera.get(id); if(!e) return nat.clearTimeout(id); espera.delete(id); if(!ligado) nat.clearTimeout(e.nat); };

  w.requestAnimationFrame = (f) => { const e = { id: ++prox, f }; quadro.set(e.id, e); if(!ligado) armaQuadro(e); return e.id; };
  w.cancelAnimationFrame = (id) => { const e = quadro.get(id); if(!e) return nat.cancelAnimationFrame(id); quadro.delete(id); if(!ligado) nat.cancelAnimationFrame(e.nat); };
  w.setTimeout = agenda(false); w.setInterval = agenda(true); w.clearTimeout = w.clearInterval = cancela;
  perf.now = agora; w.Date.now = () => Math.round(agora() + dif);

  function animacoes(ms){
    for(const a of w.document?.getAnimations?.() || []){ if(!animadas.has(a)){ if(a.playState !== "running") continue; a.pause(); animadas.add(a); }
      const t = (+a.currentTime || 0) + ms, fim = a.effect?.getComputedTiming().endTime ?? 0; if(t >= fim){ animadas.delete(a); a.finish(); } else a.currentTime = t; }
  }
  function liga(){
    if(ligado) return; virtual = agora(); ligado = true;
    for(const e of quadro.values()) nat.cancelAnimationFrame(e.nat); for(const e of espera.values()) nat.clearTimeout(e.nat);
  }
  function desliga(){
    if(!ligado) return; folga = Math.max(0, virtual - agoraReal()); ligado = false;
    for(const e of quadro.values()) armaQuadro(e); for(const e of espera.values()) armaEspera(e); for(const a of animadas) a.play(); animadas.clear();
  }
  function avanca(ms){
    if(!ligado) liga(); const alvo = virtual + ms;
    for(let n = 0; n < 10000; n++){ let e = null; for(const q of espera.values()) if(q.em <= alvo && (!e || q.em < e.em)) e = q; if(!e) break;
      virtual = Math.max(virtual, e.em); if(e.rep) e.em += e.ms; else espera.delete(e.id); chama(e.f, ...e.a); }
    virtual = alvo; animacoes(ms); const fila = [...quadro.values()]; for(const e of fila) if(quadro.delete(e.id)) chama(e.f, virtual); quadros++;
  }
  return { liga, desliga, avanca, get ligado(){ return ligado; }, get quadros(){ return quadros; }, get agora(){ return agora(); } };
}

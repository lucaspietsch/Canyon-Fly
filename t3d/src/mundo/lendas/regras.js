// Regras sem Three.js/DOM: o mesmo contrato serve para testes, saves e novos chefões.
export const limita = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function faseAtual(d, hp){
  return d.fases.findIndex(f => hp / d.vida > f.acima) < 0 ? d.fases.length - 1 : d.fases.findIndex(f => hp / d.vida > f.acima);
}
export function podeAparecer(d, { hora, lua, semana, epoca, missao, local }){
  const a = d.aparece || {}, min = a.horaMin ?? 0, max = a.horaMax ?? 24;
  const h = min > max ? hora >= min || hora < max : hora >= min && hora < max;
  return h && (!a.epoca || a.epoca === epoca) && (!a.luaMin || lua >= a.luaMin) && (!a.sexta || semana === 5) && (!a.missao || missao === a.missao) && (!a.local || a.local === local);
}
export function danoEfetivo(d, n, elemento){
  if(d.barra === 'furia') return 0;
  return Math.max(0, Number(n) || 0) * (d.fraquezas?.[elemento]?.multiplicador ?? d.resistencias?.[elemento] ?? 1);
}
export function novoSave(){ return { v: 1, causos: {}, caderno: {}, escolhas: {}, itens: {}, respeito: 60, marcaAte: -1, mudas: [], moeda: 0 }; }
export function restauraSave(s){
  const r = novoSave(); if(!s || s.v !== 1) return r;
  for(const k of ['causos','caderno','escolhas','itens']) if(s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) r[k] = s[k];
  r.respeito = limita(Number.isFinite(s.respeito) ? s.respeito : 60, 0, 100);
  r.marcaAte = Number.isFinite(s.marcaAte) ? s.marcaAte : -1;
  r.mudas = Array.isArray(s.mudas) ? s.mudas.filter(p => Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.dia)).slice(0, 30) : [];
  r.moeda = Math.max(0, Number(s.moeda) || 0); return r;
}
export function respondeGrito(s, agora){
  if(agora > s.ate || s.ate <= 0) return false;
  s.respostas++; s.ate = agora + 10; return s.respostas >= 3;
}
export function passoOlhar(s, dt, olhando){
  if(s.cegueira > 0){ s.cegueira = Math.max(0, s.cegueira - dt); if(!s.cegueira) s.valor = 0; return; }
  s.valor = limita(s.valor + dt * (olhando ? .25 : -.5));
  if(s.valor >= 1) s.cegueira = 4;
}
export function linhaLivre(a,b,obstaculos){
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const c of obstaculos){
    if(c.ativo&&!c.ativo())continue;
    let t0=0,t1=1;
    for(const [p,d,min,max] of [[a.x,dx,c.x0,c.x1],[a.z,dz,c.z0,c.z1]]){
      if(Math.abs(d)<1e-8){if(p<min||p>max){t0=2;break;}}
      else{const u=(min-p)/d,v=(max-p)/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v));}
    }
    if(t0<t1&&t0<.98&&t1>.02)return false;
  }
  return true;
}

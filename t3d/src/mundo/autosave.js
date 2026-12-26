/* ============================================================================================================
   SALVAMENTO AUTOMÁTICO (Etapa 1 do plano "estabilidade e planície")
   • A cada 20 s de jogo, ao esconder a aba (visibilitychange), ao sair (pagehide) e quando o WebGL cai, grava a posição do
     jogador, o personagem ativo e a hora do dia em localStorage ("canyonfly:posicao:v1") e pede às missões que salvem.
   • Retomar: o botão "Continuar" do menu e o recarregamento automático depois de perder o WebGL (sessionStorage
     "canyonfly:retomar") escolhem o personagem salvo e põem o jogador de volta no lugar salvo.
   • Não troca o formato de nenhum save existente (missões, lendas, personagens continuam nas mesmas chaves).
   ============================================================================================================ */
export const CHAVE_POSICAO = "canyonfly:posicao:v1";
export const CHAVE_RETOMAR = "canyonfly:retomar";
const INTERVALO_S = 20;
const VALIDADE_MS = 30 * 24 * 3600 * 1000;

export function lerPosicao(){
  try{ const j = JSON.parse(localStorage.getItem(CHAVE_POSICAO) || "null");
    return j && j.v === 1 && isFinite(j.x) && isFinite(j.z) && Date.now() - (j.t || 0) < VALIDADE_MS ? j : null; }catch(_){ return null; }
}
/* pedido de retomada: só vale uma vez (o próximo carregamento normal começa do jeito de sempre) */
export function pedidoRetomar(){
  let r = false; try{ r = sessionStorage.getItem(CHAVE_RETOMAR) === "1"; sessionStorage.removeItem(CHAVE_RETOMAR); }catch(_){ /* sem armazenamento */ }
  return r || (typeof window !== "undefined" && !!window.CANYONFLY_RETOMAR);
}

export function criarAutosave(M){
  const S = { t: 0, ultimo: 0, n: 0, falhas: 0, retomado: false };
  function estado(){
    const am = M.H && M.H.andarMod, e = am && am.estado && am.estado();
    if(!e || !isFinite(e.x) || !isFinite(e.z)) return null;
    let hora = null; try{ hora = M.ciclo && M.ciclo.hora ? +M.ciclo.hora().toFixed(2) : null; }catch(_){ /* sem ciclo */ }
    return { v: 1, t: Date.now(), x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10, yaw: +(e.yaw || 0).toFixed(3), camYaw: +(e.camYaw || 0).toFixed(3),
      personagem: M.personagens && M.personagens.S ? M.personagens.S.ativo : "pit", zona: M.zonas ? M.zonas.atual : "", hora };
  }
  function salva(motivo = "auto"){
    if(M.preparando || M.selecionandoInicial) return false;                // antes de escolher o personagem não há posição de verdade
    const e = estado(); if(!e) return false; e.motivo = motivo;
    try{ localStorage.setItem(CHAVE_POSICAO, JSON.stringify(e)); }catch(_){ S.falhas++; return false; }
    try{ if(M.missoes && M.missoes.salvar) M.missoes.salvar(); else if(M.missoes && M.missoes.salva) M.missoes.salva(); }catch(err){ M.diagnostico && M.diagnostico.registraErro("autosave/missões", err); }
    S.ultimo = Date.now(); S.n++; return true;
  }
  /* volta ao lugar salvo (depois de escolher o personagem salvo) */
  function retoma(){
    const j = lerPosicao(); if(!j) return false;
    try{ if(j.personagem && M.personagens && M.personagens.S.ativo !== j.personagem) M.personagens.escolhe(j.personagem); }catch(e){ M.diagnostico && M.diagnostico.registraErro("retomar/personagem", e); }
    try{ if(M.personagens && M.personagens.S.tela) M.personagens.fechaTela(true); }catch(_){ /* tela já fechada */ }
    try{ if(j.hora !== null && isFinite(j.hora) && M.ciclo && M.ciclo.ajustaHora) M.ciclo.ajustaHora(j.hora); }catch(_){ /* sem ciclo */ }
    const am = M.H && M.H.andarMod; if(!am) return false;
    am.colocar(j.x, j.z, isFinite(j.camYaw) ? j.camYaw : j.yaw);
    S.retomado = true; if(M.ctx && M.ctx.mostraAviso) M.ctx.mostraAviso("Retomado de onde você parou");
    return true;
  }
  if(typeof document !== "undefined"){
    document.addEventListener("visibilitychange", () => { if(document.hidden) salva("aba escondida"); });
    addEventListener("pagehide", () => salva("saída"));
  }
  function tick(dt){ S.t += dt; if(S.t >= INTERVALO_S){ S.t = 0; salva("auto"); } }
  return { S, salva, retoma, estado, tick, semCongelar: true, nome: "autosave", info: () => "" };
}

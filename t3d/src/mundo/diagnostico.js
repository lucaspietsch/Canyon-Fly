import { U } from "./config.js";

/* ============================================================================================================
   DIAGNÓSTICO DE ESTABILIDADE (Etapa 0 do plano "estabilidade e planície")
   • Painel: F9 no PC · toque longo (0,7 s) no minimapa no celular. Mostra FPS e tempo de quadro, renderer.info,
     memória JS, pedaços de terreno/campos (vivos, na fila, em cache) e velocidade/altitude do Pit.
   • Log circular dos últimos 60 s em localStorage ("canyonfly:diag"). Se a aba cair (o SO matar a aba, travar ou
     fechar sem o evento de saída), ao reabrir aparece "O jogo fechou sozinho na última sessão" com os números do
     momento da queda e o botão "Copiar relatório".
   • Teste de voo automático (Ctrl+Shift+V ou M.diagnostico.vooTeste()): o Pit atravessa Fortaleza ↔ Itaimbezinho
     em linha reta na velocidade máxima por 3 min; a tabela por amostra fica em M.diagnostico.S.tabela.
   • Atalhos: Ctrl+Shift+F teleporta ao pé do Fortaleza · Ctrl+Shift+V liga/desliga o voo automático.
   ============================================================================================================ */
const CHAVE = "canyonfly:diag";
const LIMITE_S = 60;

export function lerRelatorioAnterior(){
  try{ const j = JSON.parse(localStorage.getItem(CHAVE) || "null"); return j && j.amostras && j.amostras.length && !j.saiuLimpo ? j : null; }catch(_){ return null; }
}

export function criarDiagnostico(M){
  const S = { amostras: [], painel: null, aberto: false, quadros: 0, somaMs: 0, piorMs: 0, ultimo: performance.now(), tAmostra: 0, tGrava: 0, inicio: Date.now(), voo: null, tabela: [], erros: 0, listaErros: [] };
  const anterior = lerRelatorioAnterior();
  const grava = (limpo = false) => { try{ localStorage.setItem(CHAVE, JSON.stringify({ inicio: S.inicio, saiuLimpo: limpo, emFundo: document.hidden, ua: navigator.userAgent.slice(0, 160), erros: S.erros, listaErros: S.listaErros, amostras: S.amostras })); }catch(_){ /* armazenamento cheio ou bloqueado */ } };
  grava(false);
  /* saída "limpa": recarregar ou fechar pelo navegador; uma queda não dispara estes eventos */
  addEventListener("pagehide", () => grava(true)); addEventListener("beforeunload", () => grava(true));
  document.addEventListener("visibilitychange", () => grava(false));

  /* ---------- números ---------- */
  function pedacos(){
    const c = M.campos && M.campos.S, b = M.bordasItaimbezinho && M.bordasItaimbezinho.S;
    return { camposVivos: c ? c.vivos.size : 0, camposFila: c ? c.fila.length : 0,
      bordasVivos: b ? b.vivos.size : 0, bordasFila: b ? (b.fila.length + (b.filaLonge ? b.filaLonge.length : 0)) : 0, bordasCache: b ? ((b.distantes ? b.distantes.size : 0) + (b.celulas ? b.celulas.size : 0)) : 0 };
  }
  function pit(){
    const J = M.jogador && M.jogador(), P = M.poderes && M.poderes.pit; if(!J) return { kmh: 0, altM: 0 };
    const v = P && P.mobilidade && P.mobilidade.S, vert = v ? v.verticalMS || 0 : 0;
    const kmh = S.voo ? S.voo.kmh : Math.hypot((J.vel || 0) / U, vert) * 3.6;
    const alt = S.voo ? S.voo.altM : v && v.voando ? v.alturaM : 0;
    return { kmh: Math.round(kmh), altM: Math.round(alt) };
  }
  function amostra(fps, ms, pior){
    const r = M.renderer && M.renderer.info, mem = performance.memory, J = M.jogador && M.jogador();
    return { t: Math.round((Date.now() - S.inicio) / 1000), fps: +fps.toFixed(1), ms: +ms.toFixed(1), piorMs: Math.round(pior),
      geo: r ? r.memory.geometries : 0, tex: r ? r.memory.textures : 0, calls: r ? r.render.calls : 0, triK: r ? Math.round(r.render.triangles / 1000) : 0,
      memMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null, limiteMB: mem ? Math.round(mem.jsHeapSizeLimit / 1048576) : null,
      ...pedacos(), ...pit(), zona: M.zonas ? M.zonas.atual : "", x: J ? Math.round(J.x) : 0, z: J ? Math.round(J.z) : 0 };
  }

  /* ---------- painel ---------- */
  function monta(){ if(S.painel || !M.ui) return; const el = document.createElement("div"); el.dataset.hud = "diagnostico";
    el.style.cssText = "position:absolute;right:8px;top:140px;z-index:90;min-width:230px;max-width:min(320px,88vw);padding:8px 10px;border-radius:10px;background:rgba(6,10,8,.86);border:1px solid #4a6a52;color:#d8f0dc;font:600 11px/1.45 ui-monospace,Consolas,monospace;pointer-events:none;white-space:pre;display:none;";
    M.ui.appendChild(el); S.painel = el; }
  function desenha(a){ if(!S.painel || !S.aberto || !a) return;
    S.painel.textContent = "DIAGNÓSTICO (F9)\n" +
      "FPS " + a.fps + "  quadro " + a.ms + " ms  pior " + a.piorMs + " ms\n" +
      "geometrias " + a.geo + "  texturas " + a.tex + "\n" +
      "draw calls " + a.calls + "  triângulos " + a.triK + "k\n" +
      "memória JS " + (a.memMB === null ? "—" : a.memMB + " / " + a.limiteMB + " MB") + "\n" +
      "campos vivos " + a.camposVivos + "  fila " + a.camposFila + "\n" +
      "bordas vivas " + a.bordasVivos + "  fila " + a.bordasFila + "  cache " + a.bordasCache + "\n" +
      "Pit " + a.kmh + " km/h  altitude " + a.altM + " m\n" +
      (M.luzCinema ? M.luzCinema.info() + "\n" : "") + (M.terrenoCinema && M.terrenoCinema.info() ? M.terrenoCinema.info() + "\n" : "") + (M.atmosferaCinema && M.atmosferaCinema.info() ? M.atmosferaCinema.info() + "\n" : "") + (M.avatarGLB && M.avatarGLB.info() ? M.avatarGLB.info() + "\n" : "") + (M.paredoesBasalto ? M.paredoesBasalto.info() + "\n" : "") + (M.corte ? "corte por distância " + M.corte.S.cortados + "/" + M.corte.S.lista.length + (M.corte.S.fator < 1 ? " (×" + M.corte.S.fator + ")" : "") + "\n" : "") +
      "zona " + a.zona + (S.voo ? "\nVOO AUTOMÁTICO " + Math.round(S.voo.restante) + " s" : "") +
      (S.erros ? "\nerros " + S.erros + (S.listaErros.length ? " · último: " + S.listaErros[S.listaErros.length - 1].origem + ": " + S.listaErros[S.listaErros.length - 1].msg.slice(0, 60) : "") : "") +
      (M.autosave && M.autosave.S.ultimo ? "\nsalvo há " + Math.round((Date.now() - M.autosave.S.ultimo) / 1000) + " s" : ""); }
  function alterna(on = !S.aberto){ monta(); S.aberto = on; if(S.painel) S.painel.style.display = on ? "block" : "none"; desenha(S.amostras[S.amostras.length - 1]); }
  /* toque longo no minimapa (celular) abre/fecha o painel sem abrir o mapa grande */
  function ligaToqueLongo(){ const col = M.ui && M.ui.querySelector('[data-hud="mapa"]'); const caixa = col && col.firstElementChild; if(!caixa || caixa._diag) return; caixa._diag = true; let tm = null, longo = false;
    caixa.addEventListener("pointerdown", () => { longo = false; clearTimeout(tm); tm = setTimeout(() => { longo = true; alterna(); }, 700); }, true);
    const solta = () => clearTimeout(tm); caixa.addEventListener("pointerup", solta, true); caixa.addEventListener("pointercancel", solta, true); caixa.addEventListener("pointerleave", solta, true);
    caixa.addEventListener("click", e => { if(longo){ longo = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true); }

  /* ---------- aviso de queda na sessão anterior ---------- */
  function avisoQueda(){ if(!anterior || !M.ui || document.querySelector('[data-hud="aviso-queda"]')) return; const u = anterior.amostras[anterior.amostras.length - 1];
    const el = document.createElement("div"); el.dataset.hud = "aviso-queda"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "O jogo fechou sozinho na última sessão");
    el.style.cssText = "position:absolute;left:50%;top:70px;transform:translateX(-50%);z-index:95;width:min(420px,92vw);padding:12px 14px;border-radius:12px;background:rgba(30,10,8,.94);border:1px solid #c0503a;color:#fbe8e0;font:600 13px/1.45 system-ui,sans-serif;pointer-events:auto;";
    const linhas = u ? ["FPS " + u.fps + " · quadro " + u.ms + " ms (pior " + u.piorMs + " ms)", "geometrias " + u.geo + " · texturas " + u.tex + " · triângulos " + u.triK + "k", "memória JS " + (u.memMB === null ? "—" : u.memMB + " MB"), "Pit " + u.kmh + " km/h · " + u.altM + " m · zona " + u.zona + (anterior.emFundo ? " · estava em segundo plano" : "")] : [];
    el.innerHTML = "<b>O jogo fechou sozinho na última sessão</b><div style='margin:6px 0;font:600 11.5px/1.5 ui-monospace,Consolas,monospace;color:#f6d6cc'></div>";
    el.children[1].textContent = linhas.join("\n"); el.children[1].style.whiteSpace = "pre-wrap";
    const bts = document.createElement("div"); bts.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
    const bt = (t, fn) => { const b = document.createElement("button"); b.textContent = t; b.style.cssText = "min-height:40px;padding:8px 12px;border-radius:9px;border:1px solid #e0a090;background:#4a1a12;color:#fff;font:700 13px system-ui;cursor:pointer;"; b.addEventListener("pointerdown", e => e.stopPropagation()); b.addEventListener("click", e => { e.stopPropagation(); fn(b); }); bts.appendChild(b); };
    bt("Copiar relatório", async b => { const txt = relatorio(anterior); try{ await navigator.clipboard.writeText(txt); b.textContent = "Copiado"; }catch(_){ const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); b.textContent = "Copiado"; }catch(__){ b.textContent = "Não deu para copiar"; } ta.remove(); } });
    bt("Fechar", () => el.remove()); el.appendChild(bts); M.ui.appendChild(el); }
  function relatorio(j){ const cab = ["CanyonFly · relatório de queda", "início da sessão: " + new Date(j.inicio).toISOString(), "navegador: " + j.ua, "erros registrados: " + (j.erros || 0), ...(j.listaErros || []).map(x => "  [" + x.t + "s] " + x.origem + (x.n > 1 ? " ×" + x.n : "") + ": " + x.msg), "", "t(s)\tfps\tms\tpior\tgeo\ttex\tcalls\ttri(k)\tmemMB\tcampos\tbordas\tkm/h\talt\tzona"];
    return cab.concat(j.amostras.map(a => [a.t, a.fps, a.ms, a.piorMs, a.geo, a.tex, a.calls, a.triK, a.memMB, a.camposVivos + "/" + a.camposFila, a.bordasVivos + "/" + a.bordasFila + "/" + a.bordasCache, a.kmh, a.altM, a.zona].join("\t"))).join("\n"); }

  /* ---------- voo automático de teste (3 min, Fortaleza ↔ Itaimbezinho, velocidade máxima) ---------- */
  function rotaTeste(){ const B = M.bordasItaimbezinho && M.bordasItaimbezinho.destino && M.bordasItaimbezinho.destino(); const A = { x: -9300, z: -2850 };          // vale do Fortaleza (arroio, abaixo do vértice)
    return [A, B ? { x: B.x, z: B.z } : { x: A.x + 30000, z: A.z - 20000 }]; }
  function vooTeste(seg = 180, kmh = 4000, altM = 300){ if(S.voo){ paraVoo(); return false; } const [A, B] = rotaTeste(); const L = Math.hypot(B.x - A.x, B.z - A.z);
    S.voo = { A, B, L, kmh, altM, seg, t0: performance.now(), restante: seg, tAmostra: 0 }; S.tabela = []; alterna(true); M.ctx && M.ctx.mostraAviso && M.ctx.mostraAviso("Voo automático de teste: " + seg + " s a " + kmh + " km/h"); return true; }
  function paraVoo(){ if(!S.voo) return; S.voo = null; M.ctx && M.ctx.mostraAviso && M.ctx.mostraAviso("Voo automático encerrado"); }
  function tickVoo(){ const v = S.voo; if(!v) return; const t = (performance.now() - v.t0) / 1000; v.restante = Math.max(0, v.seg - t);
    const d = (t * v.kmh / 3.6 * U) % (2 * v.L), s = d <= v.L ? d : 2 * v.L - d, k = s / v.L, x = v.A.x + (v.B.x - v.A.x) * k, z = v.A.z + (v.B.z - v.A.z) * k;     // vai e volta em linha reta (pelo relógio real: independe do FPS)
    if(M.ctx && M.ctx.teleporta) M.ctx.teleporta(x, z);
    if(t >= v.seg) paraVoo(); }
  const alturaOrig = M.cen.extraChao && M.cen.extraChao.alturaExtra;
  if(M.cen.extraChao) M.cen.extraChao.alturaExtra = () => (S.voo ? S.voo.altM * U : 0) + (alturaOrig ? alturaOrig() : 0);

  function tick(){ const agora = performance.now(), ms = agora - S.ultimo; S.ultimo = agora; if(ms > 0 && ms < 5000){ S.quadros++; S.somaMs += ms; S.piorMs = Math.max(S.piorMs, ms); }
    tickVoo(); ligaToqueLongo();
    S.tAmostra += ms; if(S.tAmostra >= 1000){ const seg = S.tAmostra / 1000, fps = S.quadros / seg, med = S.quadros ? S.somaMs / S.quadros : 0, a = amostra(fps, med, S.piorMs);
      S.amostras.push(a); while(S.amostras.length > LIMITE_S) S.amostras.shift(); if(S.voo) S.tabela.push(a); S.quadros = 0; S.somaMs = 0; S.piorMs = 0; S.tAmostra = 0; desenha(a);
      S.tGrava++; if(S.tGrava >= 2){ S.tGrava = 0; grava(false); } }
    if(anterior && !S.avisou && M.ui){ S.avisou = true; setTimeout(avisoQueda, 1500); } }
  function tecla(e){
    if(e.code === "F9" && !e.repeat && !e.shiftKey){ e.preventDefault(); alterna(); return true; }
    if(e.ctrlKey && e.shiftKey && !e.repeat && e.code === "KeyV"){ e.preventDefault(); vooTeste(); return true; }
    if(e.ctrlKey && e.shiftKey && !e.repeat && e.code === "KeyF"){ e.preventDefault(); const p = { x: -9300, z: -2850 }; if(M.H && M.H.andarMod && M.H.andarMod.colocar) M.H.andarMod.colocar(p.x, p.z, 0); else M.ctx.teleporta(p.x, p.z); M.ctx && M.ctx.mostraAviso && M.ctx.mostraAviso("Pé do Fortaleza (vale do arroio)"); return true; }
    return false; }
  /* Etapa 1: todo erro (de um sistema do mundo, do quadro ou global) entra aqui e vai para o log salvo; o jogo continua rodando */
  const registraErro = (origem = "?", e = null) => { S.erros++;
    const msg = String(e && (e.message || e.reason && e.reason.message) || e || "erro").slice(0, 180), ult = S.listaErros[S.listaErros.length - 1];
    if(ult && ult.origem === origem && ult.msg === msg){ ult.n++; ult.t = Math.round((Date.now() - S.inicio) / 1000); }
    else { S.listaErros.push({ t: Math.round((Date.now() - S.inicio) / 1000), origem: String(origem).slice(0, 60), msg, n: 1 }); if(S.listaErros.length > 15) S.listaErros.shift(); }
    if(S.erros <= 20 || S.erros % 100 === 0) console.warn("CanyonFly [" + origem + "]", e);
  };
  if(typeof window !== "undefined"){
    window.addEventListener("error", ev => registraErro("global", ev.error || ev.message));
    window.addEventListener("unhandledrejection", ev => registraErro("promessa", ev.reason));
  }
  return { S, tick, tecla, alterna, vooTeste, paraVoo, relatorio: () => relatorio({ inicio: S.inicio, ua: navigator.userAgent, erros: S.erros, listaErros: S.listaErros, amostras: S.amostras }), tabela: () => S.tabela, registraErro, semCongelar: true, info: () => "" };
}

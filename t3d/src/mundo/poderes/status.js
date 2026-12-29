import { STATUS } from "../../../../data/poderes.js";

/* ============================================================================================================
   BARRAS DE STATUS — Vida (vermelha, 500, +10/s) para todos · Stamina (verde, 300, +10/s) para lutadores e arqueiros ·
   Mana (azul, 300, +10/s) para magos e invocadores. Ficam logo abaixo do minimapa. Ajustes: STATUS em data/poderes.js.
   API: recurso() · pode(n) · gasta(n) · dano(n) · cura(n) · S
   ============================================================================================================ */
export function criarStatus(M){
  const S = { vida: STATUS.vida.max, stamina: STATUS.stamina.max, mana: STATUS.mana.max, el: null, barras: {}, t: 0 };
  const vidaMax = () => STATUS.vida.max * ((M.poderes && M.poderes.S && M.poderes.S.multVida) || 1);   // lobisomem do Gaudério: o dobro de vida
  const recurso = () => STATUS.recurso[M.personagens && M.personagens.ativo] || "stamina";
  const pode = (n) => S[recurso()] >= n;
  const gasta = (n) => { const r = recurso(); if(S[r] < n) return false; S[r] -= n; desenha(); return true; };
  const dano = (n,meta={}) => {if(!Number.isFinite(n)||n<=0)return 0;if(M.personagens?.ativo==='pit'&&M.poderes?.pit.escudo?.absorve(n,meta))return 0;if(M.personagens?.ativo==='pit')M.avatarGLB?.armadura?.()?.levaDano(n/60);S.vida = Math.max(0, S.vida - n); desenha(); if(S.vida <= 0) M.lendas?.chefes?.termina("derrota"); if(S.vida <= 0 && M.ctx) M.ctx.mostraAviso("Sem vida! Descanse um pouco…"); };
  const cura = (n) => { S.vida = Math.min(vidaMax(), S.vida + n); desenha(); };
  function barra(nome, cor){
    const linha = document.createElement("div"); linha.style.cssText = "display:flex;align-items:center;gap:5px;width:150px;font:700 10px/1 system-ui,sans-serif;color:#f1f1e6;text-shadow:0 1px 2px #000;";
    const rot = document.createElement("span"); rot.style.cssText = "width:44px;text-align:right;"; rot.textContent = nome;
    const fundo = document.createElement("div"); fundo.style.cssText = "flex:1;height:10px;border-radius:6px;background:rgba(10,10,8,.72);border:1px solid rgba(255,255,255,.35);overflow:hidden;position:relative;";
    const enche = document.createElement("div"); enche.style.cssText = "height:100%;width:100%;background:" + cor + ";transition:width .15s linear;";
    const num = document.createElement("span"); num.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:8.5px;";
    fundo.append(enche, num); linha.append(rot, fundo); return { linha, enche, num, rot };
  }
  function monta(){
    if(S.el || !M.ui) return;
    const col = M.ui.querySelector('[data-hud="mapa"]');
    S.el = document.createElement("div"); S.el.dataset.hud = "status"; S.el.style.cssText = "display:flex;flex-direction:column;gap:4px;pointer-events:none;margin-top:2px;";
    S.barras.vida = barra("Vida", "linear-gradient(#ff5a4a,#c01d16)"); S.barras.stamina = barra("Stamina", "linear-gradient(#7be05a,#2f9a1f)"); S.barras.mana = barra("Mana", "linear-gradient(#6aa8ff,#2a56c8)");
    S.el.append(S.barras.vida.linha, S.barras.stamina.linha, S.barras.mana.linha);
    if(col) col.appendChild(S.el); else { S.el.style.cssText += "position:absolute;right:10px;top:250px;z-index:29;"; M.ui.appendChild(S.el); }
    desenha();
  }
  function desenha(){
    if(!S.el) return; const r = recurso();
    for(const k of ["vida", "stamina", "mana"]){ const b = S.barras[k], max = k === "vida" ? vidaMax() : STATUS[k].max; b.enche.style.width = (100 * S[k] / max).toFixed(1) + "%"; b.num.textContent = Math.round(S[k]) + " / " + max; }
    S.barras.stamina.linha.style.display = r === "stamina" ? "flex" : "none"; S.barras.mana.linha.style.display = r === "mana" ? "flex" : "none";
  }
  /* barra do CHEFÃO no topo (vida 600 · mana 600) + aviso "[X] Habilidade especial" quando há um chefão perto */
  function chefeHud(){
    const a = M.lendas?.chefes.atual || (M.poderes && M.poderes.chefePerto && M.poderes.chefePerto());
    if(!S.boss && M.ui){ const el = document.createElement("div"); el.dataset.hud = "chefe"; el.style.cssText = "position:absolute;left:50%;top:44px;transform:translateX(-50%);width:min(420px,70vw);display:none;flex-direction:column;gap:3px;pointer-events:none;z-index:30;font:800 12px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000;text-align:center;";
      el.innerHTML = "<div data-n></div><div style='height:12px;border-radius:6px;background:rgba(0,0,0,.7);border:1px solid #fff6;overflow:hidden'><div data-v style='height:100%;background:linear-gradient(#ff5a4a,#a0140e)'></div></div><div style='height:7px;border-radius:5px;background:rgba(0,0,0,.7);border:1px solid #fff4;overflow:hidden'><div data-m style='height:100%;background:linear-gradient(#6aa8ff,#2a56c8)'></div></div><div data-x style='font-size:11px;color:#ffd36a'></div>";
      M.ui.appendChild(el); S.boss = el; }
    if(!S.boss) return; if(!a){ S.boss.style.display = "none"; return; }
    S.boss.style.display = "flex"; S.boss.querySelector("[data-n]").textContent = (a.barra === "furia" ? "Fúria · " : "") + (a.nome || "Chefão") + " · " + Math.max(0, Math.round(a.hp)) + " / " + (a.vidaMax || "?");
    S.boss.querySelector("[data-v]").style.width = Math.max(0, 100 * a.hp / (a.vidaMax || 1)) + "%"; S.boss.querySelector("[data-m]").style.width = (100 * (a.mana ?? 0) / (a.manaMax || 1)) + "%";
    S.boss.querySelector("[data-m]").parentElement.style.display = a.dados ? "none" : "block";
    const cd = M.poderes.S.cdEsp || 0; S.boss.querySelector("[data-x]").textContent = a.dados ? (a.barra === "furia" ? "Apague os focos · E · Água é lugar seguro" : a.dados.fases[Math.max(0,a.fase)].nome) : cd > 0 ? "Especial recarregando (" + cd.toFixed(1) + " s)" : "[H] Habilidade especial — 50 de dano · custa 50 de " + (recurso() === "mana" ? "mana" : "stamina");
  }
  function tick(dt){
    monta(); S.t += dt; S.tb = (S.tb || 0) + dt; if(S.tb > .15){ S.tb = 0; chefeHud(); }
    S.vida = Math.min(vidaMax(), S.vida + STATUS.vida.regen * dt);
    S.stamina = Math.min(STATUS.stamina.max, S.stamina + STATUS.stamina.regen * dt); S.mana = Math.min(STATUS.mana.max, S.mana + STATUS.mana.regen * dt);
    if(S.t > .2){ S.t = 0; desenha(); }
  }
  const desliga = () => { if(S.el) S.el.remove(); S.el = null; if(S.boss) S.boss.remove(); S.boss = null; };
  return { vidaMax, recurso, pode, gasta, dano, cura, tick, desliga, S, info: () => "Vida " + Math.round(S.vida) + " · " + recurso() + " " + Math.round(S[recurso()]) };
}

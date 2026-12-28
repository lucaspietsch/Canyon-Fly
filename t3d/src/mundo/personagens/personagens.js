import { constroiCarlao } from './carlao-visual.js';
import { constroiGauderio } from './gauderio-visual.js';
import { constroiKauling } from './kauling-visual.js';
import { constroiDiully } from './diully-visual.js';
import { constroiMary } from "./mary-visual.js";
import { constroiMohr } from "./mohr-visual.js";
import { constroiKrig } from "./krig-visual.js";
import { constroiJackao } from "./jackao-visual.js";
import { visualPitDe } from "./pit-visual.js";
import { PODERES } from "../../../../data/poderes.js";
import { PERSONAGENS } from "../dados/personagens.js";
import { Scene, Color, HemisphereLight, DirectionalLight, PerspectiveCamera, Vector2 } from "three";
import { constroiSepe, constroiTupa, constroiAtiara, constroiOperador, constroiOperadora } from "./modelos.js";
import { temLogin, pedeLogin, sessao } from "../seguranca/senha.js";

/* ============================================================================================================
   SISTEMA DE PERSONAGENS JOGÁVEIS (CanyonFly): cada um com nome, aparência, época, habilidades (vazio por enquanto) e estado bloqueado/desbloqueado.
   • Lista em dados/personagens.js. Desbloqueios e personagem ativo ficam salvos em localStorage ("sgv:personagens", com try/catch).
   • Tela de escolha: botão 👤 do modo andar, ou `M.personagens.abreTela()` (usada pela Urna do Tempo e pelo evento do raio).
   • API: lista() · desbloqueado(id) · desbloqueia(id, motivo) · escolhe(id) · ativo · pertenceAoOutroTempo() (só Sepé e Tupã entram na Vila Santana).
   ============================================================================================================ */

const CHAVE = "sgv:personagens";

export function criarPersonagens(M){
  const { H } = M, S = { desb: {}, ativo: "pit", rigs: {}, tela: null, ui: null };
  try{ const j = JSON.parse(localStorage.getItem(CHAVE) || "{}"); S.desb = j.desb || {}; S.ativo = j.ativo || "pit"; }catch(_){ /* sem armazenamento */ }
  if(!PERSONAGENS.some(p => p.id === S.ativo)) S.ativo = "pit";                                    // salvo antigo (ex.: Krig, que agora é só NPC)
  const salva = () => { try{ localStorage.setItem(CHAVE, JSON.stringify({ desb: S.desb, ativo: S.ativo })); }catch(_){ /* sem armazenamento */ } };
  const def = (id) => PERSONAGENS.find(p => p.id === id);
  const desbloqueado = (id) => { const d = def(id); return !!d && !d.emBreve && (d.desbloqueadoPadrao || (d.operador ? (sessao.operador() === id && temLogin(id)) : !!S.desb[id])); };      // operador: só enquanto a sessão de login dele estiver aberta nesta aba (sessionStorage)
  const emBreve = (d) => !!d && (d.emBreve || (d.operador && !d.desbloqueadoPadrao && !temLogin(d.id)));
  const lista = () => PERSONAGENS.map(p => ({ ...p, desbloqueado: desbloqueado(p.id), ativo: S.ativo === p.id, emBreve: emBreve(p) }));

  /* rigs (bonecos) dos desbloqueados que não são do jogo base: criados na primeira vez que o jogador os escolhe */
  function rig(id){
    if(S.rigs[id]) return S.rigs[id]; const d = def(id); if(!d || d.hub) return null;
    try{ const r = id === "gauderio" ? constroiGauderio(H,d) : id === "carlao" ? constroiCarlao(H,d) : id === "kauling" ? constroiKauling(H,d) : id === "diully" ? constroiDiully(H,d) : id === "mary" ? constroiMary(H,d) : id === "mohr" ? constroiMohr(H,d) : id === "krig" ? constroiKrig(H,d) : id === "jackao" ? constroiJackao(H,d) : id === "sepe" ? constroiSepe(H, d) : id === "tupa" ? constroiTupa(H, d) : id === "atiara" ? constroiAtiara(H, d) : d.operador ? (d.modelo && d.modelo.feminina ? constroiOperadora(H, d) : constroiOperador(H, d)) : null; if(r){ S.rigs[id] = r; } return r; }catch(e){ console.warn("personagem", id, e); return null; }
  }
  /* o modo andar pergunta quem existe (ver trolley3d.js → H.personagens): os desbloqueados com boneco entram na lista */
  H.extraPersonagens = () => PERSONAGENS.filter(p => !p.hub && desbloqueado(p.id) && S.rigs[p.id]).map(p => S.rigs[p.id]).filter(Boolean).map(r => ({ id: r.id, nome: r.nome, p: r.p }));
  H.preparaPersonagem = id => desbloqueado(id) && rig(id);
  H.abreTrocaPersonagem = () => { abreTela(); return true; };

  function desbloqueia(id, motivo){
    const d = def(id); if(!d || d.emBreve || desbloqueado(id)) return false; S.desb[id] = Date.now(); salva();if(id==="sepe"||id==="tupa")M.trilha?.evento(id);
    if(M.terminal) M.terminal.msg("missao", "Personagem desbloqueado: " + d.nome + (motivo ? " (" + motivo + ")" : "")); if(M.ctx) M.ctx.mostraAviso("Personagem desbloqueado: " + d.nome); return true;
  }
  function escolhe(id){
    const d = def(id); if(!d || !desbloqueado(id)) return false; const am = H.andarMod; if(!am) return false;
    const ok = id === "pit" ? am.escolhePersonagem(id) : (rig(id) ? am.escolhePersonagem(id) : false);
    if(ok || S.ativo === id){ S.ativo = id; salva(); if(M.terminal) M.terminal.msg("info", "Personagem: " + d.nome); if(ok && M.portal) M.portal.aoEscolher(d); if(M.transformacao) M.transformacao.aoEpoca(M.lugares && M.lugares.epoca ? M.lugares.epoca() : "2026"); } return ok || S.ativo === id;
  }
  const pertenceAoOutroTempo = () => { const d = def(S.ativo); return !!d && d.tempo === "outro"; };

  /* ---------- tela de escolha ---------- */
  function abreTela(opc = {}){
    if(S.tela || !M.ui) return; S.inicial=!!opc.inicial; if(S.inicial)M.selecionandoInicial=true; if(M.ctx && M.ctx.soltaTeclas) M.ctx.soltaTeclas();
    const el = document.createElement("div"); el.style.cssText = "position:absolute;inset:0;z-index:70;background:rgba(5,6,12,.86);display:flex;align-items:center;justify-content:center;pointer-events:auto;font:600 13px ui-monospace,Consolas,monospace;color:#e9efc0;";
    el.dataset.escolhaPersonagem=""; if(S.inicial)el.style.background="#090e0c";
    const cx = document.createElement("div"); cx.style.cssText = "width:min(94%,920px);max-height:92%;overflow:auto;background:rgba(18,19,14,.96);border:2px solid #8a9a3b;border-radius:16px;padding:16px 18px;";
    const t = document.createElement("div"); t.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"; t.innerHTML = "<span style='font-size:18px;color:#ffd36a'>" + (opc.titulo || "Escolha o personagem") + "</span>"; const x = document.createElement("span"); x.textContent = "✕ Esc";
    if(sessao.logado()){ const sa = document.createElement("button"); sa.type = "button"; const dl = def(sessao.operador()); sa.textContent = "Sair (" + (dl ? dl.nome : sessao.operador()) + ")"; sa.style.cssText = "margin-left:auto;margin-right:12px;padding:6px 12px;border-radius:8px;border:1.5px solid #a55;background:#2a1414;color:#f5dada;font:700 12px system-ui,sans-serif;cursor:pointer;"; sa.onclick = () => { sai(); fechaTela(); }; t.appendChild(sa); } x.style.cssText = "cursor:pointer;border:1px solid #8a9a3b;border-radius:8px;padding:4px 10px;"; x.onclick = () => fechaTela(); if(!S.inicial)t.appendChild(x); cx.appendChild(t);
    const grade = document.createElement("div"); grade.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;"; cx.appendChild(grade);
    lista().forEach(p => { const c = document.createElement("button"); c.type="button"; c.dataset.personagem=p.id; c.style.textAlign="left"; const novo = opc.destaque === p.id;
      c.style.cssText = "text-align:left;font:inherit;color:inherit;background:#141c17;border:2px solid " + (p.ativo ? "#ffd36a" : p.desbloqueado ? "#5a6a2b" : "#3a3a3a") + ";border-radius:12px;padding:10px 12px;opacity:" + (p.desbloqueado ? 1 : .6) + ";" + (novo ? "box-shadow:0 0 18px #9fc8ff;" : "") + (p.desbloqueado ? "cursor:pointer;" : "");
      c.innerHTML = "<div style='font-size:15px;color:" + (p.desbloqueado ? "#e9efc0" : "#9a9a8a") + "'>" + (p.desbloqueado ? "" : "🔒 ") + p.nome + (p.ativo ? "  · em uso" : "") + "</div><div style='opacity:.75;margin:3px 0'>" + p.epoca + "</div><div style='opacity:.85;font-size:12px;line-height:1.45'>" + (p.desbloqueado ? p.aparencia : (p.emBreve ? "Em breve." : (p.desbloqueio ? p.desbloqueio.texto : "Bloqueado."))) + "</div>" + (PODERES[p.id] ? "<div style='color:#ffd36a;font-size:12px;line-height:1.45;margin-top:6px'><b>" + PODERES[p.id].nome + "</b><br>" + PODERES[p.id].texto + "</div>" : "");
      if(p.desbloqueado) c.onclick = () => { if(escolhe(p.id))fechaTela(true); };
      else if(p.operador && !p.emBreve) c.onclick = async () => { c.style.cursor = "wait"; if(M.ctx && M.ctx.soltaTeclas) M.ctx.soltaTeclas(); const id = await pedeLogin(M.ui, { titulo: "Login do operador — " + p.nome, texto: "Entre com seu nome de login e a senha. A sessão vale até fechar a aba." }); c.style.cursor = ""; if(id){ fechaTela(true); if(M.terminal) M.terminal.msg("info", "Operador logado: " + (def(id) || {}).nome); escolhe(id); } };
      grade.appendChild(c); });
    el.appendChild(cx); M.ui.appendChild(el); S.tela = el; el.addEventListener("pointerdown", e => e.stopPropagation());
  }
  /* RETRATO para aprovação (depuração): desenha o boneco de `id` numa cena neutra e devolve um PNG (dataURL). graus: 0 = frente, 90 = perfil.
     opc.transformado = com a roupa de poder. Uso no console: M.personagens.retrato("mary", 90, { transformado: true }). O boneco volta ao lugar depois. */
  function retrato(id, graus = 0, opc = {}){
    const am = H.andarMod, r = opc.objeto ? { p: { av: opc.objeto } } : id === "pit" ? (H.PIT_RIG ? { p: H.PIT_RIG } : null) : rig(id); if(!r || !r.p || !r.p.av) return null;
    const av = r.p.av, pai = av.parent, pos = av.position.clone(), rot = av.rotation.y, vis = av.visible, px = opc.px || 420;
    const pitVisual=id === "pit" ? visualPitDe(av) : null, pitArmado=pitVisual?.armado, posePit=pitVisual && r.p.bE ? [r.p.bE.pv.rotation.clone(),r.p.bE.co.rotation.clone()] : null; pitVisual?.forma(!!opc.transformado); M.avatarGLB?.sincroniza?.();
    const cena = new Scene();cena.name="retrato-estudio"; cena.background = new Color(opc.fundo !== undefined ? opc.fundo : 0x2b3324); cena.add(new HemisphereLight(0xe6eeff, 0x4a4634, 1.2));
    const luz = new DirectionalLight(0xffffff, 1.7); luz.position.set(3, 8, 6); cena.add(luz); const luz2 = new DirectionalLight(0xffe0b0, .6); luz2.position.set(-4, 3, -3); cena.add(luz2);
    const esc0 = av.scale.x, esc = opc.escala || 1; cena.add(av); av.position.set(0, 0, 0); av.rotation.y = graus * Math.PI / 180; av.visible = true; if(esc !== 1) av.scale.setScalar(esc0 * esc);
    let comparacao=null,comparacaoMats=[];if(opc.gigante&&id==='kauling'){comparacao=av.clone(true);comparacao.traverse(o=>{if(o.material&&!Array.isArray(o.material)){o.material=o.material.clone();comparacaoMats.push(o.material);}});comparacao.position.set(-4,0,0);comparacao.scale.setScalar(esc0);cena.add(comparacao);av.scale.setScalar(esc0*2.5);av.position.x=1;}
    if(opc.transformado && M.transformacao) M.transformacao.vesteEm(av, id); if(opc.transformado && id === "pit" && M.poderes && M.poderes.pit) M.poderes.pit.vesteEm(av); if(opc.transformado && r.fx){ r.fx.liga(); r.fx.tick(.4); r.fx.tick(.4); }
    const cam = new PerspectiveCamera(26, 1, .1, 100); if(opc.rosto){ cam.position.set(0, 4.15, 6.2); cam.lookAt(0, 3.95, 0); } else { cam.position.set(0, (id === "pit" ? 2.9 : 2.5) * esc, (id === "pit" ? 15 : id === "jackao" ? 15.5 : 12.5) * esc); cam.lookAt(0, (id === "pit" ? 2.85 : 2.45) * esc, 0); }
    if(comparacao){cam.position.set(0,6.4,36);cam.lookAt(0,6.4,0);}
    if(opc.alvoY!==undefined){cam.position.set(0,opc.alvoY+.15,opc.distancia||8);cam.lookAt(0,opc.alvoY,0);}
    const R = M.renderer, tam = new Vector2(); R.getSize(tam); const pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(px, px, false); av.updateMatrixWorld(true); av.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});   // o three refaz os ossos só uma vez por quadro; aqui o boneco mudou de lugar
    R.render(cena, cam);
    const url = R.domElement.toDataURL("image/png");
    R.setPixelRatio(pr); R.setSize(tam.x, tam.y, false);
    if(opc.transformado && M.transformacao && !(M.transformacao.ativa() && M.transformacao.S.id === id && S.ativo === id)) M.transformacao.despeEm(av); if(opc.transformado && r.fx && !(M.transformacao && M.transformacao.ativa() && M.transformacao.S.id === id)) r.fx.desliga();
    if(opc.transformado && id === "pit" && M.poderes && M.poderes.pit && !(M.transformacao && M.transformacao.ativa())) M.poderes.pit.despeEm(av);
    if(pitVisual){pitVisual.forma(pitArmado);if(posePit){r.p.bE.pv.rotation.copy(posePit[0]);r.p.bE.co.rotation.copy(posePit[1]);} M.avatarGLB?.sincroniza?.();}
    cena.remove(av); if(pai) pai.add(av); av.position.copy(pos); av.rotation.y = rot; av.visible = vis; if(esc !== 1 || comparacao) av.scale.setScalar(esc0);comparacaoMats.forEach(m=>m.dispose());return url;
  }
  function fechaTela(escolheu=false){ if(S.inicial&&!escolheu)return; if(S.tela){ S.tela.remove(); S.tela = null; } if(S.inicial){S.inicial=false;M.selecionandoInicial=false;M.H.andarMod?.parar();} }
  function tecla(e){ if(S.tela){ if(e.code === "Escape"){ fechaTela(); } e.preventDefault(); return true; } return false; }
  function tick(dt){ const r = S.rigs[S.ativo]; if(r && r.tick) r.tick(dt); }
  /* encerra a sessão do operador: volta ao Pit (ou ao primeiro desbloqueado) e desfaz a transformação */
  function sai(){ const id = sessao.operador(); sessao.sai(); if(M.transformacao) M.transformacao.desliga(); if(S.ativo === id){ H.andarMod?.escolhePersonagem("pit"); S.ativo="pit"; salva(); } if(M.terminal) M.terminal.msg("info", "Sessão do operador encerrada."); if(M.ctx) M.ctx.mostraAviso("Você saiu"); }
  const operadorLogado = () => sessao.operador();
  return { lista, desbloqueado, desbloqueia, escolhe, abreTela, fechaTela, tecla, tick, rig, def, pertenceAoOutroTempo, sai, operadorLogado, retrato, S, get ativo(){ return S.ativo; }, info: () => "Personagem: " + S.ativo, desliga: fechaTela };
}

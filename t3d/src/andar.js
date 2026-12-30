import {criarPassoPit,passoPit} from './mundo/nano/observacao.js';
import {criaManche,pilota,lePilotagem} from './pilotagem.js';
import {criarHudMobile} from './mobile-hud.js';
import {direcaoAnalogica} from './mobile-layout.js';
import {criarTelaCheia} from './tela-cheia.js';
import {acoesMobile} from './mobile-acoes.js';
import {ligaBotaoToque} from './mobile-input.js';
import {CSS_MOBILE_NEON,CSS_HUD_EDITOR,CSS_PILOTAGEM,CSS_NANO,decoraAcaoMobile,decoraControleMobile,pulsaBotao} from './mobile-visual.js';
import {criarColisaoVoo} from './mundo/poderes/pit-colisao.js';
import {U} from './mundo/config.js';
import {teclasInteracao} from './teclado-combate.js';
import {apoiaPes} from './mundo/superficie.js';
import {PIT_MOBILIDADE} from './mundo/poderes/pit-mobilidade.js';
import {criarAjustesJogador} from './ajustes-jogador.js';
import {criarMenuMobile} from './mobile-menu.js';
import { ehToque } from "./modo.js";
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, Vector3, Raycaster, MathUtils, Box3, BoxHelper } from "three";

/* ============================================================================================================
   ANDAR COM O PIT
   Modo de caminhada em tela cheia: terceira pessoa (ou primeira), colisão com cerca, casinha e trolley, pulo, corrida e interações.
   Teclado:  setas = andar · Espaço = pular · Shift (ou R) = correr · E = interagir · Q = câmera 1ª/3ª pessoa · Z/X = girar a câmera · C = centralizar · H = ajuda · Esc = menu
   Toque:    direcional na tela (esquerda), arrastar o dedo para olhar, botões Pular / Correr / Interagir.
   ============================================================================================================ */

/* pernas articuladas (quadril e joelho) com bota: substituem as pernas "paradas" do boneco enquanto ele anda */
export function criarPernas(av, m){
  const grupo = new Group(); av.add(grupo); grupo.visible = false;
  const quadril = [], joelho = [];
  const caixa = (g, w, h, d, mat, x, y, z) => { const o = new Mesh(new BoxGeometry(w, h, d), mat); o.position.set(x, y, z); g.add(o); return o; };
  const cil = (g, r1, r2, h, mat, x, y, z) => { const o = new Mesh(new CylinderGeometry(r1, r2, h, 22), mat); o.position.set(x, y, z); g.add(o); return o; };
  [-.52, .55].forEach(x => {
    const q = new Group(); q.position.set(x, 2.5, 0); grupo.add(q); quadril.push(q);
    cil(q, .46, .39, 1.15, m.calca, 0, -.55, 0);                                           // coxa
    caixa(q, .5, .5, .09, m.calca, x < 0 ? -.42 : .42, -.55, .26);                          // bolso cargo
    const j = new Group(); j.position.set(0, -1.1, 0); q.add(j); joelho.push(j);
    cil(j, .39, .35, .78, m.calca, 0, -.3, 0);                                             // canela
    const b = new Group(); b.position.set(0, -1.4, 0); j.add(b);                          // bota (origem no chão)
    caixa(b, .64, .12, 1.22, m.sola, 0, .06, .08);
    const bico = new Mesh(new SphereGeometry(.34, 18, 14), m.bota); bico.position.set(0, .3, .5); bico.scale.set(1, .72, 1.15); b.add(bico);
    caixa(b, .6, .42, .82, m.bota, 0, .33, 0);
    cil(b, .34, .36, .62, m.bota, 0, .72, -.12);
    for(let k = 0; k < 4; k++) caixa(b, .4, .035, .06, m.cad, 0, .48 + k * .1, .3 - k * .1);
    cil(b, .37, .37, .08, m.anel, 0, 1.05, -.12);
  });
  return { grupo, quadril, joelho };
}

const ang = (a) => { while(a > Math.PI) a -= 2 * Math.PI; while(a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = MathUtils.clamp;

export function criarAndar(c){
  const { cam, ctl, renderer, el, AV: AV0, H, opts, voltar } = c;
  let AV = AV0;
  const cen = H.cen;
  const R = .85;                                                  // raio do Pit nas colisões
  const TAN_MAX = Math.tan(40 * Math.PI / 180);                   // inclinação máxima caminhável (40°)
  let INI = cen.spawn, lugar = "rec";
  /* personagens jogáveis (Pit e Krig) e lugares (deck do recebimento e deck do lançamento) */
  const quem = () => { const l = H.personagens ? H.personagens() : [{ id: "pit", nome: "Pit", p: AV0 }]; return l.filter(x => x.p); };
  let idxP = 0, nomeP = "Pit";
  const spawnDe = (l) => (l === "lan" && cen.spawnLan ? cen.spawnLan : cen.spawn);
  const prepara = (P) => {                                      // guarda a pose original e troca pelas pernas articuladas
    P._st = { x: P.av.position.x, y: P.av.position.y, z: P.av.position.z, yaw: P.av.rotation.y, tx: P.tronco.rotation.x, ty: P.tronco.rotation.y, esc: P.bD.mao.children[0].scale.clone(), rock: P.bD.rock ? P.bD.rock.visible : false, nome: P.nome ? P.nome.rotation.y : 0,
      arm: [P.bD.pv.rotation.clone(), P.bD.co.rotation.clone(), P.bE.pv.rotation.clone(), P.bE.co.rotation.clone()] };
    P.pernasA.grupo.visible = true; P.estat.forEach(o => { o.visible = false; });
    if(P.bD.rock) P.bD.rock.visible = false;
    P.bD.mao.children[0].scale.set(1.08, 1.08, 1.08); P.av.visible = true;
  };
  const restaura = (P) => {                                     // devolve o boneco ao lugar e à pose em que estava
    if(!P._st) return; const o = P._st;
    P.pernasA.grupo.visible = false; P.estat.forEach(x => { x.visible = true; });
    P.bD.pv.rotation.copy(o.arm[0]); P.bD.co.rotation.copy(o.arm[1]); P.bE.pv.rotation.copy(o.arm[2]); P.bE.co.rotation.copy(o.arm[3]);
    if(P.bD.rock) P.bD.rock.visible = o.rock;
    P.bD.mao.children[0].scale.copy(o.esc); P.tronco.rotation.set(o.tx, o.ty, 0); P.av.visible = true;
    P.av.position.set(o.x, o.y, o.z); P.av.rotation.y = o.yaw; if(P.nome) P.nome.rotation.y = o.nome; P._st = null;
  };
  const W = { on: false, x: INI.x, z: INI.z, y: cen.chao(INI.x, INI.z), vy: 0, noChao: true, yaw: INI.yaw, camYaw: Math.PI, camOff: 0, manual: 0, camPitch: .34, dist: 5*U, fp: false, fpPitch: 0, correr: false, vel: 0, fase: 0, joy: { x: 0, y: 0 }, keys: new Set() };
  const gaitPit=criarPassoPit();const manche=criaManche();let prefsVoo=lePilotagem(),prefsTempo=0;
  const lookAt = new Vector3(), camPos = new Vector3(), tmp = new Vector3(), ray = new Raycaster();
  const toque = ehToque();                                                  // decidido na tela inicial pelo tamanho da tela (modo.js)

  /* ---- colisores (retângulos no plano do chão; com y1, só bloqueiam quem está abaixo dessa altura) ---- */
  const C = cen.colisores;
  const bate = (x, z, y) => C.some(k => (!k.ativo || k.ativo()) && (k.y1 === undefined || y < k.y1 - .05) && x > k.x0 - R && x < k.x1 + R && z > k.z0 - R && z < k.z1 + R);
  const naCasa = () => cen.dentro(W.x, W.z, -.3);
  const chaoY = (x,z,y)=>cen.chao(x,z,y);

  /* ---- modo CONSTRUIR: o Pit vai até a peça, pega, carrega e solta onde quer; a loja cria itens novos ---- */
  const NOCARRY = new Set(["deck", "portico", "pit"]);
  const B = { on: false, perto: null, carga: null, delta: new Vector3(), anch: 3, dyRel: 0, helper: null, box: new Box3(), t: 0, painel: null, loja: null, rotulo: null };
  const reg = () => (H.editor ? H.editor.registros() : []);
  const centro = (o) => { B.box.setFromObject(o); return B.box.getCenter(new Vector3()); };
  function acharPerto(){
    let melhor = null, md = 1e9;
    for(const r of reg()){
      if(NOCARRY.has(r.id) || !r.obj.visible) continue;
      B.box.setFromObject(r.obj); if(B.box.isEmpty()) continue;
      const dx = Math.max(B.box.min.x - W.x, 0, W.x - B.box.max.x), dz = Math.max(B.box.min.z - W.z, 0, W.z - B.box.max.z), d = Math.hypot(dx, dz), sc = d + .03 * B.box.min.distanceTo(B.box.max);   // empate: a peça menor
      if(d < 3.4 && sc < md){ md = sc; melhor = r; }
    }
    return melhor;
  }
  function mostraHelper(r){
    if(B.helper && B.helper.userData.r !== r){ B.helper.parent && B.helper.parent.remove(B.helper); B.helper = null; }
    if(r && !B.helper){ B.helper = new BoxHelper(r.obj, 0xffa23a); B.helper.userData.r = r; H.cen.grupo.parent.add(B.helper); }
    if(B.helper) B.helper.update();
  }
  function pegar(r){
    if(!r) return; if(H.editor) H.editor.guardaHist();
    const c = centro(r.obj), w = r.obj.getWorldPosition(new Vector3());
    B.delta.set(c.x - w.x, 0, c.z - w.z); B.box.setFromObject(r.obj);
    B.anch = Math.max(2.6, Math.max(B.box.max.x - B.box.min.x, B.box.max.z - B.box.min.z) / 2 + 1.8);
    B.dyRel = w.y - cen.chao(w.x, w.z); B.carga = r; B.perto = null; mostraAviso("Carregando: " + (r.nome || r.id) + " · F/G giram · E solta");
  }
  function soltar(){
    if(!B.carga) return; const r = B.carga; B.carga = null; if(H.editor){ H.editor.refresca(); H.editor.salvaLocal(); }
    mostraAviso("Solto: " + (r.nome || r.id) + " (layout salvo neste navegador)");
  }
  function giraCarga(a){
    const r = B.carga || B.perto; if(!r) return;
    if(r === B.carga){ const c = Math.cos(a), sn = Math.sin(a); const x = B.delta.x * c + B.delta.z * sn, z = -B.delta.x * sn + B.delta.z * c; B.delta.x = x; B.delta.z = z; }
    r.obj.rotation.y += a; if(H.editor) H.editor.refresca();
  }
  function apagaCarga(){ const r = B.carga || B.perto; if(!r) return; if(H.editor){ H.editor.guardaHist(); H.editor.remove(r); H.editor.salvaLocal(); } if(B.carga === r) B.carga = null; B.perto = null; mostraAviso("Excluído: " + (r.nome || r.id)); }
  function constroiTick(dt){
    if(!B.on || !H.editor) return;
    if(B.carga){
      const o = B.carga.obj;
      if(B.carga.trilho){ o.position.x = W.x; if(B.carga.ajusta) B.carga.ajusta(); mostraHelper(B.carga); B.perto = null; if(rotuloC) rotuloC.textContent = "Deslizando o trolley pelo cabo 07 (solte com E)"; return; }
      const f = new Vector3(Math.sin(W.yaw), 0, Math.cos(W.yaw)), tx = W.x + f.x * B.anch, tz = W.z + f.z * B.anch;
      const wy = cen.chao(tx, tz) + B.dyRel, tgt = new Vector3(tx - B.delta.x, wy, tz - B.delta.z);
      if(o.parent) o.parent.updateWorldMatrix(true, false); o.position.copy(o.parent ? o.parent.worldToLocal(tgt) : tgt);
      mostraHelper(B.carga); B.perto = null;
    } else {
      B.t -= dt; if(B.t <= 0){ B.t = .25; B.perto = acharPerto(); }
      mostraHelper(B.perto);
    }
    if(rotuloC) rotuloC.textContent = B.carga ? "Carregando: " + (B.carga.nome || B.carga.id) : B.perto ? "Perto de: " + (B.perto.nome || B.perto.id) : "Chegue perto de uma peça para pegar";
    if(btnPega) btnPega.textContent = B.carga ? "✋ Soltar" : "🤲 Pegar";
  }
  let rotuloC = null, btnPega = null;
  function montaConstruir(){
    if(B.painel) return;
    B.painel = mk("position:absolute;left:10px;top:60px;width:min(260px,46%);display:flex;flex-direction:column;gap:6px;pointer-events:none;", undefined, ui);
    rotuloC = mk("background:rgba(18,19,14,.9);border:1.5px solid #e0883a;border-radius:10px;padding:7px 10px;color:#ffd7a8;pointer-events:none;", "", B.painel);
    const linha = () => mk("display:flex;gap:6px;flex-wrap:wrap;pointer-events:none;", undefined, B.painel);
    const bt = (t, fn, p, rot) => { const x = mk(BTN + "padding:8px 10px;min-width:40px;", t, p); x.setAttribute("role", "button"); if(rot) x.setAttribute("aria-label", rot); x.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(); }); return x; };
    let l = linha(); btnPega = bt("🤲 Pegar", () => { if(B.carga) soltar(); else pegar(B.perto); }, l); bt("⟲", () => giraCarga(Math.PI / 12), l, "Girar para a esquerda"); bt("⟳", () => giraCarga(-Math.PI / 12), l, "Girar para a direita"); bt("🗑", apagaCarga, l, "Excluir");
    l = linha(); bt("🛒 Loja", () => { B.loja.style.display = B.loja.style.display === "none" ? "block" : "none"; }, l); bt("🛠 Editor completo", () => { const ed = H.editor; sair(); if(ed) setTimeout(() => ed.editar(true), 50); }, l);
    B.loja = mk("display:none;max-height:44vh;overflow:auto;background:rgba(18,19,14,.92);border:1.5px solid #3a3f27;border-radius:10px;padding:6px;pointer-events:auto;", undefined, B.painel);
    B.loja.addEventListener("pointerdown", e => e.stopPropagation()); B.loja.addEventListener("wheel", e => e.stopPropagation(), { passive: true });
    let g0 = ""; (H.editor ? H.editor.catalogo() : []).forEach(it => { if(it.grupo !== g0){ g0 = it.grupo; mk("color:#e0883a;margin:8px 0 2px;text-transform:uppercase;font-size:11px;", g0, B.loja); }
      const x = mk(BTN + "display:block;width:100%;text-align:left;margin:3px 0;padding:7px 9px;", "+ " + it.nome, B.loja); x.setAttribute("role", "button");
      x.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if(B.carga) soltar(); const r = H.editor.criar(it.tipo); if(!r) return; r.obj.position.set(W.x, cen.chao(W.x, W.z), W.z); B.loja.style.display = "none"; pegar(r); }); });
  }
  function alternaConstruir(){
    B.on = !B.on; if(bConstruir) bConstruir.style.borderColor = B.on ? "#e0883a" : "#8a9a3b";
    if(B.on){ montaConstruir(); B.painel.style.display = "flex"; mostraAviso("Modo construir: chegue perto de uma peça e toque em Pegar (ou E)"); }
    else { if(B.carga) soltar(); B.painel && (B.painel.style.display = "none"); mostraHelper(null); B.perto = null; }
  }
  function limpaConstruir(){ if(B.carga) soltar(); B.on = false; B.perto = null; if(B.helper){ B.helper.parent && B.helper.parent.remove(B.helper); B.helper = null; } B.painel = null; B.loja = null; rotuloC = btnPega = null; }
  let bConstruir = null;

  /* ---- interações ---- */
  let avisoT = 0, aviso = null;
  const mostraAviso = (t) => { if(!aviso) return; aviso.textContent = t; aviso.style.opacity = "1"; clearTimeout(avisoT); avisoT = setTimeout(() => { if(aviso) aviso.style.opacity = "0"; }, 3200); };
  const emite = (id, padrao) => { if(opts && opts.aoInteragir && opts.aoInteragir(id) === true) return; padrao(); };
  const ir = (alvo) => { sair(); if(opts && opts.aoIr) opts.aoIr(alvo); else { try{ parent.postMessage({ sgv: "ir", alvo }, "*"); }catch(_){ /* sem página-mãe */ } } };
  H.irPara = ir;                                                                     // missões: "Operar na Tirolesa" abre o jogo (Iniciar Turno) na página
  const ACOES = {
    trolley: () => emite("trolley", () => { sair(); if(H.vistaFrente) H.vistaFrente(); }),
    computador: () => emite("computador", abrirComputador)
  };
  const todos = () => cen.hotspots.map(h => (h.id === "trolley" && opts && opts.rotuloTrolley ? { ...h, rotulo: () => opts.rotuloTrolley } : h));
  const APPS = (opts && opts.apps) || [["CheckList do Trolley · 3B", "trolcheck"], ["Relatório de Frenagem", "frenagem"], ["Trolley (peças)", "trolley"], ["Escala", "escala"], ["Procedimento · PAE · Memorial", "docs"]];
  let atual = null, painelPc = null;
  const interagir = () => {
    if(painelPc) return;
    if(B.on && (B.carga || B.perto)){ if(B.carga) soltar(); else pegar(B.perto); return; }
    if(!atual) return;
    if(ACOES[atual.id]) ACOES[atual.id]();
    else if(atual.acao) atual.acao();
    else if(atual.msg) mostraAviso(atual.msg);
  };

  /* ---- interface (DOM com estilo embutido: funciona em qualquer página) ---- */
  const FONTE = "font:600 13px ui-monospace,Consolas,'Courier New',monospace;color:#c9d28a;";
  const mk = (css, txt, pai, tag = "div") => { const e = document.createElement(tag); e.style.cssText = css; if(txt !== undefined) e.textContent = txt; if(pai) pai.appendChild(e); return e; };
  const BTN = "pointer-events:auto;user-select:none;-webkit-user-select:none;touch-action:none;cursor:pointer;border:1.5px solid #8a9a3b;background:rgba(18,19,14,.72);color:#e9efc0;border-radius:14px;text-align:center;" + FONTE;
  let ajustesJogador=null;
  let bPers = null, bLugar = null, bClima = null, titulo = null;
  let menuMobile=null,telaCheiaMobile=null,hudMobile=null;let ui = null, joyBase = null, joyKnob = null, dica = null, ajuda = null, btnCorrer = null, btnInter = null;
  function montaUI(){
    ui = mk("position:absolute;inset:0;pointer-events:none;z-index:30;" + FONTE, undefined, el);
    ajustesJogador=criarAjustesJogador(ui,H);
    estiloHud();if(toque)ui.dataset.cfMobile="";
    const topo = mk("position:absolute;top:10px;left:10px;right:62px;display:flex;gap:8px;align-items:center;pointer-events:none;", undefined, ui); topo.dataset.hud = "extra";
    titulo = mk("pointer-events:none;background:rgba(18,19,14,.72);border:1.5px solid #8a9a3b;border-radius:12px;padding:7px 12px;color:#e0883a;letter-spacing:.6px;text-transform:uppercase;", "Andando com " + nomeP, topo);
    const b = (t, fn, rot) => { const x = mk(BTN + "padding:9px 13px;min-width:44px;", t, topo); x.setAttribute("role", "button"); x.setAttribute("aria-label", rot); x.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(); }); return x; };
    b("✕ Sair", () => sair(), "Sair"); mk("flex:1", undefined, topo);                                // à esquerda: no canto direito o ☰ cobria o botão
    bClima = b("☁", () => { cen.proximoClima(); try{ localStorage.setItem("sgv:clima2", cen.climaAtual()); }catch(_){ /* sem armazenamento */ } atualizaTitulo(); mostraAviso("Clima: " + cen.climas[cen.climaAtual()].nome); }, "Trocar o clima");
    bPers = b("👤 " + nomeP, () => trocaPersonagem(), "Trocar de personagem"); bLugar = b("📍 Recebimento", () => trocaLugar(), "Trocar de lugar"); atualizaTitulo();
    bConstruir = b("🔨", () => alternaConstruir(), "Construir: pegar, carregar e soltar peças do cenário"); bConstruir.style.minWidth = "36px"; bConstruir.style.padding = "9px 10px"; bConstruir.title = "Construir (B)";
    b("Comandos", () => alternaAjuda(), "Comandos"); b("👁", () => alternaCamera(), "Alternar câmera");
    dica = mk("position:absolute;left:50%;bottom:" + (toque ? "150px" : "46px") + ";transform:translateX(-50%);pointer-events:none;background:rgba(18,19,14,.82);border:1.5px solid #e0883a;border-radius:12px;padding:9px 16px;color:#ffd7a8;display:none;white-space:nowrap;max-width:92%;pointer-events:auto;cursor:pointer;", "", ui);
    if(toque){dica.classList.add('cf-neon-interagir');dica.style.cssText+='bottom:calc(var(--cf-pad-height,180px) + 22px);max-width:min(240px,80vw);white-space:normal;font-size:12px;line-height:1.2;text-align:center;';}
    dica.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if(toque)pulsaBotao(dica); interagir(); });
    aviso = mk("position:absolute;left:50%;top:64px;transform:translateX(-50%);max-width:86%;text-align:center;pointer-events:none;background:rgba(18,19,14,.86);border:1.5px solid #8a9a3b;border-radius:12px;padding:9px 16px;opacity:0;transition:opacity .25s;", "", ui);
    aviso.classList.add('cf-aviso-movimento');
    ajuda = mk("position:absolute;left:12px;bottom:12px;pointer-events:none;background:rgba(18,19,14,.82);border:1.5px solid #3a3f27;border-radius:12px;padding:10px 14px;line-height:1.7;display:" + (toque ? "none" : "block") + ";", undefined, ui);
    ["↑ ↓   andar · ← →   girar (a câmera acompanha)", "Espaço    pular", "Q   golpe básico · E R T Y   habilidades · U   especial (chefão)", "J   modo de poder · O   missões · N   galeria de fotos", "Shift   correr", "Enter   interagir", "V   câmera 1ª / 3ª pessoa", "Z X / mouse   olhar em volta · C atrás do Pit", "B   construir (pegar/carregar peças) · F G girar · E pegar/soltar", "F1   esconder esta ajuda · Esc   menu"].forEach(t => mk("white-space:pre;", t, ajuda));
    ajuda.dataset.hud = "extra";
    if(!toque) setTimeout(() => { if(ajuda && W.on) ajuda.style.opacity = ".55"; }, 7000);
    if(toque) montaToque();
    /* HUD limpo (padrão): só movimentação e ataques; o ☰ mostra/esconde o HUD completo (personagens, mapa, relógio, viagem, ajuda) */
    bMenu = mk(BTN + "position:absolute;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));width:42px;height:42px;padding:0;display:grid;place-items:center;border-radius:50%;font-size:18px;opacity:.8;z-index:31;", "☰", ui);
    bMenu.setAttribute("role", "button"); bMenu.setAttribute("aria-label", "Menu: mostrar ou esconder o painel completo");
    if(toque){decoraControleMobile(bMenu,'menu');bMenu.addEventListener("pointerdown",e=>e.stopPropagation());}
    bMenu.addEventListener(toque?"click":"pointerdown", e => { e.preventDefault(); e.stopPropagation(); alternaHud(); });
    if(toque){const b=document.createElement('button');b.type='button';b.dataset.cfTelaCheia='';b.style.cssText=BTN+'position:absolute;top:max(10px,env(safe-area-inset-top));right:calc(max(10px,env(safe-area-inset-right)) + 54px);width:44px;height:44px;border-radius:50%;font-size:24px;z-index:32;';ui.append(b);telaCheiaMobile=criarTelaCheia({botao:b,pai:ui,antes:soltaControles});decoraControleMobile(b,'expandir');b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=e=>{e.preventDefault();e.stopPropagation();telaCheiaMobile.alterna();};}
    pad = toque ? mk("position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));width:300px;height:250px;pointer-events:none;", undefined, ui) : null; if(pad)pad.dataset.cfPad="";padSig = "";      // notebook/PC: sem botões na tela, só teclado
    try{ hudCompleto = localStorage.getItem(HUD_CHAVE) === "1"; }catch(_){ hudCompleto = false; }
    if(toque){menuMobile=criarMenuMobile(ui,[['👤','Personagens',trocaPersonagem],['⌖','Mapa',()=>{tecla('KeyM','keydown');tecla('KeyM','keyup');}],['◇','Missões',()=>H.mundo?.missoes.abreTela()],['🪙','Loja e inventário',()=>H.mundo?.economia.abre()],['➜','Viajar',()=>H.mundo?.viagem.abreMenu()],['⛶','Tela cheia',()=>telaCheiaMobile?.alterna()],['◉','Câmera',alternaCamera],['◉','Personalizar HUD',()=>hudMobile?.abre()],['⚙','Configurações',()=>{ajustesJogador.panel.open=true;}],['📷','Fotografar',()=>H.mundo?.fotos.alterna()],['▧','Galeria',()=>H.mundo?.fotos.abreGaleria()],['♫','Música',()=>window.CanyonMusic?.abre()],['☁','Clima',()=>cen.proximoClima()],['?','Comandos',ajudaMobile],['↩','Sair',sair]],soltaControles);hudCompleto=false;}
    if(toque)hudMobile=criarHudMobile({pai:el,ui,H,joy:joyBase,pad,status:()=>statusToque,aoSoltar:soltaControles,atualiza:atualizaPad,aoTelaCheia:()=>{if(!document.fullscreenElement){try{document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch(()=>{});}catch(_){}}}});
    aplicaHud(); atualizaPad();
    if(!toque) setTimeout(() => { if(W.on) mostraAviso("Setas andam · Shift corre · Espaço pula · E interage · V Y U I = poderes · ☰ menu"); }, 1200);
  }

  /* ---- HUD limpo: botões de ataque estilo MOBA (principal grande + especiais em arco), simulando as teclas V/Y/U/I ---- */
  const HUD_CHAVE = "canyonfly:hudCompleto";
  const NOME_ESPECIAL = { tipo: "Alternar", hack: "Hackear", tempo: "Parar tempo", chao: "Bater no chão", labia: "Lábia", golpe: "Golpe", voo: "Voo", rugido: "Rugido", granada: "Granada", oculos: "Óculos", choque: "Choque", avalanche: "Avalanche", lama: "Lama", gelo: "Gelo", combo: "Vapor", crescer: "Crescer", curto: "Grito", capoeira: "Capoeira", rasteira: "Rasteira" };
  const ARCO = [[-118, -4], [-96, 84], [-14, 122]];                         // posições (dx, dy acima) dos especiais em volta do botão principal
  let hudCompleto = false, bMenu = null, pad = null, padSig = "", bPrincipal = null, recarga = null;
  function estiloHud(){
    if(document.getElementById("cf-hud-css")) return;
    const s = document.createElement("style"); s.id = "cf-hud-css";
    s.textContent = "[data-cf-limpo] [data-hud=extra]{display:none!important}" +
      "[data-cf-limpo] [data-hud=mapa]{left:max(10px,env(safe-area-inset-left))!important;right:auto!important;top:max(10px,env(safe-area-inset-top))!important;align-items:flex-start!important}" +
      ".cf-b{position:absolute;border-radius:50%;display:grid;place-items:center;text-align:center;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;" +
      "background:radial-gradient(circle at 50% 35%,rgba(60,66,40,.92),rgba(14,16,10,.88));border:2px solid #8a9a3b;color:#f1eccd;box-shadow:0 4px 14px rgba(0,0,0,.45);font:700 11px system-ui,sans-serif;line-height:1.1;-webkit-tap-highlight-color:transparent}" +
      ".cf-b:active,.cf-b.on{transform:scale(.93);border-color:#ffd166;background:radial-gradient(circle at 50% 35%,rgba(224,136,58,.95),rgba(80,40,10,.9))}" +
      ".cf-b .k{position:absolute;top:-6px;right:-4px;font:800 10px ui-monospace,monospace;background:#ffd166;color:#1b1f12;border-radius:6px;padding:1px 5px}" +
      ".cf-b .cd{position:absolute;inset:0;border-radius:50%;pointer-events:none}" +
      "@media(max-width:1400px){:not([data-cf-mobile]):not([data-cf-limpo])>[data-cf-ajustes]{top:58px!important}:not([data-cf-mobile]):not([data-cf-limpo])>.cf-aviso-movimento{top:108px!important;z-index:44;background:#12130e!important}}";   // teclado em tela estreita: com a barra aberta, "Configurações" desce para não cobrir os botões, e o aviso desce para baixo dela
    s.textContent += `[data-cf-mobile] [data-hud=extra]{display:none!important}
[data-cf-mobile] [data-mobile-ajuda]{display:block!important;inset:70px 16px auto!important;max-height:60dvh;overflow:auto;pointer-events:auto!important;font-size:11px;z-index:80}
[data-cf-mobile] [aria-label^="Menu:"]{min-width:44px;min-height:44px}
[data-cf-mobile] .cf-b{width:54px!important;height:54px!important;border:1px solid #adc6a085;background:#182b23cc;box-shadow:0 3px 12px #0004;font-size:10px;border-radius:50%;position:relative;left:auto!important;top:auto!important;}
[data-cf-mobile] [data-cf-pad]{display:grid;grid-template-columns:repeat(3,54px);grid-auto-rows:54px;gap:8px;width:178px!important;height:auto!important;align-content:end;right:max(14px,env(safe-area-inset-right))!important;bottom:max(20px,env(safe-area-inset-bottom))!important;transform:none!important;}


[data-cf-mobile][data-mobile-menu-open] [data-cf-pad],[data-cf-mobile][data-mobile-menu-open] [data-cf-joystick]{visibility:hidden}
[data-cf-mobile]{--cf-touch-size:clamp(44px,12dvh,54px);--cf-touch-gap:6px}
[data-cf-mobile] [data-cf-pad][data-cf-moderno]{grid-template-columns:repeat(3,var(--cf-touch-size));grid-template-rows:24px;grid-auto-rows:var(--cf-touch-size);gap:var(--cf-touch-gap);width:calc(var(--cf-touch-size)*3 + var(--cf-touch-gap)*2)!important;z-index:36}
[data-cf-mobile] [data-cf-pad] .cf-b{width:var(--cf-touch-size)!important;height:var(--cf-touch-size)!important;font-size:10px;line-height:1.15;padding:3px;box-sizing:border-box;overflow-wrap:anywhere}
[data-cf-mobile] .cf-pad-status{grid-column:1/-1;font:600 10px/1.2 system-ui;color:#f1dfb8;align-self:end;text-align:center;text-shadow:0 1px 3px #000;pointer-events:none}
[data-cf-mobile] [data-cf-ajustes]:not([open]){display:none}
[data-cf-mobile] [data-cf-ajustes][open]{top:60px;max-width:90vw}
[data-cf-mobile] [data-hud=velocimetro]{top:8px!important;left:12px;right:auto!important}
@media(max-height:420px){[data-cf-mobile] [data-cf-pad]{bottom:max(12px,env(safe-area-inset-bottom))!important}[data-cf-mobile] [data-mobile-ajuda]{max-height:65dvh;}}`;
    s.textContent+=CSS_MOBILE_NEON+CSS_HUD_EDITOR+CSS_PILOTAGEM+CSS_NANO;document.head.appendChild(s);
  }
  function aplicaHud(){ if(!ui) return; if(hudCompleto) ui.removeAttribute("data-cf-limpo"); else ui.setAttribute("data-cf-limpo", ""); if(bMenu&&!toque) bMenu.textContent = hudCompleto ? "✕" : "☰"; }
  function ajudaMobile(){ajuda.textContent='';ajuda.dataset.mobileAjuda='';ajuda.style.display='block';for(const texto of ['Arraste o direcional à esquerda para andar; vá até a borda para correr.','Arraste o cenário à direita para olhar em volta.','Pit começa humano. Transforme e toque em Voar para decolar até 30 m.', 'No ar, puxe o joystick para subir, empurre para descer; mova aos lados para virar. Inverta o eixo nas Configurações.', 'Segure Acelerar para propulsão; Turbo 3× prepara Mach 3 até 4.000 km/h. Parado, Subir/Descer direciona a propulsão para cima/baixo. O teto de voo é 720 m.', 'Solte Acelerar para desacelerar e pairar. Ataques abre os poderes sem interromper o voo. Subir/Descer ficam disponíveis no editor.', 'Nano Shield: 5 s de proteção após formar a malha, com 20 s de recarga. Hackear: primeiro toque invoca 30 drones; os próximos enviam Alpha, Bravo e Charlie à mira.','Perto de um ponto de interação, toque na ação que aparece.','No menu você encontra mapa, missões, personagens e música.']){const p=document.createElement('p');p.textContent=texto;p.style.cssText='white-space:normal;margin:8px 0';ajuda.append(p);}if(!toque)for(const linha of H.mundo?.poderes.comandos()||[]){const p=document.createElement('p');p.textContent=linha;p.style.cssText='white-space:normal;margin:4px 0';ajuda.append(p);}const legenda=document.createElement('div');legenda.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';for(const o of botoesToque.values()){const item=document.createElement('div');item.style.cssText='display:flex;gap:8px;align-items:center;font-size:13px';const svg=o.b.querySelector('svg')?.cloneNode(true);if(svg){svg.style.cssText='width:30px;height:30px;flex:none';item.append(svg);}item.append(document.createTextNode(o.b.getAttribute('aria-label')));legenda.append(item);}ajuda.append(legenda);const b=document.createElement('button');b.textContent='Entendi';b.style.cssText='min-height:44px;padding:8px 20px;border:0;border-radius:10px;background:#e2bc7b;color:#17241f';b.onclick=()=>{delete ajuda.dataset.mobileAjuda;ajuda.style.display='none';};ajuda.append(b);}
  function alternaHud(){if(toque&&menuMobile){menuMobile.alterna();return;} hudCompleto = !hudCompleto; try{ localStorage.setItem(HUD_CHAVE, hudCompleto ? "1" : "0"); }catch(_){ /* sem armazenamento */ } aplicaHud(); }
  function tecla(code, tipo){ const key = code.startsWith("Key") ? code.slice(3).toLowerCase() : code === "Space" ? " " : code; window.dispatchEvent(new KeyboardEvent(tipo, { code, key, bubbles: true, cancelable: true })); }
  function botaoTecla(rot, code, css, letra){
    const b = mk("", undefined, pad); b.className = "cf-b";b.dataset.key=code; b.style.cssText = css; b.setAttribute("role", "button"); b.setAttribute("aria-label", rot);
    const t = mk("", rot, b); t.style.cssText = "max-width:86%;"; if(letra && !toque){ const k = mk("", letra, b); k.className = "k"; }
    let pid = null;
    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if(pid !== null) return; pid = e.pointerId;b.dataset.pid=pid; try{ b.setPointerCapture(pid); }catch(_){ /* sem captura */ } b.classList.add("on"); tecla(code, "keydown"); });
    const solta = e => { if(e.pointerId !== pid) return; pid = null;delete b.dataset.pid; b.classList.remove("on"); tecla(code, "keyup"); };
    b.addEventListener("pointerup", solta); b.addEventListener("pointercancel", solta);
    return b;
  }
  function atualizaPad(){
    if(!pad) return;
    const P = H.mundo && H.mundo.poderes, d = P && P.def ? P.def() : null;
    if(toque){atualizaPadMobile(P,d);return;}
    const esp = d && d.teclas ? Object.entries(d.teclas) : [];
    const sig = nomeP + "|" + (d ? d.id : "-") + "|" + esp.map(e => e[1]).join(",");
    if(sig !== padSig){
      padSig = sig; pad.textContent = ""; bPrincipal = recarga = null;
      const ox = 300 - 104, oy = 250 - 104;                                                // canto do botão principal (100px) dentro do painel
      if(d){
        const rotP = d.nome.replace(/ d[eo] .*$| do .*$/, ""); bPrincipal = botaoTecla(rotP, nomeP==="Pit"?"KeyQ":"KeyA", `left:${ox}px;top:${oy}px;width:100px;height:100px;font-size:${rotP.length > 8 ? 11 : 13}px;`, nomeP==="Pit"?"Q":"A");
        recarga = mk("", undefined, bPrincipal); recarga.className = "cd";
        esp.forEach(([nome, code], i) => { const [dx, dy] = ARCO[i]; botaoTecla(NOME_ESPECIAL[nome] || nome, code, `left:${ox + 20 + dx}px;top:${oy + 20 - dy}px;width:62px;height:62px;`, code.replace(/^(Key|Digit)/,"")); });
        const [jx, jy] = ARCO[esp.length] || [-60, 190];                                      // pular: próxima vaga livre do arco (nunca em cima do joystick)
        botaoTecla("Pular", "Space", `left:${ox + 22 + jx}px;top:${oy + 22 - jy}px;width:56px;height:56px;font-size:10px;opacity:.88;`, "␣");
      } else botaoTecla("Pular", "Space", `left:${ox + 14}px;top:${oy + 14}px;width:76px;height:76px;font-size:12px;`, "␣");
    }
    const esc = Math.min(1, innerWidth / 560, innerHeight / 400);                               // celular na vertical / telas pequenas: o painel encolhe
    const tf = esc < 1 ? `scale(${esc.toFixed(3)})` : ""; if(pad.style.transform !== tf){ pad.style.transform = tf; pad.style.transformOrigin = "100% 100%"; }
    if(recarga && P && P.S){ const k = P.S.cd > 0 ? Math.min(1, P.S.cd / (P.S.cdMax || 1)) : 0; const v = k > 0 ? `conic-gradient(rgba(0,0,0,.62) ${Math.round(k * 360)}deg,transparent 0)` : "none"; if(recarga.style.background !== v) recarga.style.background = v; }
  }
  const botoesToque=new Map();let statusToque=null,ultimoToque=null,ataquesAbertos=false;
  function atualizaPadMobile(P,d){
    const M=H.mundo,id=M?.personagens.ativo,armado=id==='pit'&&M.transformacao.ativa()&&M.transformacao.S.id==='pit',voando=hudMobile?.modoPreview?hudMobile.modoPreview==='aerea':!!P?.pit.voando();
    const acoes=acoesMobile({id,def:d,transformado:armado,voando,forma:P?.gauderio.forma(),montado:P?.gauderio.montado(),enxame:P?.pit.vooPoderes.S.enxameEstado==='formacao',tipo:P?.pit.S.tipo,especial:!!P?.chefePerto?.(),mach:!!P?.pit.mobilidade.turbo()});
    const sig=id+'|'+acoes.map(a=>a.id+':'+a.code).join('|');
    if(sig!==padSig){
      for(const b of botoesToque.values())b.input.solta();botoesToque.clear();padSig=sig;pad.textContent='';pad.dataset.cfModerno='';
      statusToque=mk('',undefined,pad);statusToque.className='cf-pad-status';
      for(const a of acoes){const b=document.createElement('button');b.type='button';b.className='cf-b';b.dataset.action=a.id;if(a.code)b.dataset.key=a.code;pad.append(b);const decoracao=decoraAcaoMobile(b,a,id);if(ultimoToque?.id===a.id&&performance.now()<ultimoToque.ate)pulsaBotao(b);
        const input=ligaBotaoToque(b,{segurar:a.segurar,pressiona:()=>{ultimoToque={id:a.id,ate:performance.now()+300};if(a.id==='ataques'){ataquesAbertos=!ataquesAbertos;M.poderes.pit.mobilidade.eventos.emite(ataquesAbertos?'ataques:ativacao':'ataques:encerramento');return;}if(a.id==='turbo'){P.pit.mobilidade.preparaTurbo();return;}if(id==='pit'&&!['forma','pular'].includes(a.id)&&!M.transformacao.ativa())M.transformacao.liga('pit',true);if(a.code)tecla(a.code,'keydown');},solta:()=>{if(a.code)tecla(a.code,'keyup');}});botoesToque.set(a.id,{b,input,decoracao});}
    }
    for(const a of acoes){const o=botoesToque.get(a.id);if(!o)continue;o.decoracao.atualiza(a);o.b.classList.toggle('cf-ataque-fechado',!!a.ataque&&!ataquesAbertos&&!hudMobile?.editando);o.b.classList.toggle('cf-habilidade-ativa',a.id==='ataques'&&ataquesAbertos||a.id==='turbo'&&!!P.pit.mobilidade.turbo());if(a.id==='ataques')o.b.setAttribute('aria-expanded',String(ataquesAbertos));const rotulo=a.nome+(a.segurar?' (segurar)':'');if(o.b.getAttribute('aria-label')!==rotulo)o.b.setAttribute('aria-label',rotulo);o.b.title=a.segurar?'Mantenha pressionado':a.nome;}
    const tipos={clones:'Clones',lobo:'Lobo-guará',humano:'Humano',assombracao:'Água-viva',tupa:'Tupã',enxame:'Enxame',aviao:'Avião',drones:'Drones',caes:'Cães-robô'};
    const status=id==='pit'?(voando?'Voo · ':'')+(tipos[P.pit.S.tipo]||'Holograma')+(P.pit.mobilidade.S.automatico?' · subida automática':''):nomeP;
    if(statusToque.textContent!==status)statusToque.textContent=status;
    const subir=botoesToque.get('subir');if(subir)subir.b.setAttribute('aria-pressed',String(!!P.pit.mobilidade.S.automatico||P.pit.mobilidade.S.teclas.has('KeyW')));
    hudMobile?.atualiza({lista:acoes,botoes:botoesToque,id,voando,armado,poderes:P});const alturaPad='230px';if(ui.style.getPropertyValue('--cf-pad-height')!==alturaPad)ui.style.setProperty('--cf-pad-height',alturaPad);
  }
  function montaToque(){
    joyBase = mk("position:absolute;left:22px;bottom:26px;width:104px;height:104px;border-radius:50%;border:2px solid rgba(138,154,59,.8);background:rgba(18,19,14,.45);pointer-events:auto;touch-action:none;", undefined, ui);
    joyBase.dataset.cfJoystick="";const setas=document.createElement("span");setas.className="cf-direcao-lateral";setas.innerHTML="<span>◀</span><span>▶</span>";joyBase.append(setas);joyBase.setAttribute("aria-label","Mover; arraste mais para correr");
    joyKnob = mk("position:absolute;left:34px;top:34px;width:36px;height:36px;border-radius:50%;background:rgba(224,136,58,.85);border:2px solid #ffd7a8;pointer-events:none;", undefined, joyBase);
    let pid = null;
    const mover = (e) => { const r = joyBase.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width*.33), dy = (e.clientY - cy) / (r.height*.33); const n = Math.hypot(dx, dy); W.joyCorre = n > 1.12; if(n > 1){ dx /= n; dy /= n; }      // empurrar até a borda = correr
      joyKnob.style.transform = `translate(${dx * r.width*.33}px,${dy * r.height*.33}px)`; W.joy.x = dx; W.joy.y = -dy; };
    joyBase.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if(pid!==null)return; pid = e.pointerId;joyBase.dataset.pid=String(pid); try{ joyBase.setPointerCapture(pid); }catch(_){ /* sem captura */ } mover(e); });
    joyBase.addEventListener("pointermove", e => { if(e.pointerId === pid) mover(e); });
    const fim = (e) => { if(e.pointerId !== pid) return; pid = null;delete joyBase.dataset.pid; joyKnob.style.transform = ""; W.joy.x = W.joy.y = 0; W.joyCorre = false; };
    joyBase.addEventListener("pointerup", fim); joyBase.addEventListener("pointercancel", fim);joyBase.addEventListener("lostpointercapture",fim);
    joyBase.style.left = "max(22px,env(safe-area-inset-left))"; joyBase.style.bottom = "max(26px,env(safe-area-inset-bottom))";
    /* pular, correr e interagir saíram daqui: pular fica no painel de ataques, correr é o joystick na borda e interagir é a dica tocável que aparece perto do alvo */
  }
  function atualizaBotoes(){ if(btnCorrer) btnCorrer.style.background = W.correr ? "rgba(224,136,58,.85)" : "rgba(18,19,14,.72)"; }
  function alternaAjuda(){if(!toque){ajudaMobile();return;} if(!ajuda) return; ajuda.style.display = ajuda.style.display === "none" ? "block" : "none"; ajuda.style.opacity = "1"; }
  /* o que o "mundo vivo" (fauna, gente, mapa, fotos) precisa saber e fazer dentro do modo andar */
  function ctxMundo(){
    return { mk, BTN, FONTE, toque, mostraAviso, construindo: () => B.on||!!menuMobile?.aberto||!!H.mundo?.economia?.aberta, fp: () => W.fp, setFp: (on) => { if(W.fp !== on){ W.fp = on; W.fpPitch = 0; AV.av.visible = !on; } }, olhar: () => ({ yaw: W.camYaw, pitch: W.fp ? W.fpPitch : 0 }),
      soltaTeclas: () => { W.keys.clear(); W.joy.x = W.joy.y = 0; W.vel = 0; }, teleporta: (x, z) => { W.x = x; W.z = z; W.y = cen.chao(x, z); W.vy = 0; W.noChao = true; W.snap = true; AV.av.position.set(W.x, W.y + (cen.extraChao?.alturaExtra?.()||0), W.z); },
      correndo: () => Math.abs(W.vel) > 11, avatar: () => AV };
  }
  function alternaCamera(){ W.fp = !W.fp; W.fpPitch = 0; AV.av.visible = !W.fp; mostraAviso(W.fp ? "Primeira pessoa" : "Terceira pessoa"); }

  /* ---- computador da casinha ---- */
  function abrirComputador(){
    if(!ui) return;
    painelPc = mk("position:absolute;inset:0;display:grid;place-items:center;background:rgba(5,6,3,.72);pointer-events:auto;z-index:40;", undefined, ui);
    const cx = mk("width:min(440px,92%);border:2px solid #e0883a;border-radius:16px;background:linear-gradient(170deg,#1b1d15,#23261b);padding:18px;box-shadow:0 0 40px rgba(224,136,58,.3);", undefined, painelPc);
    mk("font-size:16px;color:#e0883a;text-transform:uppercase;letter-spacing:.8px;margin-bottom:4px;", "Computador do receptivo", cx);
    mk("color:#8f9a5c;font-size:12px;margin-bottom:12px;", "Escolha o que abrir no sistema:", cx);
    APPS.forEach(([rot, alvo]) => { const b = mk(BTN + "padding:11px 14px;margin:6px 0;text-align:left;", rot, cx); b.setAttribute("role", "button"); b.addEventListener("pointerdown", e => { e.preventDefault(); fechaComputador(); ir(alvo); }); });
    const f = mk(BTN + "padding:10px 14px;margin-top:12px;border-color:#3a3f27;", "Fechar (Esc)", cx); f.setAttribute("role", "button"); f.addEventListener("pointerdown", e => { e.preventDefault(); fechaComputador(); });
  }
  function fechaComputador(){ if(painelPc){ painelPc.remove(); painelPc = null; } }

  /* ---- entrada: teclado, mouse e toque para olhar ---- */
  const TECLAS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);
  function aoTeclaBaixo(e){
    if(!W.on||(H.mundo?.hudPausado||H.mundo?.transicaoTemporal)) return;
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||"")||e.target?.isContentEditable)return;
    if(document.querySelector("[data-music-dialog]")) return;                                     // a janela de Música fica por cima de tudo: as teclas são dela (Esc fecha)
    if(menuMobile?.aberto){if(e.code==="Escape")menuMobile.fecha();e.preventDefault();return;}
    if(painelPc){ if(e.code === "Escape"){ fechaComputador(); e.preventDefault(); } return; }
    if(H.mundo && H.mundo.tecla(e)){ return; }                       // F3, depuração, modo foto, mapa (M)
    if(W.cinema){ if(H.cinemaTecla) H.cinemaTecla(e); e.preventDefault(); return; }       // cena de missão em andamento: o jogador só assiste (Esc pula, se a cena deixar)
    if(TECLAS.has(e.code)) e.preventDefault();
    const repetiu = e.repeat; W.keys.add(e.code);
    if(repetiu) return;
    switch(e.code){
      case "Space": pular(); break;
      case "Enter": case "KeyE": interagir(); break;
      case "KeyQ": alternaCamera(); break;
      case "KeyV": if(!toque)alternaCamera(); break;
      case "KeyR": W.correr = !W.correr; atualizaBotoes(); mostraAviso(W.correr ? "Correndo" : "Andando"); break;
      case "KeyC": W.camOff = 0; W.manual = 0; W.camPitch = .34; break;
      case "F1": e.preventDefault && e.preventDefault(); alternaAjuda(); break;
      case "KeyB": alternaConstruir(); break;
      case "KeyF": if(B.on) giraCarga(Math.PI / 12); break;
      case "KeyG": if(B.on) giraCarga(-Math.PI / 12); break;
      case "Delete": case "Backspace": if(B.on) apagaCarga(); break;
      case "Escape": if(!document.fullscreenElement && !H.mundo?.missoes?.S.painel){ alternaHud(); if(!toque && hudCompleto) mostraAviso("Menu aberto · Esc fecha · ✕ Sair mostra a plataforma"); } break;      // Esc nunca tira do jogo: abre e fecha o mesmo menu do ☰
      default: break;
    }
  }
  function aoTeclaCima(e){ W.keys.delete(e.code); }
  let arrasta = null;
  const cv = renderer.domElement;
  function aoPonteiroBaixo(e){ if(!W.on || (H.mundo?.hudPausado||H.mundo?.transicaoTemporal) || H.mundo?.economia?.aberta || painelPc || menuMobile?.aberto) return; if(e.pointerType === "mouse" && e.button !== 0) return; arrasta = { id: e.pointerId, x: e.clientX, y: e.clientY }; try{ cv.setPointerCapture(e.pointerId); }catch(_){ /* sem captura */ } }
  function aoPonteiroMove(e){
    if(!W.on || (H.mundo?.hudPausado||H.mundo?.transicaoTemporal) || !arrasta || e.pointerId !== arrasta.id) return;
    const dx = e.clientX - arrasta.x, dy = e.clientY - arrasta.y; arrasta.x = e.clientX; arrasta.y = e.clientY;
    W.camOff -= dx * .0065; W.manual = 2.2;
    if(W.fp) W.fpPitch = clamp(W.fpPitch - dy * .005, -1.38, 1.48); else W.camPitch = clamp(W.camPitch + dy * .005, -1.15, 1.42);
  }
  function aoPonteiroCima(e){ if(arrasta && e.pointerId === arrasta.id) arrasta = null; }
  function aoRoda(e){ if(!W.on) return; e.preventDefault(); W.dist = clamp(W.dist + e.deltaY * .01, 7, 30); }
  let usouFs = false, estiloAntes = null;
  function aoTelaCheia(){ if(!document.fullscreenElement) usouFs = false; }                       // sair da tela cheia não tira mais o jogador do jogo (no celular o próximo toque volta para ela)

  /* ---- tela cheia (com plano B para navegadores que não deixam, como o iPhone) ---- */
  function entraTelaCheia(){
    if(document.fullscreenElement || document.webkitFullscreenElement) return;                     // a página já entrou em tela cheia no "▶ CanyonFly" (index.html)
    const f = el.requestFullscreen || el.webkitRequestFullscreen;
    const plano = () => { if(estiloAntes === null){ estiloAntes = el.style.cssText; el.style.cssText += ";position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:2147483000;background:#0b0c08;"; try{ if(parent !== window) parent.postMessage({ sgv: "tela-cheia", on: true }, "*"); }catch(_){ /* sem página-mãe */ } } };
    if(!f){ plano(); return; }
    try{ const p = f.call(el); usouFs = true; if(p && p.catch) p.catch(() => { usouFs = false; plano(); }); }catch(_){ usouFs = false; plano(); }
  }
  function saiTelaCheia(){
    if(document.fullscreenElement === el){ usouFs = false; try{ document.exitFullscreen(); }catch(_){ /* já saiu */ } }
    if(estiloAntes !== null){ el.style.cssText = estiloAntes; estiloAntes = null; try{ if(parent !== window) parent.postMessage({ sgv: "tela-cheia", on: false }, "*"); }catch(_){ /* sem página-mãe */ } }
  }

  /* ---- movimento ---- */
  function emVoo(){return !!(H.mundo?.poderes?.krig.voando()||H.mundo?.poderes?.pit.voando());}
  function pular(){H.mundo?.poderes?.pit.observacao.interrompe(); if(W.noChao && !emVoo() && !(H.mundo?.transformacao?.ativa() && H.mundo.transformacao.S.id === "diully")){ W.vy = 15.5; W.noChao = false; } }
  function soltaControles(){H.mundo?.poderes?.pit.mobilidade.limpa();H.mundo?.poderes?.carlao.cancela();for(const b of ui?.querySelectorAll('[data-pid]')||[])b.dispatchEvent(new PointerEvent('pointercancel',{pointerId:Number(b.dataset.pid)}));W.keys.clear();W.joy.x=W.joy.y=0;W.vel=0;W.joyCorre=false;arrasta=null;if(joyKnob)joyKnob.style.transform='';}
  function ocultaDocumento(){if(document.hidden)soltaControles();}
  function entrada(){
    if(menuMobile?.aberto||H.mundo?.economia?.aberta)return {ix:0,iy:0,mag:0,corre:false};const k = W.keys; let ix = 0, iy = 0;
    if(k.has("ArrowLeft")) ix -= 1;
    if(k.has("ArrowRight")) ix += 1;
    if(k.has("ArrowUp")) iy += 1;
    if(k.has("ArrowDown")) iy -= 1;
    ix += W.joy.x; iy += W.joy.y;
    const n = Math.hypot(ix, iy); if(n > 1){ ix /= n; iy /= n; }
    if(k.has("KeyZ")){ W.camOff += .03; W.manual = 1.2; }
    if(k.has("KeyX")){ W.camOff -= .03; W.manual = 1.2; }
    return { ix, iy, mag: Math.min(1, Math.hypot(ix, iy)), corre: W.correr || W.joyCorre || k.has("ShiftLeft") || k.has("ShiftRight") };
  }
  function passo(dt){
    /* estilo 3ª pessoa de jogo: ← → giram o Pit (a câmera acompanha por trás), ↑ anda para a frente, ↓ dá ré. Sem precisar do mouse. */
    let { ix, iy, corre } = entrada();const inicioPasso={x:W.x,z:W.z};if(Math.hypot(ix,iy)>.05)H.mundo?.poderes?.pit.observacao.interrompe();
    const vooPit=!!H.mundo?.poderes?.pit.voando(),mobPit=H.mundo?.poderes?.pit.mobilidade,piloto=toque&&vooPit;
    if(!piloto&&toque&&Math.hypot(W.joy.x,W.joy.y)>.12&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>W.keys.has(k))){const d=cam.getWorldDirection(new Vector3()),a=direcaoAnalogica(W.joy.x,W.joy.y,Math.atan2(d.x,d.z));W.yaw+=Math.atan2(Math.sin(a.yaw-W.yaw),Math.cos(a.yaw-W.yaw))*Math.min(1,dt*10);ix=0;iy=a.forca;}else if(!piloto)W.yaw += -ix * (corre ? 2.6 : 2.2) * dt;
    const fv = cen.extraChao && cen.extraChao.fatorVel ? cen.extraChao.fatorVel(W.x, W.z, W.y) : 1;                         // turfeira: lento e encharcado
    const fa = cen.extraChao && cen.extraChao.fatorAgua ? cen.extraChao.fatorAgua(W.x, W.z, W.y) : 1;                         // água rasa: lento (canela/joelho)
    const fm = cen.extraChao && cen.extraChao.velMult ? cen.extraChao.velMult() : 1;                                           // transformação do operador (ex.: Krig 2×)
    const espaco=vooPit?mobPit.acelerando():W.keys.has("Space"),turboE=vooPit&&mobPit.turbo();
    prefsTempo+=dt;if(prefsTempo>.25){prefsVoo=lePilotagem();prefsTempo=0;}
    const movendoVoo=piloto?false:Math.abs(iy)>.1;
    let verticalPilotagem = null;
    let subidaVertical = vooPit && (mobPit.S.decolando ||
      Math.abs(W.vel) / U <= 40 / 3.6 && !movendoVoo && (mobPit.subindo() || mobPit.S.teclas.has('KeyS')));
    if (piloto) {
      const p = pilota(manche, {
        x: ix, y: iy, vel: W.vel / U,
        propulsao: espaco && !mobPit.S.decolando,
        subindo: mobPit.subindo(), descendo: mobPit.S.teclas.has('KeyS'), decolando: mobPit.S.decolando, dt,
        prefs: hudMobile?.preferenciasPilotagem || prefsVoo,
      });
      W.yaw += p.yawDelta;
      W.pitchVoo = p.pitch;
      W.rollVoo = p.roll;
      verticalPilotagem = p.vertical;
      subidaVertical = p.subidaVertical;
    }
    W.avancoVoo=vooPit&&(piloto?Math.abs(W.vel)/U*3.6>40:iy>.1);W.turboVoo=vooPit&&espaco;W.movVoo=vooPit&&(movendoVoo||espaco&&!subidaVertical);
    const pronto=vooPit&&!['preparacao','ignicao'].includes(mobPit.S.fase);
    const direcaoVoo=piloto?(espaco&&!subidaVertical?Math.cos(manche.pitch):0):espaco&&!subidaVertical?(iy<0?iy:1):iy;
    const yAnteriorVoo=vooPit?mobPit.S.absolutaY:0;
    const comandoSubida = piloto && subidaVertical ? verticalPilotagem / PIT_MOBILIDADE.verticalMS : 0;
    if (vooPit) mobPit.altura(dt, comandoSubida, {
      horizontal: movendoVoo || Math.abs(W.vel) / U > 40 / 3.6,
      hipersonico: espaco, pilotagem: piloto, verticalMS: verticalPilotagem,
      intervencao: piloto && Math.abs(iy) > prefsVoo.zonaMorta, corre,
    });
    const pitTerra=H.mundo?.personagens?.ativo==="pit"?PIT_MOBILIDADE.terra:1;
    const voando=emVoo(),altVoo=voando?(cen.extraChao?.alturaExtra?.()||0):0;
    const alvoV = vooPit ? (pronto?direcaoVoo:0)*H.mundo.poderes.pit.mobilidade.velocidade(corre,espaco,turboE) : (iy > 0 ? (voando || corre ? 17 : 6.3) * iy : iy < 0 ? (voando ? 17 : 3) * iy : 0) * (voando ? 1 : fv * fa) * fm * pitTerra;
    // No ar, mantém embalo ao soltar o acelerador. Setas continuam controlando a direção.
    const resposta=vooPit&&Math.abs(alvoV)<Math.abs(W.vel)&&Math.sign(alvoV||W.vel)===Math.sign(W.vel)?1.05:vooPit&&espaco?2.6:9;
    W.vel += (alvoV - W.vel) * (1-Math.exp(-dt*resposta));if(Math.abs(W.vel)<.05)W.vel=0;else if(vooPit&&Math.abs(alvoV-W.vel)<.02*2.94)W.vel=alvoV;
    const antesVoo=vooPit?{x:W.x,y:yAnteriorVoo,z:W.z}:null;
    if(Math.abs(W.vel) > .05){
      const mx = Math.sin(W.yaw), mz = Math.cos(W.yaw);
      /* relevo: sobe mais devagar e desce um pouco mais rápido; acima de ~40° é parede (não sobe, desliza para trás) */
      const noTerreno = !voando && Math.abs(W.y - cen.relevo(W.x, W.z)) < 1.6, h0 = cen.relevo(W.x, W.z);
      const decl = noTerreno ? (cen.relevo(W.x + mx * 2, W.z + mz * 2) - h0) / 2 * Math.sign(W.vel) : 0;
      const f = voando ? 1 : clamp(1 - decl * .55, .62, 1.12);
      const dx = mx * W.vel * f * dt, dz = mz * W.vel * f * dt;
      const sobeOk = (nx, nz) => { if(!noTerreno) return true; const l = Math.hypot(nx - W.x, nz - W.z); return l < 1e-6 || (cen.relevo(nx, nz) - h0) / l <= TAN_MAX; };
      const fundo = (nx, nz) => { if(voando)return false; const b = cen.extraChao && cen.extraChao.bloqueado; if(b && b(nx, nz) && !b(W.x, W.z)){ if(!W.avisoAgua || performance.now() - W.avisoAgua > 3500){ W.avisoAgua = performance.now(); mostraAviso((cen.extraChao.motivoBloqueio && cen.extraChao.motivoBloqueio(nx, nz)) || "Água funda: só dá para andar no raso"); } return true; } return false; };       // não entra no fundo
      const obstaculo=(x,z)=>!vooPit&&bate(x,z,W.y+altVoo);
      const preso = obstaculo(W.x,W.z);                               // se por algum motivo já está encostado, deixa sair
      let moveu = 0;
      if(preso || (!obstaculo(W.x + dx, W.z) && sobeOk(W.x + dx, W.z) && !fundo(W.x + dx, W.z))){ W.x += dx; moveu++; }
      if(preso || (!obstaculo(W.x,W.z + dz) && sobeOk(W.x, W.z + dz) && !fundo(W.x, W.z + dz))){ W.z += dz; moveu++; }
      if(!moveu && noTerreno && !sobeOk(W.x + dx, W.z + dz)){ W.x -= dx * .35; W.z -= dz * .35; W.vel *= .6; }          // parede íngreme: escorrega um pouco para trás
    }
    if(vooPit){const mob=H.mundo.poderes.pit.mobilidade,hit=mob.deslocamento(antesVoo,{x:W.x,y:mob.S.absolutaY,z:W.z},Math.hypot(W.vel,(mob.S.absolutaY-antesVoo.y)/Math.max(.001,dt)));if(hit){W.x=hit.x;W.z=hit.z;W.vel=0;}mob.altura(0);}
    if(vooPit){W.x=clamp(W.x,-200000,200000);W.z=clamp(W.z,-200000,200000);}else if(cen.extraChao && cen.extraChao.limite){ const q = cen.extraChao.limite(W.x, W.z),desvio=Math.hypot(W.x-q[0],W.z-q[1]); W.x = q[0]; W.z = q[1]; if(desvio>.1&&W.noChao&&!voando){W.y=cen.chao(W.x,W.z,1e9);W.vy=0;} } else { W.x = clamp(W.x, -1450, 3350); W.z = clamp(W.z, -960, 3750); }       // limites do mundo (a estrada para a cidade amplia o mapa ao longo do corredor)
    const chao = (vooPit?cen.chao:chaoY)(W.x, W.z, voando ? 1e9 : W.y);
    if(voando){W.y=chao;W.noChao=true;W.vy=0;}
    if(!W.noChao){ W.vy -= 46 * dt; W.y += W.vy * dt; if(W.y <= chao){ W.y = chao; W.vy = 0; W.noChao = true; } }
    else if(chao > W.y && chao - W.y < 1.5){ W.y = chao - W.y < .6 ? W.y + (chao - W.y) * Math.min(1, dt * 45) : chao; }          // degrau (escada do deck) · subida do terreno, suavizada
    else if(W.y > chao + .01){ W.noChao = false; W.vy = 0; }       // saiu da borda do deck: cai
    else W.y = Math.abs(chao - W.y) < .6 ? W.y + (chao - W.y) * Math.min(1, dt * 45) : chao;
    W.velAnim=Math.hypot(W.x-inicioPasso.x,W.z-inicioPasso.z)/Math.max(.001,dt);
    W.fase += dt * (3 + Math.abs(W.vel) * .55) * (W.vel < -.1 ? -1 : 1);
  }
  function pose(dt=0){
    const av = AV.av, a = clamp(Math.abs(W.vel) / 17, 0, 1), passoK = Math.min(1, Math.abs(W.vel) / 6.3);
    const pitAtual=H.mundo?.personagens.ativo==='pit',gait=pitAtual?passoPit(gaitPit,dt,W.velAnim||0,!!H.mundo.transformacao.ativa()):null;
    const amp = gait?gait.amp:.5 * passoK + .62 * a, f = gait?gait.fase:W.fase, noAr = !W.noChao || emVoo() || (cen.extraChao?.alturaExtra?.()||0)>.01;
    const [qD, qE] = AV.pernasA.quadril, [jD, jE] = AV.pernasA.joelho;if(H.mundo?.personagens?.ativo==='carlao'){qD.rotation.z=qE.rotation.z=0;AV.tronco.rotation.z=0;AV.tronco.position.y=2.2;}
    if(noAr){ qD.rotation.x = -.7; qE.rotation.x = -.35; jD.rotation.x = .9; jE.rotation.x = .6; }
    else { qD.rotation.x = Math.sin(f) * amp; qE.rotation.x = -Math.sin(f) * amp; jD.rotation.x = Math.max(0, -Math.cos(f)) * amp * 1.5; jE.rotation.x = Math.max(0, Math.cos(f)) * amp * 1.5; }
    const sw = noAr ? 0 : Math.sin(f) * amp;
    AV.bD.pv.rotation.set(noAr ? -.9 : sw * .9, 0, -.14); AV.bE.pv.rotation.set(noAr ? -.9 : -sw * .9, 0, .14);
    AV.bD.co.rotation.set(-.25 - amp * .7, 0, 0); AV.bE.co.rotation.set(-.25 - amp * .7, 0, 0);
    if(B.carga){ AV.bD.pv.rotation.set(-1.45, 0, -.12); AV.bE.pv.rotation.set(-1.45, 0, .12); AV.bD.co.rotation.set(-.2, 0, 0); AV.bE.co.rotation.set(-.2, 0, 0); }
    AV.pitMovendo=!!gait&&gait.vel>.15||Math.abs(W.velAnim||0)>.2;AV.tronco.rotation.z=gait&&!noAr?Math.sin(f)*amp*.035:0;
    AV.tronco.rotation.x = .02 + (gait?gait.lean:a * .2); AV.tronco.rotation.y = noAr ? 0 : -Math.sin(f) * amp * .25;
    const bob = noAr || Math.abs(gait?W.velAnim:W.vel) < .3 ? 0 : Math.abs(Math.cos(f)) * (.1 + a * .12);
    av.position.set(W.x, W.y + bob + (cen.extraChao?.alturaExtra?.()||0), W.z); av.rotation.y = W.yaw;if(!noAr)apoiaPes(AV,chaoY);
    H.mundo?.poderes?.carlao.pose();
    if(AV.nome) AV.nome.rotation.y = W.camYaw - W.yaw;                  // o nome sempre de frente para a câmera
  }
  function tremorKauling(){const K=H.mundo?.poderes?.kauling;if(!K||H.mundo.congelado||H.mundo.personagens?.ativo!=='kauling')return;const a=Math.min(.08,K.S.tremor*.10),t=performance.now()*.06;cam.position.x+=Math.sin(t)*a;cam.position.y+=Math.cos(t*1.3)*a;}
  let colisaoCamera=null,tempoCamera=0;
  function camera(dt){
    if(W.camLivre) return;                                       // depuração/testes: a câmera fica por conta de quem chama
    /* a câmera volta sozinha para trás do Pit; o mouse/dedo ou Z X só a desviam por um tempo */
    if(W.manual > 0) W.manual -= dt; else W.camOff -= W.camOff * Math.min(1, dt * (Math.abs(W.vel) > .5 ? 3.2 : 1.4));
    W.camOff = clamp(W.camOff, -Math.PI, Math.PI);
    const alvoYaw = W.yaw + Math.PI + W.camOff;
    if(W.snap) W.camYaw = alvoYaw; else W.camYaw += ang(alvoYaw - W.camYaw) * Math.min(1, dt * 7);
    const alturaCamera=cen.extraChao?.alturaExtra?.()||0;
    if(W.fp){
      const dx = -Math.sin(W.camYaw) * Math.cos(W.fpPitch), dz = -Math.cos(W.camYaw) * Math.cos(W.fpPitch), dy = Math.sin(W.fpPitch);
      camPos.set(W.x - Math.sin(W.camYaw) * .6, W.y + 4.85 * (cen.extraChao?.escalaJogador?.()||1) + alturaCamera, W.z - Math.cos(W.camYaw) * .6);
      cam.position.copy(camPos); lookAt.set(camPos.x + dx * 10, camPos.y + dy * 10, camPos.z + dz * 10); cam.lookAt(lookAt);tremorKauling();
      const fov = (H.mundo && H.mundo.fovFoto && H.mundo.fovFoto()) || 70;
      if(cam.fov !== fov){ cam.fov = fov; cam.updateProjectionMatrix(); }
      return;
    }
    if(cam.fov !== 58){ cam.fov = 58; cam.updateProjectionMatrix(); }
    const dentro = naCasa();
    const escJ = cen.extraChao && cen.extraChao.escalaJogador ? cen.extraChao.escalaJogador() : 1;                               // gigante (Kauling): câmera se afasta
    const dist = (dentro ? Math.min(W.dist, 10) : W.dist) * escJ, pit = dentro ? Math.max(W.camPitch, .62) : W.camPitch;
    const dx = Math.sin(W.camYaw) * Math.cos(pit), dy = Math.sin(pit), dz = Math.cos(W.camYaw) * Math.cos(pit);
    lookAt.set(W.x, W.y + 3.5 * escJ + alturaCamera, W.z);
    let d = dist;
    if(!dentro){                                                  // a câmera não atravessa as paredes da casinha
      tmp.set(dx, dy, dz).normalize(); ray.set(lookAt, tmp); ray.far = dist;
      const h = ray.intersectObjects(cen.paredes, false)[0]; if(h) d = Math.max(3, h.distance - .5);
    }
    // A câmera acompanha a altura real do personagem, inclusive abaixo da borda do cânion.
    // Os sólidos desenhados encurtam a distância quando há obstáculo; o relevo analítico
    // não deve empurrar a câmera de volta para o alto do platô.
    tmp.set(lookAt.x+dx*d,lookAt.y+dy*d,lookAt.z+dz*d);
    if(H.mundo){
      if(!colisaoCamera)colisaoCamera=criarColisaoVoo(H.mundo);tempoCamera+=dt;
      const hit=colisaoCamera.testa({x:lookAt.x,y:lookAt.y-U,z:lookAt.z},{x:tmp.x,y:tmp.y-U,z:tmp.z},tempoCamera);
      if(hit)tmp.set(hit.x,hit.y+U,hit.z);
    }
    if(W.snap||emVoo()){cam.position.copy(tmp);W.snap=false;}else cam.position.lerp(tmp,Math.min(1,dt*12));
    cam.lookAt(lookAt);tremorKauling();H.mundo?.efeitoCamera?.(cam,lookAt,dt);
  }
  function mira(){
    let melhor = null, md = 1e9;
    for(const p of todos()){ const d = Math.hypot(W.x - p.x, W.z - p.z); if(d < p.r && d < md){ md = d; melhor = p; } }
    atual = melhor;
    if(!dica) return;
    if(B.on && (B.carga || B.perto)){ dica.style.display = "block"; dica.textContent = (toque ? "" : teclasInteracao(H.mundo)) + (B.carga ? "Soltar " + (B.carga.nome || B.carga.id) : "Pegar " + (B.perto.nome || B.perto.id)); if(btnInter) btnInter.style.borderColor = "#e0883a"; return; }
    if(melhor){ dica.style.display = "block"; dica.textContent = (toque ? "" : teclasInteracao(H.mundo)) + melhor.rotulo(); if(btnInter) btnInter.style.borderColor = "#e0883a"; }
    else { dica.style.display = "none"; if(btnInter) btnInter.style.borderColor = "#8a9a3b"; }
  }

  /* ---- escala real: o trolley (modelo ampliado para estudo) encolhe e fica coberto pela lona, como na plataforma ---- */
  function modoReal(on){
    cen.lona.visible = false;
    if(H.trolleyModo) H.trolleyModo(on);                          // o trolley fica em escala real, no cabo 07 (ou volta ao estudo ampliado)
  }

  function atualizaTitulo(){ if(titulo) titulo.textContent = "Andando com " + nomeP; if(bPers) bPers.textContent = "👤 " + nomeP; if(bClima) bClima.textContent = { ciclo: "🕒", nublado: "☁", dia: "☀", poente: "🌇" }[cen.climaAtual()]; if(bLugar) bLugar.textContent = "📍 " + (lugar === "lan" ? "Lançamento" : "Recebimento"); }
  function colocaNoLugar(){
    INI = spawnDe(lugar); const off = nomeP === "Krig" ? 2.4 : 0;
    Object.assign(W, { x: INI.x + off, z: INI.z, y: cen.chao(INI.x + off, INI.z), yaw: INI.yaw, vy: 0, noChao: true, vel: 0, camOff: 0, manual: 0, snap: true });
    AV.av.position.set(W.x, W.y + (cen.extraChao && cen.extraChao.alturaExtra ? cen.extraChao.alturaExtra() : 0), W.z); AV.av.rotation.y = W.yaw;      // alturaExtra: flutuação da transformação
  }
  function trocaPersonagem(){
    if(H.abreTrocaPersonagem && H.abreTrocaPersonagem()) return;                                   // CanyonFly: tela de escolha de personagem
    const l = quem(); if(l.length < 2) return; restaura(AV);
    idxP = (idxP + 1) % l.length; AV = l[idxP].p; nomeP = l[idxP].nome; prepara(AV); colocaNoLugar(); atualizaTitulo(); mostraAviso("Agora você é o " + nomeP);
  }
  /* escolhe um personagem pelo id (CanyonFly: personagens desbloqueados) */
  function escolhePersonagem(id){ H.preparaPersonagem?.(id); const l = quem(), k = l.findIndex(x => x.id === id); if(k < 0 || l[k].p === AV) return false; const velho = AV; restaura(velho); idxP = k; AV = l[k].p; nomeP = l[k].nome; prepara(AV); AV.av.position.set(W.x, W.y, W.z); AV.av.rotation.y = W.yaw; W.snap = true; afastaDoNovo(velho); atualizaTitulo(); mostraAviso("Agora você é " + nomeP); return true; }
  /* o boneco que ficou para trás volta ao seu posto; se o posto é onde o jogador está, ele dá um passo para o lado (senão os dois ficam sobrepostos) */
  function afastaDoNovo(velho){ const p = velho.av.position; if(Math.hypot(p.x - W.x, p.z - W.z) > 4.5) return; const c = Math.cos(W.yaw), s = Math.sin(W.yaw), cand = [[p.x + c * 4.5, p.z - s * 4.5], [p.x - c * 4.5, p.z + s * 4.5]];
    cand.sort((a, b) => Math.abs(cen.chao(a[0], a[1]) - p.y) - Math.abs(cen.chao(b[0], b[1]) - p.y)); p.x = cand[0][0]; p.z = cand[0][1]; }       // mantém a posição (não volta ao recebimento)
  function trocaLugar(){ lugar = lugar === "rec" ? "lan" : "rec"; colocaNoLugar(); atualizaTitulo(); mostraAviso(lugar === "lan" ? "Deck do lançamento (do outro lado do vão)" : "Deck do recebimento"); }

  /* ---- ligar / desligar ---- */
  const salvo = { arm: null };
  function escuta(on){
    const f = on ? "addEventListener" : "removeEventListener";
    window[f]("blur",soltaControles);document[f]("visibilitychange",ocultaDocumento);
    window[f]("keydown", aoTeclaBaixo, true); window[f]("keyup", aoTeclaCima, true);
    cv[f]("pointerdown", aoPonteiroBaixo); cv[f]("pointermove", aoPonteiroMove); cv[f]("pointerup", aoPonteiroCima); cv[f]("pointercancel", aoPonteiroCima);
    cv[f]("wheel", aoRoda, { passive: false }); document[f]("fullscreenchange", aoTelaCheia);
  }
  function ligar(){
    if(W.on) return true;
    if(suspenso){ voltaAoJogo(); return true; }
    Object.assign(W, { on: true, x: INI.x, z: INI.z, y: cen.chao(INI.x, INI.z), yaw: INI.yaw, vy: 0, noChao: true, vel: 0, fase: 0, fp: false, correr: false, camYaw: Math.PI + INI.yaw, camOff: 0, manual: 0, camPitch: .34, dist: 5*U, snap: true });
    W.keys.clear(); W.joy.x = W.joy.y = 0;
    ctl.enabled = false;
    /* boneco: saem as pernas "paradas", entram as articuladas e os braços ficam soltos */
    const l0 = quem(); if(!l0.some(x => x.p === AV)){ idxP = 0; AV = l0[0].p; nomeP = l0[0].nome; } else idxP = l0.findIndex(x => x.p === AV);
    prepara(AV); if(opts && opts.lugarInicial) lugar = opts.lugarInicial; colocaNoLugar();
    lookAt.set(W.x, W.y + 3.5 + (cen.extraChao?.alturaExtra?.()||0), W.z);
    modoReal(true);
    montaUI(); entraTelaCheia();
    if(H.mundo) H.mundo.liga(ui, ctxMundo());
    escuta(true);
    if(opts && opts.aoAndar) opts.aoAndar(true);
    return true;
  }
  function desligar(){
    if(!W.on && !suspenso) return;
    if(suspenso){ tiraVolta(); if(H.mundo) H.mundo.preparando = false; }
    hudMobile?.dispose();hudMobile=null;limpaConstruir(); W.on = false; fechaComputador();
    soltaControles();escuta(false);menuMobile=null;telaCheiaMobile?.dispose();telaCheiaMobile=null;
    if(H.mundo) H.mundo.desliga();
    ajustesJogador=null;
    if(ui){ ui.remove(); ui = null; }
    joyBase = joyKnob = btnCorrer = btnInter = dica = aviso = ajuda = null; pad = bMenu = bPrincipal = recarga = null; padSig = ""; W.joyCorre = false;
    saiTelaCheia();
    /* boneco volta à pose e ao lugar originais */
    restaura(AV); AV = AV0; nomeP = "Pit"; idxP = 0; lugar = "rec"; INI = cen.spawn;
    vistaPlataforma();
    if(opts && opts.aoAndar) opts.aoAndar(false);
  }
  function vistaPlataforma(){
    modoReal(false);
    cen.tick(1, 9999, 9999);
    cam.fov = 38; cam.updateProjectionMatrix();
    ctl.enabled = true; ctl.target.copy(lookAt);
    if(voltar) voltar();
  }
  /* ---- SAIR do jogo para a vista da plataforma (✕ Sair, trolley, editor completo) ----
     Nas páginas do sistema (opts.aoAndar) quem manda na vista é a página: desliga de vez, como sempre. No CanyonFly não há página em volta,
     então o jogo fica SUSPENSO: o mundo para, nada é desmontado (posição, voo, época, missão) e um botão traz o jogador de volta. */
  let suspenso = null;
  /* Um só ponto segura o teclado durante a pausa. Fica ligado desde a criação do modo de andar, antes de qualquer painel do mundo, e por isso recebe a tecla
     primeiro: com o jogo suspenso ela para aqui. Só um toque novo volta (a tecla que pausou precisa ser solta), e o toque que volta fica retido até ser solto. */
  const apertadas = new Set(); let teclaDaVolta = null;
  function seguraTeclado(e){
    const nova = e.type === "keydown" && !e.repeat && !apertadas.has(e.code);
    if(e.type === "keydown") apertadas.add(e.code); else if(e.type === "keyup") apertadas.delete(e.code);
    if(!suspenso){
      if(teclaDaVolta === null){ teclaDaMusica(e, nova); return; }
      if(e.type !== "keypress" && e.code !== teclaDaVolta) return;
      if(nova){ teclaDaVolta = null; return; }                                                      // a soltura se perdeu (troca de janela): já é outro toque
      if(e.type === "keyup") teclaDaVolta = null;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if(H.editor?.ativo()) return;                                                                  // o editor completo tem as teclas dele
    e.stopImmediatePropagation();
    if(e.code !== "Escape"){
      if(e.code !== "Enter" && e.code !== "Space") return;                                         // as teclas do navegador (F5, Tab) continuam com ele
      const foco = e.target?.closest?.("button,a,input,select,textarea,[role=button]"); if(e.code === "Space" ? foco !== suspenso.b : foco && foco !== suspenso.b) return;
    }
    e.preventDefault();                                                                            // o botão focado não pode ser clicado pela mesma tecla
    if(nova){ teclaDaVolta = e.code; voltaAoJogo(); }
  }
  /* A janela de Música fica por cima de tudo, até de uma fala de missão, que também escuta o teclado: com ela aberta nenhuma tecla passa daqui.
     Os botões e o volume dela seguem com o navegador; o Esc a fecha (como o clique no fundo) e fica retido até ser solto. */
  function teclaDaMusica(e, nova){
    const musica = e.type !== "keyup" && document.querySelector("[data-music-dialog]"); if(!musica) return;
    e.stopImmediatePropagation();
    if(e.code === "Escape"){ e.preventDefault(); if(nova){ teclaDaVolta = e.code; musica.click(); } }
    else if((e.code === "Enter" || e.code === "Space") && !musica.contains(e.target)) e.preventDefault();   // com o foco fora dela, não clica no botão que ficou atrás
  }
  for(const t of ["keydown", "keypress", "keyup"]) window.addEventListener(t, seguraTeclado, true);
  window.addEventListener("blur", () => apertadas.clear());
  function sair(){
    if(!W.on) return;
    if(opts && opts.aoAndar){ desligar(); return; }
    try{ H.mundo?.autosave?.salva("vista da plataforma"); }catch(_){ /* sem armazenamento */ }
    if(B.on) alternaConstruir(); fechaComputador(); H.mundo?.viagem?.fechaMenu(); soltaControles();
    W.on = false; escuta(false); if(H.mundo) H.mundo.preparando = true;                            // `preparando` para o mundo, mas mantém a câmera da plataforma e o editor vivos
    ui.style.display = "none"; restaura(AV); saiTelaCheia(); vistaPlataforma(); montaVolta(); calaMundo(true);
  }
  /* Sons em repetição: com o mundo parado ninguém os atualiza nem encerra. As vozes do Pit (voo, tempo parado, enxame) param e o primeiro quadro da volta as refaz
     a partir do estado do jogo; vento, cascata, motores e aviões têm contextos próprios, que ficam suspensos. A música continua. */
  const calados = new Set();
  /* qualquer tecla ou toque (inclusive o que pausou) e a volta para a aba religam esses contextos: na pausa, contexto que acorda dorme de novo */
  const dorme = e => { const c = e.target; if(suspenso && c.state === "running") c.suspend().catch(() => {}); };
  function calaMundo(on){
    const som = H.mundo?.audioPit; if(!som) return;
    if(on){
      som.desliga(); for(const { ctx } of som.engine.legados) if(!calados.has(ctx)){ calados.add(ctx); ctx.addEventListener("statechange", dorme); }
      setTimeout(() => { for(const c of calados) dorme({ target: c }); }, 0); return;                // depois da tecla que pausou: ela ainda vai religar o som neste mesmo evento
    }
    for(const c of calados){ c.removeEventListener("statechange", dorme); if(c.state !== "closed") c.resume().catch(() => {}); }
    calados.clear(); som.liga();
  }
  function montaVolta(){
    const b = document.createElement("button"); b.type = "button"; b.dataset.cfVoltar = ""; b.textContent = "▶ Voltar ao jogo" + (toque ? "" : " (Esc)");
    b.style.cssText = "position:absolute;left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:70;min-height:60px;padding:0 28px;border:2px solid #ffd7a8;border-radius:16px;background:#e0883a;color:#1a1408;font:700 18px system-ui,sans-serif;white-space:nowrap;cursor:pointer;touch-action:manipulation;pointer-events:auto;box-shadow:0 4px 18px rgba(0,0,0,.45);";
    b.addEventListener("pointerdown", e => e.stopPropagation()); b.addEventListener("click", e => { e.stopPropagation(); voltaAoJogo(); });
    el.appendChild(b); suspenso = { b }; b.focus({ preventScroll: true });
  }
  function tiraVolta(){ if(!suspenso) return; suspenso.b.remove(); suspenso = null; calaMundo(false); }
  function voltaAoJogo(){
    if(!suspenso) return; tiraVolta(); if(H.editor?.ativo()) H.editor.editar(false);
    W.on = true; ctl.enabled = false; prepara(AV); AV.av.position.set(W.x, W.y + (cen.extraChao?.alturaExtra?.()||0), W.z); AV.av.rotation.y = W.yaw; AV.av.visible = !W.fp && !W.cinema;
    lookAt.set(W.x, W.y + 3.5 + (cen.extraChao?.alturaExtra?.()||0), W.z); W.snap = true; modoReal(true);
    ui.style.display = ""; escuta(true); entraTelaCheia(); if(H.mundo) H.mundo.preparando = false;
    window.dispatchEvent(new Event("resize"));                                                     // o painel do celular mede a tela de novo (ela pode ter girado)
  }
  /* ---- cena de missão (CanyonFly): a câmera e os atores passam a ser do diretor (H.cinemaQuadro); o mundo continua rodando ---- */
  function cinema(on){
    if(!!W.cinema === !!on) return; W.cinema = !!on; W.keys.clear(); W.joy.x = W.joy.y = 0; W.vel = 0;
    if(on){ AV.av.visible = false; if(arrasta) arrasta = null; }
    else { restaura(AV); prepara(AV); cam.clearViewOffset(); cam.fov = 70; cam.updateProjectionMatrix(); AV.av.position.set(W.x, W.y, W.z); AV.av.rotation.y = W.yaw; AV.av.visible = !W.fp; W.snap = true; }
  }
  function tick(dt){
    if(!W.on) return;
    if((H.mundo?.hudPausado||H.mundo?.transicaoTemporal))return;
    if(H.mundo?.preparando || H.mundo?.selecionandoInicial){ pose(); camera(dt); return; }
    if(W.cinema){ if(!H.mundo?.congelado) cen.tick(dt, W.x, W.z); if(H.cinemaQuadro) H.cinemaQuadro(dt); return; }
    ajustesJogador?.tick();
    passo(dt); pose(dt); if(!H.mundo?.congelado) cen.tick(dt, W.x, W.z); camera(dt); mira(); constroiTick(dt); atualizaPad();
  }
  function capturaTemporal(){return {x:W.x,y:W.y,z:W.z,yaw:W.yaw,camYaw:W.camYaw,camPitch:W.camPitch,camOff:W.camOff,fp:W.fp,fpPitch:W.fpPitch,vel:W.vel,vy:W.vy,noChao:W.noChao,pitchVoo:W.pitchVoo,rollVoo:W.rollVoo};}
  function aplicaTemporal(q){for(const k of ['x','y','z','yaw','camYaw','camPitch','camOff','fp','fpPitch','vel','vy','noChao','pitchVoo','rollVoo'])if(q[k]!==undefined)W[k]=q[k];W.snap=true;W.velAnim=0;}
  function preparaQuadroTemporal(){pose(0);camera(0);atualizaPad();}
  return {
    capturaTemporal,aplicaTemporal,preparaQuadroTemporal,
    get hudEditor(){return hudMobile;},
    saltoLongo(){ if(W.noChao && !emVoo()){ W.vy = 23; W.noChao = false; } },
    ligar, desligar, sair, tick, parar:soltaControles, cinema, emCinema: () => !!W.cinema, ativo: () => W.on,
    pilotagem:()=>hudMobile?.preferenciasPilotagem||prefsVoo,
    estado: () => ({ quem: nomeP, lugar, x: W.x, y: W.y, z: W.z, yaw: W.yaw, camYaw: W.camYaw, fp: W.fp, noChao: W.noChao, vel: W.vel, pitchVoo:toque?W.pitchVoo:undefined,rollVoo:toque?W.rollVoo:undefined,turboVoo: !!W.turboVoo, avancoVoo: !!W.avancoVoo, movVoo: !!W.movVoo, dentro: naCasa(), alvo: atual && atual.id }),
    dbgPerto: () => reg().map(r => { B.box.setFromObject(r.obj); return [r.id, B.box.isEmpty() ? null : [B.box.min.toArray().map(v => +v.toFixed(1)), B.box.max.toArray().map(v => +v.toFixed(1))]]; }).filter(x => /trolley|escada/.test(x[0])),
    colisoresEm: (x, z) => C.filter(k => x > k.x0 - R && x < k.x1 + R && z > k.z0 - R && z < k.z1 + R).map(k => ({ peca: k.peca, x0: +k.x0.toFixed(1), x1: +k.x1.toFixed(1), z0: +k.z0.toFixed(1), z1: +k.z1.toFixed(1), y1: k.y1, ativo: !k.ativo || !!k.ativo() })),
    camLivre: (v) => { W.camLivre = !!v; }, vista: (fp, pitch) => { if(fp !== undefined) W.fp = !!fp; if(pitch !== undefined){ W.camPitch = clamp(pitch, -1.15, 1.42); W.fpPitch = clamp(pitch - .34, -1.38, 1.48); } },  /* depuração/testes: câmera em 1ª pessoa e inclinação */     trocaPersonagem, escolhePersonagem, trocaLugar, teclas: W.keys, colocar: (x, z, giro) => { W.x = x; W.z = z; W.y = cen.chao(x, z); W.vy = 0; W.noChao = true; if(giro !== undefined){ W.camYaw = giro; W.camOff = 0; W.yaw = giro + Math.PI; } W.snap = true; }
  };
}

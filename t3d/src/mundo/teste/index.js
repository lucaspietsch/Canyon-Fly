/* MODO DE TESTE (window.__teste): ir a um lugar, hora, clima, missão, chefão, invencibilidade, seed, tempo fixo, câmera e leitura de estado.
   Só existe com ?teste=1 em localhost ou 127.0.0.1 (porta.js). ?semente=N fixa os sorteios desde a construção do mundo.
   Fora disso este arquivo não cria nada: nem a API, nem a proteção do save, nem a seed. Uso: tools/jogar/ */
import { U } from "../config.js";
import { modoTesteLiberado } from "./porta.js";
import { protegeSave } from "./guarda-save.js";
import { criarSemente } from "./semente.js";
import { criarRelogioFixo } from "./relogio.js";

/* roda na avaliação do módulo, o primeiro importado por mundo/index.js: antes de qualquer leitura ou gravação do jogo */
const antes = typeof window !== "undefined" && modoTesteLiberado(window.location) ? preparaTeste(window) : null;
function preparaTeste(w){
  const semente = criarSemente(w.Math), n = new URLSearchParams(w.location.search).get("semente");
  if(n !== null && n !== "") semente.fixa(n);
  return { save: protegeSave(w), semente };
}

export function criarModoTeste(M, w = typeof window === "undefined" ? null : window, prep = antes){
  if(!w || !modoTesteLiberado(w.location)) return null;
  const { save, semente } = prep || preparaTeste(w), relogio = criarRelogioFixo(w), am = () => M.H.andarMod;
  const tira = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  let invencivel = false, danoOriginal = null;

  /* ---------- lugares: destinos da viagem rápida, pontos das lendas, cidades e pontos do KML ---------- */
  function lugares(){
    const L = []; M.viagem.todos().forEach(d => L.push({ id: d.id, nome: d.nome, x: d.pos.x, z: d.pos.z, yaw: d.pos.yaw }));
    L.push({ id: "fortaleza", nome: "Vale do Cânion Fortaleza", x: -9300, z: -2850 });                       // mesmo ponto do Ctrl+Shift+F do diagnóstico
    ["roda", "capela", "olaria"].forEach(id => { const p = M.lendas && M.lendas.local(id); if(p) L.push({ id: "lenda-" + id, nome: "Lendas: " + id, x: p.x, z: p.z }); });
    M.zonas.urbano.forEach(u => L.push({ id: tira(u.nome), nome: u.nome, x: u.centro[0], z: u.centro[1] }));
    (M.kml.S.pontos || []).forEach(p => { if(!p.nome) return; const q = M.zonas.mundoPt(p); L.push({ id: tira(p.nome), nome: p.nome, x: q[0], z: q[1] }); });
    return L;
  }
  function ir(alvo, z, yaw){
    let p = typeof alvo === "object" && alvo ? alvo : typeof alvo === "number" ? { x: alvo, z, yaw } : null;
    if(!p){ const n = tira(alvo), L = lugares(); p = L.find(q => tira(q.id) === n) || L.find(q => tira(q.nome) === n) || L.find(q => tira(q.nome).includes(n)); if(!p) throw new Error("Lugar desconhecido: " + alvo + ". Veja __teste.lugares()"); }
    if(!Number.isFinite(p.x) || !Number.isFinite(p.z)) throw new Error("Coordenadas inválidas");
    if(M.poderes?.pit?.voando?.()) M.poderes.pit.mobilidade.voo(false);
    am().colocar(p.x, p.z, Number.isFinite(p.yaw) ? p.yaw + Math.PI : undefined);                             // mesma sequência da viagem rápida, sem o cartão nem o relógio
    M.zonas.tick(10, M.jogador()); M.lugares.tick(1, M.jogador()); M.apoio?.atualiza?.(); return posicao();
  }
  function hora(h, { pausa = true } = {}){ if(h !== undefined){ if(!Number.isFinite(h)) throw new Error("Hora inválida"); M.ciclo.ajustaHora(h); M.ciclo.relogio.pausa = !!pausa; } return M.ciclo.hora(); }
  /* clima: um dos climas do cenário (ciclo, nublado, dia, poente) e/ou neblina 0–2 (null = automática), vento (brisa, vento, rajada) */
  function clima(o = {}){
    if(typeof o === "string") o = { ceu: o };
    if(o.ceu !== undefined){ if(!M.cen.climas[o.ceu]) throw new Error("Clima desconhecido: " + o.ceu + " (" + Object.keys(M.cen.climas).join(", ") + ")"); M.cen.clima(o.ceu); }
    if(o.neblina !== undefined){ if(o.neblina === null) M.nevoa.forca(null); else M.nevoa.instante(Math.max(0, Math.min(2, +o.neblina))); }
    if(o.vento !== undefined) M.vento.forca(o.vento);
    return { ceu: M.cen.climaAtual(), neblina: M.nevoa.nome(), vento: M.vento.estado };
  }
  function missao(id, { etapa = 0 } = {}){
    const m = M.missoes.lista().find(q => q.id === id || q.numero === id); if(!m) throw new Error("Missão desconhecida: " + id + " (" + M.missoes.lista().map(q => q.id).join(", ") + ")");
    if(M.missoes.ativa) M.missoes.abandona();
    if(!M.missoes.inicia(m.id, { forca: true })) return false;
    while(M.missoes.ativa && M.missoes.etapa < etapa) M.missoes.completaObjetivo();
    const p = M.missoes.alvoPos(); return { id: m.id, etapa: M.missoes.etapa, alvo: p ? { x: p.x, z: p.z } : null };
  }
  /* chefões das lendas, no lugar e na época deles (mesma sequência do atalho de depuração das lendas) */
  function chefao(id, { vidaInicial = 1 } = {}){
    const L = M.lendas, p = L.local("olaria"); if(!p) throw new Error("A Olaria ainda não carregou");
    if(L.chefes.atual) L.chefes.desliga();
    M.lugares.entraAntigo(p.x, p.z); ir({ x: p.x, z: p.z + 10 * U, yaw: Math.PI }); M.ciclo.luaCheia(); hora(0);
    if(!L.chefes.inicia(id, p, { forca: true, vidaInicial })) throw new Error("Chefão desconhecido ou indisponível: " + id);
    return { id, vida: L.chefes.atual.hp, epoca: M.lugares.epoca() };
  }
  function invencibilidade(on = true){
    if(!M.status) return false;
    if(on && !invencivel){ danoOriginal = M.status.dano; M.status.dano = () => 0; M.status.cura(1e6); }
    if(!on && invencivel) M.status.dano = danoOriginal;
    invencivel = !!on; return invencivel;
  }

  /* ---------- leitura ---------- */
  function posicao(){
    const J = M.jogador(), chao = M.cen.chao(J.x, J.z, 1e9), extra = M.cen.extraChao?.alturaExtra?.() || 0;
    return { x: J.x, y: J.y, z: J.z, yaw: J.yaw, vel: J.vel, noChao: J.noChao, relevo: M.cen.relevo(J.x, J.z), chao, alturaM: (J.y + extra - chao) / U, zona: M.zonas.atual };
  }
  /* abaixo do chão mais baixo possível naquele ponto (pisos elevados não contam); folga de 0,5 m para o degrau suavizado */
  const abaixoDoTerreno = () => { const p = posicao(), minimo = Math.min(p.relevo, M.cen.chao(p.x, p.z, p.y)); return !Number.isFinite(p.y) || p.y < minimo - .5 * U; };
  const painel = () => M.personagens.S.tela ? "personagens" : M.missoes.S.painel ? "dialogo-missao" : M.missoes.S.aberta ? "missoes" : M.economia?.aberta ? "loja" : M.viagem.S.menu ? "viagem" : M.gente?.dialogoAberto() ? "conversa" : am().emCinema() ? "cinema" : null;
  function estado(){
    const J = M.jogador(), D = M.diagnostico.S, P = M.poderes, c = M.lendas?.chefes?.atual;
    return { andando: M.andando(), posicao: J ? posicao() : null, abaixoDoTerreno: J ? abaixoDoTerreno() : null, personagem: M.personagens.ativo, transformado: M.transformacao.ativa(), voando: !!P.pit.voando(),
      missao: M.missoes.ativa ? { id: M.missoes.ativa.id, etapa: M.missoes.etapa } : null, concluidas: Object.keys(M.missoes.prog.concl), painel: painel(), perto: J?.alvo ?? null,
      hora: M.ciclo.hora(), epoca: M.lugares.epoca(), clima: M.cen.climaAtual(),
      chefao: c ? { id: c.dados.id, vida: c.hp, vidaMax: c.vidaMax } : null, vida: M.status ? M.status.S.vida : null, invencivel, tempoParado: !!M.congelado,
      pit: { energia: P.pit.S.energia, tipo: P.pit.S.tipo, hologramas: P.pit.S.holos.length, escudo: !!P.pit.escudo?.protegido?.() },
      semente: semente.atual, passoFixo: relogio.ligado, quadros: relogio.quadros, erros: D.listaErros.map(e => ({ ...e })) };
  }
  const fps = () => ({ fps: M.fps(), ...(M.diagnostico.S.amostras.at(-1) || {}) });                         // com passo fixo ligado mede o tempo virtual, não a máquina
  const interacoes = (raioM = 60) => { const J = M.jogador(); return M.cen.hotspots.map(h => ({ id: h.id, x: h.x, z: h.z, raioM: h.r / U, distM: Math.hypot(h.x - J.x, h.z - J.z) / U, rotulo: h.rotulo?.() })).filter(h => h.raioM > 0 && h.distM <= raioM).sort((a, b) => a.distM - b.distM); };

  /* ---------- passo fixo e câmera ---------- */
  let rendOrig = null;
  /* avança n quadros de dt segundos. O jogo limita o passo a 0,05 s. `desenha:false` só desenha o último (bem mais rápido); as matrizes seguem atualizadas */
  function avanca(n = 1, dt = 1 / 30, { desenha = true } = {}){
    if(!(dt > 0 && dt <= .05)) throw new Error("dt deve ficar entre 0 e 0,05 s");
    const R = M.renderer;
    try{ for(let i = 0; i < n; i++){
        const pula = !desenha && i < n - 1;
        if(pula && !rendOrig){ rendOrig = { f: R.render, propria: Object.hasOwn(R, "render") }; R.render = (cena, cam) => { cena?.updateMatrixWorld?.(); cam?.updateMatrixWorld?.(); }; }
        if(!pula) voltaRender();
        relogio.avanca(dt * 1000);
      } }finally{ voltaRender(); }
    return relogio.quadros;
  }
  function voltaRender(){ if(!rendOrig) return; if(rendOrig.propria) M.renderer.render = rendOrig.f; else delete M.renderer.render; rendOrig = null; }
  /* câmera fixa: { x, y, z, alvo:[x,y,z] } no mundo, ou { distM, alturaM, graus } em volta do jogador (0 = de frente). null = câmera do jogo */
  function camera(c){
    if(!c){ am().camLivre(false); return null; }
    const J = M.jogador(); let p, a;
    if(Number.isFinite(c.distM)){ const g = J.yaw + (c.graus || 0) * Math.PI / 180, h = (c.alturaM ?? 1.6) * U; a = [J.x, J.y + (c.miraM ?? 1.2) * U, J.z]; p = [J.x + Math.sin(g) * c.distM * U, J.y + h, J.z + Math.cos(g) * c.distM * U]; }
    else { p = [c.x, c.y ?? M.cen.chao(c.x, c.z, 1e9) + (c.alturaM ?? 1.7) * U, c.z]; a = c.alvo; }
    if(!Array.isArray(a) || ![...p, ...a].every(Number.isFinite)) throw new Error("Câmera inválida");
    am().camLivre(true); M.cam.position.set(...p); M.cam.lookAt(...a); M.cam.updateMatrixWorld(); return { x: p[0], y: p[1], z: p[2], alvo: a };
  }
  /* desenha e lê o canvas na mesma tarefa (o WebGL não guarda o quadro depois) */
  function quadro({ dt = 1 / 30, tipo = "image/jpeg", qualidade = .92 } = {}){ avanca(1, dt); return M.renderer.domElement.toDataURL(tipo, qualidade); }

  const api = {
    versao: 1, U, mundo: M, lugares, ir, hora, clima, missao, chefao, invencibilidade, posicao, abaixoDoTerreno, estado, fps, interacoes, camera, quadro,
    semente: (n) => (n === undefined ? semente.atual : semente.fixa(n)),
    passoFixo: (on = true) => { if(on) relogio.liga(); else relogio.desliga(); return relogio.ligado; }, avanca,
    hud: (on) => { if(M.ui) M.ui.style.visibility = on ? "" : "hidden"; }, gravacoesRetidas: () => Object.keys(save.memoria()),
    /* desfaz tudo (seed, relógio, invencibilidade, câmera) e tira a API. O save continua protegido até recarregar: o estado de teste ainda está no mundo */
    desliga(){ invencibilidade(false); camera(null); voltaRender(); relogio.desliga(); semente.fixa(null); api.hud(true); if(w.__teste === api) delete w.__teste; }
  };
  w.__teste = api; console.info("CanyonFly: MODO DE TESTE ligado (window.__teste). Nada é gravado no save.");
  return api;
}

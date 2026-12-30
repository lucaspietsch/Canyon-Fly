/* ROTEIROS. Cada um: { texto, toque?, async roda(J, R) }. A preparação (ir, hora, missão) usa window.__teste; as ações do jogador usam teclado, mouse e toque reais.
   R.confere(nome, ok, detalhe) = comportamento do jogo · R.precisa(cond, texto) = condição do próprio roteiro · R.print(nome) */
const M2 = 2.94;                                                        // unidades por metro
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) / M2;
const giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* vira com as setas reais até olhar para (x,z) */
async function vira(J, x, z, folga = .12){
  for(let i = 0; i < 80; i++){ const p = await J.t(() => __teste.posicao()), e = giro(Math.atan2(x - p.x, z - p.z) - p.yaw); if(Math.abs(e) < folga) return true; await J.tecla(e > 0 ? "ArrowLeft" : "ArrowRight", Math.min(.6, Math.max(.05, Math.abs(e) / 3))); }
  return false;
}
/* anda por uma lista de pontos segurando ↑ (e Shift) e corrigindo com ← →; conta os trechos presos */
async function percorre(J, R, pts, { raioM = 4, maxSeg = 60, corre = true } = {}){
  let i = 0, t = 0, presoT = 0, presos = [], total = 0, ant = await J.t(() => __teste.posicao()), lado = null, desvia = 0;
  const poe = async k => { if(lado === k) return; if(lado) await J.solta(lado); lado = k; if(k) await J.segura(k); };
  if(corre) await J.segura("ShiftLeft"); await J.segura("ArrowUp");
  while(i < pts.length && t < maxSeg){
    await J.passa(.15); t += .15; const p = await J.t(() => __teste.posicao()), d = dist(p, ant); total += d; ant = p;
    if(dist(p, { x: pts[i][0], z: pts[i][1] }) < raioM){ i++; continue; }
    presoT = d < .05 ? presoT + .15 : 0;
    if(presoT > 1.5){ presos.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1) }); presoT = 0; desvia = 1.2; if(presos.length > 8) break; await J.solta("ArrowUp"); await J.segura("ArrowDown"); await J.passa(.8); await J.solta("ArrowDown"); await J.segura("ArrowUp"); }
    if(desvia > 0){ desvia -= .15; await poe(presos.length % 2 ? "ArrowLeft" : "ArrowRight"); continue; }
    const e = giro(Math.atan2(pts[i][0] - p.x, pts[i][1] - p.z) - p.yaw); await poe(Math.abs(e) < .15 ? null : e > 0 ? "ArrowLeft" : "ArrowRight");
  }
  await poe(null); await J.solta("ArrowUp"); if(corre) await J.solta("ShiftLeft");
  return { chegou: i >= pts.length, pontos: i, de: pts.length, segundos: +t.toFixed(1), metros: +total.toFixed(1), presos };
}
const transforma = async (J, R) => { await J.tecla("KeyJ"); const ok = await J.ate(() => __teste.estado().transformado, 6); await J.passa(2.5); R.confere("J transforma o Pit", ok); return ok; };

const roteiros = {
  andar: { texto: "Andar, correr, pular, virar e olhar com o mouse na cidade", async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); await R.print("inicio");
    let a = await J.t(() => __teste.posicao()); await J.segura("ArrowUp"); await J.passa(2); let b = await J.t(() => __teste.posicao()); const andou = dist(a, b);
    await J.segura("ShiftLeft"); await J.passa(2); const c = await J.t(() => __teste.posicao()), correu = dist(b, c); await J.solta("ShiftLeft"); await J.solta("ArrowUp"); await J.passa(1);
    R.confere("↑ anda para a frente", andou > 1, andou.toFixed(1) + " m em 2 s"); R.confere("Shift corre mais rápido", correu > andou * 1.3, correu.toFixed(1) + " m em 2 s");
    a = await J.t(() => __teste.posicao()); await J.passa(1); b = await J.t(() => __teste.posicao()); R.confere("para ao soltar", dist(a, b) < .1);
    await J.tecla("ArrowRight", .5); const g = await J.t(() => __teste.posicao()); R.confere("→ gira o personagem", Math.abs(giro(g.yaw - b.yaw)) > .2, giro(g.yaw - b.yaw).toFixed(2) + " rad");
    await J.segura("Space"); await J.passa(.25); const alto = await J.t(() => __teste.posicao()); await J.solta("Space"); await J.passa(1.5); const solo = await J.t(() => __teste.posicao());
    R.confere("Espaço pula e volta ao chão", alto.alturaM > .3 && solo.noChao, "altura " + alto.alturaM.toFixed(2) + " m");
    const cam0 = await J.t(() => __teste.mundo.jogador().camYaw); await J.arrasta(640, 300, 900, 300); const cam1 = await J.t(() => __teste.mundo.jogador().camYaw); R.confere("arrastar o mouse gira a câmera", Math.abs(giro(cam1 - cam0)) > .1, giro(cam1 - cam0).toFixed(2) + " rad");
    await R.print("fim");
  } },

  "andar-toque": { texto: "Celular 844x390: joystick, correr, olhar com outro dedo e pular", toque: true, async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); await R.print("inicio");
    const [x, y] = await J.centro("[data-cf-joystick]"); const a = await J.t(() => __teste.posicao());
    await J.dedo(1, x, y); await J.dedo(1, x, y - 26); await J.passa(2); const b = await J.t(() => __teste.posicao()); R.confere("joystick anda", dist(a, b) > 1, dist(a, b).toFixed(1) + " m em 2 s");
    await J.dedo(1, x, y - 60); await J.passa(2); const c = await J.t(() => __teste.posicao()); R.confere("joystick na borda corre", dist(b, c) > dist(a, b) * 1.3, dist(b, c).toFixed(1) + " m em 2 s");
    const c0 = await J.t(() => __teste.mundo.jogador().camYaw); await J.dedo(2, 520, 120); for(let i = 1; i <= 6; i++){ await J.dedo(2, 520 + i * 20, 120); await J.passa(.05); } const c1 = await J.t(() => __teste.mundo.jogador().camYaw); await J.tiraDedo(2);
    R.confere("segundo dedo olha em volta enquanto anda", Math.abs(giro(c1 - c0)) > .1, giro(c1 - c0).toFixed(2) + " rad"); await R.print("dois-dedos");
    await J.tiraDedo(1); await J.passa(1.5); const d = await J.t(() => __teste.posicao()); await J.passa(1); R.confere("soltar o joystick para", dist(d, await J.t(() => __teste.posicao())) < .1);
    const [px, py] = await J.centro('[data-action="pular"]'); await J.dedo(3, px, py); await J.passa(.25); const alto = await J.t(() => __teste.posicao()); await J.tiraDedo(3); await J.passa(1.5); R.confere("botão Pular pula", alto.alturaM > .3, alto.alturaM.toFixed(2) + " m");
  } },

  voar: { texto: "Transformar o Pit, decolar, subir, avançar, acelerar, descer e pousar (teclado)", async roda(J, R){
    await J.t(() => { __teste.ir("recebimento"); __teste.hora(10); }); await J.passa(1); if(!await transforma(J, R)) return; await R.print("transformado");
    await J.tecla("KeyG"); await J.passa(5); let e = await J.estado(); R.confere("G decola", e.voando && e.posicao.alturaM > 10, e.posicao.alturaM.toFixed(1) + " m"); await R.print("voando");
    const h0 = e.posicao.y + e.posicao.alturaM * M2; const alt = () => J.t(() => __teste.mundo.poderes.pit.mobilidade.S.absolutaY); let y0 = await alt(); await J.segura("KeyW"); await J.passa(2); await J.solta("KeyW"); let y1 = await alt(); R.confere("W sobe", y1 > y0 + 5 * M2, ((y1 - y0) / M2).toFixed(1) + " m");
    let a = await J.t(() => __teste.posicao()); await J.segura("ArrowUp"); await J.passa(2); let b = await J.t(() => __teste.posicao()); R.confere("↑ avança no ar", dist(a, b) > 40, dist(a, b).toFixed(0) + " m em 2 s");
    await J.segura("Digit2"); await J.segura("Space"); await J.passa(2.5); const c = await J.t(() => __teste.posicao()); R.confere("2 + Espaço: Mach 3", dist(b, c) > dist(a, b) * 2, dist(b, c).toFixed(0) + " m em 2,5 s"); await R.print("mach3");
    for(const k of ["Digit2", "Space", "ArrowUp"]) await J.solta(k); await J.passa(6);
    y0 = await alt(); await J.segura("KeyS"); await J.passa(2); await J.solta("KeyS"); y1 = await alt(); R.confere("S desce", y1 < y0 - 5 * M2, ((y1 - y0) / M2).toFixed(1) + " m");
    await J.tecla("KeyL"); await J.passa(4); e = await J.estado(); R.confere("L pousa no chão", !e.voando && e.posicao.alturaM < 1 && !e.abaixoDoTerreno, e.posicao.alturaM.toFixed(2) + " m do chão"); await R.print("pousou"); void h0;
  } },

  "voar-toque": { texto: "Celular 844x390: Transformar, Voar, joystick e Acelerar com dois dedos, Pousar", toque: true, async roda(J, R){
    await J.t(() => { __teste.ir("recebimento"); __teste.hora(10); }); await J.passa(1);
    await J.toca('[data-action="forma"]'); R.confere("botão Transformar", await J.ate(() => __teste.estado().transformado, 6)); await J.passa(2.5);
    await J.toca('[data-action="voo"]'); await J.passa(5); let e = await J.estado(); R.confere("botão Voar decola", e.voando && e.posicao.alturaM > 10, e.posicao.alturaM.toFixed(1) + " m"); await R.print("voando");
    const a = await J.t(() => __teste.posicao()), [hx, hy] = await J.centro('[data-action="hiper"]'), [x, y] = await J.centro("[data-cf-joystick]");
    await J.dedo(1, hx, hy); await J.passa(2); await J.dedo(2, x, y); await J.dedo(2, x + 25, y); await J.passa(1); const b = await J.t(() => __teste.posicao()); R.confere("Acelerar avança", dist(a, b) > 40, dist(a, b).toFixed(0) + " m em 3 s"); R.confere("joystick vira durante o voo", Math.abs(giro(b.yaw - a.yaw)) > .1, giro(b.yaw - a.yaw).toFixed(2) + " rad"); await R.print("acelerando");
    await J.tiraDedo(1); await J.tiraDedo(2); await J.passa(5); await J.toca('[data-action="voo"]'); await J.passa(5); e = await J.estado(); R.confere("botão Pousar", !e.voando && e.posicao.alturaM < 1 && !e.abaixoDoTerreno, e.posicao.alturaM.toFixed(2) + " m do chão");
  } },

  habilidades: { texto: "Habilidades atuais do Pit: hologramas, troca de tipo, escudo, hack, parar o tempo", async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1);
    /* perto de uma interação o E interage (regra da tecla E): procura um ponto livre antes de testar o escudo */
    const livre = await J.t(() => { const T = __teste, U = T.U, o = T.posicao(), hs = [...T.mundo.missoes.hs.values()];
      for(let r = 0; r <= 80; r += 8) for(let k = 0; k < (r ? 12 : 1); k++){ const x = o.x + Math.sin(k * Math.PI / 6) * r * U, z = o.z + Math.cos(k * Math.PI / 6) * r * U;
        if(hs.some(h => Math.hypot(h.p.x - x, h.p.z - z) < (h.raioM + 6) * U)) continue; T.ir({ x, z }); if(T.interacoes(60).every(h => h.distM > h.raioM + 6)) return r; } return -1; });
    R.precisa(livre >= 0, "não achei ponto livre de interação na cidade"); R.nota("ponto livre a " + livre + " m da chegada"); await J.passa(1); if(!await transforma(J, R)) return;
    const e0 = await J.estado(); await J.tecla("KeyQ"); await J.passa(1); let e = await J.estado(); R.confere("Q projeta hologramas e gasta energia", e.pit.hologramas > 0 && e.pit.energia < e0.pit.energia, e.pit.hologramas + " hologramas, energia " + Math.round(e.pit.energia)); await R.print("hologramas");
    const tipos = [e.pit.tipo]; for(let i = 0; i < 8; i++){ await J.tecla("KeyY"); await J.passa(.2); const t = (await J.estado()).pit.tipo; if(t === tipos[0]) break; tipos.push(t); } R.confere("Y percorre os tipos de holograma", tipos.length >= 3, tipos.join(", "));
    await J.tecla("KeyE"); await J.passa(1.5); e = await J.estado(); R.confere("E liga o Nano Shield", e.pit.escudo); await R.print("escudo"); await J.passa(3);
    const mira = await J.t(() => __teste.mundo.poderes.pit.miraNano()?.id ?? null), hack = () => J.t(() => __teste.mundo.poderes.pit.hackNano.S.pelotoes.map(g => g.estado)); if(mira){ await J.tecla("KeyR"); await J.passa(.6); const h = await hack(); R.confere("R solta os drones de hack no alvo da mira", h.some(q => q !== "armazenado"), h.join(", ")); await R.print("hack"); } else R.nota("sem dispositivo na mira: R não foi testado");
    await J.tecla("KeyT"); await J.passa(.5); e = await J.estado(); R.confere("T para o tempo", e.tempoParado); const hr = e.hora; await R.print("tempo-parado");
    const a = await J.t(() => __teste.posicao()); await J.segura("ArrowUp"); await J.passa(1.5); await J.solta("ArrowUp"); R.confere("Pit anda com o tempo parado", dist(a, await J.t(() => __teste.posicao())) > 1); R.confere("relógio parado", (await J.estado()).hora === hr);
    R.confere("o tempo volta sozinho", await J.ate(() => !__teste.estado().tempoParado, 20)); await J.tecla("KeyJ"); await J.passa(2); R.confere("J volta à forma humana", !(await J.estado()).transformado);
  } },

  "tirolesa": { texto: "Missão 1 inteira: carona, lançamento, descida e chegada (o trecho da trilha é por teletransporte)", async roda(J, R){
    const ini = await J.t(() => { __teste.hora(9, { pausa: false }); __teste.ir("cidade"); return __teste.missao("m01-descer"); }); R.precisa(ini && ini.alvo, "a missão 1 não iniciou"); await J.passa(2);
    /* interage como o aviso da tela manda ([E]); se não responder, tenta Enter e registra */
    const interage = async (nome, feito) => { const dica = await J.t(() => { const d = __teste.mundo.missoes.S.dicaEl; return d && d.style.display !== "none" ? d.textContent : ""; }); R.precisa(dica, nome + ": o aviso de interação não apareceu"); await R.print(nome);
      await J.tecla("KeyE"); if(await J.ate(feito, 1.5)){ R.confere(nome + ": a tecla do aviso \"" + dica + "\" funciona", true); return true; }
      await J.tecla("Enter"); const enter = await J.ate(feito, 1.5); R.confere(nome + ": a tecla do aviso \"" + dica + "\" funciona", false, enter ? "E não fez nada; Enter funcionou" : "nem E nem Enter funcionaram"); return enter; };
    const alvo = await J.t(() => __teste.mundo.missoes.alvoPos()); await J.t(a => __teste.ir({ x: a.x + 2 * 2.94, z: a.z }), alvo); await J.passa(1);
    let ok = await interage("carona", () => !__teste.mundo.missoes.hs.has("carona")); if(!ok) await J.t(() => { __teste.mundo.missoes.hs.get("carona").ok(true); __teste.mundo.missoes.hs.delete("carona"); });
    R.confere("a carona leva ao estacionamento", await J.ate(() => __teste.mundo.missoes.etapa === 1, 40, { antes: () => J.p.keyboard.press("Space") }), JSON.stringify((await J.estado()).missao)); await R.print("estacionamento");
    await J.t(() => __teste.ir("lancamento")); R.precisa(await J.ate(() => __teste.mundo.missoes.hs.has("atividade"), 8), "a etapa da atividade não começou");
    const posto = await J.t(() => __teste.mundo.missoes.hs.get("atividade").p); await J.t(p => __teste.ir({ x: p.x + 2 * 2.94, z: p.z }), posto); await J.passa(1);
    ok = await interage("lancamento", () => __teste.mundo.H.andarMod.emCinema()); if(!ok){ await J.t(() => { const h = __teste.mundo.missoes.hs.get("atividade"); __teste.mundo.missoes.hs.delete("atividade"); h.ok(true); }); await J.passa(1); }
    const dicaEm = () => J.t(() => ({ x: __teste.mundo.cam.position.x, cinema: __teste.mundo.H.andarMod.emCinema(), painel: !!__teste.mundo.missoes.S.painel, foto: !!__teste.mundo.operacao.diretor.S.foto }));
    let desceu = false; for(let s = 0; s < 120 && !desceu; s += .5){ await J.p.keyboard.press("Space"); await J.passa(.5); desceu = (await dicaEm()).foto; } R.confere("a descida começa depois do procedimento", desceu); await J.passa(3); const x0 = (await dicaEm()).x; await R.print("descida"); await J.passa(8); const x1 = (await dicaEm()).x; R.confere("a câmera avança pelo cabo", Math.abs(x1 - x0) > 50 * M2, (Math.abs(x1 - x0) / M2).toFixed(0) + " m em 8 s"); await R.print("descida-meio");
    let painel = false; for(let s = 0; s < 220 && !painel; s += 1){ await J.passa(1); painel = (await dicaEm()).painel; if(s === 60) await R.print("chegada"); } R.confere("chegada concluída com o painel final", painel); await R.print("painel-final"); await J.tecla("Enter");
    const fim = await J.ate(() => __teste.estado().concluidas.includes("m01-descer"), 6), e = await J.estado(), rec = await J.t(() => __teste.lugares().find(l => l.id === "recebimento")); R.confere("missão concluída", fim); R.confere("o jogador termina no recebimento, em pé", dist(e.posicao, rec) < 5 && !e.abaixoDoTerreno && !e.painel, dist(e.posicao, rec).toFixed(1) + " m do ponto"); await J.passa(1); await R.print("recebimento");
  } },

  "cidade-noite": { texto: "Atravessar a avenida de Cambará do Sul às 22 h correndo", async roda(J, R){
    const pts = await J.t(() => { __teste.hora(22); __teste.ir("cidade"); const u = __teste.mundo.zonas.urbano.find(q => q.tipo === "cidade" && q.avenidaGetulio); return u ? u.avenidaGetulio : null; }); R.precisa(pts && pts.length > 10, "avenida não encontrada");
    /* pista da direita: o canteiro central tem colisão */
    const cum = [0]; for(let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const tot = cum.at(-1), em = s => { let i = cum.findIndex(c => c >= s); i = Math.max(1, i); const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1]), dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dz) || 1, o = 3 * M2; return [pts[i - 1][0] + dx * k - dz / l * o, pts[i - 1][1] + dz * k + dx / l * o]; };
    const ini = tot * .1, fim = Math.min(tot * .9, ini + 320 * M2), alvo = []; for(let s = ini; s < fim; s += 12 * M2) alvo.push(em(s));
    await J.t(([a, b]) => __teste.ir({ x: a[0], z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }), alvo); await J.passa(2); await R.print("inicio");
    const meio = Math.floor(alvo.length / 2), r1 = await percorre(J, R, alvo.slice(1, meio)); await R.print("meio"); const r2 = await percorre(J, R, alvo.slice(meio)); await R.print("fim");
    R.confere("cruza a avenida", r1.chegou && r2.chegou, JSON.stringify([r1, r2])); R.confere("sem ficar preso", !r1.presos.length && !r2.presos.length, JSON.stringify([...r1.presos, ...r2.presos]));
    const e = await J.estado(); R.confere("continua noite e na cidade", e.hora > 21 && e.posicao.zona === "cidade", "hora " + e.hora.toFixed(1) + ", zona " + e.posicao.zona);
  } },

  conversar: { texto: "Falar com um morador da cidade e com a equipe do ICMBio", async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(2);
    const chega = async (re) => { const n = await J.t(re => __teste.interacoes(4000).find(i => new RegExp(re).test(i.id)) || null, re); if(!n) return null; await J.t(n => { const a = .7; __teste.ir({ x: n.x + Math.sin(a) * (n.raioM + 2) * 2.94, z: n.z + Math.cos(a) * (n.raioM + 2) * 2.94, yaw: a + Math.PI }); }, n); await J.passa(.3);
      for(let s = 0; s < 8; s += .4){ const v = await J.t(id => { const h = __teste.interacoes(100).find(i => i.id === id); return { h, perto: __teste.estado().perto }; }, n.id); if(v.perto === n.id) return n; if(!v.h) return null; await vira(J, v.h.x, v.h.z, .3); await J.segura("ArrowUp"); await J.passa(.4); await J.solta("ArrowUp"); } return null; };
    const m = await chega("^centro-npc-(lurdes|bento|raul)"); R.precisa(m, "não cheguei perto de um morador"); await J.tecla("Enter"); await J.passa(.3); const fala = await J.p.evaluate(() => document.querySelector(".cf-aviso-movimento")?.textContent || ""); R.confere("morador responde ao Enter", fala.length > 10, m.rotulo + " → " + fala.slice(0, 90)); await R.print("morador");
    await J.t(() => __teste.ir("estacionamento")); await J.passa(2); const g = await chega("^icm-"); R.precisa(g, "não cheguei perto da equipe do ICMBio"); await J.tecla("Enter"); await J.passa(.3); R.confere("abre a conversa com o ICMBio", (await J.estado()).painel === "conversa", g.rotulo); await R.print("icmbio");
    const ops = J.p.locator('div[role="button"]').filter({ hasText: /^1\. / }).last(); R.precisa(await ops.count(), "sem opção de assunto na tela"); const txt = () => J.p.evaluate(() => [...document.querySelectorAll('div[role="button"]')].filter(b => /^1\. /.test(b.textContent)).at(-1)?.parentElement.previousElementSibling.textContent || ""); const t0 = await txt(); const cx = await ops.boundingBox(); await J.p.mouse.click(cx.x + cx.width / 2, cx.y + cx.height / 2); await J.passa(.5); const t1 = await txt(); R.confere("clicar num assunto muda a resposta", t1 && t1 !== t0, t1.slice(0, 90)); await R.print("icmbio-resposta");
    await J.tecla("Escape"); await J.passa(.3); const e = await J.estado(); R.confere("Esc fecha a conversa e o jogo continua", e.andando && e.painel === null);
  } },

  lutar: { texto: "Enfrentar o Lobisomem (com 60% da vida) com os hologramas do Pit", async roda(J, R){
    await J.t(() => { __teste.ir("lenda-olaria"); }); await J.passa(1); if(!await transforma(J, R)) return;
    await J.t(() => { __teste.invencibilidade(true); __teste.chefao("lobisomem", { vidaInicial: .6 }); }); await J.passa(.5); let e = await J.estado(); R.precisa(e.chefao, "o chefão não ficou ativo"); await R.print("inicio");
    const vidas = [e.chefao.vida]; for(let i = 0; i < 14 && e.chefao && Number.isFinite(e.chefao.vida); i++){ if(i % 5 === 0){ const p = await J.t(() => { const q = __teste.mundo.lendas.chefes.atual.pos(); return { x: q.x, z: q.z }; }); await vira(J, p.x, p.z, .3); await J.tecla("KeyQ"); } await J.passa(1); e = await J.estado(); if(e.chefao) vidas.push(e.chefao.vida); if(i === 2) await R.print("luta"); }
    const fim = e.chefao ? e.chefao.vida : 0; R.confere("os hologramas ferem o chefão", Math.min(...vidas.filter(Number.isFinite)) < vidas[0], vidas.map(v => Math.round(v)).join(" → ")); R.confere("a vida do chefão é sempre um número", vidas.every(Number.isFinite), String(fim)); R.nota("resultado da luta: " + JSON.stringify(await J.t(() => __teste.mundo.lendas.chefes.S.ultimo))); await R.print("fim");
  } },

  apanhar: { texto: "Ficar parado diante do Lobisomem: ele precisa ferir o jogador", async roda(J, R){
    await J.t(() => { __teste.ir("lenda-olaria"); }); await J.passa(1); await J.t(() => __teste.chefao("lobisomem")); const v0 = (await J.estado()).vida; let menor = v0; for(let i = 0; i < 40 && menor >= v0; i++){ await J.passa(.5); menor = Math.min(menor, (await J.estado()).vida); } R.confere("o chefão fere o jogador parado", menor < v0, v0 + " → " + menor.toFixed(0)); await R.print("golpe");
  } },

  menus: { texto: "Abrir e fechar os menus pelo teclado e pelo mouse", async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); const p = () => J.estado().then(e => e.painel);
    await J.tecla("KeyO"); R.confere("O abre as missões", await p() === "missoes"); await R.print("missoes"); await J.tecla("KeyO"); R.confere("O fecha as missões", await p() === null);
    const mapa = () => J.t(() => !!__teste.mundo.mapa.vistaGrande()); await J.tecla("KeyM"); await J.passa(.5); R.confere("M abre o mapa grande", await mapa()); await R.print("mapa"); await J.tecla("KeyM"); await J.passa(.3); R.confere("M fecha o mapa", !await mapa());
    await J.p.mouse.click(...await J.centro('[aria-label^="Menu:"]')); await J.passa(.3); const cheio = () => J.p.evaluate(() => !document.querySelector("[data-cf-limpo]")); R.confere("☰ mostra o painel completo", await cheio()); await R.print("hud-completo");
    await J.p.mouse.click(...await J.centro('[aria-label="Trocar de personagem"]')); await J.passa(.3); R.confere("abre a escolha de personagem", await p() === "personagens"); await R.print("personagens"); await J.tecla("Escape"); R.confere("Esc fecha a escolha sem sair do jogo", await p() === null && (await J.estado()).andando);
    await J.p.mouse.click(...await J.centro('[title="Clique para escolher a hora"]')); await J.passa(.3); await R.print("relogio"); const h = J.p.getByText("18:00", { exact: true }); R.precisa(await h.count(), "a grade de horas não abriu"); await h.click(); await J.passa(3); const hr = (await J.estado()).hora; R.confere("a grade do relógio muda a hora", Math.abs(hr - 18) < .3, hr.toFixed(2));
    await J.p.mouse.click(...await J.centro('[aria-label^="Menu:"]')); await J.passa(.2); R.confere("☰ volta ao HUD limpo", !await cheio());
  } },

  "menus-toque": { texto: "Celular 844x390: abrir cada item do menu e voltar ao jogo", toque: true, async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); const menu = '[aria-label^="Menu:"]', aberto = () => J.p.evaluate(() => !!document.querySelector("[data-mobile-menu-open]"));
    const abre = async () => { await J.p.tap(menu); await J.passa(.3); }; await abre(); R.confere("☰ abre o menu", await aberto()); await R.print("menu");
    for(const [nome, painel] of [["Personagens", "personagens"], ["Missões", "missoes"], ["Loja e inventário", "loja"], ["Viajar", "viagem"]]){
      if(!await aberto()) await abre(); await J.p.tap(`.cf-menu-action[aria-label="${nome}"]`); await J.passa(.4); const e = await J.estado(); R.confere(nome + " abre", e.painel === painel, String(e.painel)); await R.print("menu-" + painel);
      const fora = await J.p.evaluate(() => { const L = [...document.querySelectorAll("button,[role=button],span")].filter(b => /✕|×|fecha/i.test(b.textContent + (b.getAttribute("aria-label") || "")) && b.textContent.length < 40 && b.getBoundingClientRect().width > 0 && b.offsetParent); return L.map(b => { const r = b.getBoundingClientRect(); return { t: (b.textContent || b.getAttribute("aria-label")).trim(), x: r.x + r.width / 2, y: r.y + r.height / 2, topo: b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }; }).filter(b => b.topo); });
      for(const f of fora){ await J.p.touchscreen.tap(f.x, f.y); await J.passa(.3); if((await J.estado()).painel === null) break; } let fim = (await J.estado()).painel; R.confere(nome + " fecha só com toque", fim === null, "botões tentados: " + fora.map(f => f.t).join(" | "));
      if(fim !== null) await J.t(() => { const M = __teste.mundo; M.personagens.fechaTela(); M.missoes.fechaTela(); M.economia.fecha(); M.viagem.fechaMenu(); });
    }
    const a = await J.t(() => __teste.posicao()), [x, y] = await J.centro("[data-cf-joystick]"); if(await aberto()) await J.p.keyboard.press("Escape"); await J.dedo(1, x, y); await J.dedo(1, x, y - 40); await J.passa(1.5); await J.tiraDedo(1); R.confere("o joystick funciona depois dos menus", dist(a, await J.t(() => __teste.posicao())) > 1);
  } },

  "apertar-tudo": { texto: "Fora do roteiro: todas as teclas juntas, em ordem sorteada, mais cliques do mouse", async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); const T = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "ShiftLeft", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyL", "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "KeyO", "Enter", "Digit1", "Digit2"];
    let s = 22; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for(const k of T) await J.segura(k); await J.passa(2); await R.print("tudo-junto"); for(const k of T) await J.solta(k); await J.passa(1); R.confere("sobrevive a tudo junto", (await J.estado()).andando);
    for(let v = 0; v < 6; v++){ const L = T.slice().sort(() => r() - .5).slice(0, 10); for(const k of L){ await J.segura(k); await J.passa(.1); } await J.p.mouse.click(200 + r() * 880, 150 + r() * 420); await J.passa(.5); for(const k of L) await J.solta(k); } await R.print("depois");
    const presas = await J.t(() => [...__teste.mundo.H.andarMod.teclas]); R.confere("nenhuma tecla fica presa", !presas.length, presas.join(", "));
    /* sai dos painéis como um jogador faria e confere se ainda dá para jogar */
    let e = await J.estado(); R.nota("estado depois: " + JSON.stringify({ andando: e.andando, painel: e.painel, voando: e.voando, transformado: e.transformado, tempoParado: e.tempoParado })); for(let i = 0; i < 4 && e.painel; i++){ await J.tecla("Escape"); e = await J.estado(); } if(e.voando){ await J.tecla("KeyL"); await J.passa(6); } await J.ate(() => !__teste.estado().tempoParado, 20);
    R.confere("continua no jogo", (await J.estado()).andando); const a = await J.t(() => __teste.posicao()); let andou = 0; for(const k of ["ArrowUp", "ArrowDown"]){ await J.segura(k); await J.passa(1.5); await J.solta(k); andou = Math.max(andou, dist(a, await J.t(() => __teste.posicao()))); } R.confere("ainda responde às setas", andou > 1, andou.toFixed(1) + " m"); await R.print("recuperado");
  } },

  "esc-e-volta": { texto: "Fora do roteiro: Esc sem nada aberto", async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); await R.print("antes"); await J.p.evaluate(() => document.exitFullscreen?.().catch(() => {})); await J.passa(.3); await J.tecla("Escape"); await J.passa(1); await R.print("depois-do-esc");
    const e = await J.estado(); R.nota("andando depois do Esc: " + e.andando); if(e.andando){ R.confere("Esc não tira o jogador do jogo", true); return; }
    for(const k of ["Enter", "Escape", "Space", "KeyO", "ArrowUp"]) await J.tecla(k, .2); await J.p.mouse.click(640, 360); await J.passa(1); const volta = (await J.estado()).andando, botoes = await J.p.evaluate(() => [...document.querySelectorAll("button,[role=button]")].filter(b => b.offsetParent && b.getBoundingClientRect().width).map(b => b.textContent.trim() || b.getAttribute("aria-label"))); await R.print("tentando-voltar");
    R.confere("depois do Esc existe um jeito de voltar a jogar", volta || botoes.some(b => /jogar|voltar|continuar|andar/i.test(b)), "botões visíveis: " + JSON.stringify(botoes));
  } },

  "trocar-aba": { texto: "Fora do roteiro: trocar de aba andando e voando (relógio real)", async roda(J, R){
    await J.t(() => { __teste.ir("recebimento"); __teste.hora(10); }); await J.passa(1); if(!await transforma(J, R)) return; await J.tecla("KeyG"); await J.passa(5);
    await J.t(() => { window.__vis = []; document.addEventListener("visibilitychange", () => window.__vis.push(document.visibilityState)); __teste.passoFixo(false); }); await J.segura("ArrowUp"); await J.p.waitForTimeout(1500);
    const outra = await J.ctx.newPage(); await outra.goto("about:blank"); await outra.bringToFront(); await outra.waitForTimeout(1500); let real = await J.t(() => document.hidden);
    if(!real) await J.t(() => { for(const [k, v] of [["hidden", true], ["visibilityState", "hidden"]]) Object.defineProperty(document, k, { configurable: true, get: () => v }); window.dispatchEvent(new Event("blur")); document.dispatchEvent(new Event("visibilitychange")); });
    R.nota(real ? "o navegador escondeu a aba de verdade" : "o navegador sem janela não esconde a aba: blur e visibilitychange foram simulados"); const teclas = await J.t(() => [...__teste.mundo.H.andarMod.teclas]); R.confere("as teclas são soltas ao sair da aba", !teclas.length, teclas.join(", "));
    const a = await J.estado(); await outra.waitForTimeout(6000); await outra.close(); await J.p.bringToFront(); if(!real) await J.t(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); }); await J.solta("ArrowUp"); await J.p.waitForTimeout(2500);
    const b = await J.estado(); R.nota("eventos: " + await J.t(() => window.__vis.join(","))); R.confere("volta voando, sem cair nem atravessar o chão", b.andando && b.voando && !b.abaixoDoTerreno, "altura " + a.posicao.alturaM.toFixed(0) + " → " + b.posicao.alturaM.toFixed(0) + " m"); await R.print("voltou");
    await J.t(() => __teste.passoFixo(true)); await J.passa(3); const c = await J.t(() => __teste.posicao()); await J.segura("ArrowUp"); await J.passa(1.5); await J.solta("ArrowUp"); R.confere("os controles respondem depois de voltar", dist(c, await J.t(() => __teste.posicao())) > 5);
  } },

  "girar-tela": { texto: "Fora do roteiro: girar o celular com o dedo no joystick", toque: true, async roda(J, R){
    await J.t(() => { __teste.ir("cidade"); __teste.hora(10); }); await J.passa(1); const [x, y] = await J.centro("[data-cf-joystick]"); await J.dedo(1, x, y); await J.dedo(1, x, y - 40); await J.passa(1);
    const mede = () => J.p.evaluate(() => { const c = __teste.mundo.renderer.domElement.getBoundingClientRect(), fora = [...document.querySelectorAll("[data-cf-pad] button,[data-cf-joystick],[aria-label^='Menu:']")].filter(b => b.offsetParent && getComputedStyle(b).visibility !== "hidden").map(b => ({ n: b.dataset.action || b.getAttribute("aria-label"), r: b.getBoundingClientRect() })).filter(({ r }) => r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)).map(b => b.n); return { w: innerWidth, h: innerHeight, tela: [Math.round(c.width), Math.round(c.height)], aspecto: +__teste.mundo.cam.aspect.toFixed(3), fora }; });
    for(const [w, h, nome] of [[390, 844, "em-pe"], [844, 390, "deitado"]]){ await J.p.setViewportSize({ width: w, height: h }); await J.p.waitForTimeout(500); await J.passa(.5); const m = await mede(); R.confere(nome + ": o jogo ocupa a tela com a proporção certa", m.tela[0] === w && m.tela[1] === h && Math.abs(m.aspecto - w / h) < .02, JSON.stringify(m)); R.confere(nome + ": nenhum botão sai da tela", !m.fora.length, m.fora.join(", ")); await R.print(nome); }
    await J.tiraDedo(1); await J.passa(1.5); const a = await J.t(() => __teste.posicao()); await J.passa(1); R.confere("não continua andando sozinho", dist(a, await J.t(() => __teste.posicao())) < .1); const [x2, y2] = await J.centro("[data-cf-joystick]"); await J.dedo(2, x2, y2); await J.dedo(2, x2, y2 - 40); await J.passa(1.5); await J.tiraDedo(2); R.confere("o joystick funciona depois de girar", dist(a, await J.t(() => __teste.posicao())) > 1);
  } },

  "pousar-longe": { texto: "Fora do roteiro: voar para fora do limite do mapa a pé e pousar", async roda(J, R){
    await J.t(() => { __teste.hora(10); __teste.ir({ x: -1400, z: -900, yaw: -Math.PI * .6 }); }); await J.passa(1); if(!await transforma(J, R)) return; await J.tecla("KeyG"); await J.passa(5); await J.segura("ArrowUp"); await J.passa(8); await J.solta("ArrowUp"); await J.passa(5);
    const a = await J.t(() => { const p = __teste.posicao(), q = __teste.mundo.cen.extraChao.limite(p.x, p.z); return { x: p.x, z: p.z, foraM: Math.hypot(q[0] - p.x, q[1] - p.z) / __teste.U }; }); R.precisa(a.foraM > 50, "o voo não saiu do limite do mapa"); await R.print("antes-de-pousar");
    await J.tecla("KeyL"); await J.passa(6); const e = await J.estado(); R.confere("pousa perto de onde estava", dist(a, e.posicao) < 50, "o pouso deslocou o jogador " + dist(a, e.posicao).toFixed(0) + " m"); await R.print("depois-de-pousar");
  } },

  "queda-e-preso": { texto: "Fora do roteiro: em cada lugar do jogo, tenta sair em 4 direções e vigia queda abaixo do terreno", async roda(J, R){
    /* o sensor precisa acusar uma queda de propósito antes de valer */
    await J.t(() => __teste.ir("cidade")); await J.passa(.5); const sensor = await J.t(() => { const am = __teste.mundo.H.andarMod, p = __teste.posicao(), limpo = __teste.abaixoDoTerreno(); am.aplicaTemporal({ y: p.y - 30 }); const caiu = __teste.abaixoDoTerreno(); am.aplicaTemporal({ y: p.y }); return !limpo && caiu; }); R.precisa(sensor, "o sensor de queda não acusou uma queda forçada");
    /* a pé, o jogo devolve ao limite do mapa quem está fora dele: esses pontos ficam para o roteiro pousar-longe */
    const L = await J.t(() => __teste.lugares().filter(l => { const q = __teste.mundo.cen.extraChao.limite(l.x, l.z); return Math.hypot(q[0] - l.x, q[1] - l.z) < 3; }).filter((l, i, a) => a.findIndex(q => Math.hypot(q.x - l.x, q.z - l.z) < 60) === i).map(l => l.id)); const presos = [], quedas = [], saltos = [], tab = [];
    for(const id of L){ const p0 = await J.t(id => __teste.ir(id), id); await J.passa(.8); const p1 = await J.t(() => __teste.posicao()); if(Math.abs(p1.y - p0.y) > 3 * M2) saltos.push(id + " " + ((p1.y - p0.y) / M2).toFixed(1) + " m"); let maior = 0;
      for(let k = 0; k < 4; k++){ await J.t(([p, k]) => __teste.ir({ x: p.x, z: p.z, yaw: k * Math.PI / 2 }), [p0, k]); await J.segura("ArrowUp"); await J.passa(1, { bloco: 20 }); await J.solta("ArrowUp"); const e = await J.estado(); maior = Math.max(maior, dist(p0, e.posicao)); if(e.abaixoDoTerreno) quedas.push(id); }
      tab.push(id + " " + maior.toFixed(1) + " m"); if(maior < 1){ presos.push(id); await R.print("preso-" + id.replace(/\W+/g, "-")); } }
    R.nota("maior deslocamento em 1 s: " + tab.join("; ")); R.confere("nenhum lugar prende o jogador", !presos.length, presos.join(", ")); R.confere("nenhuma queda abaixo do terreno", !quedas.length, quedas.join(", ")); R.confere("nenhum lugar deixa o jogador no ar ou enterrado na chegada", !saltos.length, saltos.join(", "));
  } }
};
module.exports = { roteiros };

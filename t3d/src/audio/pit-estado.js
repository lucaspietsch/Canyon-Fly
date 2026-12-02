/** Traduz estados reais em transições; não escreve na física nem inventa poderes. Posições em metros. */
export function criarEstadoAudioPit(A) {
  let anterior = null,
    t = 0,
    acelerando = false,
    mach = false,
    sonico = false,
    manobra = "",
    curva = false,
    estavelDesde = 0,
    pousando = false,
    ligado = false,
    congelado = false,
    enxame = 0,
    turboSelecionado = false;
  let posAtual = null;
  const loops = new Map(),
    grupos = new Map();
  const toca = (id, chave, op = {}) =>
    A.toca(id, { chave, intervalo: 0.6, posicao: posAtual, ...op });
  function loop(k, id, op = {}) {
    if (loops.get(k) !== id) {
      loops.set(k, id);
      A.loop(k, id, op);
    } else if (id != null) A.altera(k, op);
  }
  function evento(e) {
    if (e.posicao) posAtual = e.posicao;
    const nome = e.nome;
    if (nome.endsWith(":fim")) return;
    if (nome === "propulsores:inicializacao") {
      if (ligado && !pousando) return;
      ligado = true;
      pousando = false;
      turboSelecionado = false;
      A.para("pouso");
      A.para("desligamento");
      toca(1, "decolagem");
    }
    if (nome === "jatos:ignicao") toca(2, "decolagem");
    if (nome === "decolagem") toca(3, "decolagem");
    if (nome === "turbo3x") {
      if (e.ativo && !turboSelecionado) toca(8, "turbo", { intervalo: 0.5 });
      turboSelecionado = !!e.ativo;
    }
    if (nome === "pouso" && ligado && !pousando) {
      pousando = true;
      A.para("decolagem", 0.3);
      toca(18, "pouso");
      loop("voo", null);
    }
    if (nome === "transformacao:robotica" || nome === "transformacao:humana") {
      toca(nome.endsWith("robotica") ? 21 : 22, "transformacao", {
        intervalo: 0,
        fade: 0.04,
      });
      if (nome.endsWith("humana")) {
        if (ligado) toca(20, "desligamento", { intervalo: 1 });
        loop("voo", null);
        A.para("decolagem");
        A.para("pouso");
        ligado = pousando = false;
      }
    }
    if (nome === "holograma:troca") toca(23, "holograma");
    if (nome === "enxame:recolhimento") toca(26, "enxame-recolher");
    if (nome === "hacking:confirmacao")
      toca(32, "hack-ok:" + e.pelotao, {
        posicao: e.posicao,
        prioridade: 65,
        intervalo: 0,
      });
    if (nome === "hacking:bloqueado") toca(33, "hack-erro", { intervalo: 1.5 });
  }
  function tick(dt, s) {
    t += dt;
    if (!s) {
      reset();
      return;
    }
    const p = (posAtual = s.posicao);
    for (const chave of [
      "decolagem",
      "acelerar",
      "turbo",
      "mach-transicao",
      "manobra",
      "estabiliza",
      "pouso",
      "contato",
      "desligamento",
      "transformacao",
      "holograma",
      "tempo-transicao",
    ])
      A.altera(chave, { posicao: p });
    let v = 0,
      vy = 0,
      turn = 0;
    if (anterior && dt > 0 && dt < 0.25) {
      const dx = p.x - anterior.x,
        dy = p.y - anterior.y,
        dz = p.z - anterior.z,
        dist = Math.hypot(dx, dy, dz);
      if (dist <= 1200 * dt + 3) {
        v = dist / dt;
        vy = dy / dt;
        turn =
          Math.atan2(
            Math.sin(s.yaw - anterior.yaw),
            Math.cos(s.yaw - anterior.yaw),
          ) / dt;
      }
    }
    anterior = { ...p, yaw: s.yaw };
    if (s.congelado !== congelado) {
      congelado = s.congelado;
      A.congela(congelado);
      toca(congelado ? 27 : 29, "tempo-transicao", {
        intervalo: 0,
        prioridade: 80,
      });
      loop("tempo", congelado ? 28 : null, { posicao: p, volume: 0.6 });
    }
    if (s.voando && !ligado) ligado = true;
    if (pousando && s.voando) {
      pousando = false;
      A.para("pouso", 0.2);
    }
    if (ligado && !s.voando && !pousando) {
      pousando = true;
      toca(18, "pouso");
    }
    if (pousando && !s.voando && s.contato) {
      toca(19, "contato", { intervalo: 1, prioridade: 70 });
      toca(20, "desligamento", { intervalo: 1 });
      A.para("pouso", 0.15);
      ligado = false;
      pousando = false;
      A.para("decolagem", 0.2);
      loop("voo", null);
    }
    const acc =
        !!s.voando &&
        !!s.acelerar &&
        s.fase !== "preparacao" &&
        s.fase !== "ignicao",
      m = acc && s.turbo;
    if (acc && !acelerando) {
      toca(6, "acelerar");
      A.para("decolagem", 0.3);
    }
    if (m && !mach) toca(9, "mach-transicao", { intervalo: 0, prioridade: 65 });
    if (!m && mach) toca(12, "mach-transicao", { intervalo: 0 });
    acelerando = acc;
    mach = m;
    if (s.voando && v >= (A.c?.velocidadeSom ?? 343) && !sonico) {
      sonico = true;
      toca(10, "barreira", { prioridade: 100, intervalo: 2, posicao: p });
    } else if (v < (A.c?.velocidadeSom ?? 343) - 15) sonico = false;
    const parametros = {
      posicao: p,
      velocidadeMS: v,
      potencia: s.potencia ?? 0.6,
      volume: pousando ? 0.3 : 1,
    };
    const automatico = s.decolando && !acc;
    const tipo = ligado
      ? pousando
        ? 4
        : s.fase === "preparacao" || s.fase === "ignicao" || automatico
          ? null
          : m
            ? 11
            : acc
              ? 7
              : v > 2
                ? 5
                : 4
      : null;
    if (
      tipo === 4 &&
      loops.get("voo") != null &&
      loops.get("voo") !== 4 &&
      !pousando
    ) {
      toca(17, "estabiliza", { intervalo: 2 });
      A.para("decolagem", 0.3);
    }
    if (
      !s.decolando &&
      loops.get("voo") == null &&
      tipo === 4 &&
      ligado &&
      !pousando
    ) {
      toca(17, "estabiliza", { intervalo: 2 });
      A.para("decolagem", 0.3);
    }
    loop("voo", tipo, parametros);
    const nova =
      s.voando && (!s.decolando || acc)
        ? vy > 3
          ? m
            ? "subida-mach"
            : "subida"
          : vy < -4
            ? "mergulho"
            : ""
        : "";
    if (nova && nova !== manobra)
      toca(
        nova === "subida-mach" ? 14 : nova === "subida" ? 13 : 15,
        "manobra",
        {
          intervalo: 1.4,
          posicao: p,
          volume: Math.min(1, 0.55 + Math.abs(vy) / 200),
        },
      );
    const virou = s.voando && !s.decolando && Math.abs(turn) > 0.6 && v > 4;
    if (virou && !curva)
      toca(16, "curva", {
        intervalo: 1.8,
        posicao: { ...p, x: p.x + Math.sign(turn) * 1.5 },
        volume: 0.7,
      });
    const terminouCurva = curva && !virou;
    curva = virou;
    if ((manobra || terminouCurva) && !nova && !virou) estavelDesde = t;
    if (
      !nova &&
      !virou &&
      estavelDesde &&
      t - estavelDesde > 0.45 &&
      s.voando
    ) {
      toca(17, "estabiliza", { intervalo: 2 });
      estavelDesde = 0;
    }
    manobra = nova;
    const n = s.enxame?.quantidade || 0;
    if (n && !enxame) toca(24, "enxame-invoca", { posicao: s.enxame.posicao });
    loop("enxame", n ? 25 : null, {
      posicao: s.enxame?.posicao || p,
      volume: 0.3 + (0.7 * n) / 50,
      potencia: s.enxame?.estado === "ataque" ? 1 : 0.4,
    });
    enxame = n;
    const gs = s.pelotoes || [],
      audiveis = gs
        .filter((g) => ["escaneando", "hackeando"].includes(g.estado))
        .sort((a, b) => dist(a.posicao, p) - dist(b.posicao, p))
        .slice(0, 2);
    for (const g of gs) {
      const ant = grupos.get(g.id);
      if (g.estado === "escaneando" && ant !== g.estado)
        toca(30, "hack-inicio:" + g.id, { intervalo: 0, posicao: g.posicao });
      grupos.set(g.id, g.estado);
      loop("hack:" + g.id, audiveis.includes(g) ? 31 : null, {
        posicao: g.posicao,
        volume: audiveis.length > 1 ? 0.6 : 0.85,
        potencia: 0.6,
      });
    }
    for (const id of grupos.keys())
      if (!gs.some((g) => g.id === id)) {
        loop("hack:" + id, null);
        grupos.delete(id);
      }
  }
  function reset() {
    A.paraJogo();
    anterior = posAtual = null;
    ligado = pousando = acelerando = mach = sonico = congelado = curva = false;
    enxame = 0;
    turboSelecionado = false;
    manobra = "";
    estavelDesde = 0;
    loops.clear();
    grupos.clear();
  }
  return {
    evento,
    tick,
    reset,
    get pousando() {
      return pousando;
    },
  };
}
const dist = (a, b) =>
  a ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : Infinity;

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import vm from "node:vm";
import { AUDIOS_PIT } from "../src/audio/pit-catalogo.js";
import {
  CHAVE_AUDIO,
  leAudio,
  salvaAudio,
  normalizaAudio,
} from "../src/audio/config.js";
import { CanyonFlyAudioEngine, emendaLoop } from "../src/audio/engine.js";
import { criarEstadoAudioPit } from "../src/audio/pit-estado.js";
import { criarHackNano } from "../src/mundo/nano/hack-estado.js";
import { criarDispositivos } from "../src/mundo/nano/dispositivos.js";
import { criarVooPit } from "../src/mundo/poderes/pit-mobilidade.js";
import { U } from "../src/mundo/config.js";
const raiz = new URL("../../", import.meta.url);
const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
class Param {
  constructor(value = 0) {
    this.value = value;
  }
  cancelScheduledValues() {}
  setTargetAtTime(v) {
    this.value = v;
  }
}
class No {
  constructor() {
    this.gain = new Param(1);
    this.frequency = new Param();
    this.delayTime = new Param();
    this.playbackRate = new Param(1);
    for (const k of ["positionX", "positionY", "positionZ"])
      this[k] = new Param();
    this.connections = [];
  }
  connect(n) {
    this.connections.push(n);
    return n;
  }
  disconnect() {
    this.connections = [];
  }
}
class Contexto {
  constructor() {
    this.currentTime = 0;
    this.state = "suspended";
    this.destination = new No();
    this.starts = [];
    this.stops = [];
    this.listener = new No();
    for (const k of ["forwardX", "forwardY", "forwardZ", "upX", "upY", "upZ"])
      this.listener[k] = new Param();
    this.decodes = 0;
  }
  createGain() {
    return new No();
  }
  createDelay() {
    return new No();
  }
  createBiquadFilter() {
    return new No();
  }
  createPanner() {
    return new No();
  }
  createDynamicsCompressor() {
    const n = new No();
    for (const k of ["threshold", "knee", "ratio", "attack", "release"])
      n[k] = new Param();
    return n;
  }
  createBuffer(c, n, s) {
    const a = Array.from({ length: c }, () => new Float32Array(n));
    return {
      numberOfChannels: c,
      length: n,
      sampleRate: s,
      duration: n / s,
      getChannelData: (k) => a[k],
    };
  }
  decodeAudioData() {
    this.decodes++;
    return Promise.resolve(this.createBuffer(2, 48000, 48000));
  }
  createBufferSource() {
    const n = new No();
    n.start = (t, offset) => this.starts.push({ n, t, offset });
    n.stop = (t) => this.stops.push({ n, t });
    return n;
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
  close() {
    this.state = "closed";
  }
}
function motor(op = {}) {
  const ctx = new Contexto(),
    req = [],
    music = [];
  let now = 0;
  const store = new Map();
  const A = new CanyonFlyAudioEngine({
    contexto: () => ctx,
    fetcher: async (url) => {
      req.push(url);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(4) };
    },
    documento: null,
    janela: { CanyonMusic: { mixexterno: (o) => music.push(o) } },
    storage: {
      getItem: (k) => store.get(k),
      setItem: (k, v) => store.set(k, v),
    },
    relogio: () => now,
    ...op,
  });
  A.preparou = true;
  return { A, ctx, req, music, store, tempo: (v) => (now = v) };
}
function controlador() {
  const eventos = [],
    loops = new Map(),
    A = {
      c: { velocidadeSom: 343 },
      toca: (id, op) => eventos.push({ id, ...op }),
      loop: (k, id, op) => loops.set(k, { id, ...op }),
      altera: (k, op) => {
        if (loops.has(k)) Object.assign(loops.get(k), op);
      },
      para: (k) => loops.delete(k),
      paraJogo: () => loops.clear(),
      congela: (on) => (A.congelado = on),
    };
  const E = criarEstadoAudioPit(A),
    s = {
      posicao: { x: 0, y: 30, z: 0 },
      yaw: 0,
      voando: true,
      fase: "voo",
      decolando: false,
      potencia: 0.6,
      acelerar: false,
      turbo: false,
      congelado: false,
      contato: false,
      enxame: { quantidade: 0 },
      pelotoes: [],
    };
  const tick = (v = 0, vy = 0, dt = 0.1) => {
    s.posicao = { x: s.posicao.x + v * dt, y: s.posicao.y + vy * dt, z: 0 };
    E.tick(dt, s);
  };
  return { E, A, s, tick, eventos, loops, ids: () => eventos.map((x) => x.id) };
}

test("Catálogo: 33 efeitos editados em MP3, bytes/SHA íntegros, extensões ausentes preservadas", () => {
  assert.equal(AUDIOS_PIT.length, 33);
  assert.deepEqual(
    AUDIOS_PIT.map((x) => x.id),
    Array.from({ length: 33 }, (_, i) => i + 1),
  );
  for (const m of AUDIOS_PIT) {
    const b = fs.readFileSync(new URL(m.arquivo, raiz));
    assert.equal(b.length, m.bytes);
    assert.equal(crypto.createHash("sha256").update(b).digest("hex"), m.sha256);
    assert.equal(m.formato, "mp3");
    assert.equal(m.codec, "mp3");
    assert.ok(m.duracao > 0 && m.duracao < 12);
    assert.equal(m.sampleRate, 48000);
    assert.equal(m.canais, 2);
    assert.ok(m.trimGain > 0 && m.trimGain <= 1);
  }
  for (const id of [21, 23, 25])
    assert.ok(!AUDIOS_PIT.find((x) => x.id === id).nomeReal.includes("."));
});

test("Preferências migram música, limitam valores e persistem por arquivo; armazenamento indisponível não quebra", () => {
  const s = new Map([["canyonfly:musica", '{"volume":0.2}']]),
    storage = { getItem: (k) => s.get(k), setItem: (k, v) => s.set(k, v) };
  assert.equal(leAudio(storage).musica, 0.2);
  const c = normalizaAudio({
    mudo: true,
    geral: 9,
    voo: -1,
    velocidadeSom: 9,
    arquivos: { 4: 0.28, 34: 1, 5: -1 },
  });
  salvaAudio(c, storage);
  assert.equal(leAudio(storage).arquivos[4], 0.28);
  assert.equal(leAudio(storage).mudo, true);
  assert.equal(c.geral, 1);
  assert.equal(c.voo, 0);
  assert.equal(c.velocidadeSom, 300);
  assert.equal(c.arquivos[34], undefined);
  assert.equal(
    salvaAudio(c, {
      setItem() {
        throw Error("blocked");
      },
    }),
    false,
  );
  assert.equal(
    leAudio({
      getItem() {
        throw Error("blocked");
      },
    }).geral,
    1,
  );
});

test("Motor aguarda gesto, mantém só loop atual e não repete start em 300 atualizações", async () => {
  const { A, ctx, req } = motor();
  A.loop("voo", 4);
  A.toca(8);
  assert.equal(ctx.starts.length, 0);
  assert.equal(req.length, 0);
  await A.desbloqueia();
  await flush();
  assert.equal(ctx.starts.length, 1);
  for (let i = 0; i < 300; i++)
    A.loop("voo", 4, { velocidadeMS: i, potencia: 0.5 });
  assert.equal(ctx.starts.length, 1);
  assert.equal(A.vozes.get("voo").id, 4);
  A.loop("voo", 5);
  await flush();
  assert.equal(ctx.starts.length, 2);
  assert.equal(ctx.stops.length, 1);
  A.loop("voo", null);
  assert.equal(A.vozes.size, 0);
  assert.equal(A.pedidos.size, 0);
  A.dispose();
});

test("Carga tardia não ressuscita decolagem antiga nem loop cancelado", async () => {
  let resolve;
  const gate = new Promise((r) => (resolve = r));
  const { A, ctx } = motor({ fetcher: () => gate });
  await A.desbloqueia();
  A.toca(1, { chave: "decolagem" });
  A.toca(2, { chave: "decolagem" });
  A.loop("voo", 11);
  A.para("voo");
  resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
  await flush();
  assert.equal(ctx.starts.length, 1);
  assert.equal(A.vozes.get("decolagem").id, 2);
  assert.equal(A.vozes.has("voo"), false);
  A.dispose();
});

test("Buffers deduplicados, costura dos loops conserva continuidade e cache tem orçamento", async () => {
  const { A, ctx, req } = motor({ limiteCache: 800000 });
  await A.desbloqueia();
  await Promise.all([A.carrega(4), A.carrega(4)]);
  assert.equal(req.length, 1);
  const raw = ctx.createBuffer(1, 1000, 1000),
    a = raw.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.sin(i * 0.1);
  const b = emendaLoop(ctx, raw),
    end = b.getChannelData(0);
  assert.ok(Math.abs(end[end.length - 1] - end[0]) < 0.101);
  for (const id of [5, 7, 11, 25, 28, 31]) await A.carrega(id);
  assert.ok(A.bytesCache <= 800000);
  assert.equal(A.cache.size, 2);
  A.dispose();
});

test("Prioridades preservam barreira do som; volumes, mute e congelamento controlam legado/reverb/música", async () => {
  const { A, ctx, music, store, tempo } = motor({ limiteVozes: 2 });
  await A.desbloqueia();
  A.toca(10, { chave: "boom", prioridade: 100 });
  A.loop("voo", 4);
  await flush();
  A.toca(21, { chave: "transformacao", prioridade: 70 });
  await flush();
  assert.ok(A.vozes.has("boom"));
  assert.ok(A.vozes.has("transformacao"));
  assert.equal(A.vozes.has("voo"), false);
  const legado = new Contexto(),
    bus = A.legado(legado, "ambiente");
  assert.equal(bus.gain.value, 0.45);
  A.congela(true);
  assert.equal(bus.gain.value, 0.45 * 0.08);
  assert.equal(A.buses.get("poderes").gain.value, 0.8);
  A.congela(false);
  assert.equal(bus.gain.value, 0.45);
  A.configura({ mudo: true, hacking: 0 });
  assert.equal(A.master.gain.value, 0);
  assert.equal(bus.gain.value, 0);
  assert.ok(music.at(-1).mudo);
  assert.equal(JSON.parse(store.get(CHAVE_AUDIO)).mudo, true);
  A.configura({ mudo: false, som: 0 });
  assert.equal(A.vozes.get("boom").send.gain.value, 0);
  tempo(5000);
  A.misturaMusica();
  assert.equal(music.at(-1).duck, 1);
  A.dispose();
});

test("Diagnóstico pausa/retoma pelo deslocamento; visibilidade suspende e recupera loops sem duplicar", async () => {
  let hidden = false;
  const doc = {
    get hidden() {
      return hidden;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  const { A, ctx, tempo } = motor({ documento: doc });
  await A.desbloqueia();
  A.teste(25, { loop: true });
  await flush();
  tempo(400);
  A.pausaTeste(25);
  assert.equal(A.vozes.size, 0);
  A.teste(25);
  await flush();
  assert.ok(ctx.starts.at(-1).offset > 0.3);
  hidden = true;
  A.visibilidade();
  assert.equal(ctx.state, "suspended");
  assert.equal(A.master.gain.value, 0);
  hidden = false;
  A.visibilidade();
  await flush();
  assert.equal(ctx.state, "running");
  assert.equal(A.vozes.size, 1);
  A.paraTeste(25);
  A.dispose();
});

test("Falha de arquivo é registrada e efeitos restantes continuam; shot expirado não toca atrasado", async () => {
  const { A, ctx, tempo } = motor({
    fetcher: async () => ({ ok: false, status: 404 }),
  });
  await A.desbloqueia();
  const warn = console.warn;
  console.warn = () => {};
  try {
    A.toca(1);
    await flush();
    assert.match(A.estados.get(1), /404/);
    assert.equal(ctx.starts.length, 0);
    let finish;
    A.fetcher = () => new Promise((r) => (finish = r));
    A.toca(2);
    tempo(3000);
    finish({ ok: true, arrayBuffer: async () => new ArrayBuffer(2) });
    await flush();
    assert.equal(ctx.starts.length, 0);
    A.fetcher = async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(2),
    });
    A.toca(3);
    await flush();
    assert.equal(ctx.starts.length, 1);
  } finally {
    console.warn = warn;
    A.dispose();
  }
});

test("Decolagem 01/02/03, hover 04/17, preparação 08 não inicia Mach 3; pressão contínua não repete 06/09", () => {
  const { E, s, tick, ids, loops } = controlador();
  E.evento({ nome: "propulsores:inicializacao" });
  E.evento({ nome: "propulsores:inicializacao" });
  s.fase = "preparacao";
  s.decolando = true;
  tick();
  E.evento({ nome: "jatos:ignicao" });
  E.evento({ nome: "decolagem" });
  s.fase = "voo";
  s.decolando = false;
  tick();
  assert.deepEqual(ids().slice(0, 3), [1, 2, 3]);
  assert.equal(loops.get("voo").id, 4);
  assert.ok(ids().includes(17));
  E.evento({ nome: "turbo3x", ativo: true });
  E.evento({ nome: "turbo3x", ativo: true });
  s.turbo = true;
  tick();
  assert.equal(ids().filter((x) => x === 8).length, 1);
  assert.ok(!ids().includes(9));
  assert.equal(loops.get("voo").id, 4);
  s.acelerar = true;
  for (let i = 0; i < 30; i++) tick(150);
  assert.equal(ids().filter((x) => x === 6).length, 1);
  assert.equal(ids().filter((x) => x === 9).length, 1);
  assert.ok(!ids().includes(10));
  assert.equal(loops.get("voo").id, 11);
  s.acelerar = false;
  tick(50);
  assert.ok(ids().includes(12));
  assert.equal(loops.get("voo").id, 5);
});

test("Barreira usa deslocamento 3D, 343 m/s, histerese e ignora teleporte; vertical 400 km/h não rompe", () => {
  const { E, s, tick, ids } = controlador();
  tick();
  s.acelerar = true;
  s.turbo = true;
  for (let i = 0; i < 12; i++) tick(0, 400 / 3.6);
  assert.ok(ids().includes(14));
  assert.ok(!ids().includes(10));
  tick(344);
  tick(339);
  tick(344);
  assert.equal(ids().filter((x) => x === 10).length, 1);
  tick(320);
  tick(350);
  assert.equal(ids().filter((x) => x === 10).length, 2);
  s.posicao.x += 5000;
  E.tick(0.1, s);
  assert.equal(ids().filter((x) => x === 10).length, 2);
});

test("Pilota em subida, mergulho, curvas esquerda/direita e retorna estável sem disparar em cada quadro", () => {
  const { tick, s, ids } = controlador();
  tick();
  tick(40, 10);
  for (let i = 0; i < 10; i++) tick(40, 10);
  assert.equal(ids().filter((x) => x === 13).length, 1);
  tick(50, -20);
  assert.ok(ids().includes(15));
  s.yaw += 0.2;
  tick(50);
  tick(50);
  s.yaw -= 0.2;
  tick(50);
  assert.equal(ids().filter((x) => x === 16).length, 2);
  for (let i = 0; i < 8; i++) tick(50);
  assert.ok(ids().includes(17));
});

test("Pouso não toca contato antes dos pés apoiados; cancelamento retoma voo e pouso final encerra propulsor", () => {
  const { E, s, tick, ids, loops } = controlador();
  tick();
  E.evento({ nome: "pouso" });
  s.voando = false;
  for (let i = 0; i < 10; i++) tick();
  assert.ok(ids().includes(18));
  assert.ok(!ids().includes(19));
  s.voando = true;
  tick(10);
  assert.equal(loops.get("voo").id, 5);
  assert.ok(!ids().includes(20));
  E.evento({ nome: "pouso" });
  s.voando = false;
  s.contato = true;
  tick();
  assert.deepEqual(ids().slice(-2), [19, 20]);
  assert.equal(loops.get("voo").id, null);
  for (let i = 0; i < 30; i++) tick();
  assert.equal(ids().filter((x) => x === 19).length, 1);
});

test("Transformações substituem canal, holograma só em execução, enxame é independente dos 3 pelotões e tempo restaura", () => {
  const { E, A, s, tick, eventos, ids, loops } = controlador();
  E.evento({ nome: "transformacao:robotica" });
  E.evento({ nome: "transformacao:humana" });
  assert.deepEqual(
    eventos.slice(0, 2).map((x) => [x.id, x.chave]),
    [
      [21, "transformacao"],
      [22, "transformacao"],
    ],
  );
  E.evento({ nome: "ataques:abertura" });
  assert.ok(!ids().includes(23));
  E.evento({ nome: "holograma:troca" });
  s.enxame = {
    quantidade: 50,
    posicao: { x: 2, y: 30, z: 1 },
    estado: "formacao",
  };
  s.pelotoes = Array.from({ length: 3 }, (_, i) => ({
    id: "nano-" + i,
    estado: "escaneando",
    posicao: { x: i * 10, y: 30, z: 0 },
  }));
  tick();
  assert.equal(ids().filter((x) => x === 24).length, 1);
  assert.equal(ids().filter((x) => x === 30).length, 3);
  assert.equal(
    [...loops.entries()].filter(
      ([k, v]) => k.startsWith("hack:") && v.id === 31,
    ).length,
    2,
  );
  assert.equal(loops.get("enxame").id, 25);
  s.congelado = true;
  tick();
  assert.equal(A.congelado, true);
  assert.equal(loops.get("tempo").id, 28);
  tick();
  assert.equal(ids().filter((x) => x === 27).length, 1);
  s.congelado = false;
  s.enxame.quantidade = 0;
  E.evento({ nome: "enxame:recolhimento" });
  for (const g of s.pelotoes) g.estado = "retornando";
  tick();
  assert.equal(A.congelado, false);
  assert.ok(ids().includes(26));
  assert.ok(ids().includes(29));
  assert.ok(!ids().includes(33));
  assert.equal(loops.get("tempo").id, null);
  assert.equal(loops.get("enxame").id, null);
  assert.equal(
    [...loops].filter(([k, v]) => k.startsWith("hack:") && v.id).length,
    0,
  );
  E.evento({ nome: "hacking:bloqueado" });
  assert.ok(ids().includes(33));
  E.reset();
  assert.equal(loops.size, 0);
});

test("Hacking só confirma uma vez por ciclo após lease real; scan vazio não confirma", () => {
  const R = criarDispositivos(),
    ev = [],
    pos = { x: 0, y: 0, z: 0, yaw: 0 };
  R.registra("lampada", {
    eletronico: true,
    pos: () => ({ x: 0, y: 0, z: 10 * U }),
    desativa() {},
    restaura() {},
  });
  R.atualiza();
  const H = criarHackNano({
    registro: R,
    pit: () => pos,
    alvo: () => ({ id: "lampada" }),
    evento: (nome, d) => ev.push({ nome, ...d }),
  });
  H.aciona();
  H.tick(1.3);
  H.aciona();
  for (let i = 0; i < 150; i++) H.tick(0.05);
  const confirm = ev.filter((x) => x.nome === "hacking:confirmacao");
  assert.equal(confirm.length, 1);
  assert.equal(confirm[0].pelotao, "nano-0");
  assert.ok(R.afetados.get("lampada").donos.has("nano-0"));
  for (let i = 0; i < 600; i++) H.tick(0.05);
  assert.equal(ev.filter((x) => x.nome === "hacking:confirmacao").length, 1);
  assert.equal(ev.filter((x) => x.nome === "hacking:bloqueado").length, 0);
  H.limpa();
  const g = H.S.pelotoes[0];
  g.estado = "escaneando";
  g.tempo = 3;
  g.pos = { x: 0, y: 0, z: 10 * U };
  g.alvo = "lampada";
  R.perto = () => [];
  H.tick(0.1);
  assert.equal(ev.filter((x) => x.nome === "hacking:confirmacao").length, 1);
});

test("Pressionar VOAR novamente durante a preparação não reinicia fases/áudio nem altitude", () => {
  const J = { x: 0, y: 0, z: 0 },
    M = {
      jogador: () => J,
      cen: { chao: () => 0, extraChao: {} },
      transformacao: { S: { alt: 0, alvoAlt: 0 } },
      H: { andarMod: {} },
      ctx: { mostraAviso() {} },
    };
  const V = criarVooPit(M, () => true),
    ev = [];
  V.eventos.assina((e) => ev.push(e.nome));
  assert.ok(V.voo(true));
  V.S.faseT = 0.2;
  assert.ok(V.voo(true));
  assert.equal(V.S.faseT, 0.2);
  assert.equal(ev.filter((x) => x === "propulsores:inicializacao").length, 1);
  V.dispose();
});

test("Música respeita mute geral persistido já na abertura e recupera sem perder mute próprio", () => {
  const players = [],
    listeners = {},
    prefs = new Map([
      [CHAVE_AUDIO, JSON.stringify({ mudo: true, geral: 0.5, musica: 0.2 })],
    ]);
  class Audio {
    constructor() {
      this.volume = 1;
      this.paused = true;
      players.push(this);
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {
      this.src = "";
    }
    load() {}
  }
  const window = { dispatchEvent() {} };
  const document = {
    hidden: false,
    currentScript: { src: "https://example.test/audio/trilha.js" },
    addEventListener: (k, f) => (listeners[k] = f),
  };
  const sandbox = {
    window,
    document,
    Audio,
    URL,
    location: { href: "https://example.test/" },
    localStorage: {
      getItem: (k) => prefs.get(k),
      setItem: (k, v) => prefs.set(k, v),
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    performance: { now: () => 0 },
    CustomEvent: class {},
  };
  vm.runInNewContext(
    fs.readFileSync(new URL("audio/trilha.js", raiz), "utf8"),
    sandbox,
  );
  window.CanyonMusic.desbloqueia();
  assert.ok(players.every((p) => p.paused));
  window.CanyonMusic.mixexterno({ mudo: false });
  assert.equal(players[1].paused, false);
  assert.equal(players[1].volume, 0.1);
  window.CanyonMusic.silencia(true);
  window.CanyonMusic.mixexterno({ mudo: true });
  window.CanyonMusic.mixexterno({ mudo: false });
  assert.equal(players[1].paused, true);
  window.CanyonMusic.dispose();
});

test("Loop preterido por prioridade retorna ao liberar voz, sem reiniciar efeitos já ativos", async () => {
  const { A, ctx } = motor({ limiteVozes: 1 });
  await A.desbloqueia();
  A.loop("voo", 4);
  await flush();
  A.toca(10, { chave: "barreira", prioridade: 100 });
  await flush();
  assert.equal(A.vozes.get("barreira").id, 10);
  assert.equal(A.pedidos.get("voo").id, 4);
  const boom = A.vozes.get("barreira");
  boom.source.onended();
  await flush();
  assert.equal(A.vozes.get("voo").id, 4);
  assert.equal(ctx.starts.length, 3);
  A.dispose();
});

test("Debounce evita erros repetidos e canais de transformação se substituem durante cargas concorrentes", async () => {
  const { A, ctx, tempo } = motor();
  await A.desbloqueia();
  A.toca(33, { chave: "erro", intervalo: 1.5 });
  await flush();
  for (let i = 0; i < 120; i++)
    assert.equal(A.toca(33, { chave: "erro", intervalo: 1.5 }), false);
  assert.equal(ctx.starts.length, 1);
  tempo(1600);
  assert.equal(A.toca(33, { chave: "erro", intervalo: 1.5 }), true);
  await flush();
  A.toca(21, { chave: "transformacao" });
  A.toca(22, { chave: "transformacao" });
  await flush();
  assert.equal(A.vozes.get("transformacao").id, 22);
  assert.ok(![...A.vozes.values()].some((v) => v.id === 21));
  A.dispose();
});

test("Os três pelotões confirmam um ciclo cada; invocação e retorno não usam sons 30/33", () => {
  const R = criarDispositivos(),
    ev = [],
    P = { x: 0, y: 0, z: 0, yaw: 0 };
  R.registra("central", {
    pos: () => ({ x: 0, y: 0, z: 5 * U }),
    desativa() {},
    restaura() {},
  });
  R.atualiza();
  const H = criarHackNano({
    registro: R,
    pit: () => P,
    alvo: () => ({ id: "central" }),
    evento: (nome, d) => ev.push({ nome, ...d }),
  });
  H.aciona();
  H.tick(1.3);
  for (let i = 0; i < 3; i++) {
    assert.ok(H.aciona());
    for (let j = 0; j < 80; j++) H.tick(0.05);
  }
  assert.equal(ev.filter((x) => x.nome === "hacking:confirmacao").length, 3);
  assert.equal(
    new Set(
      ev.filter((x) => x.nome === "hacking:confirmacao").map((x) => x.pelotao),
    ).size,
    3,
  );
  const estados = H.S.pelotoes.map((g) => g.estado);
  assert.equal(H.aciona(), false);
  assert.deepEqual(
    H.S.pelotoes.map((g) => g.estado),
    estados,
  );
  for (let i = 0; i < 800; i++) H.tick(0.05);
  assert.equal(R.afetados.size, 0);
  assert.equal(ev.filter((x) => x.nome === "hacking:confirmacao").length, 3);
  assert.equal(ev.filter((x) => x.nome === "hacking:bloqueado").length, 0);
});

test("Contato físico usa a sola visível; não aceita bota oculta apoiada nem pés ainda acima do terreno", async () => {
  const { Group, Mesh, BoxGeometry, MeshBasicMaterial } = await import("three"),
    { pesNoTerreno } = await import("../src/audio/pit-audio.js");
  const av = new Group(),
    visivel = new Group(),
    oculto = new Group();
  av.add(visivel, oculto);
  oculto.visible = false;
  const bota = (g) => {
    const p = new Group();
    p.name = "pit-pe";
    g.add(p);
    const m = new Mesh(
      new BoxGeometry(0.5, 0.12, 0.9),
      new MeshBasicMaterial(),
    );
    m.position.y = 0.06;
    p.add(m);
    return p;
  };
  const pe = bota(visivel);
  bota(oculto);
  const rig = { av };
  pe.position.y = 2;
  assert.equal(
    pesNoTerreno(rig, () => 0),
    false,
  );
  pe.position.y = 0;
  assert.equal(
    pesNoTerreno(rig, () => 0),
    true,
  );
  visivel.visible = false;
  assert.equal(
    pesNoTerreno(rig, () => 0),
    false,
  );
});

test("Destransformar desliga o loop de propulsão mesmo quando o rig do robô sai do cenário", () => {
  const { E, s, tick, loops, ids } = controlador();
  tick();
  assert.equal(loops.get("voo").id, 4);
  E.evento({ nome: "transformacao:humana" });
  s.voando = false;
  s.contato = false;
  tick();
  assert.equal(loops.get("voo").id, null);
  assert.ok(ids().includes(20));
  assert.ok(!ids().includes(19));
});

test("Música usa ganho Web Audio sem multiplicar duas vezes o volume e conecta cada elemento só uma vez", () => {
  const players = [],
    nos = [];
  class Audio {
    constructor() {
      this.volume = 1;
      this.paused = true;
      players.push(this);
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {}
    load() {}
  }
  const window = { dispatchEvent() {} },
    document = {
      hidden: false,
      currentScript: { src: "https://example.test/audio/trilha.js" },
      addEventListener() {},
    };
  vm.runInNewContext(
    fs.readFileSync(new URL("audio/trilha.js", raiz), "utf8"),
    {
      window,
      document,
      Audio,
      URL,
      location: { href: "https://example.test/" },
      localStorage: { getItem: () => null, setItem() {} },
      requestAnimationFrame: () => 1,
      cancelAnimationFrame() {},
      performance: { now: () => 0 },
      CustomEvent: class {},
    },
  );
  const ctx = new Contexto();
  ctx.createMediaElementSource = (a) => {
    const n = new No();
    nos.push(n);
    return n;
  };
  const destino = new No();
  window.CanyonMusic.conectaMotor(ctx, destino);
  window.CanyonMusic.conectaMotor(ctx, destino);
  assert.equal(nos.length, 2);
  window.CanyonMusic.mixexterno({
    master: 0.5,
    volume: 0.2,
    duck: 1,
    mudo: false,
  });
  assert.equal(players[0].volume, 1);
  assert.equal(nos[0].connections[0].gain.value, 0.1);
  assert.equal(nos[0].connections[0].connections[0], destino);
  window.CanyonMusic.dispose();
});

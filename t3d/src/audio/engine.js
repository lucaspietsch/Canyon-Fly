import { AUDIOS_PIT } from "./pit-catalogo.js";
import { leAudio, salvaAudio, normalizaAudio, limita } from "./config.js";
const FLIGHT = new Set(["propulsores", "aceleracao", "mach3", "som"]);
const CATS = [
  "propulsores",
  "aceleracao",
  "mach3",
  "som",
  "transformacoes",
  "poderes",
  "enxame",
  "microdrones",
  "hacking",
  "ambiente",
  "entidades",
  "interface",
];
const agora = () => globalThis.performance?.now?.() ?? Date.now();
function rampa(param, v, t, seg = 0.15) {
  if (!param) return;
  param.cancelScheduledValues(t);
  param.setTargetAtTime(v, t, Math.max(0.008, seg / 3));
}
/** Web Audio PCM original, sobreposição linear apenas nas emendas dos loops. */
export function emendaLoop(ctx, buf) {
  const n = Math.min(
    Math.round(buf.sampleRate * 0.08),
    Math.floor(buf.length / 8),
  );
  if (n < 2) return buf;
  const out = ctx.createBuffer(
    buf.numberOfChannels,
    buf.length - n,
    buf.sampleRate,
  );
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const a = buf.getChannelData(c),
      b = out.getChannelData(c);
    b.set(a.subarray(n));
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      b[b.length - n + i] = a[a.length - n + i] * (1 - k) + a[i] * k;
    }
  }
  return out;
}
export class CanyonFlyAudioEngine {
  constructor({
    contexto,
    fetcher = globalThis.fetch?.bind(globalThis),
    storage,
    relogio = agora,
    documento = globalThis.document,
    janela = globalThis.window,
    limiteVozes = 12,
    limiteCache = 24 * 1048576,
  } = {}) {
    this.c = leAudio(storage);
    this.storage = storage;
    this.fetcher = fetcher;
    this.relogio = relogio;
    this.documento = documento;
    this.janela = janela;
    this.criaContexto =
      contexto ||
      (() => {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        return AC ? new AC() : null;
      });
    this.ctx = null;
    this.vozes = new Map();
    this.pedidos = new Map();
    this.cache = new Map();
    this.cargas = new Map();
    this.estados = new Map();
    this.buses = new Map();
    this.legados = new Set();
    this.ouvintes = new Set();
    this.ultimos = new Map();
    this.limiteVozes = limiteVozes;
    this.limiteCache = limiteCache;
    this.congelado = false;
    this.duckAte = 0;
    this.duckNivel = 1;
    this.ambiente = "campo";
    this.liberado = false;
    this.oculto = !!documento?.hidden;
    this.encerrado = false;
    this.gesto = () => this.desbloqueia();
    this.visibilidade = () => {
      this.oculto = !!documento?.hidden;
      if (this.oculto) {
        this.suspende();
      } else this.desbloqueia();
    };
    documento?.addEventListener?.("pointerdown", this.gesto, { capture: true });
    documento?.addEventListener?.("keydown", this.gesto, { capture: true });
    documento?.addEventListener?.("visibilitychange", this.visibilidade);
    this.pagehide = () => this.suspende();
    janela?.addEventListener?.("pagehide", this.pagehide);
    janela?.addEventListener?.("pageshow", this.visibilidade);
  }
  avisa() {
    for (const f of this.ouvintes) f();
  }
  assina(f) {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  }
  inicializa() {
    if (this.ctx || this.encerrado) return this.ctx;
    try {
      const a = (this.ctx = this.criaContexto());
      if (!a) return null;
      this.master = a.createGain();
      this.compressor = a.createDynamicsCompressor();
      Object.assign(this.compressor.threshold, { value: -10 });
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.006;
      this.compressor.release.value = 0.2;
      this.master.connect(this.compressor);
      this.compressor.connect(a.destination);
      this.janela?.CanyonMusic?.conectaMotor?.(a, this.compressor);
      for (const k of CATS) {
        const g = a.createGain();
        g.connect(this.master);
        this.buses.set(k, g);
      }
      this.entradaReverb = a.createGain();
      this.eco = a.createDelay(1);
      this.eco.delayTime.value = 0.17;
      this.filtroEco = a.createBiquadFilter();
      this.filtroEco.type = "lowpass";
      this.filtroEco.frequency.value = 2300;
      this.feedback = a.createGain();
      this.feedback.gain.value = 0.22;
      this.wet = a.createGain();
      this.entradaReverb.connect(this.eco);
      this.eco.connect(this.filtroEco);
      this.filtroEco.connect(this.feedback);
      this.feedback.connect(this.eco);
      this.filtroEco.connect(this.wet);
      this.wet.connect(this.master);
      this.aplicaMix();
      return a;
    } catch (e) {
      this.erroMotor = String(e.message || e);
      return null;
    }
  }
  desbloqueia() {
    if (this.encerrado || this.oculto) return Promise.resolve(false);
    const a = this.inicializa();
    if (!a) return Promise.resolve(false);
    this.liberado = true;
    const ret = a.resume?.();
    for (const x of this.legados) x.ctx.resume?.().catch?.(() => {});
    this.aplicaMix();
    return Promise.resolve(ret)
      .then(() => {
        for (const [k, p] of this.pedidos)
          if (p.op.loop && !this.vozes.has(k)) this.executa(k, p);
        if (!this.preparou) {
          this.preparou = true;
          this.precarrega();
        }
        return true;
      })
      .catch(() => false);
  }
  async precarrega() {
    for (const id of [1, 2, 3, 4]) {
      if (this.encerrado || this.oculto || this.c.mudo) break;
      await this.carrega(id).catch(() => {});
    }
  }
  async carrega(id, loop = false) {
    const meta = AUDIOS_PIT.find((x) => x.id === id);
    if (!meta) throw Error("Áudio não cadastrado: " + id);
    const key = id + ":" + !!loop,
      c = this.cache.get(key);
    if (c) {
      c.uso = this.relogio();
      return c.buf;
    }
    if (this.cargas.has(key)) return this.cargas.get(key);
    const a = this.inicializa();
    if (!a) throw Error("Web Audio indisponível");
    this.estados.set(id, "carregando");
    this.avisa();
    const tarefa = (async () => {
      try {
        let buf;
        if (loop) {
          buf = emendaLoop(a, await this.carrega(id, false));
        } else {
          const url = meta.arquivo.split("/").map(encodeURIComponent).join("/");
          const r = await this.fetcher(url + "?v=" + meta.sha256.slice(0, 16));
          if (!r.ok) throw Error("HTTP " + r.status);
          buf = await a.decodeAudioData(await r.arrayBuffer());
        }
        if (this.encerrado) throw Error("Motor encerrado");
        this.cache.set(key, {
          buf,
          uso: this.relogio(),
          bytes: buf.length * buf.numberOfChannels * 4,
        });
        this.estados.set(id, "pronto");
        this.aparaCache(key);
        return buf;
      } catch (e) {
        this.estados.set(id, "erro: " + (e.message || e));
        console.warn?.("[CanyonFly Audio]", meta.nomeReal, e.message || e);
        throw e;
      } finally {
        this.cargas.delete(key);
        this.avisa();
      }
    })();
    this.cargas.set(key, tarefa);
    return tarefa;
  }
  aparaCache(preservar) {
    let total = [...this.cache.values()].reduce((s, c) => s + c.bytes, 0);
    const pins = new Set([...this.vozes.values()].map((v) => v.cacheKey));
    for (const [key, c] of [...this.cache].sort(
      (a, b) => a[1].uso - b[1].uso,
    )) {
      if (total <= this.limiteCache) break;
      if (key === preservar || pins.has(key)) continue;
      this.cache.delete(key);
      total -= c.bytes;
    }
    this.bytesCache = total;
  }
  toca(id, op = {}) {
    const k = op.chave || "efeito:" + id,
      ag = this.relogio();
    if (this.c.mudo && !op.loop) return false;
    if (
      op.intervalo &&
      ag - (this.ultimos.get(k) ?? -Infinity) < op.intervalo * 1000
    )
      return false;
    this.ultimos.set(k, ag);
    this.para(k, op.fade ?? 0.15);
    const p = { id, op: { ...op }, inicio: ag };
    this.pedidos.set(k, p);
    if (this.liberado && !this.oculto) this.executa(k, p);
    else if (!op.loop) this.pedidos.delete(k);
    return true;
  }
  loop(chave, id, op = {}) {
    const p = this.pedidos.get(chave);
    if (p?.id === id) {
      this.altera(chave, op);
      return;
    }
    if (id == null) {
      this.para(chave, 0.32);
      return;
    }
    this.toca(id, { ...op, chave, loop: true, fade: 0.32 });
  }
  async executa(k, p) {
    if (p.executando) return;
    p.executando = true;
    try {
      const buf = await this.carrega(p.id, !!p.op.loop);
      if (this.encerrado || this.pedidos.get(k) !== p || this.oculto) return;
      if (!p.op.loop && this.relogio() - p.inicio > 1200) {
        this.pedidos.delete(k);
        return;
      }
      const prioridade =
        p.op.prioridade ?? (p.id === 10 ? 100 : p.op.loop ? 30 : 50);
      if (this.vozes.size >= this.limiteVozes) {
        const v = [...this.vozes.values()].sort(
          (a, b) => a.prioridade - b.prioridade || a.inicio - b.inicio,
        )[0];
        if (v.prioridade > prioridade) {
          if (!p.op.loop) this.pedidos.delete(k);
          return;
        }
        const desejado = this.pedidos.get(v.key);
        this.para(v.key, 0.025);
        if (desejado?.op.loop) this.pedidos.set(v.key, desejado);
      }
      const a = this.ctx,
        meta = AUDIOS_PIT.find((x) => x.id === p.id),
        source = a.createBufferSource(),
        g = a.createGain(),
        f = a.createBiquadFilter(),
        pan = a.createPanner();
      source.buffer = buf;
      source.loop = !!p.op.loop;
      f.type = "lowpass";
      f.frequency.value = 18000;
      pan.panningModel = "equalpower";
      pan.distanceModel = "inverse";
      pan.refDistance = p.op.referencia ?? 12;
      pan.maxDistance = 600;
      pan.rolloffFactor = 0.7;
      source.connect(f);
      f.connect(g);
      g.connect(pan);
      pan.connect(this.buses.get(meta.categoria));
      const send = a.createGain();
      send.gain.value = 0.35 * this.ganhoCategoria(meta.categoria);
      pan.connect(send);
      send.connect(this.entradaReverb);
      const v = {
        key: k,
        id: p.id,
        source,
        g,
        f,
        pan,
        send,
        meta,
        prioridade,
        inicio: this.relogio(),
        offset: p.op.offset || 0,
        op: p.op,
        cacheKey: p.id + ":" + !!p.op.loop,
      };
      this.vozes.set(k, v);
      g.gain.value = 0;
      this.altera(k, p.op);
      source.onended = () => {
        this.desconecta(v);
        if (this.vozes.get(k) === v) {
          this.vozes.delete(k);
          if (this.pedidos.get(k) === p) this.pedidos.delete(k);
        }
        this.retomaLoops();
        this.avisa();
      };
      source.start(0, v.offset % buf.duration);
      if (p.id === 10 || p.id === 21 || p.id === 27)
        this.duckMusica(0.38, 1600);
      this.avisa();
    } catch {
      /* arquivo inválido já consta no painel; a partida continua */
    } finally {
      p.executando = false;
    }
  }
  retomaLoops() {
    if (!this.liberado || this.oculto || this.encerrado) return;
    let vagas = this.limiteVozes - this.vozes.size;
    for (const [k, p] of this.pedidos)
      if (vagas > 0 && p.op.loop && !this.vozes.has(k) && !p.executando) {
        vagas--;
        this.executa(k, p);
      }
  }
  desconecta(v) {
    for (const n of [v.source, v.f, v.g, v.pan, v.send])
      try {
        n.disconnect();
      } catch {}
  }
  altera(k, op = {}) {
    const p = this.pedidos.get(k);
    if (p) Object.assign(p.op, op);
    const v = this.vozes.get(k);
    if (!v) return;
    Object.assign(v.op, op);
    const t = this.ctx.currentTime,
      d = this.c.dinamica,
      pot = limita(v.op.potencia ?? 0.7),
      vel = limita((v.op.velocidadeMS || 0) / 1111.11),
      ganho =
        (v.op.volume ?? 1) *
        v.meta.trimGain *
        (this.c.arquivos[v.id] ?? 1) *
        (1 - d * 0.2 + d * (pot * 0.16 + vel * 0.12));
    rampa(v.g.gain, ganho, t, 0.22);
    rampa(
      v.source.playbackRate,
      limita((v.op.rate ?? 1) + d * (vel * 0.15 + pot * 0.04), 0.7, 1.35),
      t,
      0.3,
    );
    rampa(v.f.frequency, 12000 + pot * 6000, t, 0.3);
    const pos = v.op.posicao || this.posOuvinte || { x: 0, y: 0, z: 0 };
    if (v.pan.positionX) {
      rampa(v.pan.positionX, pos.x, t, 0.1);
      rampa(v.pan.positionY, pos.y, t, 0.1);
      rampa(v.pan.positionZ, pos.z, t, 0.1);
    } else v.pan.setPosition(pos.x, pos.y, pos.z);
  }
  para(k, fade = 0.2) {
    this.pedidos.delete(k);
    const v = this.vozes.get(k);
    if (!v) return;
    this.vozes.delete(k);
    rampa(v.g.gain, 0, this.ctx.currentTime, fade);
    try {
      v.source.stop(this.ctx.currentTime + Math.max(0.02, fade));
    } catch {}
    this.avisa();
  }
  pausaTeste(id) {
    const k = "teste:" + id,
      v = this.vozes.get(k);
    if (!v) return;
    this.testesPausados ??= new Map();
    this.testesPausados.set(id, {
      ...v.op,
      offset:
        v.offset +
        ((this.relogio() - v.inicio) / 1000) *
          (v.source.playbackRate.value || 1),
    });
    this.para(k, 0.04);
  }
  teste(id, op = {}) {
    this.desbloqueia();
    const ant = this.testesPausados?.get(id);
    this.testesPausados?.delete(id);
    this.toca(id, { ...ant, ...op, chave: "teste:" + id, prioridade: 90 });
  }
  paraTeste(id) {
    this.para("teste:" + id, 0.04);
    this.testesPausados?.delete(id);
  }
  paraJogo() {
    for (const k of [...this.pedidos.keys()])
      if (!k.startsWith("teste:")) this.para(k);
    this.congela(false);
  }
  congela(on) {
    if (this.congelado === on) return;
    this.congelado = on;
    this.aplicaMix();
  }
  configura(p) {
    this.c = normalizaAudio({
      ...this.c,
      ...p,
      arquivos: { ...this.c.arquivos, ...p.arquivos },
    });
    salvaAudio(this.c, this.storage);
    this.aplicaMix();
    for (const k of this.vozes.keys()) this.altera(k);
    this.avisa();
  }
  aplicaMix() {
    const a = this.ctx;
    if (a) {
      rampa(
        this.master.gain,
        this.c.mudo || this.oculto ? 0 : this.c.geral,
        a.currentTime,
        0.15,
      );
      for (const [cat, b] of this.buses)
        rampa(b.gain, this.ganhoCategoria(cat), a.currentTime, 0.2);
      const ambiente =
        { campo: 0.025, mata: 0.09, cidade: 0.13, canion: 0.28 }[
          this.ambiente
        ] ?? 0.025;
      rampa(this.wet.gain, this.c.reverb * ambiente, a.currentTime, 0.6);
      rampa(
        this.eco.delayTime,
        this.ambiente === "canion" ? 0.31 : 0.12,
        a.currentTime,
        0.6,
      );
      rampa(
        this.feedback.gain,
        this.ambiente === "canion" ? 0.32 : 0.15,
        a.currentTime,
        0.6,
      );
    }
    for (const v of this.vozes.values())
      rampa(
        v.send.gain,
        0.35 * this.ganhoCategoria(v.meta.categoria),
        a.currentTime,
        0.2,
      );
    for (const l of this.legados)
      rampa(
        l.bus.gain,
        (this.c.mudo || this.oculto ? 0 : this.c.geral) *
          this.ganhoCategoria(l.cat),
        l.ctx.currentTime,
        0.2,
      );
    this.misturaMusica();
  }
  ganhoCategoria(cat) {
    return (
      (this.c[cat] ?? 1) *
      (FLIGHT.has(cat) ? this.c.voo : 1) *
      ((cat === "ambiente" || cat === "entidades") && this.congelado ? 0.08 : 1)
    );
  }
  misturaMusica() {
    this.janela?.CanyonMusic?.mixexterno?.({
      master: this.c.geral,
      volume: this.c.musica,
      mudo: this.c.mudo || this.oculto,
      duck: this.relogio() < this.duckAte ? this.duckNivel : 1,
    });
  }
  duckMusica(nivel = 0.65, ms = 1200) {
    const n = this.relogio();
    this.duckNivel = n < this.duckAte ? Math.min(this.duckNivel, nivel) : nivel;
    this.duckAte = Math.max(this.duckAte, n + ms);
    this.misturaMusica();
    clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(
      () => this.misturaMusica(),
      this.duckAte - n + 20,
    );
  }
  legado(ctx, cat = "ambiente") {
    let l = [...this.legados].find((x) => x.ctx === ctx && x.cat === cat);
    if (!l) {
      const bus = ctx.createGain();
      bus.connect(ctx.destination);
      l = { ctx, cat, bus };
      this.legados.add(l);
      this.aplicaMix();
    }
    return l.bus;
  }
  cena({ ouvinte, frente, cima, ambiente } = {}) {
    if (ambiente && ambiente !== this.ambiente) {
      this.ambiente = ambiente;
      this.aplicaMix();
    }
    if (ouvinte) this.posOuvinte = ouvinte;
    const l = this.ctx?.listener,
      t = this.ctx?.currentTime;
    if (!l || !ouvinte) return;
    for (const [nome, v] of [
      ["position", ouvinte],
      ["forward", frente],
      ["up", cima],
    ]) {
      if (!v) continue;
      if (l[nome + "X"]) {
        for (const e of ["X", "Y", "Z"])
          rampa(l[nome + e], v[e.toLowerCase()], t, 0.08);
      } else if (nome === "position") l.setPosition(v.x, v.y, v.z);
    }
    if (!l.forwardX && frente && cima)
      l.setOrientation(frente.x, frente.y, frente.z, cima.x, cima.y, cima.z);
  }
  suspende() {
    this.oculto = true;
    this.aplicaMix();
    this.ctx?.suspend?.().catch?.(() => {});
    for (const l of this.legados) l.ctx.suspend?.().catch?.(() => {});
    for (const [k, p] of this.pedidos) if (!p.op.loop) this.para(k, 0.02);
  }
  diagnostico() {
    return {
      motor: this.ctx?.state || "aguardando toque",
      erro: this.erroMotor,
      cacheBytes: this.bytesCache || 0,
      ambiente: this.ambiente,
      vozes: [...this.vozes.values()].map((v) => ({
        id: v.id,
        chave: v.key,
        loop: v.source.loop,
      })),
      arquivos: AUDIOS_PIT.map((m) => ({
        ...m,
        estado: this.estados.get(m.id) || "sob demanda",
      })),
    };
  }
  dispose() {
    this.encerrado = true;
    this.paraJogo();
    for (const k of [...this.vozes.keys()]) this.para(k, 0.01);
    clearTimeout(this.duckTimer);
    this.documento?.removeEventListener?.("pointerdown", this.gesto, {
      capture: true,
    });
    this.documento?.removeEventListener?.("keydown", this.gesto, {
      capture: true,
    });
    this.documento?.removeEventListener?.(
      "visibilitychange",
      this.visibilidade,
    );
    this.janela?.removeEventListener?.("pagehide", this.pagehide);
    this.janela?.removeEventListener?.("pageshow", this.visibilidade);
    this.cache.clear();
    this.ctx?.close?.();
  }
}
let singleton;
export function canyonAudio() {
  if (!singleton) {
    singleton = new CanyonFlyAudioEngine();
    if (globalThis.window) window.CanyonAudio = singleton;
  }
  return singleton;
}
export const saidaAudio = (ctx, categoria = "ambiente") =>
  canyonAudio().legado(ctx, categoria);

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url)),
  read = (p) => fs.readFileSync(path.join(root, p)),
  manifest = JSON.parse(read("manifest.webmanifest"));
const base = "https://example.test/Canyon-Fly/";
function tipo(p) {
  return p.endsWith(".html") || p === ""
    ? "text/html"
    : p.endsWith(".js")
      ? "text/javascript"
      : p.endsWith(".css")
        ? "text/css"
        : p.endsWith(".png")
          ? "image/png"
          : p.endsWith(".ico")
            ? "image/x-icon"
            : p.endsWith(".webmanifest")
              ? "application/manifest+json"
              : "application/octet-stream";
}
class CacheMem {
  map = new Map();
  key(k) {
    return typeof k === "string" ? k : k.url;
  }
  async match(k) {
    return this.map.get(this.key(k))?.clone();
  }
  async put(k, r) {
    this.map.set(this.key(k), r.clone());
  }
  async delete(k) {
    return this.map.delete(this.key(k));
  }
  async keys() {
    return [...this.map.keys()].map((k) => new Request(k));
  }
}
function worker({ fetcher } = {}) {
  const handlers = {},
    stores = new Map(),
    calls = [];
  let claims = 0,
    skips = 0,
    offline = false;
  const caches = {
    open: async (k) => {
      if (!stores.has(k)) stores.set(k, new CacheMem());
      return stores.get(k);
    },
    keys: async () => [...stores.keys()],
    delete: async (k) => stores.delete(k),
  };
  const self = {
    registration: { scope: base },
    clients: { claim: async () => claims++ },
    skipWaiting: () => skips++,
    addEventListener: (n, f) => (handlers[n] = f),
  };
  const fetch = async (req) => {
    calls.push(req.url || req);
    if (offline) throw Error("offline");
    if (fetcher) return fetcher(req);
    const p =
      new URL(req.url || req).pathname.slice(new URL(base).pathname.length) ||
      "index.html";
    try {
      return new Response(read(decodeURIComponent(p)), {
        headers: { "Content-Type": tipo(p) },
      });
    } catch {
      return new Response("ausente", {
        status: 404,
        headers: { "Content-Type": "text/plain" },
      });
    }
  };
  const context = vm.createContext({
    self,
    caches,
    fetch,
    URL,
    Request,
    Response,
    Headers,
    Blob,
    AbortController,
    setTimeout,
    clearTimeout,
    console,
  });
  vm.runInContext(read("sw.js").toString(), context);
  const dispatch = async (n, init = {}) => {
    const tasks = [];
    let result;
    const e = {
      ...init,
      waitUntil: (p) => tasks.push(p),
      respondWith: (p) => (result = Promise.resolve(p)),
    };
    handlers[n]?.(e);
    const r = result ? await result : undefined;
    await Promise.all(tasks);
    return r;
  };
  const get = async (
    url,
    { navigate = false, headers = {}, method = "GET" } = {},
  ) => {
    const req = new Request(new URL(url, base), { headers, method });
    if (navigate) Object.defineProperty(req, "mode", { value: "navigate" });
    return dispatch("fetch", { request: req });
  };
  return {
    context,
    caches,
    stores,
    calls,
    get,
    dispatch,
    setOffline: (v) => (offline = v),
    get claims() {
      return claims;
    },
    get skips() {
      return skips;
    },
    nome: (k) => vm.runInContext(k, context),
  };
}

test("Manifesto resolve corretamente no domínio e no subdiretório, com identidade estável, standalone e landscape", () => {
  assert.equal(manifest.name, "CanyonFly");
  assert.equal(manifest.id, "./");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "landscape");
  assert.equal(manifest.theme_color, "#0b0e08");
  assert.equal(manifest.background_color, "#0b0e08");
  for (const b of [
    "https://example.test/",
    "https://example.test/Canyon-Fly/",
  ]) {
    assert.equal(new URL(manifest.scope, b).href, b);
    assert.equal(new URL(manifest.id, b).href, b);
    assert.equal(new URL(manifest.start_url, b).pathname, new URL(b).pathname);
    assert.ok(new URL(manifest.start_url, b).href.startsWith(b));
    for (const icon of manifest.icons)
      assert.ok(new URL(icon.src, b).href.startsWith(b));
  }
  for (const size of ["192x192", "512x512"])
    for (const purpose of ["any", "maskable"])
      assert.ok(
        manifest.icons.some((i) => i.sizes === size && i.purpose === purpose),
      );
});

test("PNGs reais têm dimensões declaradas, fundo opaco e referências versionadas válidas; favicon é multirresolução", () => {
  for (const i of manifest.icons) {
    const url = new URL(i.src, base),
      b = read(url.pathname.slice(new URL(base).pathname.length));
    assert.equal(b.subarray(1, 4).toString(), "PNG");
    assert.equal(b.readUInt32BE(16) + "x" + b.readUInt32BE(20), i.sizes);
    assert.equal(b[25], 2);
    assert.equal(
      url.searchParams.get("v"),
      crypto.createHash("sha256").update(b).digest("hex").slice(0, 16),
    );
  }
  for (const n of [16, 32, 48, 96, 120, 152, 167, 180, 192, 256, 512]) {
    const b = read("icones/icone-" + n + ".png");
    assert.equal(b.readUInt32BE(16), n);
    assert.equal(b.readUInt32BE(20), n);
  }
  const ico = read("favicon.ico");
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.ok(ico.readUInt16LE(4) >= 3);
  const sizes = [];
  for (let i = 0; i < ico.readUInt16LE(4); i++)
    sizes.push(ico[6 + i * 16] || 256);
  for (const n of [16, 32, 48]) assert.ok(sizes.includes(n));
});

test("Metatags Apple e favicons apontam a arquivos existentes; shell inteiro é resolvido e não pré-carrega o mundo", () => {
  const html = read("index.html").toString();
  assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(html, /name="apple-mobile-web-app-title" content="CanyonFly"/);
  assert.match(html, /apple-touch-icon" sizes="180x180"/);
  for (const m of html.matchAll(/<link[^>]+href="([^\"]+)"/g)) {
    const u = new URL(m[1], base);
    assert.ok(
      fs.existsSync(
        path.join(
          root,
          decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)),
        ),
      ),
    );
  }
  const w = worker(),
    core = w.nome("CORE");
  assert.ok(core.length >= 10);
  assert.ok(core.includes("./"));
  assert.ok(core.includes("offline.html"));
  for (const s of core) {
    const u = new URL(s, base),
      p =
        decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)) ||
        "index.html";
    assert.ok(fs.existsSync(path.join(root, p)), s);
    assert.ok(!/^data\/|^audio\/|trolley3d/.test(s));
  }
});

test("Install prepara shell e navegação reconhecida; primeira abertura offline recupera HTML do jogo", async () => {
  const w = worker();
  await w.dispatch("install");
  assert.equal(w.skips, 0);
  w.setOffline(true);
  const r = await w.get("./?origem=app", { navigate: true });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /name="canyonfly-app" content="pwa-v1"/);
  const icon = await w.get("icones/icone-192.png");
  assert.equal(icon.headers.get("content-type"), "image/png");
});

test("Worker não guarda página de login, redirecionamento, respostas no-store nem HTML disfarçado de recurso", async () => {
  const w = worker({
    fetcher: async (req) => {
      const u = new URL(req.url);
      if (u.pathname.endsWith("offline.html"))
        return new Response("<h1>offline CanyonFly</h1>", {
          headers: { "Content-Type": "text/html" },
        });
      return new Response("<h1>Entrar na conta</h1>", {
        headers: { "Content-Type": "text/html" },
      });
    },
  });
  await w.dispatch("install");
  w.setOffline(true);
  const r = await w.get("./", { navigate: true });
  assert.match(await r.text(), /offline CanyonFly/);
  w.setOffline(false);
  await w.get("t3d/dist/trolley3d.min.js?v=login");
  const rt = await w.caches.open(w.nome("RUNTIME"));
  assert.equal((await rt.keys()).length, 0);
  const ns = worker({
    fetcher: async () =>
      new Response("segredo", {
        headers: {
          "Content-Type": "application/octet-stream",
          "Cache-Control": "no-store",
        },
      }),
  });
  await ns.get("data/privado.bin");
  assert.equal(
    (await (await ns.caches.open(ns.nome("RUNTIME"))).keys()).length,
    0,
  );
  const rd = worker({
    fetcher: async () => {
      const r = new Response("redirect", {
        headers: { "Content-Type": "text/javascript" },
      });
      Object.defineProperty(r, "redirected", { value: true });
      return r;
    },
  });
  await rd.get("jogo/pwa.js?v=redirect");
  assert.equal(
    (await (await rd.caches.open(rd.nome("RUNTIME"))).keys()).length,
    0,
  );
});

test("Versões com hash usam cache; dados mutáveis buscam rede e têm fallback offline sem armazenar Range", async () => {
  let n = 0;
  const w = worker({
    fetcher: async () =>
      new Response(String(++n), {
        headers: { "Content-Type": "application/octet-stream" },
      }),
  });
  const a = await w.get("data/mapa.bin?v=1");
  assert.equal(await a.text(), "1");
  assert.equal(await (await w.get("data/mapa.bin?v=1")).text(), "1");
  assert.equal(n, 1);
  assert.equal(await (await w.get("data/mapa.bin")).text(), "2");
  assert.equal(await (await w.get("data/mapa.bin")).text(), "3");
  w.setOffline(true);
  assert.equal(await (await w.get("data/mapa.bin")).text(), "3");
  assert.equal(
    await w.get("audio/canyon-drift.mp3", {
      headers: { Range: "bytes=0-100" },
    }),
    undefined,
  );
  assert.equal(await w.get("data/mapa.bin", { method: "POST" }), undefined);
  assert.equal(await w.get("https://other.test/data/mapa.bin"), undefined);
  assert.equal(await w.get("api/account"), undefined);
});

test("Ativação limpa só os caches antigos deste escopo e atualização exige comando explícito", async () => {
  const w = worker();
  await w.caches.open("outro-app");
  await w.caches.open("canyonfly-pwa:/outra-pasta/:runtime:velho");
  await w.caches.open("canyonfly-pwa:/Canyon-Fly/:runtime:velho");
  await w.caches.open(w.nome("SHELL"));
  await w.dispatch("activate");
  assert.equal(w.claims, 1);
  assert.ok(w.stores.has("outro-app"));
  assert.ok(w.stores.has("canyonfly-pwa:/outra-pasta/:runtime:velho"));
  assert.ok(!w.stores.has("canyonfly-pwa:/Canyon-Fly/:runtime:velho"));
  assert.equal(w.skips, 0);
  await w.dispatch("message", { data: { tipo: "DESCONHECIDO" } });
  assert.equal(w.skips, 0);
  await w.dispatch("message", { data: { tipo: "CANYONFLY_ATUALIZAR" } });
  assert.equal(w.skips, 1);
});

test("Cache respeita tamanho real, limite por arquivo, quantidade e orçamento em bytes; quota falha sem bloquear resposta", async () => {
  const w = worker({
    fetcher: async () =>
      new Response("abc", {
        headers: { "Content-Type": "application/octet-stream" },
      }),
  });
  await w.get("data/mapa.bin");
  const rt = await w.caches.open(w.nome("RUNTIME"));
  assert.equal(
    (await rt.match(base + "data/mapa.bin")).headers.get("x-canyonfly-bytes"),
    "3",
  );
  for (let i = 0; i < 66; i++) await w.get("data/mapa.bin?v=" + i);
  assert.equal((await rt.keys()).length, 64);
  for (const k of await rt.keys()) await rt.delete(k);
  for (let i = 0; i < 9; i++)
    await rt.put(
      base + "data/b" + i + ".bin",
      new Response("abc", {
        headers: { "x-canyonfly-bytes": String(4 * 1024 * 1024) },
      }),
    );
  w.context.rt = rt;
  await vm.runInContext("limitaCache(rt)", w.context);
  assert.equal((await rt.keys()).length, 8);
  const big = worker({
    fetcher: async () =>
      new Response("x", {
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Length": String(9 * 1024 * 1024),
        },
      }),
  });
  await big.get("data/maior.bin");
  assert.equal(
    (await (await big.caches.open(big.nome("RUNTIME"))).keys()).length,
    0,
  );
  const quota = worker({
      fetcher: async () =>
        new Response("ainda funciona", {
          headers: { "Content-Type": "application/octet-stream" },
        }),
    }),
    cache = await quota.caches.open(quota.nome("RUNTIME"));
  cache.put = async () => {
    throw Error("QuotaExceeded");
  };
  assert.equal(await (await quota.get("data/a.bin")).text(), "ainda funciona");
});

function cliente({
  ios = false,
  standalone = false,
  protocol = "https:",
  embutido = false,
  unsupported = false,
  acessoNegado = false,
  blob = false,
  somenteFullscreen = false,
} = {}) {
  const handlers = {},
    dom = {},
    requests = [],
    messages = [],
    nodes = [],
    media = { matches: standalone, addEventListener() {} },
    doc = {
      hidden: false,
      readyState: "loading",
      currentScript: { src: blob ? "" : base + "jogo/pwa.js?v=123" },
      documentElement: { dataset: {} },
      activeElement: { focus() {} },
      querySelectorAll: () => [],
      addEventListener: (n, f) => (dom[n] = f),
      body: { append: (n) => nodes.push(n) },
      createElement: (tag) => ({
        tag,
        dataset: {},
        style: {},
        children: [],
        append(...e) {
          this.children.push(...e);
        },
        setAttribute() {},
        addEventListener() {},
        showModal() {
          this.open = true;
        },
        querySelector: () => null,
        remove() {
          this.removido = true;
        },
        focus() {},
      }),
    };
  let reloads = 0,
    locks = 0;
  const reg = {
    scope: base,
    active: { state: "activated" },
    waiting: null,
    addEventListener() {},
    update: async () => {},
  };
  const sw = {
    register: async (url, op) => {
      requests.push({ url, ...op });
      return reg;
    },
    addEventListener: (n, f) => (handlers["sw:" + n] = f),
  };
  const location = {
      protocol,
      href: blob ? "blob:https://example.test/arquivo" : base,
      reload: () => reloads++,
    },
    navigator = {
      userAgent: ios ? "Mozilla iPhone CriOS" : "Chrome Android",
      maxTouchPoints: ios ? 5 : 1,
      standalone: standalone || undefined,
      serviceWorker: unsupported ? undefined : sw,
    };
  if (acessoNegado)
    Object.defineProperty(navigator, "serviceWorker", {
      get() {
        throw Error("SecurityError");
      },
    });
  const g = {
    isSecureContext: protocol === "https:",
    CANYONFLY_EMBUTIDO: embutido,
    matchMedia: (q) =>
      somenteFullscreen
        ? { matches: q.includes("fullscreen"), addEventListener() {} }
        : media,
    addEventListener: (n, f) => (handlers[n] = f),
  };
  const screen = {
    orientation: { type: "portrait-primary", lock: async () => locks++ },
  };
  const sandbox = vm.createContext({
    window: g,
    document: doc,
    navigator,
    location,
    screen,
    URL,
    Date,
    console,
  });
  vm.runInContext(read("jogo/pwa.js").toString(), sandbox);
  return {
    api: g.CanyonPWA,
    g,
    doc,
    handlers,
    dom,
    requests,
    reg,
    nodes,
    messages,
    get reloads() {
      return reloads;
    },
    get locks() {
      return locks;
    },
  };
}

test("Cliente registra worker no subdiretório sem aguardar para abrir o jogo; arquivo local e HTML embutido não registram", async () => {
  const a = cliente();
  assert.equal(a.requests.length, 0);
  await a.handlers.load();
  assert.equal(a.requests[0].url, base + "sw.js");
  assert.equal(a.requests[0].scope, base);
  assert.equal(a.requests[0].updateViaCache, "none");
  for (const op of [
    { protocol: "file:" },
    { embutido: true },
    { protocol: "http:" },
    { unsupported: true },
  ]) {
    const c = cliente(op);
    await c.api.registrar();
    assert.equal(c.requests.length, 0);
  }
});

test("beforeinstallprompt só abre após ação, cancelamento não instala e appinstalled não provoca reload", async () => {
  const c = cliente();
  let prompted = 0,
    prevented = 0;
  c.handlers.beforeinstallprompt({
    preventDefault: () => prevented++,
    prompt: async () => prompted++,
    userChoice: Promise.resolve({ outcome: "dismissed" }),
  });
  assert.equal(prevented, 1);
  assert.equal(prompted, 0);
  assert.equal(c.api.diagnostico().convite, true);
  await c.api.instalar();
  assert.equal(prompted, 1);
  assert.equal(c.api.diagnostico().convite, false);
  c.handlers.appinstalled();
  assert.equal(c.api.diagnostico().instalou, true);
  assert.equal(c.reloads, 0);
});

test("iPhone mostra instrução Safari/Compartilhar e modo instalado tenta paisagem sem simular instalação", async () => {
  const c = cliente({ ios: true });
  c.api.abrirAjuda();
  const texts = c.nodes[0].children.map((e) => e.textContent || "").join(" ");
  assert.match(texts, /Safari/);
  assert.match(texts, /Compartilhar/);
  assert.match(texts, /Adicionar à Tela de Início/);
  assert.equal(c.api.diagnostico().instalada, false);
  const app = cliente({ ios: true, standalone: true });
  app.dom.pointerdown();
  await Promise.resolve();
  assert.equal(app.api.diagnostico().instalada, true);
  assert.equal(app.locks, 1);
});

test("Worker novo não reinicia partida automaticamente; ação de atualizar envia comando e só então recarrega", async () => {
  const c = cliente();
  await c.api.registrar();
  c.reg.waiting = { postMessage: (m) => c.messages.push(m) };
  c.handlers["sw:controllerchange"]();
  assert.equal(c.reloads, 0);
  c.api.atualizar();
  assert.equal(c.messages[0].tipo, "CANYONFLY_ATUALIZAR");
  c.handlers["sw:controllerchange"]();
  c.handlers["sw:controllerchange"]();
  assert.equal(c.reloads, 1);
});

test("Cache recebe offline.html quando ainda não existe shell válido e mantém autenticação online", async () => {
  const w = worker({
    fetcher: async (req) =>
      new Response("login", {
        status: 401,
        headers: { "Content-Type": "text/html" },
      }),
  });
  const cache = await w.caches.open(w.nome("SHELL"));
  await cache.put(
    base + "offline.html",
    new Response("Conecte-se à internet", {
      headers: { "Content-Type": "text/html" },
    }),
  );
  let r = await w.get("./", { navigate: true });
  assert.equal(r.status, 401);
  w.setOffline(true);
  r = await w.get("./", { navigate: true });
  assert.match(await r.text(), /Conecte-se/);
});

test("HTML em blob, contexto sem permissão de worker e navegador só em tela cheia não fingem instalação", async () => {
  const blob = cliente({ blob: true, embutido: true, protocol: "blob:" });
  await blob.api.registrar();
  assert.equal(blob.requests.length, 0);
  blob.api.abrirAjuda();
  assert.ok(
    blob.nodes[0].children.some(
      (n) =>
        n.href ===
        "https://canyon-fly-jogavel-pit.contatolucasdesenv.chatgpt.site",
    ),
  );
  const negado = cliente({ acessoNegado: true });
  await negado.api.registrar();
  assert.equal(negado.requests.length, 0);
  assert.equal(negado.api.diagnostico().instalada, false);
  const tela = cliente({ somenteFullscreen: true });
  assert.equal(tela.api.diagnostico().instalada, false);
});

/* Fonte do service worker. tools/gerar-pwa.cjs emite /sw.js após o build. */
const BUILD = "3572f01fa59d9fd5";
const CORE = ["./","offline.html","manifest.webmanifest","icones/icone-192.png","icones/abertura-canyon.webp","manifest.webmanifest?v=aca9e41c55026bf3","favicon.ico?v=d484b659dff6cab2","icones/icone-32.png?v=f3b636f62edbd8d8","icones/icone-16.png?v=41f690698641738f","icones/icone-120.png?v=d80630b40165c399","icones/icone-152.png?v=82d9f1b337f7ff62","icones/icone-167.png?v=a8517184a1500675","icones/icone-180.png?v=6781d38bb2a56c7d","jogo/abertura.css?v=5d0a09049be6","jogo/pwa.js?v=e0471eb489ab","jogo/abertura.js?v=ffa13e0f314d"];
const BASE = self.registration.scope;
const PREFIX = "canyonfly-pwa:" + new URL(BASE).pathname + ":";
const SHELL = PREFIX + "shell:" + BUILD,
  RUNTIME = PREFIX + "runtime:" + BUILD;
const MAX_BYTES = 32 * 1024 * 1024,
  MAX_ARQUIVO = 8 * 1024 * 1024,
  MAX_ENTRADAS = 64;
const absoluto = (p) => new URL(p, BASE).href;
let fila = Promise.resolve();
function local(url) {
  const u = new URL(url),
    b = new URL(BASE);
  return u.origin === b.origin && u.pathname.startsWith(b.pathname);
}
function caminho(url) {
  try {
    return decodeURIComponent(
      new URL(url).pathname.slice(new URL(BASE).pathname.length),
    );
  } catch {
    return null;
  }
}
function recurso(url) {
  if (!local(url)) return false;
  const p = caminho(url);
  return (
    p === "favicon.ico" ||
    p === "manifest.webmanifest" ||
    (/^(?:icones\/.*\.(?:png|webp)|jogo\/(?:abertura\.(?:js|css)|pwa\.js)|t3d\/dist\/trolley3d\.min\.js|data\/.*\.(?:json|bin|kml)|audio\/.+)$/.test(
      p,
    ) &&
      [...new URL(url).searchParams.keys()].every((k) => k === "v"))
  );
}
function pagina(url) {
  if (!local(url)) return false;
  const p = caminho(url);
  return p === "" || p === "index.html";
}
function respostaValida(r) {
  return (
    r &&
    r.ok &&
    r.status === 200 &&
    !r.redirected &&
    r.type !== "opaque" &&
    !/no-store/i.test(r.headers.get("cache-control") || "")
  );
}
function tipoValido(url, r) {
  if (!respostaValida(r)) return false;
  const mime = r.headers.get("content-type") || "",
    p = caminho(url);
  if (p === "offline.html") return /text\/html/i.test(mime);
  if (/\.(?:png|webp|ico)$/.test(p)) return /^image\//i.test(mime);
  if (p === "manifest.webmanifest") return /json|manifest/i.test(mime);
  if (/\.(?:js|css)$/.test(p))
    return /javascript|ecmascript|text\/css|text\/plain/i.test(mime);
  return !/text\/html/i.test(mime);
}
async function grava(cache, key, r) {
  if (!tipoValido(key, r)) return false;
  const anunciado = Number(r.headers.get("content-length") || 0);
  if (anunciado > MAX_ARQUIVO) return false;
  const blob = await r.clone().blob();
  if (blob.size > MAX_ARQUIVO) return false;
  const h = new Headers(r.headers);
  h.set("x-canyonfly-bytes", String(blob.size));
  await cache.put(key, new Response(blob, { status: 200, headers: h }));
  return true;
}
async function limitaCache(cache) {
  const keys = await cache.keys(),
    L = [];
  let bytes = 0;
  for (const k of keys) {
    const r = await cache.match(k),
      n = Number(
        r.headers.get("x-canyonfly-bytes") ||
          r.headers.get("content-length") ||
          0,
      );
    L.push([k, n]);
    bytes += n;
  }
  while (L.length > MAX_ENTRADAS || bytes > MAX_BYTES) {
    const [k, n] = L.shift();
    await cache.delete(k);
    bytes -= n;
  }
}
function salvaRecurso(url, r) {
  fila = fila
    .catch(() => {})
    .then(async () => {
      try {
        const cache = await caches.open(RUNTIME);
        await cache.delete(url);
        if (await grava(cache, url, r)) await limitaCache(cache);
      } catch {
        /* quota/armazenamento privado não interrompe o jogo */
      }
    });
  return fila;
}
async function instala() {
  const cache = await caches.open(SHELL);
  await Promise.all(
    CORE.map(async (p) => {
      const url = absoluto(p);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const r = await fetch(
          new Request(url, {
            cache: "reload",
            credentials: "same-origin",
            signal: controller.signal,
          }),
        );
        if (p === "./") {
          if (
            respostaValida(r) &&
            /text\/html/i.test(r.headers.get("content-type") || "") &&
            (await r.clone().text()).includes(
              'name="canyonfly-app" content="pwa-v1"',
            )
          )
            await cache.put(absoluto("./"), r);
        } else await grava(cache, url, r);
      } catch {
        /* A próxima abertura online pode completar recursos opcionais. */
      } finally {
        clearTimeout(timer);
      }
    }),
  );
}
async function ativa() {
  for (const nome of await caches.keys())
    if (nome.startsWith(PREFIX) && nome !== SHELL && nome !== RUNTIME)
      await caches.delete(nome);
  await self.clients.claim();
}
async function buscaPagina(request) {
  const key = absoluto("./"),
    cache = await caches.open(SHELL),
    controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 4500);
  try {
    const r = await fetch(
      new Request(request, { signal: controller.signal, cache: "no-cache" }),
    );
    if (
      respostaValida(r) &&
      /text\/html/i.test(r.headers.get("content-type") || "")
    ) {
      const html = await r.clone().text();
      if (html.includes('name="canyonfly-app" content="pwa-v1"')) {
        try {
          await cache.put(key, r.clone());
        } catch {}
      }
    }
    if (r.status >= 500) throw new Error("Servidor indisponível");
    return r;
  } catch {
    const salvo =
      (await cache.match(key)) || (await cache.match(absoluto("offline.html")));
    return (
      salvo ||
      new Response(
        "CanyonFly precisa de conexão para abrir pela primeira vez.",
        {
          status: 503,
          headers: { "Content-Type": "text/plain;charset=utf-8" },
        },
      )
    );
  } finally {
    clearTimeout(timer);
  }
}
async function buscaRecurso(request, event) {
  const url = request.url,
    cache = await caches.open(RUNTIME),
    shell = await caches.open(SHELL),
    salvo = (await cache.match(url)) || (await shell.match(url)),
    imutavel = new URL(url).searchParams.has("v");
  if (imutavel && salvo) return salvo;
  try {
    const r = await fetch(request);
    if (tipoValido(url, r)) {
      event.waitUntil(salvaRecurso(url, r.clone()));
      return r;
    }
    if (r.status >= 500 && salvo) return salvo;
    return r;
  } catch {
    if (salvo) return salvo;
    throw new TypeError("Recurso ainda não disponível offline");
  }
}
self.addEventListener("install", (e) => e.waitUntil(instala()));
self.addEventListener("activate", (e) => e.waitUntil(ativa()));
self.addEventListener("message", (e) => {
  if (e.data?.tipo === "CANYONFLY_ATUALIZAR") self.skipWaiting();
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || r.headers.has("range") || !local(r.url)) return;
  if (r.mode === "navigate" && pagina(r.url)) e.respondWith(buscaPagina(r));
  else if (recurso(r.url)) e.respondWith(buscaRecurso(r, e));
});

/* Base da automação: servidor local, abertura do jogo no modo de teste, entrada real (teclado, mouse e toque) e coleta de erros. */
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { execFileSync } = require("node:child_process");
const RAIZ = path.resolve(__dirname, "../..");
function carregaPlaywright(){ try{ return require("playwright"); }catch(_){ return require(path.join(RAIZ, "t3d/node_modules/playwright")); } }
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".ico": "image/x-icon" };

/* servidor estático só em 127.0.0.1; porta: --porta ou PORTA (padrão 8122) */
function servidor(porta){
  return new Promise((ok, no) => {
    const s = http.createServer((q, r) => {
      let f; try{ f = path.normalize(path.join(RAIZ, decodeURIComponent(new URL(q.url, "http://x").pathname))); }catch(_){ r.writeHead(400).end(); return; }
      if(f !== RAIZ && !f.startsWith(RAIZ + path.sep)){ r.writeHead(403).end(); return; }
      if(f === RAIZ || q.url.split("?")[0].endsWith("/")) f = path.join(f, "index.html");
      fs.stat(f, (e, st) => { if(e || !st.isFile()){ r.writeHead(404).end(); return; } r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream", "content-length": st.size, "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); });
    });
    s.on("error", no); s.listen(porta, "127.0.0.1", () => ok(s));
  });
}
class FalhaRoteiro extends Error {}                                   // o roteiro não conseguiu montar a situação: não é erro do jogo
const commit = () => { try{ const g = (...a) => execFileSync("git", a, { cwd: RAIZ, encoding: "utf8" }).trim(); return g("rev-parse", "--short", "HEAD") + (g("status", "--porcelain", "--", "t3d/src") ? "+alterações" : ""); }catch(_){ return null; } };

async function abrir({ porta = 8122, toque = false, largura = toque ? 844 : 1280, altura = toque ? 390 : 720, qualidade = "baixa", semente = 22, personagem = "pit", passoFixo = true } = {}){
  const { chromium } = carregaPlaywright(), s = await servidor(porta), t0 = Date.now(); let b;
  try{
    b = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const ctx = await b.newContext({ viewport: { width: largura, height: altura }, hasTouch: toque, isMobile: toque, deviceScaleFactor: 1, serviceWorkers: "block" });
    const p = await ctx.newPage(), erros = [], anota = (tipo, texto) => { const t = String(texto).slice(0, 600), e = erros.find(x => x.tipo === tipo && x.texto === t); if(e) e.vezes++; else erros.push({ tipo, texto: t, vezes: 1 }); };
    p.on("pageerror", e => anota("exceção", e.stack || e.message));
    p.on("console", m => { if(m.type() === "error" || (m.type() === "warning" && /^CanyonFly \[|shader|WebGL: INVALID/i.test(m.text()) && !/KHR_parallel_shader_compile/.test(m.text()))) anota("console." + m.type(), m.text()); });
    p.on("response", r => { if(r.status() >= 400) anota("http", r.status() + " " + r.url().replace(/^https?:\/\/[^/]+/, "")); });
    p.on("crash", () => anota("queda", "a aba caiu"));
    await p.goto(`http://127.0.0.1:${porta}/?teste=1&semente=${semente}&q=${qualidade}&modo=${toque ? "toque" : "teclado"}`);
    await p.waitForTimeout(500); if(toque) await p.tap("#escolher-personagem"); else await p.click("#escolher-personagem");
    await p.waitForFunction(() => window.__teste && !document.getElementById("inicio"), null, { timeout: 240000 }).catch(() => { throw new FalhaRoteiro("O jogo não abriu em 240 s: " + JSON.stringify(erros)); });
    const cartao = p.locator(`[data-personagem="${personagem}"]`); await cartao.scrollIntoViewIfNeeded(); if(toque) await cartao.tap(); else await cartao.click();
    await p.waitForFunction(() => !__teste.mundo.selecionandoInicial, null, { timeout: 60000 });
    if(passoFixo) await p.evaluate(() => __teste.passoFixo(true));
    const cdp = await ctx.newCDPSession(p), dedos = new Map();
    const envia = (type) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [...dedos].map(([id, d]) => ({ id, x: d.x, y: d.y })) });
    const J = {
      p, ctx, b, erros, toque, aberturaS: (Date.now() - t0) / 1000,
      t: (f, a) => p.evaluate(f, a),
      estado: () => p.evaluate(() => __teste.estado()),
      /* deixa o jogo andar `seg` segundos de jogo em passos fixos de 1/20 s; entre os blocos o navegador respira (cargas, promessas) */
      async passa(seg, { dt = .05, bloco = 10, aoBloco } = {}){ let n = Math.max(1, Math.round(seg / dt)); while(n > 0){ const k = Math.min(n, bloco); await p.evaluate(([k, dt]) => __teste.avanca(k, dt, { desenha: false }), [k, dt]); n -= k; if(aoBloco && await aoBloco() === false) return false; } return true; },
      async ate(cond, maxSeg, { arg, bloco = 10, antes } = {}){ for(let s = 0; s <= maxSeg; s += bloco * .05){ if(await p.evaluate(cond, arg)) return true; if(antes) await antes(); await J.passa(bloco * .05, { bloco }); } return !!(await p.evaluate(cond, arg)); },
      async tecla(k, seg = .1){ await p.keyboard.down(k); await J.passa(seg); await p.keyboard.up(k); await J.passa(.05); },
      segura: k => p.keyboard.down(k), solta: k => p.keyboard.up(k),
      async arrasta(x0, y0, x1, y1, n = 6){ await p.mouse.move(x0, y0); await p.mouse.down(); for(let i = 1; i <= n; i++){ await p.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await J.passa(.05); } await p.mouse.up(); },
      /* toque real (eventos do navegador, vários dedos ao mesmo tempo) */
      async dedo(id, x, y){ const novo = !dedos.has(id); dedos.set(id, { x, y }); await envia(novo ? "touchStart" : "touchMove"); },
      async tiraDedo(id){ dedos.delete(id); await envia("touchEnd"); },
      async centro(sel){ const r = await p.locator(sel).first().boundingBox(); if(!r) throw new FalhaRoteiro("Não está na tela: " + sel); return [r.x + r.width / 2, r.y + r.height / 2]; },
      async toca(sel, seg = .15, id = 9){ const [x, y] = await J.centro(sel); await J.dedo(id, x, y); await J.passa(seg); await J.tiraDedo(id); await J.passa(.05); }
    };
    J.fecha = async () => { await b.close().catch(() => {}); await new Promise(r => { s.close(r); s.closeAllConnections?.(); }); };
    return J;
  }catch(e){ if(b) await b.close().catch(() => {}); s.close(); s.closeAllConnections?.(); throw e; }
}
function argumentos(v){ const o = { _: [] }; for(let i = 0; i < v.length; i++){ if(v[i].startsWith("--")){ const [k, ...r] = v[i].slice(2).split("="); o[k] = r.length ? r.join("=") : v[i + 1] !== undefined && !v[i + 1].startsWith("--") ? v[++i] : true; } else o._.push(v[i]); } return o; }
module.exports = { RAIZ, abrir, servidor, FalhaRoteiro, commit, argumentos, carregaPlaywright };

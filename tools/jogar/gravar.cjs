#!/usr/bin/env node
/* GRAVADOR quadro a quadro com tempo fixo: cada quadro avança 1/fps s de jogo, demore o que demorar.
   node tools/jogar/gravar.cjs <nome> [--seg 4] [--fps 30] [--largura 1920] [--altura 1080] [--q alta] [--formato jpeg|png] [--semente 22] [--porta 8122]
     --lugar cidade | --lugar x,z[,yaw]   --hora 10   --clima dia   --forma (Pit transformado)   --aquece 2 (segundos de jogo antes de gravar)
     --teclas "ArrowUp:0-3,Space:1-1.2" (teclado real, em segundos do clipe)   --hud (grava a tela inteira, com o HUD; mais lento)
     --camera dist,altura,graus | --camera x,y,z,ax,ay,az (fixa no mundo, para antes/depois)   --quadros pasta (guarda os quadros)
   Saída: docs/videos/<nome>.mp4 (fora do Git) e JSON com o tempo por quadro. */
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { spawnSync } = require("node:child_process"), { RAIZ, abrir, commit, argumentos } = require("./lib.cjs");
const numeros = (s, nome, ...qtd) => { const v = String(s).split(",").map(Number); if(!qtd.includes(v.length) || !v.every(Number.isFinite)) throw new Error("--" + nome + " inválido: " + s); return v; };
(async () => {
  const a = argumentos(process.argv.slice(2)), nome = a._[0]; if(!nome || !/^[\w-]+$/.test(nome)) throw new Error("Uso: gravar.cjs <nome> [opções] (veja o topo do arquivo)");
  const fps = +(a.fps || 30), seg = +(a.seg || 4), L = +(a.largura || 1920), H = +(a.altura || 1080), png = a.formato === "png", ext = png ? "png" : "jpg", n = Math.round(seg * fps); if(!(fps >= 20 && fps <= 120 && n > 0)) throw new Error("fps de 20 a 120 e duração positiva");
  const cam = a.camera && numeros(a.camera, "camera", 3, 6), lugar = a.lugar && (/^-?[\d.]+,/.test(a.lugar) ? numeros(a.lugar, "lugar", 2, 3) : a.lugar);
  const teclas = a.teclas ? String(a.teclas).split(",").map(t => { const m = /^(\w+):([\d.]+)-([\d.]+)$/.exec(t); if(!m) throw new Error("--teclas inválido: " + t); return { k: m[1], de: +m[2], ate: +m[3] }; }) : [];
  const pasta = a.quadros ? path.resolve(String(a.quadros)) : fs.mkdtempSync(path.join(os.tmpdir(), "canyonfly-quadros-")); fs.mkdirSync(pasta, { recursive: true }); for(const f of fs.readdirSync(pasta)) if(/^q\d{5}\.(jpg|png)$/.test(f)) fs.unlinkSync(path.join(pasta, f));
  const J = await abrir({ porta: +(a.porta || process.env.PORTA || 8122), largura: L, altura: H, qualidade: a.q || "alta", semente: +(a.semente ?? 22) }); let tempos = [], tela;
  try{
    await J.t(({ lugar, hora, clima }) => { const T = __teste; if(Array.isArray(lugar)) T.ir({ x: lugar[0], z: lugar[1], yaw: lugar[2] }); else if(lugar) T.ir(lugar); if(clima) T.clima(clima); if(hora !== null) T.hora(hora); }, { lugar: lugar || null, hora: a.hora === undefined ? null : +a.hora, clima: a.clima || null });
    if(a.forma){ await J.tecla("KeyJ"); if(!await J.ate(() => __teste.estado().transformado, 6)) throw new Error("O Pit não transformou"); } await J.passa(+(a.aquece || 2));
    await J.t(cam => { if(cam) __teste.camera(cam.length === 3 ? { distM: cam[0], alturaM: cam[1], graus: cam[2] } : { x: cam[0], y: cam[1], z: cam[2], alvo: cam.slice(3) }); }, cam || null);
    /* resolução cheia: o jogo adapta sozinho a densidade ao desempenho; aqui ela precisa ficar fixa */
    const fixa = () => J.t(([L, H]) => { const R = __teste.mundo.renderer, c = R.domElement; if(c.width !== L || c.height !== H){ R.setPixelRatio(L / c.clientWidth); } return [c.width, c.height]; }, [L, H]);
    await J.t(() => { __teste.mundo.H.resolucao?.("alta"); }); await fixa(); await J.t(() => __teste.avanca(1, 1 / 1000)); tela = await fixa(); const presas = new Set();
    for(let i = 0; i < n; i++){
      const s = i / fps; for(const t of teclas){ if(s >= t.de && s < t.ate && !presas.has(t)){ presas.add(t); await J.segura(t.k); } else if(s >= t.ate && presas.has(t)){ presas.delete(t); await J.solta(t.k); } }
      const t0 = performance.now(), arq = path.join(pasta, "q" + String(i).padStart(5, "0") + "." + ext);
      if(a.hud){ await J.t(dt => __teste.avanca(1, dt), 1 / fps); await J.p.screenshot({ path: arq, type: png ? "png" : "jpeg", ...(png ? {} : { quality: 92 }), timeout: 60000 }); }
      else { const d = await J.t(o => __teste.quadro(o), { dt: 1 / fps, tipo: png ? "image/png" : "image/jpeg", qualidade: .92 }); fs.writeFileSync(arq, Buffer.from(d.slice(d.indexOf(",") + 1), "base64")); }
      tempos.push(performance.now() - t0);
    }
    for(const t of presas) await J.solta(t.k); tela = await J.t(() => { const c = __teste.mundo.renderer.domElement; return [c.width, c.height]; });
  }finally{ await J.fecha(); }
  const saida = path.join(RAIZ, "docs/videos", nome + ".mp4"); fs.mkdirSync(path.dirname(saida), { recursive: true });
  const f = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(pasta, "q%05d." + ext), "-vf", `scale=${L}:${H}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", String(fps), "-movflags", "+faststart", saida], { encoding: "utf8" }); if(f.status !== 0) throw new Error("ffmpeg: " + (f.stderr || f.error));
  const o = [...tempos].sort((x, y) => x - y), media = tempos.reduce((x, y) => x + y, 0) / n;
  console.log(JSON.stringify({ video: saida, commit: commit(), quadros: n, fps, segundos: n / fps, canvas: tela, msPorQuadro: { media: Math.round(media), mediana: Math.round(o[n >> 1]), p95: Math.round(o[Math.floor(n * .95)]), maximo: Math.round(o[n - 1]) }, gravacaoS: +(media * n / 1000).toFixed(1), quadrosEm: a.quadros ? pasta : null, errosConsole: J.erros }, null, 1));
  if(!a.quadros) fs.rmSync(pasta, { recursive: true, force: true });
})().catch(e => { console.error(e.stack || e); process.exit(2); });

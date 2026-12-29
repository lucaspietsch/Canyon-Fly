#!/usr/bin/env node
/* node tools/jogar/jogar.cjs <roteiro> [--saida pasta] [--porta 8122] [--q baixa|media|alta] [--semente 22]      (sem roteiro: lista)
   Antes, com o código atual: cd t3d && npm run build (a build altera index.html, sw.js e t3d/dist; não commitar).
   Um roteiro por execução. JSON na saída padrão e em <saida>/<roteiro>/resultado.json. Código: 0 passou · 1 o jogo falhou · 2 o roteiro falhou */
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { abrir, FalhaRoteiro, commit, argumentos } = require("./lib.cjs"), { roteiros } = require("./roteiros.cjs");
(async () => {
  const a = argumentos(process.argv.slice(2)), nome = a._[0], def = roteiros[nome];
  if(!def){ console.log("Roteiros:\n" + Object.entries(roteiros).map(([k, v]) => "  " + k.padEnd(15) + v.texto).join("\n")); process.exit(nome ? 2 : 0); }
  const pasta = path.join(path.resolve(String(a.saida || path.join(os.tmpdir(), "canyonfly-jogar"))), nome); fs.rmSync(pasta, { recursive: true, force: true }); fs.mkdirSync(pasta, { recursive: true });
  const out = { roteiro: nome, texto: def.texto, commit: commit(), data: new Date().toISOString(), entrada: def.toque ? "toque 844x390" : "teclado e mouse 1280x720", resultado: "passou", verificacoes: [], falhaDoRoteiro: null, errosConsole: [], errosDoJogo: [], notas: [], prints: [] }, t0 = Date.now(); let J = null, n = 0;
  const R = {
    confere(nome, ok, detalhe){ out.verificacoes.push({ nome, ok: !!ok, ...(detalhe === undefined ? {} : { detalhe: String(detalhe).slice(0, 700) }) }); return !!ok; },
    precisa(c, texto){ if(!c) throw new FalhaRoteiro(texto); return c; }, nota: t => out.notas.push(String(t).slice(0, 1500)),
    async print(q){ const f = path.join(pasta, String(++n).padStart(2, "0") + "-" + q + ".png"); await J.t(() => { if(__teste.estado().passoFixo) __teste.avanca(1, .001); }).catch(() => {}); await J.p.screenshot({ path: f, timeout: 60000 }); out.prints.push(f); return f; }
  };
  try{
    J = await abrir({ porta: +(a.porta || process.env.PORTA || 8122), toque: !!def.toque, qualidade: a.q || "baixa", semente: +(a.semente ?? 22) }); out.aberturaS = +J.aberturaS.toFixed(1);
    await def.roda(J, R);
  }catch(e){ out.falhaDoRoteiro = String(e instanceof FalhaRoteiro ? e.message : e.stack || e).slice(0, 1500); if(J) await R.print("falha-do-roteiro").catch(() => {}); }
  if(J){ out.errosConsole = J.erros; const e = await J.estado().catch(() => null); if(e){ out.errosDoJogo = e.erros; if(e.andando) R.confere("termina acima do terreno", !e.abaixoDoTerreno); } await J.fecha(); }
  const ruins = out.errosConsole.filter(e => e.tipo !== "http"); if(J) R.confere("sem erros no console", !ruins.length && !out.errosDoJogo.length, ruins.map(e => e.texto.split("\n")[0]).concat(out.errosDoJogo.map(e => e.origem + ": " + e.msg)).join(" | "));
  out.duracaoS = +((Date.now() - t0) / 1000).toFixed(1); out.resultado = out.falhaDoRoteiro ? "roteiro falhou" : out.verificacoes.every(v => v.ok) ? "passou" : "jogo falhou";
  const s = JSON.stringify(out, null, 1); fs.writeFileSync(path.join(pasta, "resultado.json"), s); console.log(s); process.exit(out.falhaDoRoteiro ? 2 : out.resultado === "passou" ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });

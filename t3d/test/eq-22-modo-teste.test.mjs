/* Modo de teste: precisa ficar desligado em qualquer lugar que não seja localhost com ?teste=1, e não pode tocar no save real. */
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import { modoTesteLiberado } from "../src/mundo/teste/porta.js"; import { protegeSave } from "../src/mundo/teste/guarda-save.js";
import { criarSemente } from "../src/mundo/teste/semente.js"; import { criarRelogioFixo } from "../src/mundo/teste/relogio.js"; import { criarModoTeste } from "../src/mundo/teste/index.js";

function janela(url, save = {}){
  class Storage { constructor(o = {}){ Object.defineProperty(this, "d", { value: new Map(Object.entries(o)) }); } getItem(k){ return this.d.has(k) ? this.d.get(k) : null; } setItem(k, v){ this.d.set(String(k), String(v)); } removeItem(k){ this.d.delete(k); } clear(){ this.d.clear(); } key(i){ return [...this.d.keys()][i] ?? null; } get length(){ return this.d.size; } }
  const u = new URL(url), fila = new Map(); let id = 0;
  const w = { Storage, localStorage: new Storage(save), sessionStorage: new Storage(), Math: { random: () => .5, imul: Math.imul }, Date: { now: () => 1e12 }, performance: { now: () => 1000 }, location: { protocol: u.protocol, hostname: u.hostname, search: u.search },
    requestAnimationFrame: (f) => { fila.set(++id, f); return id; }, cancelAnimationFrame: (i) => fila.delete(i), setTimeout: (f) => { fila.set(++id, f); return id; }, clearTimeout: (i) => fila.delete(i), setInterval: (f) => { fila.set(++id, f); return id; }, clearInterval: (i) => fila.delete(i) };
  return { w, fila, disco: w.localStorage.d };
}
const FECHADAS = ["https://canyonfly.exemplo.com/?teste=1", "http://localhost.exemplo.com/?teste=1", "http://127.0.0.1.exemplo.com/?teste=1", "http://192.168.0.5/?teste=1", "http://0.0.0.0/?teste=1", "file:///jogo/index.html?teste=1",
  "http://localhost/", "http://127.0.0.1/?teste=0", "http://localhost/?teste=true", "http://localhost/?teste=1&teste=1", "http://localhost/?teste=11", "http://localhost/?Teste=1", "http://localhost/#teste=1"];

test("a porta só abre em localhost ou 127.0.0.1 com exatamente um teste=1", () => {
  for(const u of ["http://localhost:8122/?teste=1", "http://127.0.0.1/?q=baixa&teste=1", "https://localhost/?teste=1&semente=3"]) assert.equal(modoTesteLiberado(new URL(u)), true, u);
  for(const u of FECHADAS) assert.equal(modoTesteLiberado(new URL(u)), false, u);
  assert.equal(modoTesteLiberado(null), false); assert.equal(modoTesteLiberado(undefined), false);
});

test("versão publicada: nada é criado, exposto nem trocado", () => {
  for(const u of FECHADAS){
    const { w } = janela(u), chaves = Object.keys(w), antes = { ...w }, r = w.Math.random, n = w.performance.now, d = w.Date.now, s = w.Storage.prototype.setItem;
    assert.equal(criarModoTeste({ get ciclo(){ throw new Error("não pode nem ler o mundo"); } }, w), null, u);
    assert.deepEqual(Object.keys(w), chaves); for(const k of chaves) assert.equal(w[k], antes[k], k);
    assert.equal(w.__teste, undefined); assert.equal(w.Math.random, r); assert.equal(w.performance.now, n); assert.equal(w.Date.now, d); assert.equal(w.Storage.prototype.setItem, s);
  }
});

test("no jogo: import do modo de teste vem primeiro e há uma única chamada", async () => {
  const s = await readFile(new URL("../src/mundo/index.js", import.meta.url), "utf8");
  assert.match(s.match(/^import .*$/m)[0], /"\.\/teste\/index\.js"/); assert.equal(s.match(/criarModoTeste\(/g).length, 1);
});

test("save: o teste lê o save real, mas gravar, apagar e limpar ficam em memória", () => {
  const { w, disco } = janela("http://localhost/?teste=1", { save: "ouro", outro: "x" }), g = protegeSave(w), L = w.localStorage;
  assert.equal(L.getItem("save"), "ouro"); L.setItem("save", 7); L.setItem("novo", "1"); L.removeItem("outro");
  assert.equal(L.getItem("save"), "7"); assert.equal(L.getItem("outro"), null); assert.equal(L.length, 2); assert.equal(L.key(1), "novo");
  assert.deepEqual(g.memoria(), { save: "7", novo: "1", outro: null }); L.clear(); assert.equal(L.length, 0);
  assert.deepEqual([...disco], [["save", "ouro"], ["outro", "x"]]);
  w.sessionStorage.setItem("s", "1"); assert.equal(w.sessionStorage.getItem("s"), "1"); assert.equal(w.sessionStorage.length, 1);
  g.desfaz(); assert.equal(L.getItem("save"), "ouro"); L.setItem("save", "z"); assert.equal(disco.get("save"), "z");
});

test("semente: repete a sequência e devolve o Math.random original", () => {
  const original = () => .25, alvo = { random: original }, s = criarSemente(alvo), cinco = () => Array.from({ length: 5 }, () => alvo.random());
  s.fixa(22); const a = cinco(); s.fixa(22); assert.deepEqual(cinco(), a); s.fixa(23); assert.notDeepEqual(cinco(), a);
  assert.ok(a.every(v => v >= 0 && v < 1) && new Set(a).size === 5); assert.equal(s.atual, 23); assert.throws(() => s.fixa("abc"));
  s.fixa(null); assert.equal(alvo.random, original); assert.equal(s.atual, null);
});

test("relógio fixo: quadros e temporizadores só andam com avanca, na ordem, e voltam ao navegador", () => {
  const { w, fila } = janela("http://localhost/?teste=1"), r = criarRelogioFixo(w), log = []; let q = 0;
  const quadro = (t) => { q++; log.push("q" + Math.round(t - 1000)); w.requestAnimationFrame(quadro); }; w.requestAnimationFrame(quadro); w.setTimeout(() => log.push("antes"), 15);
  assert.equal(fila.size, 2); r.liga(); assert.equal(fila.size, 0, "o que estava pendente sai do navegador");
  w.setTimeout(() => { log.push("b"); w.setTimeout(() => log.push("c"), 5); }, 25); const i = w.setInterval(() => log.push("i"), 20), x = w.setTimeout(() => log.push("nunca"), 5); w.clearTimeout(x);
  const d0 = w.Date.now(); r.avanca(20); assert.deepEqual(log, ["antes", "i", "q20"]); assert.equal(w.performance.now(), 1020); assert.equal(w.Date.now() - d0, 20);
  r.avanca(20); assert.deepEqual(log, ["antes", "i", "q20", "b", "c", "i", "q40"]); w.clearInterval(i); r.avanca(20); assert.equal(q, 3); assert.deepEqual(log.slice(-2), ["q40", "q60"], "intervalo cancelado não volta"); assert.equal(r.quadros, 3);
  r.desliga(); assert.equal(r.ligado, false); assert.equal(fila.size, 1, "o quadro volta ao navegador"); assert.equal(w.performance.now(), 1060, "o tempo não volta para trás");
  const f = [...fila.values()][0]; fila.clear(); f(1000); assert.equal(q, 4); assert.equal(fila.size, 1);
});

test("liberado: expõe a API completa e desliga() tira tudo", () => {
  const { w, disco } = janela("http://127.0.0.1/?teste=1&semente=5", { save: "a" }), andar = { camLivre(){} }, M = { H: { andarMod: andar }, renderer: {}, ui: { style: {} }, status: { dano: () => 9, cura(){} } }, dano = M.status.dano, original = w.Math.random;
  const T = criarModoTeste(M, w); assert.equal(w.__teste, T); assert.equal(T.semente(), 5); assert.notEqual(w.Math.random, original);
  for(const n of ["lugares", "ir", "hora", "clima", "missao", "chefao", "invencibilidade", "posicao", "abaixoDoTerreno", "estado", "fps", "interacoes", "camera", "quadro", "semente", "passoFixo", "avanca", "hud", "gravacoesRetidas", "desliga"]) assert.equal(typeof T[n], "function", n);
  assert.equal(T.invencibilidade(true), true); assert.equal(M.status.dano(50), 0); assert.throws(() => T.avanca(1, .2)); assert.equal(T.passoFixo(true), true); assert.equal(T.avanca(3), 3);
  w.localStorage.setItem("save", "b"); assert.deepEqual(T.gravacoesRetidas(), ["save"]);
  T.desliga(); assert.equal(w.__teste, undefined); assert.equal(M.status.dano, dano); assert.equal(w.Math.random, original); assert.equal(disco.get("save"), "a");
});

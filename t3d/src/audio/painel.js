import { canyonAudio } from "./engine.js";
const ROTULOS = {
  geral: "Volume geral",
  musica: "Música",
  propulsores: "Propulsores",
  voo: "Voo",
  aceleracao: "Aceleração",
  mach3: "Mach 3",
  som: "Barreira do som",
  transformacoes: "Transformações",
  poderes: "Poderes",
  enxame: "Enxame",
  microdrones: "Microdrones",
  hacking: "Hacking",
  ambiente: "Ambiente natural",
  entidades: "Entidades e veículos",
  interface: "Interface",
  reverb: "Reverberação",
  dinamica: "Intensidade dinâmica",
};
const cssBotao =
  "min-height:40px;background:#243b32;border:1px solid #bdab64;border-radius:8px;color:#fff;padding:6px 10px;cursor:pointer";
export function painelAudio(pai) {
  const A = canyonAudio(),
    d = document.createElement("details");
  d.dataset.cfAudio = "";
  const summary = document.createElement("summary");
  summary.textContent = "Áudio";
  summary.style.cssText = cssBotao;
  d.append(summary);
  pai.append(d);
  const mute = document.createElement("label"),
    check = document.createElement("input");
  check.type = "checkbox";
  check.checked = A.c.mudo;
  check.onchange = () => A.configura({ mudo: check.checked });
  mute.append(check, " Silenciar todos os sons");
  d.append(mute);
  const controles = [];
  for (const [k, nome] of Object.entries(ROTULOS)) {
    const l = document.createElement("label"),
      r = document.createElement("input"),
      v = document.createElement("output");
    l.style.cssText = "display:block;margin:10px 0";
    r.type = "range";
    r.min = 0;
    r.max = 1;
    r.step = 0.01;
    r.value = A.c[k];
    r.setAttribute("aria-label", nome);
    r.style.cssText = "width:100%;min-height:38px;touch-action:pan-y";
    v.textContent = Math.round(A.c[k] * 100) + "%";
    r.oninput = () => {
      A.desbloqueia();
      A.configura({ [k]: Number(r.value) });
      v.textContent = Math.round(r.value * 100) + "%";
    };
    l.append(nome + " ", v, r);
    d.append(l);
    controles.push({ k, r, v });
  }
  const avancado = document.createElement("details");
  avancado.dataset.cfAudioAvancado = "";
  const titulo = document.createElement("summary");
  titulo.textContent = "Avançado e diagnóstico";
  avancado.append(titulo);
  const label = document.createElement("label"),
    som = document.createElement("input");
  som.type = "number";
  som.min = 300;
  som.max = 370;
  som.value = A.c.velocidadeSom;
  som.style.width = "65px";
  som.setAttribute(
    "aria-label",
    "Velocidade de referência do som em metros por segundo",
  );
  som.onchange = () => {
    A.configura({ velocidadeSom: Number(som.value) });
    som.value = A.c.velocidadeSom;
  };
  label.append("Barreira do som (m/s) ", som);
  avancado.append(label);
  const bt = document.createElement("button");
  bt.type = "button";
  bt.style.cssText = cssBotao;
  bt.textContent = "Testar os 33 áudios";
  bt.onclick = () => abreDiagnosticoAudio(A);
  avancado.append(bt);
  d.append(avancado);
  d.addEventListener("pointerdown", (e) => e.stopPropagation());
  d.addEventListener("keydown", (e) => e.stopPropagation());
  d.addEventListener("toggle", () => {
    if (!d.open) return;
    check.checked = A.c.mudo;
    for (const { k, r, v } of controles) {
      r.value = A.c[k];
      v.textContent = Math.round(A.c[k] * 100) + "%";
    }
  });
  return d;
}
export function abreDiagnosticoAudio(A = canyonAudio()) {
  if (document.querySelector("[data-cf-audio-diagnostico]")) return;
  const d = document.createElement("div");
  d.dataset.cfAudioDiagnostico = "";
  d.setAttribute("role", "dialog");
  d.setAttribute("aria-modal", "true");
  d.setAttribute("aria-label", "Diagnóstico de áudio");
  d.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;background:#101b19fa;color:#f4efd9;font:13px system-ui;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:8px;pointer-events:auto";
  const topo = document.createElement("div"),
    status = document.createElement("output"),
    close = document.createElement("button");
  close.type = "button";
  close.textContent = "Fechar diagnóstico";
  close.style.cssText = cssBotao;
  topo.append(close, status);
  d.append(topo);
  const ajuda = document.createElement("small");
  ajuda.textContent =
    "Testes usam as mesmas preferências do jogo. Arquivos são decodificados somente ao testar. Fechar encerra os testes.";
  d.append(ajuda);
  const scroll = document.createElement("div");
  scroll.style.cssText = "overflow:auto;flex:1;touch-action:pan-x pan-y";
  const table = document.createElement("table");
  table.style.cssText =
    "border-collapse:collapse;min-width:1000px;width:100%;text-align:left";
  scroll.append(table);
  d.append(scroll);
  const head = document.createElement("tr");
  for (const texto of [
    "Nº / Nome real",
    "Duração / formato",
    "Carregamento",
    "Categoria",
    "Teste",
    "Volume individual",
    "Loop",
  ]) {
    const th = document.createElement("th");
    th.textContent = texto;
    th.style.padding = "8px";
    head.append(th);
  }
  table.append(head);
  const linhas = [];
  for (const m of A.diagnostico().arquivos) {
    const tr = document.createElement("tr");
    tr.style.borderTop = "1px solid #456052";
    const tds = Array.from({ length: 7 }, () => {
      const td = document.createElement("td");
      td.style.padding = "6px";
      tr.append(td);
      return td;
    });
    tds[0].textContent = String(m.id).padStart(2, "0") + " · " + m.nomeReal;
    tds[1].textContent = m.duracao.toFixed(3) + " s · " + m.formato;
    tds[3].textContent = m.categoria;
    const loop = document.createElement("input");
    loop.type = "checkbox";
    loop.checked = m.loop;
    loop.setAttribute("aria-label", "Testar loop " + m.id);
    loop.onchange = () => {
      if (A.vozes.has("teste:" + m.id)) {
        A.paraTeste(m.id);
        A.teste(m.id, { loop: loop.checked });
      }
    };
    tds[6].append(loop);
    for (const [rot, fn] of [
      ["Reproduzir", () => A.teste(m.id, { loop: loop.checked })],
      ["Pausar", () => A.pausaTeste(m.id)],
      ["Parar", () => A.paraTeste(m.id)],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = rot;
      b.style.cssText = cssBotao;
      b.onclick = fn;
      tds[4].append(b);
    }
    const vol = document.createElement("input");
    vol.type = "range";
    vol.min = 0;
    vol.max = 1;
    vol.step = 0.01;
    vol.value = A.c.arquivos[m.id] ?? 1;
    vol.setAttribute("aria-label", "Volume do arquivo " + m.id);
    vol.oninput = () =>
      A.configura({ arquivos: { [m.id]: Number(vol.value) } });
    tds[5].append(vol);
    linhas.push({ id: m.id, td: tds[2] });
    table.append(tr);
  }
  function atualiza() {
    const s = A.diagnostico();
    status.textContent =
      " " +
      s.motor +
      " · " +
      (s.cacheBytes / 1048576).toFixed(1) +
      " MiB em cache · " +
      s.ambiente +
      " · Ativos: " +
      (s.vozes
        .map((v) => String(v.id).padStart(2, "0") + " [" + v.chave + "]")
        .join(", ") || "nenhum") +
      (s.erro ? " · " + s.erro : "");
    for (const l of linhas) {
      l.td.textContent =
        s.arquivos.find((x) => x.id === l.id).estado +
        (s.vozes.some((v) => v.id === l.id) ? " · tocando" : "");
    }
  }
  const sai = A.assina(atualiza),
    escape = (e) => {
      if (e.code === "Escape") {
        e.preventDefault();
        fecha();
      }
    };
  function fecha() {
    sai();
    document.removeEventListener("keydown", escape, true);
    for (let i = 1; i <= 33; i++) A.paraTeste(i);
    d.remove();
  }
  close.onclick = fecha;
  d.addEventListener("pointerdown", (e) => e.stopPropagation());
  d.addEventListener("keydown", (e) => e.stopPropagation());
  document.addEventListener("keydown", escape, true);
  document.body.append(d);
  atualiza();
  close.focus();
}

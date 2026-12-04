// Preferências do manche independentes do layout e das missões.
export const PILOTAGEM_CHAVE = "canyonfly:pilotagem:v1";
export const PILOTAGEM_PADRAO = {
  convencional: false,
  vertical: 1,
  horizontal: 1,
  curvas: 1,
  zonaMorta: 0.12,
  suavizacao: 0.25,
  rolagemMax: 40,
  rolagemSuavizacao: 0.22,
  rolagemRetorno: 5,
  pitchIntensidade: 0.65,
  aeroSuavizacao: 0.28,
};
export function saneiaPilotagem(a = {}) {
  const r = { ...PILOTAGEM_PADRAO };
  r.convencional = a.convencional === true;
  for (const [k, l, h] of [
    ["vertical", 0.25, 2],
    ["horizontal", 0.25, 2],
    ["curvas", 0.25, 2],
    ["zonaMorta", 0.02, 0.4],
    ["suavizacao", 0, 1],
    ["rolagemMax", 0, 45],
    ["rolagemSuavizacao", 0.05, 1],
    ["rolagemRetorno", 1, 12],
    ["pitchIntensidade", 0, 1.5],
    ["aeroSuavizacao", 0.05, 1],
  ])
    if (Number.isFinite(a[k])) r[k] = Math.max(l, Math.min(h, a[k]));
  return r;
}
export function lePilotagem() {
  try {
    return saneiaPilotagem(
      JSON.parse(localStorage.getItem(PILOTAGEM_CHAVE)) || {},
    );
  } catch (_) {
    return { ...PILOTAGEM_PADRAO };
  }
}
export function salvaPilotagem(a) {
  const p = saneiaPilotagem(a);
  try {
    localStorage.setItem(PILOTAGEM_CHAVE, JSON.stringify(p));
    return true;
  } catch (_) {
    return false;
  }
}
export function painelPilotagem(
  host,
  { le = lePilotagem, muda = (a) => salvaPilotagem(a) } = {},
) {
  const box = document.createElement("fieldset");
  box.dataset.pilotagem = "";
  const title = document.createElement("legend");
  title.textContent = "Controles · Pilotagem aérea";
  box.append(title);
  box.style.cssText =
    "display:grid;gap:8px;border:1px solid #8a9a3b;border-radius:9px;padding:10px";
  const p = le(),
    label = document.createElement("label");
  label.textContent = "Eixo vertical ";
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Eixo vertical");
  for (const [v, t] of [
    ["aeronautico", "Aeronáutico: puxar para subir"],
    ["convencional", "Convencional: empurrar para subir"],
  ])
    select.add(new Option(t, v));
  select.value = p.convencional ? "convencional" : "aeronautico";
  select.onchange = () => {
    muda({ ...le(), convencional: select.value === "convencional" });
  };
  label.append(select);
  box.append(label);
  for (const [k, t, min, max, step] of [
    ["vertical", "Sensibilidade vertical", 0.25, 2, 0.05],
    ["horizontal", "Sensibilidade horizontal", 0.25, 2, 0.05],
    ["curvas", "Sensibilidade de curvas", 0.25, 2, 0.05],
    ["zonaMorta", "Zona morta", 0.02, 0.4, 0.01],
    ["suavizacao", "Suavização aérea", 0, 1, 0.05],
    ["rolagemMax", "Rolagem máxima (graus)", 0, 45, 1],
    ["rolagemSuavizacao", "Suavização da rolagem (s)", 0.05, 1, 0.01],
    ["rolagemRetorno", "Velocidade de retorno neutro", 1, 12, 0.5],
    ["pitchIntensidade", "Intensidade da inclinação vertical", 0, 1.5, 0.05],
    ["aeroSuavizacao", "Suavização da postura aerodinâmica (s)", 0.05, 1, 0.01],
  ]) {
    const l = document.createElement("label");
    l.textContent = t;
    const input = document.createElement("input");
    input.type = "range";
    Object.assign(input, { min, max, step, value: p[k] });
    input.setAttribute("aria-label", t);
    const out = document.createElement("output");
    out.textContent = p[k];
    input.oninput = () => {
      out.textContent = input.value;
      muda({ ...le(), [k]: +input.value });
    };
    l.append(input, out);
    box.append(l);
  }
  host.append(box);
  return box;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function criaManche() {
  return { x: 0, y: 0, pitch: 0, roll: 0 };
}
export function pilota(
  S,
  {
    x = 0,
    y = 0,
    vel = 0,
    propulsao = false,
    subindo = false,
    descendo = false,
    decolando = false,
    dt = 0,
    prefs = PILOTAGEM_PADRAO,
  },
) {
  const n = Math.hypot(x, y),
    f =
      n > prefs.zonaMorta
        ? (Math.min(1, n) - prefs.zonaMorta) / (1 - prefs.zonaMorta) / n
        : 0,
    k = 1 - Math.exp(-dt / (0.035 + prefs.suavizacao * 0.4));
  S.x += (x * f - S.x) * k;
  S.y += ((prefs.convencional ? y : -y) * f - S.y) * k;
  const subidaVertical = decolando || (Math.abs(vel) <= 40 / 3.6 &&
      (subindo || descendo || Math.abs(y) > prefs.zonaMorta));
  const mov = (propulsao && !subidaVertical) || Math.abs(vel) > 40 / 3.6,
    respostaVertical = 1 + .16 * Math.min(1, Math.abs(vel) / (300 / 3.6)),
    curva =
      (mov ? 1.7 / (1 + Math.abs(vel) / 160) : 1.8) *
      prefs.horizontal *
      prefs.curvas;
  S.pitch +=
    (clamp(S.y * 1.05 * prefs.vertical * respostaVertical, -1.25, 1.25) - S.pitch) *
    (1 - Math.exp(-dt * 4 * respostaVertical));
  S.roll += (-S.x * 0.65 * (mov ? 1 : 0) - S.roll) * (1 - Math.exp(-dt * 5));
  return {
    yawDelta: -S.x * curva * dt,
    pitch: mov ? S.pitch : 0,
    roll: S.roll,
    subidaVertical,
    vertical: mov
      ? Math.sin(S.pitch) * Math.abs(vel)
      : S.y * 22 * prefs.vertical,
    mov,
  };
}

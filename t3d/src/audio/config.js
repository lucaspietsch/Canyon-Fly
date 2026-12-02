export const CHAVE_AUDIO = "canyonfly:audio:v1";
export const PADRAO_AUDIO = Object.freeze({
  geral: 1,
  musica: 0.35,
  propulsores: 0.55,
  voo: 1,
  aceleracao: 0.65,
  mach3: 0.75,
  som: 0.9,
  transformacoes: 0.75,
  poderes: 0.8,
  enxame: 0.5,
  microdrones: 0.45,
  hacking: 0.6,
  ambiente: 0.45,
  entidades: 0.65,
  interface: 0.3,
  reverb: 0.4,
  dinamica: 0.7,
  mudo: false,
  velocidadeSom: 343,
  arquivos: {},
});
export const limita = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function normalizaAudio(entrada = {}) {
  const r = { ...PADRAO_AUDIO, arquivos: {} };
  for (const k of Object.keys(r)) {
    if (k === "arquivos") {
      for (const [id, v] of Object.entries(entrada.arquivos || {}))
        if (/^\d+$/.test(id) && id >= 1 && id <= 33 && Number.isFinite(v))
          r.arquivos[id] = limita(v);
    } else if (k === "mudo") r[k] = !!entrada[k];
    else if (Number.isFinite(entrada[k]))
      r[k] = limita(
        entrada[k],
        k === "velocidadeSom" ? 300 : 0,
        k === "velocidadeSom" ? 370 : 1,
      );
  }
  return r;
}
export function leAudio(storage) {
  try {
    storage ??= globalThis.localStorage;
    const raw = storage?.getItem(CHAVE_AUDIO);
    if (raw) return normalizaAudio(JSON.parse(raw));
    const antigo = JSON.parse(storage?.getItem("canyonfly:musica") || "{}");
    return normalizaAudio({ musica: antigo.volume ?? 0.35 });
  } catch {
    return normalizaAudio();
  }
}
export function salvaAudio(c, storage) {
  try {
    storage ??= globalThis.localStorage;
    storage?.setItem(CHAVE_AUDIO, JSON.stringify(c));
    return true;
  } catch {
    return false;
  }
}

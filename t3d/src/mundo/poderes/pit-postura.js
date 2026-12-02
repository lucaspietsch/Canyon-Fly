import { Quaternion, Vector3, MathUtils } from "three";
import { PILOTAGEM_PADRAO } from "../../pilotagem.js";

// Medidas do rig personalizaPit: cabeça em +Y, peito/rosto em +Z,
// braço direito em -X. +Y é o eixo pés→cabeça, NÃO o +Z do peito.
export const EIXOS_PIT = {
  longitudinal: new Vector3(0, 1, 0),
  peito: new Vector3(0, 0, 1),
  direita: new Vector3(-1, 0, 0),
};
const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  clamp = MathUtils.clamp;
const angulo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aproxima = (a, b, dt, tau) =>
  a + (b - a) * (1 - Math.exp(-dt / Math.max(0.02, tau)));

/** Só animação: não escreve no jogador, câmera, teclas, colisores ou voo. */
export function criarPosturaVooPit() {
  const S = {
      aero: 0,
      roll: 0,
      pitch: 0,
      inclinacao: 0,
      rumo: 0,
      velocidadeMS: 0,
      verticalMS: 0,
      curvaRadS: 0,
      quaternion: new Quaternion(),
    },
    qRumo = new Quaternion(),
    qProno = new Quaternion(),
    qRoll = new Quaternion();
  let anterior = null,
    rumoAnterior = null,
    iniciou = false;
  function tick(dt, J, prefs = PILOTAGEM_PADRAO) {
    const passo = clamp(dt || 0, 0, 0.1),
      p = { x: J.x || 0, y: J.y || 0, z: J.z || 0 },
      on = !!J.voando;
    let h = Math.abs(J.velocidadeMS || 0),
      v = J.verticalMS || 0,
      rumo = (J.yaw || 0) + ((J.velocidadeMS || 0) < 0 ? Math.PI : 0),
      curva = 0;
    if (anterior && dt > 0 && dt < 0.25) {
      const dx = p.x - anterior.x,
        dy = p.y - anterior.y,
        dz = p.z - anterior.z;
      if (Math.hypot(dx, dy, dz) <= 1200 * dt + 3) {
        h = Math.hypot(dx, dz) / dt;
        v = dy / dt;
        if (h > 0.3) rumo = Math.atan2(dx, dz);
        // A direção de deslocamento, não a câmera nem o manche, decide a curva.
        if (rumoAnterior !== null && h > 40 / 3.6)
          curva = clamp(angulo(rumo - rumoAnterior) / dt, -4, 4);
      } else rumoAnterior = null; // teleporte/respawn não é uma manobra.
    }
    anterior = p;
    rumoAnterior = rumo;
    if (!iniciou) {
      S.rumo = rumo;
      iniciou = true;
    }
    S.rumo += angulo(rumo - S.rumo) * (1 - Math.exp(-passo * 14));
    const habilitado =
      on && !J.decolando && !["preparacao", "ignicao"].includes(J.fase);
    const aero = habilitado ? clamp((h * 3.6 - 40) / 40, 0, 1) : 0;
    const tau = prefs.aeroSuavizacao ?? PILOTAGEM_PADRAO.aeroSuavizacao;
    S.aero = aproxima(S.aero, aero, passo, tau);
    // Pitch acompanha a trajetória vertical real, limitado a 25° para preservar
    // o perfil predominantemente horizontal. Não usa KeyS nem inversão do manche.
    const pitchAlvo =
      clamp(
        Math.atan2(v, Math.max(1, h)) * (prefs.pitchIntensidade ?? 0.65),
        (-25 * Math.PI) / 180,
        (25 * Math.PI) / 180,
      ) * aero;
    S.pitch = aproxima(S.pitch, pitchAlvo, passo, tau);
    const max = (clamp(prefs.rolagemMax ?? 40, 0, 45) * Math.PI) / 180;
    const forca = Math.tanh(Math.abs(curva) * (0.55 + Math.sqrt(h / 90)));
    const alvo = -Math.sign(curva) * max * forca * aero;
    const neutro = Math.abs(curva) < 0.025 || !habilitado;
    const retorno = 1 / clamp(prefs.rolagemRetorno ?? 5, 1, 12);
    S.roll = aproxima(
      S.roll,
      neutro ? 0 : alvo,
      passo,
      neutro ? retorno : (prefs.rolagemSuavizacao ?? 0.22),
    );
    S.roll = clamp(S.roll, -max, max);
    if (S.aero < 0.0001 && aero === 0) S.aero = 0;
    if (Math.abs(S.roll) < 0.0001 && neutro) S.roll = 0;
    if (Math.abs(S.pitch) < 0.0001 && pitchAlvo === 0) S.pitch = 0;
    S.inclinacao = (S.aero * Math.PI) / 2 - S.pitch;
    S.velocidadeMS = h;
    S.verticalMS = v;
    S.curvaRadS = curva;
    qRumo.setFromAxisAngle(Y, S.rumo);
    qProno.setFromAxisAngle(X, S.inclinacao);
    qRoll.setFromAxisAngle(EIXOS_PIT.longitudinal, S.roll);
    // Direita para esquerda na aplicação: roll local → postura prone → rumo.
    // Assim o roll conserva a direção cabeça/pés mesmo com pitch simultâneo.
    S.quaternion.copy(qRumo).multiply(qProno).multiply(qRoll).normalize();
    return S;
  }
  function reset() {
    anterior = null;
    rumoAnterior = null;
    iniciou = false;
    S.aero =
      S.roll =
      S.pitch =
      S.inclinacao =
      S.rumo =
      S.velocidadeMS =
      S.verticalMS =
      S.curvaRadS =
        0;
    S.quaternion.identity();
  }
  return {
    S,
    tick,
    reset,
    prepara(J,prefs=PILOTAGEM_PADRAO){reset();tick(0,J,prefs);S.aero=J.voando?clamp((Math.abs(J.velocidadeMS||0)*3.6-40)/40,0,1):0;return tick(0,J,prefs);},
    get neutra() {
      return S.aero === 0 && S.roll === 0 && S.pitch === 0;
    },
  };
}

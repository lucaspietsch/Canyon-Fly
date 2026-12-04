import { Box3, Vector3 } from "three";
import { U } from "../mundo/config.js";
import { canyonAudio } from "./engine.js";
import { criarEstadoAudioPit } from "./pit-estado.js";
const metros = (p) => (p ? { x: p.x / U, y: p.y / U, z: p.z / U } : null);
/** Adaptador somente leitura do mundo; o controlador recebe metros e não modifica os poderes. */
export function criarAudioPit(M) {
  const A = canyonAudio(),
    E = criarEstadoAudioPit(A),
    P = M.poderes.pit,
    frente = new Vector3(),
    up = new Vector3(),
    cam = new Vector3(),
    box = new Box3();
  let desassina = null,
    atualizaCena = 0;
  function liga() {
    if (!desassina)
      desassina = P.mobilidade.eventos.assina((e) => {
        const J = M.jogador();
        E.evento({
          ...e,
          posicao: metros(
            e.posicao ||
              (J
                ? { x: J.x, y: J.y + (M.transformacao.S.alt || 0), z: J.z }
                : null),
          ),
        });
      });
  }
  liga();
  function contato(J) {
    if ((M.transformacao.S.alt || 0) > 0.08 * U || J.noChao === false)
      return false;
    const rig = M.H.andarMod?.avatar?.() || M.ctx?.avatar?.();
    if (rig) return pesNoTerreno(rig, M.cen.chao, box);
    return Math.abs(J.y - M.cen.chao(J.x, J.z, 1e9)) <= 0.02 * U;
  }
  function tick(dt, J) {
    if (!J) {
      E.reset();
      return;
    }
    const S = P.mobilidade.S,
      vs = P.vooPoderes.S,
      lista = P.voando() ? vs.enxame || [] : [],
      centro = { x: 0, y: 0, z: 0 };
    for (const q of lista) {
      centro.x += q.g.position.x / lista.length;
      centro.y += q.g.position.y / lista.length;
      centro.z += q.g.position.z / lista.length;
    }
    E.tick(dt, {
      posicao: {
        x: J.x / U,
        y: (J.y + (M.transformacao.S.alt || 0)) / U,
        z: J.z / U,
      },
      yaw: J.yaw || 0,
      voando: P.voando(),
      fase: S.fase,
      decolando: S.decolando,
      potencia: S.potencia,
      acelerar: P.mobilidade.acelerando?.() ?? M.H.andarMod?.teclas?.has("Space"),
      turbo: P.mobilidade.turbo(),
      congelado: !!M.congelado,
      contato: !S.voando && E.pousando && contato(J),
      enxame: {
        quantidade: lista.length,
        posicao: metros(centro),
        estado: vs.enxameEstado,
      },
      pelotoes: P.hackNano.audioContinuo.map((g) => ({
        ...g,
        posicao: metros(g.posicao),
      })),
    });
    atualizaCena -= dt;
    if (atualizaCena <= 0) {
      atualizaCena = 0.05;
      M.cam.getWorldPosition(cam);
      M.cam.getWorldDirection(frente);
      up.set(0, 1, 0).applyQuaternion(M.cam.quaternion);
      const mata = M.vegetacao?.fatorMata?.(J.x, J.z) > 0.4,
        piso = M.cen.chao(J.x, J.z, 1e9),
        borda = M.bordasItaimbezinho?.S.indice?.proximo(J.x, J.z),
        altura = J.y + (M.transformacao.S.alt || 0),
        canion =
          (borda?.lado > 0 &&
            borda.d < 2000 * U &&
            altura < borda.topo - 25 * U) ||
          (piso < (M.cen.chaoNivel || 0) - 40 * U &&
            altura < (M.cen.chaoNivel || 0) - 25 * U),
        cidade = [
          "cidade",
          "centro",
          "praiaGrande",
          "jacintoMachado",
          "jaquirana",
        ].includes(M.zonas?.atual);
      A.cena({
        ouvinte: metros(cam),
        frente,
        cima: up,
        ambiente: canion
          ? "canion"
          : cidade
            ? "cidade"
            : mata
              ? "mata"
              : "campo",
      });
    }
  }
  return {
    semCongelar: true,
    liga,
    tick,
    desliga() {
      desassina?.();
      desassina = null;
      E.reset();
    },
    engine: A,
    estado: E,
  };
}

const cachePes = new WeakMap();
/** Solas visíveis do Pit articulado ou estático, não caixas de botas antigas ocultas. */
export function pesNoTerreno(rig, chao, box = new Box3()) {
  if (!rig?.av) return false;
  let pes = cachePes.get(rig.av);
  if (!pes) {
    pes = [];
    rig.av.traverse((o) => {
      if (o.name === "pit-pe") pes.push(o);
    });
    if (!pes.length)
      for (const j of rig.pernasA?.joelho || []) {
        const p = j.children.find((o) => o.isGroup && o.position.y < -0.9);
        if (p) pes.push(p);
      }
    cachePes.set(rig.av, pes);
  }
  rig.av.updateWorldMatrix(true, true);
  for (const pe of pes) {
    let visivel = true;
    for (let p = pe; p; p = p.parent)
      if (!p.visible) {
        visivel = false;
        break;
      }
    if (!visivel) continue;
    box.setFromObject(pe);
    if (box.isEmpty()) continue;
    const x = (box.min.x + box.max.x) / 2,
      z = (box.min.z + box.max.z) / 2,
      piso = chao(x, z, 1e9);
    if (Math.abs(box.min.y - piso) <= 0.02 * U) return true;
  }
  return false;
}

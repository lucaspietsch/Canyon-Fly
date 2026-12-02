import test from "node:test";
import assert from "node:assert/strict";
import { Vector3, Quaternion, PerspectiveCamera, MathUtils } from "three";
import {
  criarPosturaVooPit,
  EIXOS_PIT,
} from "../src/mundo/poderes/pit-postura.js";
import {
  PILOTAGEM_PADRAO,
  saneiaPilotagem,
  salvaPilotagem,
  lePilotagem,
  pilota,
  criaManche,
} from "../src/pilotagem.js";
const graus = (x) => (x * 180) / Math.PI;
function voo({
  vel = 90,
  vertical = 0,
  curva = 0,
  prefs = PILOTAGEM_PADRAO,
} = {}) {
  const E = criarPosturaVooPit(),
    J = {
      x: 0,
      y: 30,
      z: 0,
      yaw: 0,
      velocidadeMS: vel,
      verticalMS: vertical,
      voando: true,
      decolando: false,
      fase: "voo",
      acelerando: true,
    };
  const tick = (dt = 0.02) => {
    J.yaw += curva * dt;
    J.x += Math.sin(J.yaw) * vel * dt;
    J.z += Math.cos(J.yaw) * vel * dt;
    J.y += vertical * dt;
    return E.tick(dt, J, prefs);
  };
  return {
    E,
    J,
    tick,
    setCurva: (x) => (curva = x),
    setVel: (x) => (vel = x),
    setVertical: (x) => (vertical = x),
    roda: (n = 400, dt = 0.02) => {
      for (let i = 0; i < n; i++) tick(dt);
      return E.S;
    },
  };
}
const eixo = (e, q) => e.clone().applyQuaternion(q);
const comprimento = (q) =>
  Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);

test("Aceleração normal e Mach mantêm cabeça/pés na trajetória, peito para baixo e costas para cima", () => {
  for (const vel of [90, 150, 4000 / 3.6]) {
    const f = voo({ vel }),
      s = f.roda();
    assert.ok(eixo(EIXOS_PIT.longitudinal, s.quaternion).z > 0.9999);
    assert.ok(eixo(EIXOS_PIT.peito, s.quaternion).y < -0.9999);
    assert.ok(eixo(EIXOS_PIT.peito, s.quaternion).negate().y > 0.9999);
    assert.equal(s.roll, 0);
    assert.ok(Math.abs(s.inclinacao - Math.PI / 2) < 1e-8);
    assert.ok(Math.abs(comprimento(s.quaternion) - 1) < 1e-12);
  }
});

test("Rolagem em torno da cabeça/pés não muda direção frontal, inclusive junto com pitch", () => {
  for (const curva of [-0.6, 0.6])
    for (const vertical of [-45, 45]) {
      const f = voo({ curva, vertical }),
        s = f.roda(),
        semRoll = s.quaternion
          .clone()
          .multiply(
            new Quaternion().setFromAxisAngle(EIXOS_PIT.longitudinal, -s.roll),
          );
      const a = eixo(EIXOS_PIT.longitudinal, s.quaternion),
        b = eixo(EIXOS_PIT.longitudinal, semRoll);
      assert.ok(a.distanceTo(b) < 1e-12);
      assert.ok(Math.abs(s.roll) > 0.2 && Math.abs(s.roll) < Math.PI / 4);
      assert.equal(Math.sign(s.pitch), Math.sign(vertical));
      assert.ok(eixo(EIXOS_PIT.peito, s.quaternion).y < -0.65);
    }
});

test("Curva direita baixa ombro direito; esquerda baixa ombro esquerdo sem cambalhota", () => {
  for (const curva of [-0.7, 0.7]) {
    const f = voo({ curva }),
      s = f.roda(),
      ombroDireito = eixo(EIXOS_PIT.direita, s.quaternion),
      ombroEsquerdo = ombroDireito.clone().negate();
    assert.equal(Math.sign(s.roll), -Math.sign(curva));
    if (curva < 0) assert.ok(ombroDireito.y < -0.4 && ombroEsquerdo.y > 0.4);
    else assert.ok(ombroEsquerdo.y < -0.4 && ombroDireito.y > 0.4);
    assert.ok(Math.abs(graus(s.roll)) <= 45);
  }
});

test("Curvas suaves/moderadas/intensas têm ângulos crescentes nas faixas propostas", () => {
  const angulos = [0.12, 0.3, 0.75].map((curva) =>
    Math.abs(graus(voo({ curva }).roda().roll)),
  );
  assert.ok(angulos[0] >= 5 && angulos[0] <= 15);
  assert.ok(angulos[1] >= 15 && angulos[1] <= 25);
  assert.ok(angulos[2] >= 25 && angulos[2] <= 40);
  assert.ok(angulos[0] < angulos[1] && angulos[1] < angulos[2]);
});

test("Rolagem não salta e retorna ao neutro mesmo que o yaw físico continue diferente de zero", () => {
  const f = voo();
  f.roda();
  f.setCurva(0.7);
  const a = f.tick().roll;
  assert.ok(Math.abs(a) > 0 && Math.abs(graus(a)) < 5);
  f.roda(120);
  const max = Math.abs(f.E.S.roll);
  f.setCurva(0);
  const antes = Math.abs(f.E.S.roll),
    depois = Math.abs(f.tick().roll);
  assert.ok(depois < antes && depois > 0);
  f.roda(150);
  assert.ok(Math.abs(f.E.S.roll) < max * 0.001);
  assert.ok(Math.abs(f.E.S.rumo) > 0.1);
});

test("Manter a câmera traseira ou observação livre não altera postura, trajetória, velocidade ou horizonte", () => {
  const f = voo({ curva: 0.4, vertical: 12 }),
    camera = new PerspectiveCamera();
  camera.position.set(4, 8, -10);
  camera.lookAt(0, 3, 0);
  const qCam = camera.quaternion.clone(),
    up = camera.up.clone();
  f.roda(200);
  const caminho = {
    x: f.J.x,
    y: f.J.y,
    z: f.J.z,
    yaw: f.J.yaw,
    velocidadeMS: f.J.velocidadeMS,
  };
  const a = criarPosturaVooPit(),
    b = criarPosturaVooPit();
  for (let i = 0; i < 250; i++) {
    a.tick(0.02, { ...f.J, camYaw: 0 });
    b.tick(0.02, { ...f.J, camYaw: Math.PI, olharParaTras: true });
  }
  assert.ok(a.S.quaternion.angleTo(b.S.quaternion) < 1e-12);
  assert.deepEqual(
    {
      x: f.J.x,
      y: f.J.y,
      z: f.J.z,
      yaw: f.J.yaw,
      velocidadeMS: f.J.velocidadeMS,
    },
    caminho,
  );
  assert.equal(camera.quaternion.angleTo(qCam), 0);
  assert.ok(camera.up.equals(up));
});

test("Teleporte, cruzamento de ±π e FPS baixo não geram giro de 360° nem valores não finitos", () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.1, 0.3]) {
    const f = voo({ vel: 1000, curva: 0.3 });
    f.J.yaw = Math.PI - 0.01;
    f.roda(100, dt);
    f.J.x += 20000;
    f.tick(dt);
    for (let i = 0; i < 20; i++) f.tick(dt);
    for (const n of [
      f.E.S.aero,
      f.E.S.pitch,
      f.E.S.roll,
      ...f.E.S.quaternion.toArray(),
    ])
      assert.ok(Number.isFinite(n));
    assert.ok(Math.abs(f.E.S.roll) <= Math.PI / 4);
    assert.ok(Math.abs(comprimento(f.E.S.quaternion) - 1) < 1e-12);
  }
});

test("Decolagem vertical e pairar ficam em pé; aceleração, desaceleração e pouso interpolam postura", () => {
  const f = voo({ vel: 0, vertical: 22 });
  f.J.decolando = true;
  f.J.fase = "elevacao";
  f.roda();
  assert.equal(f.E.S.aero, 0);
  assert.equal(f.E.S.inclinacao, 0);
  f.J.decolando = false;
  f.J.fase = "voo";
  f.setVertical(0);
  f.setVel(90);
  assert.ok(f.tick().aero > 0 && f.E.S.aero < 0.1);
  f.roda();
  assert.ok(f.E.S.aero > 0.999);
  f.setVel(0);
  f.tick();
  assert.ok(f.E.S.aero > 0 && f.E.S.aero < 1);
  f.roda();
  assert.equal(f.E.S.aero, 0);
  f.setVel(90);
  f.roda();
  f.J.voando = false;
  f.tick();
  assert.ok(f.E.S.aero > 0 && f.E.S.aero < 1);
  f.roda();
  assert.ok(f.E.neutra);
});

test("Pitch acompanha movimento real, conserva peito baixo e não depende da inversão do manche", () => {
  for (const vertical of [-300, 300]) {
    const normal = voo({ vertical }),
      invertido = voo({
        vertical,
        prefs: { ...PILOTAGEM_PADRAO, convencional: true },
      });
    normal.roda();
    invertido.roda();
    assert.ok(Math.abs(graus(normal.E.S.pitch)) <= 25);
    assert.ok(normal.E.S.quaternion.angleTo(invertido.E.S.quaternion) < 1e-7);
    assert.equal(
      Math.sign(eixo(EIXOS_PIT.longitudinal, normal.E.S.quaternion).y),
      Math.sign(vertical),
    );
  }
});

test("Cinco ajustes migram preferências antigas, persistem separadamente e mantêm o limite de 45°", () => {
  const dados = new Map([
    [
      "canyonfly:pilotagem:v1",
      JSON.stringify({ vertical: 0.7, horizontal: 0.8, convencional: true }),
    ],
  ]);
  globalThis.localStorage = {
    getItem: (k) => dados.get(k),
    setItem: (k, v) => dados.set(k, v),
  };
  try {
    const antigo = lePilotagem();
    assert.equal(antigo.vertical, 0.7);
    assert.equal(antigo.rolagemMax, 40);
    const p = saneiaPilotagem({
      ...antigo,
      rolagemMax: 90,
      rolagemSuavizacao: 0.4,
      rolagemRetorno: 7,
      pitchIntensidade: 1.2,
      aeroSuavizacao: 0.6,
    });
    assert.equal(p.rolagemMax, 45);
    assert.ok(salvaPilotagem(p));
    assert.deepEqual(lePilotagem(), p);
    const f = voo({ curva: 3, prefs: p });
    f.roda();
    assert.ok(Math.abs(graus(f.E.S.roll)) <= 45);
  } finally {
    delete globalThis.localStorage;
  }
});

test("Configurações visuais não modificam o resultado do controlador físico do manche", () => {
  const a = criaManche(),
    b = criaManche(),
    p = {
      ...PILOTAGEM_PADRAO,
      rolagemMax: 0,
      rolagemSuavizacao: 1,
      rolagemRetorno: 1,
      pitchIntensidade: 0,
      aeroSuavizacao: 1,
    };
  for (let i = 0; i < 500; i++) {
    const input = {
      x: Math.sin(i * 0.03),
      y: Math.cos(i * 0.02),
      vel: 90,
      propulsao: true,
      dt: 0.02,
    };
    assert.deepEqual(
      pilota(a, { ...input, prefs: PILOTAGEM_PADRAO }),
      pilota(b, { ...input, prefs: p }),
    );
  }
});

test("Limites individuais e suavizações controlam apenas a apresentação do corpo", () => {
  const menor = voo({
    curva: 0.8,
    prefs: { ...PILOTAGEM_PADRAO, rolagemMax: 12 },
  });
  menor.roda();
  assert.ok(Math.abs(graus(menor.E.S.roll)) <= 12);
  const rapido = voo({ prefs: { ...PILOTAGEM_PADRAO, aeroSuavizacao: 0.05 } }),
    lento = voo({ prefs: { ...PILOTAGEM_PADRAO, aeroSuavizacao: 1 } });
  rapido.roda(20);
  lento.roda(20);
  assert.ok(rapido.E.S.aero > lento.E.S.aero + 0.4);
  const semPitch = voo({
    vertical: 90,
    prefs: { ...PILOTAGEM_PADRAO, pitchIntensidade: 0 },
  });
  semPitch.roda();
  assert.equal(semPitch.E.S.pitch, 0);
  assert.ok(Math.abs(semPitch.E.S.inclinacao - Math.PI / 2) < 1e-8);
});

test("Alterar um ajuste visual no menu preserva sensibilidades atualizadas pelo editor HUD", async () => {
  const { painelPilotagem } = await import("../src/pilotagem.js");
  const docAnt = globalThis.document,
    optAnt = globalThis.Option;
  class Elemento {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.style = {};
      this.dataset = {};
      this.attrs = {};
    }
    append(...xs) {
      this.children.push(...xs);
    }
    add(x) {
      this.children.push(x);
    }
    setAttribute(k, v) {
      this.attrs[k] = v;
    }
  }
  globalThis.document = { createElement: (tag) => new Elemento(tag) };
  globalThis.Option = class {
    constructor(text, value) {
      this.text = text;
      this.value = value;
    }
  };
  try {
    let atual = { ...PILOTAGEM_PADRAO, vertical: 0.7 };
    const host = new Elemento("div"),
      box = painelPilotagem(host, {
        le: () => ({ ...atual }),
        muda: (v) => (atual = v),
      });
    atual = { ...atual, vertical: 0.35, horizontal: 0.4 };
    const inputs = box.children
      .flatMap((e) => e.children || [])
      .filter((e) => e.tag === "input");
    assert.equal(inputs.length, 10);
    const max = inputs.find(
      (e) => e.attrs["aria-label"] === "Rolagem máxima (graus)",
    );
    max.value = "20";
    max.oninput();
    assert.equal(atual.rolagemMax, 20);
    assert.equal(atual.vertical, 0.35);
    assert.equal(atual.horizontal, 0.4);
    assert.equal(atual.aeroSuavizacao, PILOTAGEM_PADRAO.aeroSuavizacao);
  } finally {
    if (docAnt === undefined) delete globalThis.document;
    else globalThis.document = docAnt;
    if (optAnt === undefined) delete globalThis.Option;
    else globalThis.Option = optAnt;
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from 'three';
import { criarPlasmaPit } from '../src/mundo/poderes/pit-plasma.js';
import { U } from '../src/mundo/config.js';

function voo() {
  const pai = new Group(), av = new Group(), casco = new MeshStandardMaterial({metalness: .8});
  const placa = new Mesh(undefined, casco); av.add(placa);
  const A = {av, pitVisual: {armaduras: [placa], luzes: []}};
  const fx = criarPlasmaPit(pai);
  let x = 0;
  function anda(kmh, dt = 1/60, noAr = true) {
    x += kmh / 3.6 * dt * U;
    av.position.x = x;
    const J = Object.freeze({x, y: 0, z: 0, vel: 4000 * U / 3.6, turboVoo: true});
    fx.tick(dt, A, J, 0, noAr);
  }
  anda(0);
  return {fx, pai, casco, A, anda};
}

test('Plasma segue deslocamento físico a partir de 3700 km/h, inclusive após uma curva', () => {
  const {fx, pai, A, anda} = voo();
  anda(0); anda(3699.99);
  assert.equal(fx.intensidade, 0);
  anda(3700);
  assert.ok(fx.intensidade > 0 && fx.intensidade < .08);
  for (let i = 0; i < 90; i++) anda(4000);
  assert.ok(fx.intensidade > .99);
  const corpo = pai.children[0].children[0];
  const direcao = () => new Vector3(0,0,1).applyQuaternion(corpo.quaternion);
  assert.ok(direcao().x > .999);
  const alt = 3975/3.6/60*U;
  fx.tick(1/60, A, Object.freeze({x:A.av.position.x,y:0,z:0}), alt, true);
  assert.ok(direcao().y > .999);
  fx.dispose();
  assert.equal(pai.children.length, 0);
});

test('Resfriamento independe do FPS e restaura o material e os buffers ao terminar', () => {
  const resultados = [];
  for (const fps of [20, 30, 60, 120]) {
    const {fx, pai, casco, anda} = voo();
    const base = casco.emissive.clone();
    for (let i=0; i<fps; i++) anda(4000, 1/fps);
    assert.ok(!casco.emissive.equals(base));
    const potencia = fx.intensidade;
    for (let i=0; i<fps/2; i++) anda(2500, 1/fps);
    resultados.push(fx.intensidade);
    assert.ok(fx.intensidade > 0 && fx.intensidade < potencia);
    for (let i=0; i<fps*3; i++) anda(0, 1/fps, false);
    assert.ok(casco.emissive.equals(base));
    assert.equal(pai.children[0].visible, false);
    fx.dispose();
  }
  assert.ok(Math.max(...resultados)-Math.min(...resultados)<1e-9);
});

test('Teleporte e chegada com dt zero limpam o rastro, que reutiliza as mesmas malhas', () => {
  const {fx, pai, casco, anda} = voo();
  const malhas = [...pai.children[0].children];
  for (let i=0; i<80; i++) anda(3980);
  anda(1e6);
  assert.equal(fx.intensidade, 0);
  assert.equal(casco.emissive.getHex(), 0);
  anda(4000); anda(4000,0);
  assert.equal(fx.intensidade, 0);
  assert.deepEqual(pai.children[0].children, malhas);
  fx.dispose();
});

test('A textura local de refração cabe no framebuffer reduzido e é reutilizada', () => {
  const {fx, pai, anda} = voo();
  anda(4000);
  const camera = new PerspectiveCamera(); camera.position.z=100; camera.updateMatrixWorld();
  const onda = pai.children[0].children[0].children[0];
  let altura=54, tex;
  const renderer = {getDrawingBufferSize:v=>v.set(144,altura),getRenderTarget:()=>null,
    copyFramebufferToTexture(t, p) {
      assert.ok(p.x>=0 && p.x+t.image.width<=144 && p.y>=0 && p.y+t.image.height<=altura);
      if (tex) assert.equal(t, tex);
      tex=t;
    }};
  onda.onBeforeRender(renderer, pai, camera);
  assert.equal(tex.image.width,32);
  onda.onBeforeRender(renderer, pai, camera);
  tex=null; altura=255;
  onda.onBeforeRender(renderer, pai, camera);
  assert.equal(tex.image.width,128);
  fx.dispose();
});

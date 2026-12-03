import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { U } from '../src/mundo/config.js';
import { criarPortal } from '../src/mundo/portal/portal.js';
import { dentroEntradaCoberta } from '../src/mundo/portal/entrada-coberta.js';

function mundo(yaw = .73) {
  const mensagens = [];
  const piso = 1024 * U;
  const M = {
    cen: { grupo: new Group(), chao: () => piso }, H: {},
    opts: { telaTemporal: { dispose() {} } },
    terminal: { msg: (_, texto) => mensagens.push(texto) },
    lugares: { S: { antigo: false }, item: () => null },
    ruaCoberta: { x: 230, z: -510, dx: Math.sin(yaw), dz: Math.cos(yaw),
      R: 11.5 * U, yC: 11.5 * U * .72, giro: Math.PI / 6 + .17 },
    transformacao: { S: { alt: 0 } },
  };
  const portal = criarPortal(M);
  portal.tick(0, null);
  const o = portal.S.p;
  function jogador(lateral = 0, altura = 0, profundidade = 0) {
    return { x: o.x + lateral * Math.cos(yaw) + profundidade * Math.sin(yaw),
      y: piso + altura, z: o.z - lateral * Math.sin(yaw) + profundidade * Math.cos(yaw) };
  }
  return { M, portal, o, mensagens, jogador };
}

test('Entrada real da Rua Coberta considera altitude física e mantém a passagem a pé', () => {
  const { M, portal, mensagens, jogador, o } = mundo();
  portal.tick(1 / 60, jogador(0, 50 * U));
  M.transformacao.S.alt = 50 * U;
  portal.tick(1 / 60, jogador());
  assert.equal(mensagens.length, 0, 'voo sobre a rua deve continuar no presente');
  M.transformacao.S.alt = 0;
  portal.tick(1 / 60, jogador(o.abertura.raio * 1.1));
  portal.tick(1 / 60, jogador(0, 0, 1.7 * U));
  assert.equal(mensagens.length, 0);
  portal.tick(1 / 60, jogador());
  assert.equal(mensagens.length, 1);
  assert.match(mensagens[0], /KML/); // Chegou à rotina de viagem pelo gatilho normal.
  portal.desliga();
});

test('Gatilho usa o hexágono do disco e respeita suas faces inclinadas em qualquer orientação', () => {
  for (const yaw of [0, .73, -1.4, Math.PI]) {
    const { o, portal, jogador } = mundo(yaw);
    const { raio, centroY, giro } = o.abertura;
    assert.equal(raio, 11.5 * U * .97 * .9);
    const normal = giro + Math.PI / 6;
    const ponto = fator => jogador(raio * fator * Math.cos(normal),
      centroY + raio * fator * Math.sin(normal) - U);
    assert.equal(dentroEntradaCoberta(o, ponto(.85)), true);
    assert.equal(dentroEntradaCoberta(o, ponto(.95)), false);
    assert.equal(dentroEntradaCoberta(o, jogador(0, centroY + raio)), false);
    assert.equal(dentroEntradaCoberta(o, jogador(0, -.1 * U)), false);
    assert.equal(dentroEntradaCoberta(o, jogador(NaN)), false);
    portal.desliga();
  }
});

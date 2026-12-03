import { U } from '../config.js';

// Volume raso no plano do portal. O contorno usa o mesmo raio e giro do disco visível.
export function dentroEntradaCoberta(portal, jogador, alturaExtra = 0) {
  const { dx, dz } = portal.coberta;
  const { raio, centroY, giro } = portal.abertura;
  const rx = jogador.x - portal.x;
  const rz = jogador.z - portal.z;
  const altura = jogador.y + alturaExtra - portal.g.position.y;
  if (!Number.isFinite(altura) || altura < 0 || Math.abs(rx * dx + rz * dz) >= 1.6 * U) return false;

  // Testa o centro do corpo, um metro acima da base física, em coordenadas do arco.
  const lateral = rx * dz - rz * dx;
  const vertical = altura + U - centroY;
  if (!Number.isFinite(lateral + vertical)) return false;
  const apotema = raio * Math.cos(Math.PI / 6);
  for (let lado = 0; lado < 6; lado++) {
    const normal = giro + Math.PI / 6 + lado * Math.PI / 3;
    if (lateral * Math.cos(normal) + vertical * Math.sin(normal) > apotema) return false;
  }
  return true;
}

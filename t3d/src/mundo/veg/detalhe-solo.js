import { U } from '../config.js';

// Tufos e folhas miúdas voltam quando o jogador voa devagar perto do chão.
export function detalhaSolo(M, J) {
  const pit = M.poderes?.pit;
  if (!pit?.voando?.()) return true;
  const altura = pit.mobilidade.S.alturaM;
  return altura <= 18 && Math.abs(J.vel || 0) / U <= 90;
}

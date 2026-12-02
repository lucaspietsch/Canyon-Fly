// Compatibilidade para consumidores do ângulo-base. O voo veloz é de bruços
// tanto no estágio normal quanto no Mach 3; pitch/roll reais ficam em pit-postura.
export function inclinacaoVooPit(kmh, { avancando = true } = {}) {
  if (!avancando || kmh <= 40) return 0;
  return (Math.max(0, Math.min(1, (kmh - 40) / 40)) * Math.PI) / 2;
}

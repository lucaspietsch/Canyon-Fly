const PADRAO = { KeyQ: 'KeyA', KeyE: 'KeyS', KeyR: 'KeyD', KeyT: 'KeyF', KeyY: 'KeyG', KeyU: 'KeyH' };
const PIT = { KeyQ: 'KeyQ', KeyE: 'KeyF', KeyR: 'KeyR', KeyT: 'KeyT', KeyY: 'Digit1', KeyU: 'KeyH' };
const LEGENDA = { A: 'Q', S: 'E', D: 'R', F: 'T', G: 'Y', H: 'U' };

// Mantém os controladores existentes e o vínculo com o evento físico de teclado.
export function ataqueComputador(evento, personagem) {
  if (evento.ctrlKey || evento.metaKey || evento.altKey) return null;
  const code = (personagem === 'pit' ? PIT : PADRAO)[evento.code];
  if (!code) return null;
  return {
    code, repeat: evento.repeat, target: evento.target,
    ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
    preventDefault: () => evento.preventDefault?.(),
  };
}

export function comandosComputador(personagem, linhas) {
  if (personagem === 'pit') return [
    'Q — projetar poder selecionado / invocar ou lançar enxame',
    'E — Nano Shield · R — invocar/enviar pelotão de hacking',
    'T — parar/restaurar o tempo · Y ou 1 — trocar holograma',
    'U — habilidade especial perto de um chefão',
    'G — decolar / aura · G G ou L — pousar',
    'W/S — subir/descer · W W — subida automática · Setas — direção',
    'Segure 2 — Mach 3 · Espaço — Acelerar na direção do voo',
    'Subir ou Descer parado + Acelerar/Mach 3 — impulso vertical · Teto de voo de 720 m',
    ...linhas.filter(l => !l.startsWith('H —')),
    'Enter — interagir · V — câmera · Shift — correr',
  ];
  return [...linhas.map(l => l.replace(/\b(A|S|D|F|G|H)\b/g, t => LEGENDA[t])),
    'Enter — interagir · V — câmera · Shift — correr'];
}

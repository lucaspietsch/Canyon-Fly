import { U } from './mundo/config.js';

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

/* E e Enter no computador. O E interage quando há interação na tela e ataca quando não há; perto de um chefão ele sempre ataca.
   O Enter só interage. A disponibilidade vem dos mesmos estados que mostram as dicas: a "[E]" das missões e o alvo da "[Enter]" do modo andar. */
export function criarInteracaoComputador(M) {
  let atacando = false; // o toque atual do E começou como ataque: as repetições dele continuam no ataque
  const dicaMissao = () => M.missoes?.S.dicaEl?.style.display === 'block';
  const noAlto = () => (M.transformacao?.S.alt || 0) > 4 * U; // voando, o alvo do chão não toma o ataque do E; o Enter, que é a tecla da dica, ainda vale
  const emCombate = () => !!(M.lendas?.chefes?.atual || M.poderes?.chefePerto?.());
  return evento => {
    const enter = evento.code === 'Enter';
    if (M.ctx?.toque || !(enter || evento.code === 'KeyE') || evento.ctrlKey || evento.metaKey || evento.altKey) return null;
    if (!evento.repeat) atacando = false;
    const comoE = !enter ? evento : {
      code: 'KeyE', repeat: evento.repeat, target: evento.target, shiftKey: evento.shiftKey,
      ctrlKey: false, metaKey: false, altKey: false, preventDefault: () => evento.preventDefault?.(),
    };
    return {
      comoE,
      /* true = o evento para aqui: segurar não repete interação, e com um diálogo aberto só o diálogo responde */
      retem() {
        const painel = !!M.missoes?.S.painel;
        if (evento.repeat && (painel || !atacando)) {
          evento.preventDefault?.(); evento.stopImmediatePropagation?.();
          return true;
        }
        return painel;
      },
      /* 'feita' = a missão usou a tecla · 'alvo' = o modo andar vai usá-la · null = sem interação */
      interage() {
        if (evento.repeat || (!enter && emCombate())) return null;
        if (dicaMissao() && M.missoes.tecla(comoE)) { evento.preventDefault?.(); return 'feita'; }
        return (enter || !noAlto()) && M.H?.andarMod?.estado?.().alvo ? 'alvo' : null;
      },
      ataca() { if (!enter) atacando = true; },
    };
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

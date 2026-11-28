// Cenas usam o diretor de missões existente. Os pré-requisitos destas lendas
// continuam valendo mesmo com o modo livre das missões antigas ativado.
const cena = (id, titulo, prereq, recompensas = {}) => ({
  id: 'lenda-' + id, serie: 'lendas', titulo, descricao: 'Causos da serra · 1950', respeitaPrereq: true,
  prereq, etapas: [{ id, tipo: 'cena', texto: titulo, cena: 'lendas.' + id }], recompensas
});
export const missoesLendas = [
  cena('lobo', 'O lobo voltou', { flag: 'lendas:lobisomem' }, { flags: ['lendas:lobo-livre'] }),
  cena('gauderio', 'Sete encruzilhadas antes do sol', { personagem: 'gauderio', flag: 'lendas:lobisomem' }),
  cena('gritador', 'A viração', { flag: 'lendas:gritador' }),
  cena('boitata', 'Fogo na serra', { flag: 'lendas:boitata' }),
  cena('anhanga', 'A sombra branca', { flag: 'lendas:anhanga' }),
  cena('tupa', 'Trovão sobre o capão', { personagem: 'tupa', flag: 'lendas:anhanga' })
];

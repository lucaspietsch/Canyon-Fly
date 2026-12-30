# Missão 0, complemento. Pedido do Lucas (30/12/2026, texto original, com uma omissão marcada)

COMPLEMENTO da Missão 0. Onde houver conflito com o prompt anterior, vale este texto. Atualize docs/historia.md.

NOMES
- Vilão: KAELUM. Nave-mãe: BOITATÁ, nome dado pelos moradores ao vê-la.
- O significado de KAELUM [omitido aqui: o repositório é público] é o segredo da ÚLTIMA missão. Não pode aparecer na versão do jogador antes disso, nem em textos, conquistas ou nomes de arquivos visíveis. Guarde só na documentação interna.

APARIÇÕES DE KAELUM (somente estas três)
1. CÂNION: quando saem os primeiros inimigos, ele surge na proa, observa Pit em silêncio por alguns segundos e volta para dentro. A Boitatá segue DEVAGAR para o centro. A batalha das 30 tropas continua.
2. CENTRO: quando as 2.000 tropas descem, ele aparece no alto, abre os braços como quem abençoa o ataque e entra de novo na nave.
3. PRAÇA: volta só para o golpe final.
- Nas duas primeiras, não pode ser atingido: tiros se desfazem numa barreira azul-clara. Ele não luta nem explica nada. O mistério vem do silêncio.

LUTA ALTERNADA: PIT E COLEGAS
- Quando os colegas chegam, a batalha passa a alternar o personagem CONTROLADO pelo jogador:
  Pit > colega 1 > Pit > colega 2 > e assim por diante, terminando em Pit.
- Cada trecho dura de 60 a 90 s, com objetivo próprio ligado ao poder do colega (segurar uma ponte, proteger um trem de evacuação, derrubar um pesado).
- A troca é uma passagem de câmera sem corte entre os dois, com nome e poder na tela. Nunca troque no meio de um golpe ou com vida baixa.
- Quem não está sendo controlado continua lutando com IA útil. O contador de tropas é único.
- Quase todos lutam NO CHÃO. Deixe o sistema pronto para voo por personagem (voa: sim/não, velocidade, altura), mas desligado: alguns voarão em breve.
- Controles iguais aos do Pit: 4 poderes, mira, defesa e corrida.

PODERES DOS COLEGAS
- Eles já existem, mas estão em versão primária. ANTES de refazer, entregue uma ficha de cada um: nome, visual, transformação, poderes, o que funciona, o que parece simples e uma proposta de melhoria. Preserve a ideia original. Espere meu OK.
- Mesmo nível do Pit: transformação própria, equipamento que se abre, dano por partes, impacto e luz no cenário.
- Cada um com cor, silhueta, som e função diferentes (tanque, suporte, longa distância, velocidade, controle). Sem repetir os poderes do Pit com outra cor.
- PILOTO: 1 colega completo. Depois, um por vez.

GOLPE FINAL: ONDA QUÂNTICA TERMOELETROMAGNÉTICA
Dispara quando a luta volta para Pit e restam 1.000 tropas, após 1 minuto na praça. Poder fictício, com cerca de 20 s:
1. SILÊNCIO: som abafado, luzes da cidade piscam, objetos metálicos vibram e flutuam. KAELUM desce da Boitatá.
2. CARGA: as 3.500 janelas mudam para azul-claro e enviam energia até ele, em correntes que cruzam o céu. Nuvens giram em espiral.
3. PRIMEIRA ONDA, quântica: anéis translúcidos se expandem e distorcem o espaço. Pit aparece por instantes em várias posições e o HUD falha.
4. SEGUNDA ONDA, térmica: ar tremendo, chão em brasa, água da praça virando vapor.
5. TERCEIRA ONDA, elétrica: descarga gigantesca, com raios ramificados do céu ao chão, saltando entre postes, robôs e torres até convergir em Pit.
6. IMPACTO: placas se partem em câmera lenta, o verde luta contra o azul e apaga, uma peça por vez.
7. RUPTURA: tudo é puxado para um ponto de luz. Silêncio. 2027.
- O jogador mantém algum controle até a etapa 5: pode correr, atirar e usar flares, mas nada impede o golpe.
- A igreja continua intacta, com os raios desviando dela. Os colegas tentam alcançar Pit e são afastados pela onda, vivos.

VISUAL E DESEMPENHO DO GOLPE
- Raios procedurais ramificados, com núcleo branco, borda azul, espessura e tempo variados, e luz real nas fachadas. Proibido raio como textura parada.
- Escala enorme: visível dos cânions, com sombra e clarão em toda a cidade.
- Pré-carregue os efeitos e reduza as tropas ativas durante a cena. Mínimo de 30 FPS na Média.
- Aviso de luzes intensas no início do jogo e opção de efeito reduzido, trocando flashes por brilho contínuo. Mesmo no modo normal, no máximo 3 clarões de tela cheia por segundo.

ENTREGA
- Ordem: fichas dos colegas, KAELUM e suas aparições, troca de personagem com 1 colega, golpe final e, por último, os demais colegas.
- Testes: três aparições no momento certo; troca sem travar nem perder progresso; contador único correto; nenhum colega preso no cenário; segredo ausente da versão do jogador.
- Vídeo de cada parte, wiki atualizada, um commit por etapa, sem merge na main sem meu OK.

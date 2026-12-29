# Chefões das lendas: conceito

Agente 15 · só conceito, nenhum código de jogo foi alterado. Folha de silhuetas em escala: [`chefoes.svg`](chefoes.svg).

Abreviações de caminho: `chefoes.js`, `missoes.js`, `ambiente.js`, `regras.js` e `index.js` ficam em `t3d/src/mundo/lendas/`; os modelos, em `t3d/src/mundo/lenda/`; os dados, em `data/chefoes/`; os pedidos do dono, em `docs/lendas/`. "Hoje" descreve o código lido; "proposta" ainda depende de aprovação.

## Resumo

| Chefão | Hoje | Energia proposta | Ponto fraco | Fases | Final |
|---|---|---|---|---|---|
| Lobisomem | 600 de vida | âmbar de lua `#ffc53a` | marca em X no peito | 3 | libertado (Bento Ramires) |
| Gritador | 600 de vida | azul-névoa `#b4ccff` | garganta | 3 | libertado (tesouro ou cruz da mãe) |
| Boitatá | 100 de fúria | laranja-brasa `#ff7a1f` | anéis de queimada (acalmar, não ferir) | 3 | acalmado |
| Anhangá | 600 de vida | vermelho-brasa `#ff4a30` | brasa do peito | 4 | libertado (volta à mata) |

**Piloto recomendado: Lobisomem** (motivos no fim).

## O que vale para os quatro hoje

Os itens marcados com (t) foram confirmados rodando `chefoes.js` fora do jogo, com mundo simulado.

1. **O aviso é quase só texto.** Cada ataque mostra uma frase (`chefoes.js:133`). No corpo, só a "dupla" do Lobisomem mexe os braços (`chefoes.js:14`) e só o "berro" do Gritador abre a boca (`chefoes.js:20`). Boitatá e Anhangá não têm pose de ataque.
2. **A investida não fere no caminho (t).** O dano é calculado uma vez, no instante em que a corrida começa (`chefoes.js:126-127`). Com o jogador parado a 10 m, o lobo passou a 0,13 m dele e o dano foi zero. O mesmo código serve à investida, ao salto e ao bote.
3. **O bote do Boitatá não avança.** A função que move os chefões ignora o Boitatá (`chefoes.js:79`); ele só segue a ronda.
4. **A luta pode acabar em cerca de 5 s (t).** Todo acerto fraco vira 25 (`chefoes.js:66`) e o limite é um acerto a cada 0,2 s (`chefoes.js:60`). São 24 acertos e 5,4 s para 600 de vida. No Lobisomem, com a medalha de prata, são 12 acertos e 2,4 s. É o limite teórico, com mira perfeita, não uma partida medida.
5. **Salvas são desperdiçadas (t).** Pela mesma trava de 0,2 s, seis acertos de 50 no mesmo quadro tiraram 50 de vida, não 300. Isso afeta mísseis e drones planejados.
6. **Bom e deve ficar:** o rumo do ataque trava no início do preparo (`chefoes.js:133`), errar abre 1,4 s de contra-ataque com dano de 1,5 vez (`chefoes.js:65` e `:91`), a derrota não é fim de jogo (`missoes.js:63-69`) e há opção de reduzir clarões (`index.js:190`).

### Regras comuns propostas

- **Aviso em três camadas:** pose do corpo, desenho no chão na cor do chefão e som. O texto continua como apoio.
- **Forma antes da cor**, para quem não distingue cores: cone é golpe de frente, faixa é investida, círculo é queda, anel é onda, leque são projéteis.
- **Tempo de reação** é o tempo entre o aviso aparecer e o dano. Mínimo de 0,9 s; 1,2 s para o que cruza a arena.
- **Janela do ponto fraco:** acende por 1,4 s ou mais depois de um golpe errado. Dentro dela, dano de 1,5 vez (valor atual).
- **Duração alvo:** 90 a 150 s, a calibrar jogando. Preferir a trava de fase (a vida não passa do limite da fase antes da primeira janela do ponto fraco) a simplesmente aumentar a vida, porque os testes fixam 600.
- **Um ataque por vez**, sem dano fora da área desenhada.
- **Clareamento gradual**, sem piscar rápido, respeitando "Reduzir brilho e clarões".
- **Celular:** uma luz dinâmica por chefão, brilho falso no resto, partículas no limite atual de 96 (`ambiente.js:11`).

### Habilidades planejadas do Pit

Números da ficha do agente 19: 6 micromísseis, 20 drones, flecha com +25% por perfuração e 3 s de flares. Elas ainda não existem; as reações abaixo são proposta.

- Mísseis e drones precisam de **dano por salva**: a trava de 0,2 s deve valer por golpe, não por projétil. Também é preciso rever a regra que troca qualquer valor até 5 por 25, senão cada drone valeria um golpe inteiro.
- **Flares não devem anular tudo.** Desviam ataques guiados e chamam o olhar por até 3 s, uma vez por fase. Depois disso o chefão os ignora.
- Nenhum chefão fica preso: atordoamento máximo de 3 s, o valor atual do fogo no Lobisomem.
- Os quatro só existem em 1950 (`chefoes.js:95`), época em que o Pit pode entrar.

---

## 1. Lobisomem

**Hoje**
- Vida 600; fogo atordoa 3 s; prata dobra o dano: `lobisomem.json:3`, `:7-13`.
- Aparece sozinho à meia-noite de sexta com lua cheia: `lobisomem.json:15-22`. Arena de 38 m na Olaria: `:23-26`.
- Fase 1 "A ronda" (até 70%): garra 0,8 s / 65; uivo 1,4 s / 25 e empurra: `lobisomem.json:34-53`.
- Fase 2 "A fúria" (até 35%): investida 1,2 s / 95; dupla 0,9 s / 55 por garra; salto 1,1 s / 90; cura 10% uma vez: `lobisomem.json:56-90`.
- Fase 3 "Antes do sol": dupla, 9 m/s, foge por 7 encruzilhadas: `lobisomem.json:93-109` e `chefoes.js:116-119`.
- Modelo de 3,55 m até a orelha (medido), pelo preto, olhos amarelos: `lobisomem-visual.js:5`, `:12`.
- História: é **Tio Bento Ramires**, tropeiro sumido e tio de Gaudério: `missoes.js:79-81` e `:120-126`.

**Defeito a corrigir:** na Olaria, a fase 3 leva à perda da missão. As encruzilhadas são ruas da Vila Santana, a cerca de 1,1 km, e o jogador que se afasta 63 m do centro encerra a luta como "fugiu" (`chefoes.js:97`). No teste simulado, seguir o lobo a 2 m terminou em "fugiu" após 8,3 s (t). Hoje só se vence derrubando os 35% finais antes disso. Proposta: a arena acompanha o lobo, ou os 7 marcos ficam dentro da arena.

**Preserva-se:** nome, lua cheia de sexta, espojar na poeira, sete encruzilhadas, fogo e prata, Capela Santa Ana como abrigo (`index.js:96`), libertação de Bento, tamanho e pelo preto. O selvagem não pode ser confundido com Gaudério, que é marrom-acinzentado e mais esguio.

**Silhueta:** corcova alta, orelhas em pé, braços até o joelho, pernas de lobo. Um resto de cinta de tropeiro na cintura conta, sem texto, que ali havia um homem.

**Ponto fraco:** marca clara em X no peito, a encruzilhada onde ele se espojou. Fica coberta pelos braços e aparece no uivo e quando a investida erra.

| Fase | Ataque | Aviso visual | Reação |
|---|---|---|---|
| 1 | Garra | ombro recua, cone curto no chão | 0,9 s |
| 1 | Uivo | ergue o corpo e **mostra o peito**; anel | 1,4 s |
| 2 | Investida | quatro patas, poeira atrás, faixa | 1,2 s |
| 2 | Salto | agacha e olha o alvo; círculo na queda | 1,1 s |
| 2 | Espojar (cura) | gira na poeira; fogo ou acerto no peito interrompe | 3 s |
| 3 | Dupla | duas garras acesas, uma após a outra | 0,9 s |
| 3 | Fuga | rastro âmbar até o próximo marco | contínuo |

**Entrada (4 s):** a tropa ao longe se cala; pegadas surgem na poeira, sem corpo; a nuvem abre a lua e a sombra dele já está de pé atrás do jogador.
**Derrota (6 s):** ajoelha, a nuvem cobre a lua e a marca apaga. O pelo vira poeira levada pelo vento e resta um velho segurando a cinta. Entra a fala atual de Bento.

**Reação ao Pit**
- Mísseis: salta de lado e escapa de parte da salva; os que acertam o interrompem no meio da corrida.
- Drones: abate alguns com a dupla e, ao fazer isso, abre o peito.
- Flecha: a melhor resposta ao peito aberto; atravessa e o faz recuar um passo.
- Flares: o calor lembra fogo de chão. Ele hesita, sem os 3 s de atordoamento, que continuam sendo da tocha.

**Riscos:** o modelo também serve ao lobo da Olaria (`lobisomem.js:2`) e ao **Gaudério transformado** (`t3d/src/mundo/personagens/gauderio-visual.js`). A versão nova deve ser um arquivo próprio do chefão, para não mudar os outros dois. Pelo em muitas mechas pesa no celular: preferir poucas mechas largas.
**Missões e saves:** "O lobo voltou" e "Sete encruzilhadas" (vida de 1,5 vez, `missoes.js:120`). Manter os limites de fase 0,7 e 0,35, fixados em teste (`t3d/test/lendas.test.mjs:11`).

---

## 2. Gritador

**Hoje**
- Vida 600; prata e fogo sem efeito extra; luz 1,3 vez: `gritador.json:3`, `:5-13`.
- Fase 1 "A viração" (até 60%): some na névoa, gritos falsos, agarra 1 s / 55: `gritador.json:30-42` e `chefoes.js:112-114`, `:144`.
- Fase 2 "O berro" (até 25%): berro 1,4 s / 60 e empurra; investida 1,2 s / 95; Malacara fantasma cruza a arena: `gritador.json:45-66` e `ambiente.js:30-33`.
- Fase 3 "O duelo": faca 1,8 s / 110: `gritador.json:69-80`.
- Parado e em silêncio de 3 a 7 s, ele perde o jogador: `chefoes.js:111`.
- Modelo de 3,37 m (medido), osso e trapos esverdeados, boca e olhos laranja: `gritador-visual.js:2`.
- História: duas versões, o filho que encilhou a mãe e o guardião do tesouro: `causos.json:51-64`. A escolha final muda falas e recompensas: `missoes.js:147-150`.

**Preserva-se:** magro, alto, pálido, caveira com a boca laranja (pedido do dono, `PEDIDO_GRITADOR.txt:4-5`), espora arrastada, poncho em farrapos, responder três vezes, silêncio como defesa, duas versões da lenda e o crédito a Frank Lummertz (`index.js:17`).

**Silhueta:** um fio alto com o poncho soprado para um lado e **a mão em concha ao lado da boca**, o gesto de quem chama na névoa. A boca abre demais e a espora de roseta grande risca o chão.

**Cor:** azul-névoa em gritos e avisos. O laranja fica só na boca e nos olhos. Trocar o tom esverdeado de osso e trapos por cinza-arroxeado.

**Ponto fraco:** a garganta. Acende quando ele puxa o ar, antes do grito, e no duelo quando a faca erra.

| Fase | Ataque | Aviso visual | Reação |
|---|---|---|---|
| 1 | Gritos falsos | arcos apagados; o verdadeiro tem arco cheio e eco | sem dano |
| 1 | Agarrão | braços abrem, a espora faísca, faixa curta | 1,0 s |
| 2 | Berro | peito enche, garganta acende, cone largo | 1,4 s |
| 2 | Investida com o Malacara | cascos mudos na névoa, faixa | 1,2 s |
| 3 | Faca | lâmina sobe e para; arco no chão | 1,8 s |

**Entrada (5 s):** um grito longe, outro mais perto e silêncio. A névoa abre e ele está de costas, chamando alguém; vira só a cabeça.
**Derrota (6 s):** a faca cai, ele tenta gritar e não sai som. Tira a mão da boca e baixa a cabeça. A névoa sobe e entra a escolha atual.

**Reação ao Pit**
- Mísseis: o berro detona no ar os que vêm de frente; os que vêm por trás acertam. Ensina a flanquear.
- Drones: na fase 1 iluminam a névoa e mostram onde ele está. Na fase 2, o berro os empurra sem destruir todos.
- Flecha: acertar a garganta acesa corta o berro.
- Flares: luz afasta névoa. Abrem um clarão de 3 s e revelam a visagem; é o melhor uso deles entre os chefões.

**Riscos:** depende de som, e quem joga sem áudio precisa dos arcos na tela. Usar faca, nunca sangue (`PEDIDO_GRITADOR.txt:120`). A mão em concha precisa ler bem de costas.
**Missões e saves:** "A viração" exige o resultado `libertado` (`missoes.js:146`). O fantasma usa a fase de índice 1 (`ambiente.js:30`). O modelo também serve à Olaria e à missão antiga de Tupã (`criaturas.js:26-27`).

---

## 3. Boitatá

**Hoje**
- Barra de **fúria** de 100; armas não a reduzem: `boitata.json:3-4` e `chefoes.js:64`.
- São 10 focos e cada um apagado tira 10; os 3 últimos só com fúria até 30: `missoes.js:181-182`.
- Fase 1 "A queimada" (até 65%): faíscas 1,5 s / 65. Fase 2 "Os mil olhos" (até 30%): faíscas e bote 1,2 s / 80. Fase 3 "A mata respira": bote: `boitata.json:21-78`.
- Encarar a cabeça enche o ofuscamento e cega por 4 s: `index.js:235-238` e `regras.js:28-32`. O banhado protege: `index.js:95`.
- Corpo de 22 gomos, cerca de 13 m (calculado), cabeça a cerca de 1,4 m, pele verde-oliva com brasa: `criaturas.js:13`, `:51-52`, `:68`.
- História: guardião da mata; o vilão é quem põe fogo: `PEDIDO_BOITATA.txt:117`.

**Preserva-se:** não morre nem se fere; fúria; focos; banhado; não olhar; muitos olhos; disfarce de tronco em chamas; muda de araucária e "Olhos da Mata".

**Silhueta:** laço de cobra com o pescoço erguido, crina de chamas e olhos ao longo do corpo. Ele ergue a cabeça até 3,2 m na fase 2. Pele de carvão e brasa no lugar do verde-oliva.

**Ponto de calma (não é ponto fraco):** anéis de crosta preta, a queimada grudada no corpo. Cada grupo de focos apagado solta um anel e as chamas ali ficam mais baixas e claras. O jogador vê no corpo dele o progresso que hoje só está na barra.

| Fase | Ataque | Aviso visual | Reação |
|---|---|---|---|
| 1 | Anel de fogo (novo) | a cauda risca o chão antes de acender; há sempre uma saída | 1,8 s |
| 1 e 2 | Faíscas | a crina murcha e incha; leque de riscos | 1,5 s |
| 2 | Olhar | olhos do corpo acendem da cauda à cabeça; borda da tela | cerca de 4 s |
| 2 e 3 | Bote rasteiro | recolhe o pescoço em S; faixa | 1,2 s |
| 3 | Abraço na araucária | enrola devagar, sem atacar quem está de costas | sem dano |

**Entrada (5 s):** um tronco caído queima no campo. As brasas do tronco abrem, uma a uma, e são olhos. Ele se desenrola.
**Final (7 s):** a última crosta cai e o fogo baixa do laranja ao azul. O corpo se desfaz em luzinhas sobre o banhado. Com respeito alto, ele baixa a cabeça antes (`PEDIDO_BOITATA.txt:60`).

**Reação ao Pit**
- Mísseis e flecha: atravessam as chamas sem reduzir a fúria. Ele olha para o Pit e o aviso atual lembra dos focos. Sem castigo, para não punir quem ainda não entendeu.
- Drones: podem abafar focos comuns, no máximo dois por enxame. Os três finais continuam manuais.
- Flares: ele segue as luzes por até 3 s, como fogo-fátuo, e o caminho até um foco fica livre.
- Explosões verdes do Pit não criam foco novo.

**Riscos:** o maior risco é virar "monstro para matar". Chamas translúcidas sobrepostas pesam no celular. A arena é a mais cara: focos, banhado, araucária e fumaça. O atalho de teste sozinho não traz os focos.
**Missões e saves:** "Fogo na serra" depende de fúria 100, passo 10 e limite 30 (`missoes.js:182`): mudar um exige mudar os outros. A missão antiga de Tupã usa o mesmo modelo como guia pacífico (`cenasTupa.js:66-79`).

---

## 4. Anhangá

**Hoje**
- Vida 600; luz 1,4 vez: `anhanga.json:3`, `:6-10`. Com Tupã, na fase 4 e sob tempestade, o dano é de 1,5 vez: `chefoes.js:65`.
- Fase 1 "Cervo branco" (até 75%): galhada 1,2 s / 70; investida 1,2 s / 95; três cópias falsas: `anhanga.json:27-48` e `chefoes.js:29-31`.
- Fase 2 "As formas da mata" (até 45%): tatu, boi e pirarucu a cada 5 s; investida e bote 1,2 s / 80: `anhanga.json:51-78` e `chefoes.js:102`.
- Fase 3 "O bicho branco" (até 15%): galhada; dupla 0,9 s / 55 por garra; vultos pedindo socorro: `anhanga.json:81-104` e `chefoes.js:106`.
- Fase 4 "Sombra contra trovão": sombra 1,6 s / 80; berro 1,4 s / 60: `anhanga.json:107-127`.
- Cervo de 5,0 m até a galhada (medido), olhos de brasa, losangos vermelhos no flanco, **sem cruz na testa**: `anhanga.js:9`, `:19`, `:52`.
- História: protetor da caça e rival de Tupã, não demônio: `PEDIDO_TUPA_ANHANGA.txt:22-25`. A criança o seguiu por vontade própria: `missoes.js:217`.

**Preserva-se:** as **4 fases**, porque cada uma é uma forma e o código usa o número da fase em vários pontos (`chefoes.js:65`, `:103-109`). Também ficam olhos de brasa, losangos, cópias, falas curtas, expulsão ou pacto e a promessa de voltar.

**Silhueta:** cervo branco enorme com a galhada em taça, como a copa da araucária adulta. A copa volta na silhueta das outras formas, para saber que é sempre ele.

**Ponto fraco:** a brasa do peito, igual e na mesma cor em todas as formas. Lembra o sentido do nome: espírito, alma. Fica no peito, e não na pintura corporal ou no cocar, por respeito.

| Fase | Ataque | Aviso visual | Reação |
|---|---|---|---|
| 1 | Galhada | baixa a cabeça, tines acendem, faixa curta | 1,2 s |
| 1 | Investida | casco cava três vezes; só o verdadeiro afunda a terra | 1,2 s |
| 2 | Tatu | rachadura segue o jogador e para; círculo | 1,4 s |
| 2 | Boi | bufa e abaixa; faixa larga | 1,2 s |
| 2 | Pirarucu | a água se abre no banhado; faixa | 1,2 s |
| 3 | Garras | cena escurece, garras acesas, cone | 0,9 s |
| 4 | Sombras | manchas correm no chão antes de subir; leque | 1,6 s |
| 4 | Berro | silêncio de 1 s e depois anel | 1,4 s |

**Entrada (6 s):** filhotes levantam a cabeça todos juntos. O que parecia a copa de uma araucária se move: é a galhada.
**Derrota (7 s):** ajoelha, a névoa sobe e ele fala. Volta a ser cervo, olha para trás uma vez e some entre os troncos. Nunca morre em cena.

**Reação ao Pit**
- Mísseis: na fase 1 as cópias os atraem e somem; na fase 2 o tatu entra na terra e escapa.
- Drones: na fase 1 indicam o verdadeiro pela pegada funda. Não atacam os animais ajudantes, que só empurram.
- Flecha: ignora cópias já reveladas e acerta a brasa. Perfurar cópia não deve somar os +25%.
- Flares: contam como luz e revelam visagens por até 3 s, sem substituir o galho branco (10 s) nem o raio de Tupã.

**Riscos:** é o mais caro, com seis formas. A forma humana, de pele branca e cocar vermelho, vem das referências do dono (`anhanga-humano.js:5`, `:14`); convém ouvir pessoas indígenas antes de publicar uma versão nova. A troca a cada 5 s pode cortar um aviso: trocar só entre ataques.
**Missões e saves:** "A sombra branca" (cada animal solto tira 5% da vida, `missoes.js:216`) e "Trovão sobre o capão" (vida de 1,5 vez, `:235`). Manter o valor salvo `pacto` ou `expulsar`.

---

## Origem das lendas

O Caderno de Lendas já traz as fontes (`index.js:15-20`) e avisa que a rivalidade com Tupã é ficção do jogo. Sugestões, vindas de conhecimento geral e **a conferir em fonte antes de entrar no jogo**:
- **Lobisomem:** tradição de origem europeia, trazida pelos portugueses e recriada no Brasil.
- **Boitatá:** a versão da cobra que comeu os olhos, contada por Seu Honório, é próxima da de Simões Lopes Neto em *Lendas do Sul*. Vale citar.
- **Anhangá:** o nome é tupi. Os Campos de Cima da Serra têm história kaingang, xokleng (laklãnõ) e guarani; o Caderno pode dizer que o causo juntou tradições de lugares diferentes.

Nenhuma silhueta foi tirada de filme, jogo ou ilustração existente. Partiram dos modelos do jogo, dos pedidos do dono e do ambiente da serra.

## Impacto em saves e missões

- O save das lendas guarda causos, escolhas, itens, respeito, marca, mudas e moedas (`regras.js:15`). **Não guarda vida nem fase**, então mudar fases e visual não quebra saves.
- Não podem mudar: os `id` dos chefões, os resultados `libertado` e `acalmado`, os nomes das missões `lenda-*` (`data/missoes/lendas.js:4`) e os valores de escolha.
- Cores hoje perto do verde, a decidir: fogo-fátuo `#7cded0` e `#90eee1` (`missoes.js:157`, `:188`), partículas `#85d9d2` (`ambiente.js:12`) e trilha falsa `#a5cbb6` (`missoes.js:197`). O pedido original dizia "azul-esverdeadas" (`PEDIDO_BOITATA.txt:38`). A missão antiga já usa um azul puro, `#9fd8ff` (`cenasTupa.js:22`).

## Piloto recomendado: Lobisomem

1. **Rende para os outros.** Usa cone, faixa, círculo e anel, as quatro formas de aviso que os demais repetem.
2. **Prova o conserto mais importante.** Investida e salto são os ataques que hoje não ferem no caminho.
3. **É barato de isolar.** O modelo fica num arquivo pequeno, sem depender do boneco humano nem de arena especial.
4. **Testa todas as habilidades do Pit** com dano normal, o que o Boitatá não permite.
5. **Tem história forte e risco cultural menor** que Anhangá.

Ordem sugerida depois: Gritador (som e névoa), Boitatá (arena de fogo) e Anhangá (seis formas).

**Pronto quando:** o ataque é reconhecido só pela silhueta, a investida fere quem está na faixa e poupa quem saiu, a fase 3 pode ser jogada até o fim, a luta fica na duração alvo e os testes atuais passam.

**Precisa de outros agentes:** dano por salva (18 e 19), `index.js`, `missoes.js` e `ambiente.js` (13), efeitos de chão (20), som (07).

## Decisões para o dono

1. O Lobisomem é o piloto?
2. O fogo-fátuo passa de azul-esverdeado para azul puro, deixando o verde só com o Pit?
3. O Gritador fica com grito azul-névoa e laranja só na boca e nos olhos?
4. Drones podem apagar parte dos focos do Boitatá ou isso deve ser sempre manual?
5. A forma humana de Anhangá continua como está até ouvirmos pessoas indígenas?

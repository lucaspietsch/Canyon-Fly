# Robôs pequenos: conceito

Agente 16 · só conceito, nenhum código de jogo foi alterado. Folha de silhuetas em escala: [`robos-pequenos.svg`](robos-pequenos.svg).

Abreviações: `poderes.js`, `combate.js`, `pit.js` e `pit-voo.js` ficam em `t3d/src/mundo/poderes/`; `chefoes.js` e `regras.js`, em `t3d/src/mundo/lendas/`. "Hoje" descreve o código lido; todo o resto é proposta. Vida, dano, tempos e triângulos são valores iniciais, a calibrar jogando. Tudo é ficção.

## Resumo

| Robô | Função | Tamanho | Vida | Ponto fraco | O que cai ou apaga |
|---|---|---|---|---|---|
| Batedor voador | acha e marca | 1,7 m de asa a asa | 50 | olho do pêndulo | asas, rabicho, sensor |
| Aranha escaladora | corta o caminho | 1,4 m de altura, 2,4 m entre patas | 125 | miolo do carretel | placa frontal, patas, flange |
| Rastreador quadrúpede | persegue e desloca | 1,3 m na garupa, 2,2 m de comprimento | 150 | respiro da garupa | casco, mastro, focinho, perna |
| Enxame de sabotagem | gruda e atrapalha | 24 peças de 25 cm; roda de 1,7 m | 120 somados | nó-mestre | elos, casca do nó-mestre |

**Energia: magenta brinco-de-princesa `#ff2f9e`.** **Piloto recomendado: rastreador quadrúpede** (motivos no fim).

---

## Linguagem visual comum (pequenos e grandes)

**Ideia:** máquinas de campo que ficaram ligadas tempo demais. Nada de rosto, músculo ou arma aparente: cada peça parece feita para um trabalho (medir, puxar, pentear, prender) e é usada como ataque.

### Regra do três
1. **Íris de três pás** é sempre o ponto fraco. Fechada, só um fio de luz. Aberta, um triângulo magenta com miolo claro. Nada mais no robô usa esse desenho.
2. **Fenda do olho** é sempre horizontal e mostra a intenção: gira para onde vai atacar. Escura, o robô não enxerga.
3. **Parafusos em trio** em cada junta e placa. Nos grandes, 3, 6 ou 9, do mesmo tamanho real: a quantidade mostra a escala.

### Materiais

| Parte | Material | Cor |
|---|---|---|
| Placa | tinta mineral fosca | cinza-caulim `#b8ad9c` |
| Chassi | metal fundido | cinza-basalto `#444a53` |
| Bucha, garra, tirante | cobre gasto, sem brilho próprio | `#a9714b` |
| Mangueira, sola | borracha | `#23272d` |
| Energia | emissivo | magenta `#ff2f9e`, miolo `#ffe3f2` |

- **Placas:** chapa grossa de cantos cortados, sobreposta como telha. Têm folga visível, por onde se vê o chassi.
- **Juntas:** disco escuro, anel de cobre e três parafusos. O anel dos grandes ganha espessura, não enfeite.
- **Desgaste:** tinta comida nas quinas, metal claro onde peças roçam, barro vermelho até o joelho, líquen cinza ou ocre em robô parado. Sem líquen verde.
- **Sem texto, número, bandeira, logotipo ou marca.**
- **Proporção:** cerca de 60% placa, 30% chassi, 8% cobre e no máximo 2% luz fora de ataque.

### Por que magenta
- Verde é do Pit; âmbar, azul-névoa, laranja e vermelho-brasa são dos chefões.
- **Violeta já está ocupado:** raios da aura do Pit (`pit-voo.js:50`), velocímetro (`pit-voo.js:212`), assombração (`pit.js:110`) e portal. Azul-claro é dos cães-robô e do scan do Pit (`pit-voo.js:183`, `:189`).
- Comparei a distância de cor (Lab) com verde, âmbar, azul-névoa, laranja, vermelho e violeta do Pit, em visão normal e em simulação de dois tipos de daltonismo. Entre quatro magentas, este teve a menor distância mais alta: 56 na visão normal (contra o violeta) e 33 com daltonismo (contra o azul-névoa). É um cálculo, não um teste com pessoas.
- O nome vem do brinco-de-princesa, flor do Rio Grande do Sul (conhecimento geral, a conferir antes de citar no jogo).
- A cor nunca carrega a informação sozinha: forma no chão, pose e som dizem o mesmo.

### Quatro estágios de dano

| Estágio | Visual | Som |
|---|---|---|
| Inteiro | luz firme, placas alinhadas | motor redondo |
| Riscado | placa torta, metal claro à vista | chapa batendo |
| Aberto | peça no chão, tirantes expostos, faísca clara | motor falhando |
| Em pane | fenda e íris piscam devagar, fumaça cinza | rangido, queda de tom |

- **Cada peça que cai muda o comportamento.** Peça sem efeito no jogo não vale o custo.
- A luz apaga de fora para dentro: primeiro o sensor da peça, por último a íris.
- Peça caída fica 6 s no chão e some afundando; no celular, no máximo 8 peças ao mesmo tempo.
- O robô desmonta, sem sangue, óleo vermelho ou grito. Explosão só quando o golpe for do Pit, e então verde.

### Avisos de ataque
As mesmas formas dos chefões: cone, faixa, círculo, anel e leque. Aviso em três camadas (pose, desenho no chão, som), nunca menos de **0,9 s**. O rumo trava no início do aviso. Errar abre a íris por **1,4 s**, com dano de 1,5 vez, como nos chefões (`chefoes.js:65`, `:91`). No máximo **dois avisos ao mesmo tempo** por grupo.

---

## 1. Batedor voador

**Função:** olheiro. Sozinho quase não fere; acompanhado, faz os outros acertarem melhor. É o primeiro alvo a derrubar.

**Silhueta:** uma argola deitada com asas em foice de tamanhos diferentes, um pêndulo embaixo e um rabicho em gomos atrás, como uma biruta. Não tem quatro hélices, para não ser confundido com os drones do Pit (`pit-voo.js:171`).

**Peças e desgaste:** rotor dentro da argola (borda descascada por galhos), duas asas de equilíbrio, pêndulo com a íris, rabicho que mostra o vento e serve de leme.

**Locomoção:** paira entre 2 e 12 m do chão e balança no pêndulo. Vira antes com o rabicho e só depois com o corpo. Até 11 m/s. Não atravessa copa: contorna ou sobe.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Mira | pêndulo abre, facho no chão vira círculo que se fecha | 1,5 s | marca por 6 s, sem dano; sair do círculo anula |
| Rasante | rabicho estica reto, corpo inclina, faixa | 1,2 s | 30 |
| Lascas | asas batem uma vez, leque de riscos | 1,0 s | 12 por lasca, até 3 |

**Ponto fraco:** olho do pêndulo, aberto durante a mira e depois do rasante errado. O momento em que ele mais ajuda os outros é o melhor para derrubá-lo.

**Dano por partes**
- Asa cai: voa torto e o rasante faz curva visível.
- Rabicho cai: demora a virar.
- Sensor apaga: não marca mais; só repete lascas na última posição vista.

**Som:** zumbido de argola com um estalo de pano no rabicho. Na mira, três notas subindo.

**Onde aparece:** bordas de cânion (sobe de baixo do paredão), clareiras e telhados altos da cidade.

---

## 2. Aranha escaladora

**Função:** controla o caminho. Espera no paredão, desce pelo cabo e fecha trilhas, com espaço para contornar.

**Silhueta:** seis joelhos mais altos que o corpo e um carretel redondo nas costas, com o cabo subindo. Seis patas em vez de oito: lê como aranha e custa menos.

**Peças e desgaste:** patas em dois segmentos com ponta de cobre polida pela pedra, cabeça baixa com fenda larga, carretel com três flanges, cabo marcado de barro. Buchas arranhadas de um lado só.

**Locomoção:** três patas andam enquanto três seguram. 3,5 m/s no chão, 2,5 m/s na pedra, descida pelo cabo a 6 m/s. No basalto, finca a ponta e solta poeira cinza.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Bote | joelhos fecham, cabo estica, círculo na queda | 1,3 s | 55 |
| Fincada | duas patas da frente sobem, cone curto | 0,9 s | 40 |
| Cabo | carretel gira ao contrário, faixa fina | 1,1 s | 10 e puxa 4 m |

**Regra de segurança:** o cabo nunca puxa em direção ao vazio nem funciona a menos de 8 m de uma borda.

**Ponto fraco:** miolo do carretel. Abre quando o cabo está esticado e por 1,4 s depois do bote errado. Visto de trás e de baixo enquanto desce.

**Dano por partes**
- Placa frontal cai: a fenda fica exposta e a fincada perde alcance.
- Pata cai: manca. Com três patas perdidas, não escala mais. Nunca fica sem andar.
- Flange cai: o cabo embola e o ataque de cabo acaba.

**Som:** pontas na pedra em grupos de três, catraca do carretel e um assobio de cabo antes do bote.

**Onde aparece:** paredões e beiras largas dos cânions, pontilhões e ruínas de concreto de 2071. Na mata, só em pedra; não derruba árvore.

---

## 3. Rastreador quadrúpede

**Função:** pressão. Segue pegadas, tira o jogador do lugar e chama os outros. Ensina a desviar e a atacar por trás.

**Silhueta:** garupa alta e frente baixa, focinho em forma de pente encostado no chão e um mastro com três lâminas. Casco em telhas, inspirado no tatu. **Não é um cão:** os cães-robô do Pit são claros, retos, com cabeça e olho azul (`pit-voo.js:183-184`); este não tem cabeça erguida nem arma nas costas.

**Peças e desgaste:** dentes de cobre gastos de forma desigual, casco riscado nas laterais, pernas de trás fortes, tirantes na barriga, mastro torto. Deixa seis riscos no chão, uma pista que o jogador pode seguir.

**Locomoção:** passo, trote e arrancada, de 1,5 a 8 m/s. O pé apoia antes do peso e o corpo acompanha a inclinação do terreno. Freia de lado e levanta poeira. Curva aberta em velocidade: dá para usar isso contra ele.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Arrancada | focinho sobe, garupa baixa, faixa | 1,2 s | 60, em todo o caminho desenhado |
| Varrida | cabeça recua para um lado, cone | 0,9 s | 35 |
| Chamado | mastro acende de baixo para cima, anel | 1,4 s | 20 e marca por 6 s; derrubar o mastro cancela |

**Ponto fraco:** respiro da garupa, atrás. Abre 1,4 s após a arrancada errada e enquanto o mastro acende.

**Dano por partes**
- Casco cai em três telhas, da frente para trás.
- Mastro quebra: acaba o chamado.
- Focinho racha: perde o rastro, e agachar ou parar longe basta para despistar.
- Uma perna falha: a arrancada fica mais curta e puxa para o lado. Só uma perna pode falhar.

**Som:** pente raspando cascalho, trote em quatro tempos e um sopro grave antes da arrancada. O chamado são duas notas longas.

**Onde aparece:** campos entre a mata e o cânion, trilhas largas, estrada de terra e arredores vazios da cidade.

---

## 4. Enxame de sabotagem

**Função:** atrapalhar, não matar. Gruda, trava a recarga de mana ou stamina e apaga luzes. Obriga a usar golpe em área.

**Silhueta:** carrapichos metálicos com nove ganchos. Sozinhos rolam e saltam. Juntos desenham formas claras: **roda** para atacar, **cerca** para prender e **bola** para proteger o nó-mestre. Rola no chão e não tem asas, ao contrário das moscas do Pit (`pit-voo.js:106-107`).

**Peças e desgaste:** casca em duas metades (clara e escura), ganchos de cobre tortos, uma luz triangular. O nó-mestre tem 40 cm sem os ganchos e leva a única íris.

**Locomoção:** rola a 7 m/s, salta até 2 m, sobe parede só em corrente. Os elos magenta entre as peças mostram quem está ligado.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Roda | peças se alinham e giram paradas, faixa | 1,2 s | 45 |
| Cerco | anel no chão, sempre com uma saída | 1,5 s | 8 por segundo até sair |
| Grude | peças encolhem e tremem, leque | 1,0 s | 5 por peça, até 5; recarga parada por 4 s |

Pular, usar o escudo ou golpear em área solta as peças. O efeito não acumula tempo nem mexe nos controles ou no HUD. Luzes apagadas voltam em até 20 s ou quando o nó-mestre cai; nunca apaga luz de missão.

**Ponto fraco:** nó-mestre, no centro da roda. Abre enquanto a forma se monta e quando ela erra.

**Dano por partes**
- A cada 5 pontos cai uma peça e a roda fica visivelmente menor.
- Com menos de 8 peças não há mais roda nem cerco.
- Casca do nó-mestre cai e a íris fica aberta por mais tempo.
- Sem nó-mestre, as peças apagam em onda, do centro para fora.

**Som:** chocalho de ganchos, que vira ritmo quando se organiza. O silêncio repentino avisa o grude.

**Onde aparece:** pátios vazios, postes e cercas na borda da cidade à noite, galpões e mata baixa. Poucos robôs com ele, por leitura e custo.

---

## Reação às habilidades do Pit

Mísseis, flecha e flares ainda não existem no jogo; o enxame planejado de 20 drones também não. Os números são da ficha do agente 19: 6 micromísseis, 20 drones, +25% por perfuração e 3 s de flares.

| Robô | 6 micromísseis | 20 drones | Flecha perfurante | Flares (3 s) |
|---|---|---|---|---|
| Batedor | foge para o lado; 2 bastam | tenta subir; enroscam no rabicho | derruba no olho e segue para outro alvo | mira o flare e abre o pêndulo |
| Aranha | recolhe patas e perde placas | as patas da frente abatem alguns; os outros vão ao cabo | atravessa a placa e acerta o carretel | dá o bote no lugar errado |
| Rastreador | arranca para fora; casco segura a primeira salva | gira para tirá-los da garupa e se expõe | de trás, atravessa o respiro; de frente, para no casco | segue o calor e arranca para o flare |
| Enxame | espalha; cada míssil leva até 4 peças | disputa peça a peça no ar | passa por várias peças em linha na roda | metade corre para a luz e a forma se desfaz |

- **Nunca travado:** atordoamento máximo de 3 s. Um segundo flare em menos de 12 s segura só 1,5 s.
- Flares desviam ataques guiados e o olhar, não um golpe que já começou.
- Cada habilidade é boa contra um robô e razoável nos demais. Nenhuma é obrigatória.
- **Hackear já existe** e hoje desliga aparelhos por até 30 s (`t3d/src/mundo/nano/hack-estado.js:3`). Em robôs, proponho limite de 3 s; até isso existir, eles entram como imunes, opção que o registro já aceita (`dispositivos.js`).
- Parar o tempo já funciona se o robô usar o `tick` do alvo registrado (`poderes.js:249-253`).

## O que o combate de hoje exige

1. **O jogo não informa qual parte foi atingida.** `aoFlecha` e `dano` recebem só o valor (`poderes.js:244`, `:36`). Placas por mira precisam do ponto de impacto (agentes 18 e 19). Enquanto isso, o piloto derruba peças pela vida: 75%, 50% e 25%.
2. **Todo golpe simples vira 25 e a vida vira 100** (`poderes.js:34-36`). Para usar vida própria, o robô registra `_padrao: true`, como os chefões (`chefoes.js:46`), e trata os valores crus.
3. **Trava de 0,2 s por alvo** (`poderes.js:36`) desperdiça salvas. O dano por salva já pedido no conceito dos chefões também vale aqui.
4. **Alvo morto encolhe e some em 0,9 s** (`poderes.js:250`). Para as peças caírem, o robô precisa cuidar da própria queda e sair da lista.
5. **Alvo voador:** com altura 0 a mira usa 1,4 m e passa por cima (`poderes.js:85`). O batedor deve registrar uma altura pequena, maior que zero.
6. O `id` não pode começar com `capa` nem com o nome de um chefão, ou o jogo o trata como chefão (`poderes.js:33`).
7. Os cones ignoram altura (`combate.js:3-6`), então golpes de chão atingem o batedor em voo. Decidir com o agente 18.

## Onde aparecem sem quebrar missões

- **Épocas:** 2026 e 2071. Nunca em 1950 nem em 1689-1700, onde ficam as lendas e a história de Atiara.
- **Só sem missão ativa**, salvo missão própria de robôs. As lendas já usam essa checagem (`t3d/src/mundo/lendas/index.js:226`). Se uma missão começar, eles recuam e somem fora da vista.
- **Longe da operação:** no mínimo 150 m da tirolesa, dos pontos de início de missão, dos visitantes e dos resgates. Nunca na escola, na praça ou na igreja.
- **Bichos e pessoas não são alvo**, e a mata não queima nem cai. Bichos se afastam.
- **Cidade:** só à noite, em pátios e bordas vazias, nunca entre moradores.
- **Borda de cânion:** nenhum golpe empurra o jogador para o vazio.
- **Fuga:** a 80 m do ponto deles, desistem e voltam. Sem perseguição pelo mapa.
- Encontros não entram no save. O arquivo de missões fica intocado.

| Lugar | Grupo sugerido |
|---|---|
| Borda de cânion | 1 batedor e 1 aranha |
| Campo e trilha larga | 1 rastreador, depois com 1 batedor |
| Mata baixa e clareira | 1 rastreador ou 1 enxame |
| Borda da cidade à noite | 1 enxame e 1 batedor |
| Ruínas de 2071 | grupo misto de até 4 |

## Orçamento para celular

Metas de produção, **não medidas**. LOD troca com folga de 10% na distância, para não piscar.

| Robô | Perto (até 18 m) | Médio (até 45 m) | Longe (até 120 m) |
|---|---|---|---|
| Batedor | 3.000 | 1.000 | 200 |
| Aranha | 5.500 | 1.800 | 350 |
| Rastreador | 6.000 | 2.000 | 400 |
| Enxame, por peça | 160 | 48 | 1 ponto de luz |
| Nó-mestre | 900 | 300 | 1 ponto de luz |

- **Celular:** até 3 robôs e 1 enxame de 16 peças, com um só robô no nível "perto"; teto de 15 mil triângulos no total. **PC:** até 6 robôs e 1 enxame de 24.
- **Instancing por peça:** pata, junta, placa e carrapicho são malhas repetidas. Uma chamada de desenho por tipo de peça e nível, não por robô.
- **Dois materiais para a família:** um opaco com cor por vértice e um emissivo. Um atlas de desgaste de 1024 px, 512 no celular.
- **Movimento sem ossos na malha:** peças rígidas giram nas juntas. O pé procura o chão só no nível "perto".
- **Zero luz dinâmica nova** por robô: brilho no material e halo plano. No máximo uma luz compartilhada, só no PC.
- Desenhos no chão reaproveitados de uma reserva fixa de 6; faíscas e fumaça no limite que o agente 20 definir.
- Clarões suaves, abaixo de 3 por segundo, respeitando "Reduzir brilho e clarões".

---

## Piloto recomendado: rastreador quadrúpede

1. **Prova a linguagem inteira:** telhas que caem, junta com peso, fenda, íris e mastro que apaga.
2. **Resolve o passo no terreno**, base da aranha e dos robôs grandes.
3. **Usa faixa, cone e anel**, três das cinco formas de aviso, e conserta de saída a investida que não fere no caminho, defeito achado nos chefões.
4. **Todos os personagens conseguem enfrentá-lo**, porque anda no chão. O batedor exigiria mira em altura logo de início.
5. **Tem o maior risco de confusão** com algo do Pit (os cães-robô). Melhor testar cedo.

O batedor seria mais barato, mas não ensina nada sobre pernas e peso. O enxame depende de golpe em área; a aranha, de paredão.

Ordem depois: batedor, enxame e aranha.

**Pronto quando:** se reconhece o robô e o ataque só pela sombra; as quatro peças caem e mudam o comportamento; a arrancada fere quem está na faixa e poupa quem saiu; nenhum pé escorrega ou afunda na encosta; fica dentro do orçamento e os testes atuais passam.

**Precisa de outros agentes:** ponto de impacto e dano por salva (18 e 19), poeira e desenhos no chão (20), som (07), regra de aparição (18).

## Decisões para o dono

1. O rastreador é o piloto?
2. O magenta `#ff2f9e` está aprovado para toda a família, inclusive os robôs grandes?
3. De onde eles vêm? Sugestão: máquinas de campo de 2071 que atravessaram o portal. Isso explica aparecerem em 2026.
4. Podem aparecer na borda da cidade à noite ou só em cânions, matas e ruínas?
5. O encontro acontece sozinho no passeio ou só por missão e modo de teste, no começo?

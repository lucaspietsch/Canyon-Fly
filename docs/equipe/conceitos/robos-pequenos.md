# Robôs pequenos: conceito

Agente 16 · só conceito, nenhum código de jogo foi alterado. Folha de silhuetas em escala: [`robos-pequenos.svg`](robos-pequenos.svg).

Abreviações: `poderes.js`, `combate.js`, `pit.js` e `pit-voo.js` ficam em `t3d/src/mundo/poderes/`; `chefoes.js` e `regras.js`, em `t3d/src/mundo/lendas/`. "Hoje" descreve o código lido; todo o resto é proposta. Vida, dano, tempos e triângulos são valores iniciais, a calibrar jogando. Tudo é ficção.

## Resumo

| Robô | Função | Tamanho | Vida (normal) | Luta (normal) | Ponto fraco | Peças, na ordem |
|---|---|---|---|---|---|---|
| Batedor voador | acha e marca | 1,7 m de asa a asa | 120 | 8 a 12 s | olho do pêndulo | asa, rabicho, sensor |
| Aranha escaladora | corta o caminho | 1,4 m de altura, 2,4 m entre patas | 360 | 25 a 35 s | miolo do carretel | placa frontal, pata, flange |
| Rastreador quadrúpede | ouve e desloca | 1,4 m de altura, 2,3 m de comprimento | 480 | 35 a 45 s | tampa da viga | bruaca, cincerro, sapata |
| Enxame de sabotagem | gruda e atrapalha | 24 peças de 25 cm; roda de 1,7 m | nó-mestre 120 + 24 peças de 10 | 20 a 30 s | nó-mestre | 6 carrapichos por estágio |

**Energia: magenta brinco-de-princesa `#ff2f9e`.** **Piloto recomendado: rastreador quadrúpede** (motivos no fim).

---

## Linguagem visual comum (pequenos e grandes)

**Ideia:** máquinas de campo que ficaram ligadas tempo demais. Nada de rosto, músculo ou arma aparente: cada peça parece feita para um trabalho (medir, puxar, pentear, prender) e é usada como ataque.

### Regra do três
1. **Íris de três pás** é sempre o ponto fraco. Fechada, só um fio de luz. Aberta, um triângulo magenta com miolo claro. **O triângulo magenta é reservado a ela.** Luz de estado comum é ponto redondo; intenção é fenda.
2. **Fenda do olho** é sempre horizontal e mostra a intenção: gira para onde vai atacar. Escura, o robô perdeu o rumo.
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
- **Sem texto, número, bandeira, logotipo ou marca.**
- **Proporção:** cerca de 60% placa, 30% chassi, 8% cobre e no máximo 2% luz fora de ataque.

### Desgaste (desenhado na folha)

| Marca | Onde | O que conta |
|---|---|---|
| Quina gasta, metal claro | cantos de placa, ponta de asa, borda de caixa | onde uma peça roça na outra |
| Riscos em grupo, mesma direção | lado de fora de pernas e asas | galho, pedra e cerca |
| Barro vermelho seco, borda em língua | da ponta até o joelho, com respingos acima | por onde andou; some na chuva |
| Líquen cinza e ocre, nunca verde | face de cima, placas paradas | há quanto tempo está ali |

Cabe no atlas comum: uma máscara por marca, sem material extra.

### Por que magenta
- Verde é do Pit; âmbar, azul-névoa, laranja e vermelho-brasa são dos chefões.
- **Violeta já está ocupado:** raios da aura do Pit (`pit-voo.js:50`), velocímetro (`pit-voo.js:212`), assombração (`pit.js:110`) e portal. Azul-claro é dos cães-robô e do scan do Pit (`pit-voo.js:183`, `:189`).
- Comparei a distância de cor (Lab) com verde, âmbar, azul-névoa, laranja, vermelho e violeta do Pit, em visão normal e em simulação de dois tipos de daltonismo. Entre quatro magentas, este teve a menor distância mais alta: 56 na visão normal (contra o violeta) e 33 com daltonismo (contra o azul-névoa). É um cálculo, não um teste com pessoas.
- O nome vem do brinco-de-princesa, flor do Rio Grande do Sul (conhecimento geral, a conferir antes de citar no jogo).
- A cor nunca carrega a informação sozinha: forma no chão, pose e som dizem o mesmo.

### Quatro estágios de dano
Regra única para os quatro: **três limites de vida, três peças, quatro estágios.**

| Vida | Estágio | O que acontece | Som |
|---|---|---|---|
| 100 a 75% | Inteiro | luz firme, placas alinhadas | motor redondo |
| 75 a 50% | Riscado | cai a 1ª peça; placa torta | chapa batendo |
| 50 a 25% | Aberto | cai a 2ª peça; tirantes expostos, faísca clara | motor falhando |
| 25 a 0% | Em pane | cai a 3ª peça; fenda pisca devagar, fumaça cinza | rangido, queda de tom |

- **Trava de estágio:** um golpe ou salva não atravessa mais de um limite. Ao cair a peça, a vida para nesse limite por 1,2 s, enquanto o robô cambaleia. Assim os quatro estágios sempre aparecem.
- **Cada peça que cai muda o comportamento.** Peça sem efeito no jogo não vale o custo.
- Quando existir ponto de impacto, a peça atingida é a que cai; continuam sendo três.
- A luz apaga de fora para dentro: primeiro a peça, por último a íris.
- Peça caída fica 6 s no chão e some afundando; no celular, no máximo 8 ao mesmo tempo.
- O robô desmonta, sem sangue, óleo vermelho ou grito. Explosão só quando o golpe for do Pit, e então verde.

### Avisos de ataque
As formas vêm do **código único de avisos** em [`chefoes.md`](chefoes.md), seção "Código único de avisos (chefões e robôs)", commit `af39e1c` do agente 15. Aquela tabela é a fonte; aqui ficam só os nomes e tempos dos robôs.

- **Cheio fere, só contorno tracejado não fere.** O leque é sempre tracejado, porque os riscos são os projéteis.
- **Anel sempre tem saída.** Cone duplo (dois golpes seguidos) está na legenda, mas nenhum robô pequeno usa.
- Três camadas: pose, desenho no chão e som. Nunca menos de **0,9 s**, em nenhuma dificuldade.
- O rumo trava no início do aviso. Errar abre a íris por **1,4 s**, com dano de 1,5 vez, como nos chefões (`chefoes.js:65`, `:91`).
- No máximo **dois avisos ao mesmo tempo** por grupo.

---

## Dificuldade e duração da luta

### Um arquivo só
Pedido do dono. Proposta: **`data/robos/dificuldade.js`**, do agente 18. Aqui fica só a especificação; o arquivo não foi criado. Nenhum robô guarda número de equilíbrio no próprio código.

O arquivo tem duas partes: `base`, com os valores do nível normal por robô (vida, dano, reação, recarga e tamanho do grupo, os deste documento), e `niveis`, com multiplicadores:

| Parâmetro | Passeio | Normal | Difícil |
|---|---|---|---|
| `vida` | × 0,7 | × 1 | × 1,3 |
| `dano` | × 0,5 | × 1 | × 1,4 |
| `reacao` (tempo de aviso) | × 1,4 | × 1 | × 0,85, com piso de 0,9 s |
| `quantidade` (robôs no grupo) | no máximo 1 | 1 a 2 | 2 a 3 |
| `pecasEnxame` | 12 | 24 (16 no celular) | 24 (16 no celular) |
| `recarga` (entre ataques) | × 1,5 | × 1 | × 0,8 |
| `janela` (íris aberta) | 2,0 s | 1,4 s | 1,2 s |
| `avisosJuntos` | 1 | 2 | 2 |

- Limites fixos, fora dos níveis: reação mínima de 0,9 s, atordoamento máximo de 3 s e teto de robôs do aparelho.
- Trocar de nível vale no próximo encontro, nunca no meio da luta.
- Golpes com base de 0,9 s não encurtam no difícil; ficam mais difíceis pela recarga e pelo grupo.

### Conta da duração
Hipótese a calibrar: jogador médio acerta quatro golpes de 25 a cada 8 s, um deles na íris (37,5). Dá **112,5 a cada 8 s, cerca de 14 por segundo**.

| Robô | Vida | Tempo pela conta | Com as pausas de peça | Alvo |
|---|---|---|---|---|
| Batedor | 120 | 8,5 s | 12 s | 8 a 12 s |
| Aranha | 360 | 26 s | 29 s | 25 a 35 s |
| Rastreador | 480 | 34 s | 38 s | 35 a 45 s |

- Rastreador: cerca de 17 acertos, ou 20 se nenhum pegar a íris. Cada estágio dura perto de 9 s.
- **Enxame:** o nó-mestre tem **vida própria de 120** e só recebe dano com a íris aberta. Quatro acertos na íris bastam, e cada um solta também um quarto dos carrapichos, para os estágios aparecerem. Com uma abertura a cada 7 s, dá perto de 28 s. Pelo caminho da área, 18 carrapichos a menos deixam a íris sempre aberta.
- **Limite por salva no enxame:** um golpe em área tira no máximo **4 carrapichos**; uma salva inteira (mísseis ou drones), no máximo **6**, um estágio. Um golpe simples tira 1.

### A trava de 0,2 s
A trava, a troca de todo valor por 25 e a vida fixa em 100 vêm do mesmo trecho de `registra` (`poderes.js:32-37`), que só vale para alvos **sem** `_padrao`. **Com `_padrao: true`, o robô escapa das três.** Isso traz deveres:

- Recebe o valor cru do golpe: 1 num tiro comum, 0,5 numa rajada dos drones do Pit (`pit-voo.js:33`). Proposta: multiplicar por 25.
- Perde os bônus aplicados ali (golpe forte, especial e forma de lobo). O robô precisa consultar os mesmos campos de `M.poderes.S`.
- Sem trava nenhuma, tiro contínuo derreteria tudo. A trava passa a ser **por golpe**, não por alvo: o mesmo golpe não conta duas vezes em 0,2 s, mas uma salva soma seus acertos até o limite de estágio.
- Os chefões usam `_padrao: true` e escapam desta trava, mas têm outra igual, própria (`chefoes.js:60`). Os robôs não devem copiá-la.

---

## 1. Batedor voador

**Função:** olheiro. Sozinho quase não fere; acompanhado, faz os outros acertarem melhor. É o primeiro alvo a derrubar.

**Silhueta:** uma argola deitada com asas em foice de tamanhos diferentes, um pêndulo embaixo e um rabicho em gomos atrás, como uma biruta. Não tem quatro hélices, para não ser confundido com os drones do Pit (`pit-voo.js:171`).

**Peças e desgaste:** rotor dentro da argola (borda descascada por galhos), duas asas de equilíbrio, pêndulo com a íris, rabicho que mostra o vento e serve de leme.

**Locomoção:** paira entre 2 e 12 m do chão e balança no pêndulo. Vira antes com o rabicho e só depois com o corpo. Até 11 m/s. Não atravessa copa: contorna ou sobe.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Mira | pêndulo abre, facho no chão vira círculo **só em contorno** que se fecha | 1,5 s | marca por 6 s, sem dano; sair do círculo anula |
| Rasante | rabicho estica reto, corpo inclina, faixa | 1,2 s | 30 |
| Lascas | asas batem uma vez, leque de riscos | 1,0 s | 12 por lasca, até 3 |

**Ponto fraco:** olho do pêndulo, aberto durante a mira e depois do rasante errado. O momento em que ele mais ajuda os outros é o melhor para derrubá-lo.

**Dano por partes**
- 75%, asa cai: voa torto e o rasante faz curva visível.
- 50%, rabicho cai: demora a virar.
- 25%, sensor apaga: não marca mais; só repete lascas na última posição vista.

**Som:** zumbido de argola com um estalo de pano no rabicho. Na mira, três notas subindo.

**Onde aparece:** bordas de cânion (sobe de baixo do paredão), clareiras e telhados altos da cidade.

---

## 2. Aranha escaladora

**Função:** controla o caminho. Espera no paredão, desce pelo cabo e fecha trilhas, com espaço para contornar.

**Silhueta:** seis joelhos mais altos que o corpo e um carretel redondo nas costas, com o cabo subindo. Seis patas em vez de oito: lê como aranha e custa menos. **Opção para o dono**, desenhada em pequeno na folha: (A) seis patas, a base; (B) seis patas e dois palpos curtos na frente, só de enfeite, que somam oito pontas e cerca de 400 triângulos no nível perto. Os palpos não fincam nem quebram.

**Peças e desgaste:** patas em dois segmentos com ponta de cobre polida pela pedra, cabeça baixa com fenda larga, carretel com três flanges, cabo marcado de barro. Buchas arranhadas de um lado só.

**Locomoção:** três patas andam enquanto três seguram. 3,5 m/s no chão, 2,5 m/s na pedra, descida pelo cabo a 6 m/s. No basalto, finca a ponta e solta poeira cinza.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Queda | joelhos fecham, cabo estica, círculo na queda | 1,3 s | 55 |
| Fincada | duas patas da frente sobem, cone curto | 0,9 s | 40 |
| Cabo | crava um gancho na pedra e o carretel gira ao contrário; faixa fina até o gancho | 1,1 s | 10 e puxa até 4 m |

**Cabo na beira do cânion.** Ela vive ali, então o cabo funciona ali, mas **só puxa para longe do vazio**:
1. Antes do aviso, ela crava o gancho do lado de dentro, a 6 m ou mais da borda. O cabo puxa para o gancho, não para ela.
2. O caminho e o ponto de chegada são conferidos de meio em meio metro. Se algum trecho se aproxima da borda ou tem desnível acima de 1 m, escolhe outro ponto.
3. Sem ponto seguro, não usa o cabo: faz a queda ou a fincada.
4. O puxão termina no chão e para na hora se o jogador pular. Nenhum outro golpe dela empurra.

Efeito no jogo: ser puxado tira o jogador da beira e o leva para onde ela quer lutar. O gancho no chão mostra a direção antes do golpe.

**Ponto fraco:** miolo do carretel. Abre quando o cabo está esticado e por 1,4 s depois da queda errada. Visto de trás e de baixo enquanto desce.

**Dano por partes**
- 75%, placa frontal cai: a fenda fica exposta e a fincada perde alcance.
- 50%, uma pata cai: manca e não escala mais. Continua andando com cinco.
- 25%, flange cai: o cabo embola e o ataque de cabo acaba.

**Som:** pontas na pedra em grupos de três, catraca do carretel e um assobio de cabo antes da queda.

**Onde aparece:** paredões e beiras largas dos cânions, pontilhões e ruínas de concreto de 2071. Na mata, só em pedra; não derruba árvore.

---

## 3. Rastreador quadrúpede

**Função:** pressão. Localiza pelo som dos passos, tira o jogador do lugar e ensina a contornar para atacar por trás.

**Silhueta:** um **cavalete de carga** que anda. Uma viga comprida e reta sobre quatro estacas abertas em A, duas bruacas (caixas de couro dos tropeiros) penduradas dos lados e um cincerro na ponta. Pés largos e chatos. Parece um móvel de galpão, não um animal: sem cabeça, pescoço, focinho, cauda ou casco de placas.

**Distância de outras obras e do Pit:** a primeira versão, com garupa blindada, focinho-ferramenta e chamado de reforço, foi abandonada por lembrar quadrúpedes mecânicos de outros jogos. Esta nasce da tropa da serra. Também não se confunde com os cães-robô do Pit, claros, com cabeça e olho azul (`pit-voo.js:183-184`).

**Peças e desgaste:** viga com placas, estacas que encurtam e alongam por dentro da luva, bruacas com tampa e tiras, cincerro de cobre, quatro sapatas que sentem o chão. Barro nas estacas, quinas das caixas comidas, riscos de cerca, líquen na tampa.

**Locomoção:** passo de cavalete: o par da frente anda, a viga desliza sobre ele, o par de trás alcança. De 1,5 a 6 m/s. As estacas mudam de comprimento e a viga fica quase nivelada na encosta. As bruacas balançam com atraso, o que dá peso. Não galopa nem salta.

**Como persegue:** é **cego e ouve pelo chão**. A cada 4 s para, firma as sapatas e escuta. Correr e pousar perto entregam a posição; andar devagar ou ficar parado, não. Ele vai até o último som, não até o jogador. Não chama reforço.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Arrancada | a viga recua inteira sobre as estacas e trava; faixa | 1,2 s | 60, em todo o caminho desenhado |
| Varrida | uma estaca da frente sai do chão e abre para o lado; cone | 0,9 s | 35 |
| Chamado | sacode o cincerro e bate as quatro sapatas; anel **aberto atrás dele** | 1,4 s | 20; o eco revela onde o jogador está |

A saída do anel leva justamente ao ponto fraco. "Chamado" é chamar e esperar o eco, como se faz na beira do cânion.

**Ponto fraco:** tampa da viga, na ponta de trás. Abre 1,4 s depois da arrancada errada, quando a viga passa do ponto e sobra para trás, e durante o chamado.

**Dano por partes**
- 75%, uma bruaca cai: fica torto e a arrancada puxa para o lado mais pesado.
- 50%, o cincerro cai: acaba o chamado.
- 25%, uma sapata racha: ouve só a metade da distância e o passo sai em falso.

**Som:** cincerro a cada passo, mais rápido quando ouve algo. Silêncio total quando escuta. Madeira e ferro rangendo antes da arrancada.

**Onde aparece:** campos entre a mata e o cânion, trilhas largas, estrada de terra e arredores vazios da cidade.

---

## 4. Enxame de sabotagem

**Função:** atrapalhar, não matar. Gruda, trava a recarga de mana ou stamina e apaga luzes. Obriga a usar golpe em área.

**Silhueta:** carrapichos metálicos com nove ganchos. Sozinhos rolam e saltam. Juntos desenham formas claras: **roda** para atacar, **cerca** para prender e **bola** para proteger o nó-mestre. Rola no chão e não tem asas, ao contrário das moscas do Pit (`pit-voo.js:106-107`).

**Peças e desgaste:** casca em duas metades (clara e escura), ganchos de cobre tortos, um ponto de luz **redondo** e fora do centro. O triângulo fica só no nó-mestre. O nó-mestre tem 40 cm sem os ganchos e leva a única íris.

**Locomoção:** rola a 7 m/s, salta até 2 m, sobe parede só em corrente. Os elos magenta entre as peças mostram quem está ligado.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Roda | peças se alinham e giram paradas, faixa | 1,2 s | 45 |
| Cerco | anel no chão, sempre com uma saída | 1,5 s | 8 por segundo até sair |
| Grude | peças encolhem e tremem, leque | 1,0 s | 5 por peça, até 5; recarga parada por 4 s |

Pular, usar o escudo ou golpear em área solta as peças. O efeito não acumula tempo nem mexe nos controles ou no HUD. Luzes apagadas voltam em até 20 s ou quando o nó-mestre cai; nunca apaga luz de missão.

**Ponto fraco:** nó-mestre, no centro da roda. Abre enquanto a forma se monta e quando ela erra.

**Dano por partes** (o estágio segue o número de carrapichos)
- 18 restantes: a roda fica visivelmente menor.
- 12 restantes: não faz mais o cerco.
- 6 restantes: não faz mais a roda; a casca do nó-mestre cai e a íris fica aberta até o fim.
- Com 16 peças no celular ou 12 no passeio, valem as mesmas proporções: 75%, 50% e 25%.
- Nó-mestre a zero encerra a luta: as peças apagam em onda, do centro para fora.

**Som:** chocalho de ganchos, que vira ritmo quando se organiza. O silêncio repentino avisa o grude.

**Onde aparece:** pátios vazios, postes e cercas na borda da cidade à noite, galpões e mata baixa. Poucos robôs com ele, por leitura e custo.

---

## Reação às habilidades do Pit

Mísseis, flecha e flares ainda não existem no jogo; o enxame planejado de 20 drones também não. Os números são da ficha do agente 19: 6 micromísseis, 20 drones, +25% por perfuração e 3 s de flares.

| Robô | 6 micromísseis | 20 drones | Flecha perfurante | Flares (3 s) |
|---|---|---|---|---|
| Batedor | foge para o lado; 2 bastam | tenta subir; enroscam no rabicho | derruba no olho e segue para outro alvo | mira o flare e abre o pêndulo |
| Aranha | recolhe patas; uma salva tira no máximo uma peça | as patas da frente abatem alguns; os outros vão ao cabo | atravessa a placa e acerta o carretel | cai no lugar errado |
| Rastreador | desvia a viga; uma salva derruba no máximo uma peça | as bruacas balançam para afastá-los e a tampa aparece | de trás, atravessa a tampa; de lado, para na bruaca | é cego: ouve o estalo e arranca para o flare |
| Enxame | espalha; até 4 peças por míssil e 6 por salva | disputa peça a peça no ar | passa por até 4 peças em linha na roda | metade corre para a luz e a forma se desfaz |

- **Nunca travado:** atordoamento máximo de 3 s. Um segundo flare em menos de 12 s segura só 1,5 s.
- Flares desviam ataques guiados e o olhar, não um golpe que já começou.
- Cada habilidade é boa contra um robô e razoável nos demais. Nenhuma é obrigatória.
- **Hackear já existe** e hoje desliga aparelhos por até 30 s (`t3d/src/mundo/nano/hack-estado.js:3`). Em robôs, proponho limite de 3 s; até isso existir, eles entram como imunes, opção que o registro já aceita (`dispositivos.js`).
- Parar o tempo já funciona se o robô usar o `tick` do alvo registrado (`poderes.js:249-253`).

## O que o combate de hoje exige

1. **O jogo não informa qual parte foi atingida.** `aoFlecha` e `dano` recebem só o valor (`poderes.js:244`, `:36`). Placas por mira precisam do ponto de impacto (agentes 18 e 19). Enquanto isso, as peças caem pela vida: 75%, 50% e 25%.
2. **Vida própria exige `_padrao: true`**, como nos chefões (`chefoes.js:46`). Sem isso, a vida vira 100 e quatro golpes acabam com qualquer robô (`poderes.js:34-36`). Os deveres estão em "A trava de 0,2 s".
3. **Dano por salva**, já pedido no conceito dos chefões, também vale aqui, com os limites de estágio.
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
- **Borda de cânion:** nenhum golpe move o jogador para mais perto do vazio.
- **Fuga:** a 80 m do ponto deles, desistem e voltam. Sem perseguição pelo mapa.
- Encontros não entram no save. O arquivo de missões fica intocado.

| Lugar | Grupo sugerido |
|---|---|
| Borda de cânion | 1 batedor e 1 aranha |
| Campo e trilha larga | 1 rastreador, depois com 1 batedor |
| Mata baixa e clareira | 1 rastreador ou 1 enxame |
| Borda da cidade à noite | 1 enxame e 1 batedor |
| Ruínas de 2071 | grupo misto de até 3 |

## Orçamento para celular

Metas de produção, **não medidas**. LOD troca com folga de 10% na distância, para não piscar.

| Robô | Perto (até 18 m) | Médio (até 45 m) | Longe (até 120 m) |
|---|---|---|---|
| Batedor | 3.000 | 1.000 | 200 |
| Aranha | 5.500 | 1.800 | 350 |
| Rastreador | 5.000 | 2.000 | 400 |
| Enxame, por peça | 160 | 48 | 1 ponto de luz |
| Nó-mestre | 900 | 300 | 1 ponto de luz |

- **Celular:** até 3 robôs e 1 enxame de 16 peças, com um só robô no nível "perto"; teto de 15 mil triângulos no total. **PC:** até 6 robôs e 1 enxame de 24.
- **Teto de chamadas de desenho para toda a família: 24 no celular e 48 no PC**, já com avisos, halos, sombras, peças caídas e faíscas. Divisão no celular: até 14 para corpos, 4 para luzes, 2 para avisos e 4 para halo, sombra, destroço e partícula. Passou do teto, todos descem para o nível médio.
- **Instancing por peça:** pata, estaca, junta, placa e carrapicho são malhas repetidas. Uma chamada por tipo de peça e nível, não por robô.
- **Dois materiais para a família:** um opaco com cor por vértice e um emissivo. Um atlas de desgaste de 1024 px, 512 no celular.
- **Sombras no celular:** nenhum robô projeta sombra real. Todos usam uma elipse escura no chão, em uma única malha instanciada; a do batedor encolhe com a altura e a da queda da aranha cresce antes do golpe. **No PC:** só robôs no nível "perto", de dia, projetam sombra real, com a malha do nível médio. Carrapichos nunca projetam; o nó-mestre, sim.
- **Movimento sem ossos na malha:** peças rígidas giram ou deslizam nas juntas. O pé procura o chão só no nível "perto".
- **Zero luz dinâmica nova** por robô: brilho no material e halo plano. No máximo uma luz compartilhada, só no PC.
- Desenhos no chão reaproveitados de uma reserva fixa de 6; faíscas e fumaça no limite que o agente 20 definir.
- Clarões suaves, abaixo de 3 por segundo, respeitando "Reduzir brilho e clarões".

---

## Piloto recomendado: rastreador quadrúpede

1. **Prova a linguagem inteira:** peças que caem, juntas com peso, fenda, íris e desgaste.
2. **Resolve o apoio no terreno**, base da aranha e dos robôs grandes, com estacas simples em vez de pernas de animal.
3. **Usa faixa, cone e anel**, três das formas de aviso, e corrige de saída a investida que não fere no caminho, defeito achado nos chefões.
4. **Todos os personagens conseguem enfrentá-lo**, porque anda no chão. O batedor exigiria mira em altura logo de início.
5. **É o mais ligado à serra** e o que mais precisa provar que a silhueta é própria.

O batedor seria mais barato, mas não ensina nada sobre apoio e peso. O enxame depende de golpe em área; a aranha, de paredão.

Ordem depois: batedor, enxame e aranha.

**Pronto quando:** se reconhece o robô e o ataque só pela sombra; as **três peças** caem em 75%, 50% e 25% da vida e mudam o comportamento; os quatro estágios aparecem em toda luta; a luta no normal dura de 35 a 45 s; a arrancada fere quem está na faixa e poupa quem saiu; andar devagar despista; nenhuma sapata escorrega ou afunda na encosta; fica dentro do teto de triângulos e de 24 chamadas no celular e os testes atuais passam.

**Precisa de outros agentes:** ponto de impacto e dano por salva (18 e 19), poeira e desenhos no chão (20), som (07), regra de aparição e `data/robos/dificuldade.js` (18).

## Decisões para o dono

1. O rastreador é o piloto?
2. O magenta `#ff2f9e` está aprovado para toda a família, inclusive os robôs grandes?
3. De onde eles vêm? Sugestão: máquinas de campo de 2071 que atravessaram o portal. Isso explica aparecerem em 2026.
4. Podem aparecer na borda da cidade à noite ou só em cânions, matas e ruínas?
5. Aranha: seis patas (A) ou seis patas com dois palpos curtos (B)?
6. O encontro acontece sozinho no passeio ou só por missão e modo de teste, no começo?

# Robôs grandes: conceito

Agente 17 · só conceito, nenhum código de jogo foi alterado. Folha de silhuetas em escala: [`robos-grandes.svg`](robos-grandes.svg).

A linguagem visual, os materiais, o desgaste e os quatro estágios vêm de [`robos-pequenos.md`](robos-pequenos.md). As formas de aviso vêm da tabela única em [`chefoes.md`](chefoes.md). Aqui fica só o que muda por causa do tamanho.

"Hoje" descreve o código lido; todo o resto é proposta. Vida, dano, tempos e triângulos são valores iniciais, a calibrar jogando. Tudo é ficção. `poderes.js` e `combate.js` ficam em `t3d/src/mundo/poderes/`.

## Resumo

| Robô | Função | Tamanho | Vida (normal) | Luta alvo (normal) | Ponto fraco | Peças, na ordem |
|---|---|---|---|---|---|---|
| Bípede blindado | barra o caminho | 4,4 m de altura, 2,8 m de largura | 840 | 55 a 75 s | fivela do quadril | pala, braço da porteira, sensor da gola |
| Escavadeira de rocha | fecha espaço e empurra | 3,4 m de altura, 7,6 m de comprimento, 3,2 m de largura | 900 | 65 a 85 s | eixo da roda | caçamba, braço-gancho, picos da roda |
| Artilheiro | nega espaço de longe | 6,1 m de altura, 3,9 m entre os pés | 600 | 60 a 80 s | cubo do mastro | uma boleadeira, espora de trava, sensor do mastro |
| Colosso | evento do cânion | 24 m de altura, 23 m de largura, viga de 33 m | 1.500 | 150 a 180 s | nuca do pilão | comporta do cocho, trava de um joelho, sensor |

**Piloto dos grandes: bípede blindado**, escolhido pelo dono (motivos no fim). O colosso fica no papel: não tem vaga de construção nesta etapa. O magenta `#ff2f9e` segue como **proposta**, ainda sem decisão do dono.

---

## O que vale para os quatro

### Linguagem da família
- Placa cinza-caulim, chassi basalto, cobre nas juntas, fenda horizontal que mostra a intenção e íris de três pás, só no ponto fraco.
- **Parafusos do mesmo tamanho real dos pequenos**, em grupos de 3, 6 ou 9: no colosso, cada junta leva 9. Na folha eles aparecem ampliados e em trio, só para serem vistos.
- **Placas em fiadas sobrepostas**, como telhado de tabuinhas. É a marca dos grandes e permite cair uma fiada de cada vez.
- Nenhum tem rosto, cabine, arma aparente ou joelho invertido.

### Quatro estágios e trava
Valem as regras dos pequenos: a 1ª peça cai em 75% da vida, a 2ª em 50% e a 3ª em 25%. **Nenhum golpe ou salva atravessa mais de um limite.** A vida para no limite, a sobra se perde e o robô cambaleia por 1,2 s, sem receber dano.

Conferi os golpes mais fortes contra o tamanho de um estágio (vida dividida por 4):

| Golpe | Fora da íris | Na íris (× 1,5) |
|---|---|---|
| Comum (25, hoje) | 25 | 37,5 |
| Forte (35, hoje) | 35 | 52,5 |
| Especial (50, hoje) | 50 | 75 |
| Especial na forma de lobisomem (× 2, hoje) | 100 | 150 |
| Flecha com 3 perfurações (base 80, multiplicando) | 156 | 234 |
| Flecha no artilheiro (2 perfurações; na íris, 1) | 125 | 150 |
| Salva de 6 micromísseis (15 cada) | 90 | 135 |
| Salva de 20 drones (8 cada) | 160 | não mira a íris |

Flecha, mísseis e drones usam os valores de [`combate.md`](combate.md) (`36060fe`).

| Um estágio vale | Passeio | Normal | Difícil |
|---|---|---|---|
| Bípede | 147 | 210 | 273 |
| Escavadeira | 157 | 225 | 292 |
| Artilheiro | 105 | 150 | 195 |
| Colosso | 262 | 375 | 487 |

O que isso significa:
- **Alguns golpes passam de um estágio inteiro.** No normal, a flecha na íris do bípede (234 contra 210); a mesma flecha passa também do estágio da escavadeira (225); os 20 drones (160) passam do estágio do artilheiro (150), e a flecha no cubo dele (150) fecha um estágio exato. No passeio são mais: por exemplo, a flecha fora da íris e o especial de lobisomem na íris do bípede. Nesses casos a trava corta: cai **uma** peça, nunca duas.
- Um golpe menor também é cortado quando o estágio já está quase no fim.
- Nenhum texto deste documento promete derrubar duas peças ou vencer com um golpe. O mínimo para vencer é quatro golpes ou salvas.
- A trava vale para o robô inteiro. Acertar duas partes ao mesmo tempo não a contorna.

### Flecha contra blindagem
- **+25% por perfuração, até 3**, multiplicando: 1,25, 1,56 e 1,95 vez. No bípede normal, com a íris, dá 234 contra um estágio de 210: a trava corta a sobra.
- Conta como perfuração cada camada que a flecha atravessa antes de parar. Peça que já caiu não conta mais.
- Resultado: **a flecha rende mais contra o robô inteiro**, porque as placas ainda contam. Ela fura e deixa a marca, mas a peça só cai no limite de vida.

### Avisos e tempo para escapar
- Cheio fere, só contorno tracejado não fere. O rumo trava no início do aviso. Um grande dá **um aviso por vez**.
- Errar abre a íris por 1,4 s, com dano de 1,5 vez.
- Conta do escape, com o personagem **correndo** a 5,8 m/s (17 unidades por segundo em `andar.js:462`, 2,94 unidades por metro):

> tempo mínimo = 0,4 s para perceber + 0,6 s para virar de lado + 0,2 s para embalar + distância até a saída ÷ 5,8

Quem está andando (2,1 m/s) precisa correr, pular ou usar escudo. Por isso cada golpe tem um **piso próprio**, abaixo do qual o nível difícil não encurta o aviso.

| Golpe | Forma | Distância até a saída | Precisa de | Aviso normal | Piso |
|---|---|---|---|---|---|
| Malhada | círculo, raio 2 m | 2,0 m | 1,54 s | 1,8 s | 1,55 s |
| Ombrada | faixa de 3 m | 1,5 m | 1,46 s | 1,7 s | 1,5 s |
| Vai e vem, cada cone | cone duplo de 4 m | 1,57 m | 1,47 s | 1,6 s | 1,5 s |
| Arrasto | faixa de 3,6 m | 1,8 m | 1,51 s | 1,9 s | 1,55 s |
| Mordida | cone de 4 m | 1,57 m | 1,47 s | 1,6 s | 1,5 s |
| Bola | círculo, raio 3 m | 3,0 m | 1,72 s | 2,2 s | 1,75 s |
| Trinca, cada círculo | círculo, raio 2,2 m | 2,2 m | 1,58 s | 1,9 s | 1,6 s |
| Coice | cone de 4 m | 1,57 m | 1,47 s | 1,6 s | 1,5 s |
| Bola solta | círculo de 1,2 m que anda com ela | 1,2 m | 1,41 s | 1,8 s, mais 3,6 s ou mais de voo | 1,5 s |
| Passo | círculo, raio 2,6 m | 2,6 m | 1,65 s | 2,2 s | 1,7 s |
| Pilada | círculo, raio 5 m | 5,0 m | 2,06 s | 2,9 s | 2,1 s |
| Enxurrada | faixa de 7 m | 3,5 m | 1,80 s | 2,4 s | 1,85 s |
| Telhas, cuspida e cascalho | leque | entre os riscos | estimado | 1,4 a 1,6 s | 1,2 s |

- **Contra quem voa:** golpes de corpo (ombrada, vai e vem, arrasto, mordida, coice) alcançam 3 m de altura; os que caem ou correm no chão (malhada, passo, pilada, enxurrada), 6 m. Cada grande tem um golpe que sobe (telhas, cuspida, bola, cascalho), com o aviso repetido como anel tracejado na altura do alvo. No alto, o anel tracejado só marca o lugar; o que fere são os riscos ou a bola.
- **Peça caindo não fere.** O ponto de queda aparece só em contorno.

### Peso real no passo
O peso não vem de andar devagar, mas da **ordem** das coisas:

1. **Sobe** devagar, no tempo de um pêndulo do tamanho da perna.
2. **Toca:** o som e a poeira saem neste instante, nunca antes.
3. **Assenta:** a junta cede por 0,1 a 0,3 s e o corpo desce.
4. **Balança:** placas, caçamba e boleadeiras batem depois, com atraso.

Conta do pêndulo (perna como barra uniforme, uma aproximação): tempo = π × √(2 × comprimento ÷ (3 × 9,81)).

| Robô | Perna | Passo no ar | Comprimento do passo | Pausa | Velocidade |
|---|---|---|---|---|---|
| Bípede | 2,0 m | 1,2 s | 1,5 m | 0,1 s | 1,2 m/s |
| Artilheiro | 3,0 m | 1,4 s | 1,6 m | 0,2 s | 1,0 m/s |
| Colosso | 18,6 m | 3,5 s | 9 m do corpo; 18 m de cada pé | 0,5 s | 2,2 m/s |
| Escavadeira | não tem pernas | puxada de 1,6 s | 2 m | 0,4 s | 1,0 m/s |

| Chão | Marca | O que levanta |
|---|---|---|
| Campo | grama amassada, em decalque | pouca poeira, capim solto |
| Terra seca | pegada rasa | anel de pó baixo que abre e some |
| Barro ou chuva | pegada escura | respingo pesado, sem pó |
| Cascalho | pedras espalhadas | pedrinhas que quicam |
| Basalto | risco claro | pó cinza e faísca clara, sem magenta |
| Água rasa | nenhuma | coroa de respingo e onda curta |

- **O relevo nunca muda.** Marcas são decalques; nenhum robô cava, derruba parede ou altera a grade de altura.
- O pé procura o chão e a perna compensa o desnível: até 0,4 m no bípede e no artilheiro, 3,5 m no colosso (o maior desnível entre os quatro pés dele no trecho é de 3,0 m). Sem apoio válido, o robô não dá o passo.
- A câmera treme pouco, conforme peso e distância, e fica parada se o jogador reduzir movimento. No celular há vibração curta, desligável.
- **O som viaja:** na borda, a 500 m, o passo do colosso é visto e só se ouve 1,5 s depois (500 ÷ 343). É barato e vende o tamanho.

### Duração das lutas
Mesma hipótese dos pequenos: quatro golpes de 25 a cada 8 s, um deles na íris, ou **cerca de 14 de dano por segundo**.

> duração = vida ÷ 14 + 3 pausas de 1,2 s + tempo sem poder acertar

| Robô | Vida ÷ 14 | Pausas | Sem poder acertar | Total | Passeio | Difícil |
|---|---|---|---|---|---|---|
| Bípede | 60 s | 3,6 s | 0 | **64 s** | 46 s | 82 s |
| Escavadeira | 64 s | 3,6 s | 0 | **68 s** | 49 s | 87 s |
| Artilheiro | 43 s | 3,6 s | 20 s de aproximação | **66 s** | 54 s | 79 s |
| Colosso | 107 s | 3,6 s | 48 s de caminhada | **159 s** | 127 s | 191 s |

- Aproximação do artilheiro: 60 m correndo levam 10 s; com os desvios, contei o dobro.
- Caminhada do colosso: 3 trechos de 4 passos, a 4 s por passo.
- Sem nenhum acerto na íris, o dano cai para 12,5 por segundo: o bípede leva 71 s e o colosso, 172 s.
- **O simulador do agente 18 dá outros tempos**, com habilidades reais; bípede 71 s, escavadeira 81, artilheiro 78 e colosso 175, todos dentro do alvo. Esta conta é só a verificação de base.
- O colosso passa dos chefões (90 a 150 s) de propósito, por ser um evento raro. Com vida 1.300, cairia para cerca de 145 s.

---

## 1. Bípede blindado

**Função:** barra o caminho. Cobre um lado de cada vez e obriga a escolher por onde passar.

**Silhueta:** um **sino de placas sobre duas pernas curtas**. As placas caem em três fiadas do pescoço ao quadril, como um pala, a capa dos campeiros. No lugar da cabeça há só uma gola vazia com a fenda. Um braço leva um malho de cravar moirão; o outro, uma porteira de tábuas.

**Originalidade:** sem cabine, joelho invertido, canhões, ombros de armadura ou corpo humano. Parado no campo, passa por um rancho pequeno.

**Peças e desgaste:** o malho tem a borda lascada de tanto bater; a porteira, quinas claras e a travessa de cobre polida; o pala, líquen nas fiadas de cima e riscos de galho nas de baixo; barro até o joelho.

**Locomoção:** passo curto e largo. O quadril passa por cima do pé de apoio antes de o outro subir, então o sino balança de lado. O pala acompanha com atraso e bate nas pernas. Gira no lugar em quatro passos, cerca de 5 s para meia-volta: contornar é a resposta certa.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Malhada | o malho sobe acima da gola e a frente do pala levanta; círculo | 1,8 s | 80 |
| Ombrada | recua um passo com a porteira na frente; faixa de 8 m | 1,7 s | 60, em todo o caminho; empurra 3 m |
| Vai e vem | o malho recua na altura do joelho; cone duplo | 1,6 s cada | 45 por golpe |
| Telhas | o pala se arrepia e treme; leque, alcança quem voa | 1,4 s | 15 por placa, até 4 |

No vai e vem, o segundo cone só acende quando o primeiro bate, virado para o outro lado.

**Ponto fraco:** fivela do quadril, a 2 m do chão, na frente. Aparece quando o pala levanta na malhada e fica aberta por 1,4 s se ele erra, com o malho preso no chão. Ficar na frente é o risco; a fivela é o prêmio.

**Dano por partes**
- 75%, o pala cai: a fiada de baixo se solta, a fivela fica à vista e acaba o golpe de telhas. Mais leve, ele anda 10% mais rápido.
- 50%, o braço da porteira falha: pende e arrasta no chão. Acaba a ombrada e o lado fica aberto.
- 25%, o sensor da gola apaga: ataca o último lugar onde viu o jogador. Mudar de lugar durante o aviso basta.

**Entrada:** está sentado, fechado, entre pedras do campo. A 25 m, a fenda acende e ele se levanta em 4 s, soltando terra e capim. Não fere enquanto levanta.
**Derrota:** os joelhos dobram, o pala fecha sobre as pernas e ele volta a parecer um rancho apagado. Some afundando, fora de combate.
**Som:** passo em dois tempos, baque e chapa. A porteira range antes da ombrada. Na malhada, um assobio subindo.
**Onde aparece:** campo aberto e ruas das ruínas de 2071. Pede 20 m livres de raio e inclinação até 15°.

---

## 2. Escavadeira de rocha

**Função:** fecha espaço e empurra. É fortíssima de frente e perde no giro.

**Silhueta:** uma **zorra**, o trenó de carga puxado por bois. É baixa e comprida, com patins curvados para cima, uma roda de picos na frente e um monte de pedras atrás. Dois braços dobrados passam por cima da roda.

**Originalidade:** sem esteiras, cabeça de bicho, mandíbula ou broca. Não entra no chão.

**Peças e desgaste:** picos de cobre tortos e um pouco diferentes entre si, patins gastos até brilhar embaixo, caçamba amassada por dentro, barro em faixa contínua.

**Locomoção:** não tem motor nas rodas. **Finca os dois ganchos, se puxa 2 m e solta.** A frente abaixa quando puxa, a carga escorrega para trás e bate. Deixa dois riscos paralelos no chão. Meia-volta em 8 s, um gancho de cada vez.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Arrasto | ganchos fincados longe, trenó recua e estica; faixa de 12 m | 1,9 s | 90, em todo o caminho |
| Mordida | a roda sobe meio metro e gira; cone de 4 m | 1,6 s | 70 |
| Cuspida | as pedras tremem e a caçamba inclina; leque, alcança quem voa | 1,4 s | 18 por pedra, até 4 |

O arrasto para antes de borda, água funda, árvore ou desnível acima de 1 m. Se o caminho não está livre, ela não usa o golpe.

**Ponto fraco:** eixo da roda, a 1,5 m do chão, visto **dos dois lados**. Girando, os raios o cobrem. Abre por 1,4 s quando o arrasto erra e os picos travam no chão.

**Dano por partes**
- 75%, a caçamba racha: perde metade das pedras e a cuspida cai para 2.
- 50%, um braço-gancho falha: o arrasto puxa torto, em curva que o aviso já mostra, e a meia-volta sobe para 11 s.
- 25%, os picos caem: a mordida perde um terço do alcance e a roda não cobre mais o eixo.

**Entrada:** o que parecia um monte de pedras na margem se mexe; os ganchos saem primeiro. Dura 5 s, a 25 m ou mais.
**Derrota:** os ganchos largam, a carga puxa o trenó 1 m para trás, a roda dá a última volta e para. As pedras escorrem.
**Som:** ferro raspando pedra, o estalo do gancho e a carga batendo no fim de cada puxada. A roda sobe de tom antes da mordida.
**Onde aparece:** margens largas de cascalho no fundo do cânion e ruínas de 2071. Pede 25 m livres e inclinação até 10°. Nunca em estrada ou trilha: os riscos e as pedras atrapalhariam a passagem.

---

## 3. Artilheiro de longa distância

**Função:** nega espaço de longe e obriga a avançar de abrigo em abrigo. De perto é o mais fraco dos quatro.

**Silhueta:** um **banco de três pernas com um mastro no meio** e três boleadeiras de pedra penduradas no alto. É a boleadeira dos campeiros transformada em máquina.

**Originalidade:** não tem cano, mira ou munição. A pedra é apanhada do próprio cesto e arremessada por giro. As três pernas são curtas e o corpo é um assento largo, sem disco no alto e sem tentáculos.

**Peças e desgaste:** gaiolas de cobre amassadas, cabos com fios soltos, assento com uma quina comida, a espora polida de tanto fincar.

**Locomoção:** gira sobre duas pernas e passa a terceira, como um compasso. O mastro inclina para o lado contrário antes de cada passo. **Só arremessa parado**, com a espora fincada; armar leva 2 s.

**As boleadeiras são o relógio do ataque:** penduradas, ele procura; a meia altura, escolheu o alvo; na horizontal, vai soltar. Dá para ler isso a 100 m.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Bola | as bolas sobem até a horizontal; círculo no alvo | 2,2 s, já com o voo | 75; no ar, estoura na altura marcada |
| Trinca | giro mais rápido; três círculos, um a cada 0,8 s | 1,9 s cada | 45 por bola |
| Coice | levanta a espora e baixa o mastro; cone de 4 m | 1,6 s | 40 |
| Bola solta | as três bolas se juntam num feixe só e giram na vertical; anel tracejado em volta do alvo | 1,8 s, mais o voo | 45; some ao acertar |

**Bola solta, o golpe teleguiado.** É a boleadeira inteira: três pedras presas por cabos, girando devagar a 1,5 m do chão, com um zumbido que cresce ao chegar perto. O **círculo cheio de 1,2 m anda embaixo dela**: é só ali que fere.

- **Lenta de propósito:** 5 m/s contra 5,8 do jogador correndo, e vira no máximo 40° por segundo. Vive 8 s, ou 40 m. Alcance de 18 a 40 m; velocidade e giro não mudam com o nível.
- **Dá para escapar a pé, de quatro jeitos:** correr para longe até ela cair; correr de lado; pôr tronco, pedra ou parede no meio; ou acertá-la, que qualquer golpe a derruba. Simulei a perseguição em terreno plano: quem começa a correr de lado com ela a 4 m ainda passa a 2,0 m do centro, fora do raio de 1,2. Parado ou só andando, leva o golpe.
- **Flares:** com a bola a até 30 m do Pit, ela troca o Pit pelo flare, vai até ele e cai. Não volta. Se estiver mais longe, perde a trava por 1,5 s e segue reto. É o primeiro golpe, entre os inimigos descritos, que dá função completa aos flares; nenhum personagem precisa deles.
- **Uma por vez.** Enquanto ela voa, o artilheiro não começa outro aviso. Ela cai antes de chegar a 15 m de borda, estrada, trilha ou construção, e nunca segue bicho ou outra pessoa.
- **Contra quem voa:** sobe até 40 m de altura, com o anel tracejado na altura do alvo. Só ameaça quem está parado ou lento no ar.

Alcance dos arremessos de 18 a 110 m. A menos de 18 m só tem o coice. Pedra não atravessa parede, tronco ou morro: abrigo funciona.

**Ponto fraco:** cubo do mastro. Fica a 5,7 m, mas **depois de cada arremesso o mastro se dobra para apanhar pedra e o cubo desce a 1,6 m**, aberto por 1,4 s. Quem chegou perto acerta com qualquer personagem; quem tem mira pode tentar de longe.

**Dano por partes**
- 75%, uma boleadeira cai: acaba a trinca, a bola solta passa a ter duas pedras e vira só 30° por segundo.
- 50%, a espora de trava quebra: cada arremesso o empurra para trás e armar passa a levar 4 s.
- 25%, o sensor do mastro apaga: arremessa no último lugar em que viu o jogador, e **não lança mais a bola solta**.

**Regra única sem trava** (flare ou sensor apagado): ele não lança a bola solta; arremessa só a bola comum, no último ponto visto, e dá o coice em quem chega perto. Uma bola solta que já está no ar não depende do sensor dele: segue o que está escrito em Flares, acima.

**Entrada:** parece um banco com um poste deitado. O mastro sobe em 4 s e as bolas caem uma a uma, com tranco. O primeiro arremesso cai longe, de propósito, para apresentar o golpe.
**Derrota:** as bolas perdem altura, enrolam no mastro e o puxam para o chão devagar. As três pernas abrem.
**Som:** zumbido de cabo que sobe de tom com a altura das bolas. O **silêncio** marca o instante em que solta.
**Onde aparece:** coxilhas e ruínas de 2071, a 40 m ou mais de qualquer borda. O círculo nunca cai a menos de 15 m do vazio, em estrada, trilha ou construção, nem na direção da tirolesa. Bola fora dessas regras não é arremessada.

---

## 4. Colosso que caminha pelo cânion

**Função:** evento. Visto da borda, é paisagem que anda; no fundo, é uma luta sob as pernas dele.

**Silhueta:** **duas porteiras gigantes, uma mais larga que a outra**. Cada passo leva um portal por dentro do outro, por cima do rio. Em cima vai um **monjolo**: a viga com um pilão numa ponta e um cocho d'água na outra, que a serra usou para socar grão.

**Originalidade:** não é gigante humano, bicho, fera de pedra, torre com cabeça nem castelo que anda. De frente, são dois portais; de lado, um compasso com uma viga em cima. Não tem pescoço, braços ou rosto.

**Peças e desgaste:** o cobre do pilão achatado embaixo, limo **cinza e ocre** no cocho, nunca verde, marcas horizontais de enchente nas pernas, telhas faltando no alto.

### Tamanho conferido no relevo e na mata do jogo
Altitude, piso e paredes vêm do DEM do projeto (`data/terrain/elevacao`, 30 m), ao longo da linha do Rio Tigre Preto do KML. **A quilometragem é a distância real sobre essa linha**, que tem 6.279 m pela minha conta. "Piso" é a faixa contínua até 10 m acima do rio; "parede", o ponto mais alto até 900 m para cada lado.

| Km do rio | Altitude do fundo | Piso | Largura a 30 m de altura | Parede de cada lado |
|---|---|---|---|---|
| 3,25 | 475 m | 70 m | 130 m | 567 e 590 m |
| 3,75 | 441 m | 100 m | 170 m | 609 e 620 m |
| 4,00 | 407 m | 50 m | 120 m | 576 e 670 m |
| 4,35 | 399 m | 90 m | 160 m | 685 e 652 m |
| 4,75 | 376 m | 80 m | 150 m | 708 e 723 m |
| 5,25 | 336 m | 80 m | 160 m | 753 e 772 m |
| 5,85 | 306 m | 80 m | 150 m | 499 e 516 m |

- **Trecho: km 3,25 a 5,85.** O piso tem de 50 a 100 m e o colosso ocupa 23 m. A 24 m de altura, o vale tem 100 m ou mais.
- **Água:** a fita do rio no jogo tem 15 m de largura (44 unidades). Os pés de fora apoiam a 9,3 m do centro dele e os de dentro, a 5,6 m: ele anda **com os pés na água rasa e na beira**, nunca com o rio inteiro livre entre as pernas.
- **Árvores: ele não cabe seguindo o eixo do rio.** O código afasta o **centro** das copas 62 unidades, 21 m, do eixo (`t3d/src/cenario.js:364`), mas cada copa tem de 6 a 14 m de raio. Quatro delas chegam a menos de 11,4 m: a 7,4 m (km 4,64), 9,7 m (3,79), 10,7 m (4,29) e 10,9 m (4,51).
- **Solução: a rota desvia, nenhuma árvore sai.** Ela se afasta do eixo 2,9 m em média e 9,2 m no máximo. A silhueta de dois portais não muda; só o de dentro ficou 0,4 m mais estreito de cada lado, para as pernas passarem sem se tocar.
- **Descida:** 169 m em 2,6 km, 6,6%. Os portais compensam alongando as pernas de baixo.
- **Proporção:** 24 m contra 470 a 800 m de parede. Ele **nunca** aparece acima da borda. A 500 m, ocupa menos de 3 graus da visão: pequeno e nítido, o que mostra o tamanho do cânion, não o do robô.
- **Distâncias, na horizontal:** 491 m da Trilha da borda (km 3,84), 797 m da Trilha do Mirante (km 4,54), 719 m da trilha do recebimento e 737 m da linha do cabo da tirolesa (km 3,85). Da rota desviada até a Trilha da borda são 490 m.
- **Por que não o Itaimbezinho:** o piso mede de 50 a 140 m, mas a mata chega perto do rio e seria preciso abrir caminho nela. Fica como segunda opção.

### Prova da folga em todo o trecho
Abri o jogo e tirei dele as 5.378 copas desta região, o solo do vale e a fita de água. Cada copa são três esferas; usei as três, no tamanho real, e ignorei a altura: conta como se a copa fosse do chão ao céu. Conferi a rota a cada metro, 2.563 m seguidos.

| Medida | Precisa | Menor valor | Onde |
|---|---|---|---|
| Centro da rota até a copa mais próxima | 11,4 m | **14,0 m** | km 3,65 |
| Sobra de cada lado do corpo | mais de 0 | **2,6 m** | km 3,65 |
| Pé, no chão ou em balanço, até a copa | mais de 0 | **2,6 m** | km 3,64, portal de fora |
| Pé em balanço até a canela parada do outro portal | mais de 0 | **0,8 m** | km 3,82 |
| Uma perna até a outra, inteiras | mais de 0 | **1,1 m** | km 5,67 |
| Viga e pilão, em qualquer altura do golpe, **com o pilão rio abaixo** | mais de 0 | **10,3 m** | km 4,64 |
| Raio da curva mais fechada | uma passada, 18 m | **33 m** | km 3,82 |
| Desnível entre os quatro pés | até 3,5 m | 3,0 m | km 3,80 |

- **Passada:** os portais se alternam. Em cada passo o corpo anda 9 m, mas o pé que balança sai de 9 m atrás e pousa 9 m à frente: **18 m**, e até 22,5 m por fora da curva mais fechada, a uns 5 a 6,4 m/s. Testei o trecho todo com seis inícios de passo e 37 pontos por balanço.
- **O balanço é em arco, acompanhando a curva, com o pé a 3 m de altura no meio.** Em linha reta, e com o portal de dentro a 6 m como antes, o pé invadia a canela do outro portal em 0,9 m no km 3,82, e a folga até a copa caía para 2,0 m. Onde um pé passa sobre a beira do outro, está pelo menos 1,5 m acima do chão.
- **O pilão aponta sempre rio abaixo**, na ida e na volta. Virado para o outro lado, a folga da viga cairia para 8,6 m.
- As copas são sorteadas com semente fixa: estão sempre nos mesmos lugares, em qualquer qualidade gráfica. **Se alguém mudar a mata, a semente ou o traçado do rio, a prova precisa ser refeita.**
- Não conferi pedras soltas, bichos ou vegetação baixa, nem vi o colosso andando no jogo.
- **Limite do DEM:** cada célula tem 30 m, então as larguras da primeira tabela têm erro dessa ordem. A folga das copas não depende dele.

Rota, em unidades do jogo (x,z), um ponto a cada 20 m, para ligar com a mesma curva da água (Catmull-Rom centrípeta). A folga acima foi medida nesta curva:

```
-1241,-2548 -1186,-2567 -1129,-2581 -1071,-2593 -1013,-2597 -955,-2586 -904,-2557 -856,-2522 -811,-2486 -766,-2447 -722,-2409 -676,-2371 -629,-2336 -579,-2306 -521,-2297 -463,-2306 -406,-2318 -350,-2336 -294,-2354 -237,-2371 -179,-2373 -124,-2353 -70,-2331 -16,-2308 38,-2284 92,-2261 146,-2238 198,-2210 243,-2173 299,-2158 358,-2165 416,-2174 473,-2186 530,-2202 586,-2220 641,-2241 695,-2265 745,-2295 794,-2327 844,-2359 893,-2390 948,-2411 1007,-2414 1065,-2410 1124,-2403 1182,-2396 1240,-2390 1299,-2386 1358,-2385 1417,-2388 1475,-2394 1533,-2404 1586,-2429 1640,-2452 1697,-2465 1755,-2476 1813,-2487 1871,-2496 1929,-2504 1988,-2510 2046,-2516 2105,-2522 2163,-2526 2221,-2516 2279,-2510 2338,-2513 2397,-2515 2456,-2516 2514,-2515 2573,-2522 2628,-2540 2686,-2551 2744,-2561 2802,-2570 2861,-2577 2919,-2582 2978,-2584 3037,-2583 3095,-2579 3154,-2571 3211,-2559 3268,-2544 3324,-2527 3380,-2507 3435,-2486 3490,-2465 3543,-2441 3598,-2421 3657,-2420 3711,-2443 3761,-2473 3808,-2509 3851,-2549 3895,-2588 3939,-2626 3986,-2663 4034,-2696 4085,-2726 4137,-2752 4191,-2776 4246,-2796 4302,-2815 4358,-2832 4415,-2848 4471,-2864 4528,-2879 4586,-2891 4644,-2898 4703,-2904 4761,-2910 4820,-2916 4878,-2922 4937,-2928 4995,-2934 5053,-2941 5112,-2950 5169,-2960 5227,-2972 5284,-2987 5340,-3004 5396,-3023 5450,-3045 5504,-3070 5556,-3096 5608,-3124 5659,-3153 5709,-3184 5759,-3215 5808,-3247 5857,-3280 5905,-3314
```

**Locomoção:** o corpo avança 9 m por passo, em 3,5 s, com 0,5 s de pausa. O portal de trás balança 18 m em arco, passa por dentro ou por fora do outro e pousa. Enquanto isso, o corpo passa por cima do portal parado. O pé só fere ao pousar, dentro do círculo. Com a água do rio nos pés, o respingo substitui a poeira. Vai e volta entre os dois limites, sempre na rota acima. **Volta de ré, sem girar:** os portais andam igual para os dois lados e o pilão continua apontando rio abaixo.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Passo | a sombra do pé e o círculo aparecem juntos | 2,2 s | 100 |
| Pilada | o cocho enche, três luzes redondas acendem e o pilão sobe; círculo | 2,9 s | 150 |
| Enxurrada | a comporta abre um palmo e pinga; faixa de 7 m por 25 m | 2,4 s | 60 e empurra 3 m rio abaixo |
| Cascalho | os portais tremem e pedras se soltam; leque, alcança até 40 m de altura | 1,6 s | 20 por pedra, até 4 |

A pilada segue a mecânica do monjolo: a água pesa, ergue o pilão, escorre, e ele cai. A queda livre de uma viga desse tamanho leva perto de 2 s, então o aviso longo é natural. O golpe bate cerca de 9 m à frente do centro.

**Vão da viga.** Com o pilão no chão, a viga inclina 55° e o lado do cocho sobe por dentro do telhado. Por isso o corpo é aberto no meio:
- **vão de 4 m de largura**, da cumeeira ao beiral de trás; passam nele a viga (2,4 m) e a quina do cocho (3,2 m). Os telhados dos dois lados ficam ligados por uma faixa de placas na frente;
- **boca de 4 m no beiral da frente**, 0,8 m acima dele, para a viga erguida em 13°;
- a caixa e as travessas dos portais também param no vão; quem une os dois lados é o eixo da viga;
- o pilão tem a **sola chanfrada**, para assentar plana a 55° sem entrar no chão.

**Ponto fraco:** nuca do pilão. No alto fica a 17 m ou mais, fechada. **Quando a pilada erra, o pilão fica no chão e a nuca para a 2,3 m de altura**, aberta por 1,4 s: alcançável a pé. Fora disso, as canelas recebem dano normal.

**Dano por partes**
- 75%, a comporta do cocho cai: acaba a enxurrada. O cocho vaza e demora mais a encher, então a pilada fica mais rara.
- 50%, a trava de um joelho falha: ele manca, cada passo leva 5 s e as placas daquela perna caem.
- 25%, o sensor apaga: a pilada vai ao último lugar em que viu o jogador.

**Entrada:** primeiro o som, 20 s antes. Depois gralhas sobem do vale, a água treme e os portais saem da neblina. Quem está na borda pode só assistir: ele não ataca ninguém acima de 40 m do chão, e **golpe dado de mais de 40 m acima do chão também não o fere**: faz só o som seco da sobra perdida.
**Derrota:** para com os dois portais abertos sobre o rio. O cocho esvazia, o pilão encosta no chão e a luz apaga de fora para dentro. Fica como um pórtico parado por 60 s e some na neblina, com o jogador a mais de 150 m. O rio não é bloqueado em nenhum momento.
**Som:** gongo grave abafado a cada passo, água correndo no cocho, rangido longo antes da pilada, eco nas paredes.
**Presença:** no máximo um, sozinho, sem robôs pequenos junto.

---

## Reação às habilidades do Pit

Mísseis, flecha, flares e o enxame de 20 drones ainda não existem. Os flares tiram a trava por 1,5 s, sempre, com recarga fixa de 3 s. Em todos os casos vale a trava: **uma salva derruba no máximo uma peça**.

| Robô | 6 micromísseis | 20 drones | Flecha perfurante | Flares (trava perdida por 1,5 s) |
|---|---|---|---|---|
| Bípede | ergue a porteira; de lado, acertam o pala | enroscam no pala, que se sacode para soltá-los | de frente: porteira, pala e quadril, 3 perfurações; sem as peças, 1 | olha para a luz e gira o corpo: as costas ficam livres |
| Escavadeira | a roda gira e quebra os que vêm de frente; pelos lados, acertam | entram na caçamba e as pedras caem antes da hora | de frente: roda, eixo e chassi, 3; de lado, 1 | puxa os ganchos para o lado errado |
| Artilheiro | não desvia, mas o giro das bolas derruba até 2 | atrapalham o giro: o próximo arremesso atrasa 2 s | assento e mastro, 2; no cubo, 1 e a íris | a bola solta vai ao flare e cai; a próxima bola cai no último ponto visto |
| Colosso | acertam placas; não o fazem parar | cercam o sensor: a próxima pilada vai ao último lugar visto | de frente, atravessa duas placas e a canela, 3 | vira a fenda para a luz; o passo já começado não muda |

- **Nunca preso:** atordoamento máximo de 3 s; no colosso, 1,5 s, sempre com os dois pés no chão.
- Todo uso de flare vale igual, sem perda por repetição. Já **correr ou virar o corpo para a luz** (a reação da tabela) acontece no máximo uma vez a cada 30 s por robô.
- Flares mudam o alvo do **próximo** golpe, nunca de um aviso que já apareceu.
- Hackear segue o limite de 3 s proposto para os pequenos, com o colosso imune. Parar o tempo funciona se o robô usar o `tick` do alvo (`poderes.js:249-253`).
- Nenhuma habilidade é obrigatória: todo personagem vence qualquer um deles, desde que consiga chegar ao lugar.

## O que o combate de hoje exige

Além da lista de `robos-pequenos.md` (`_padrao: true`, trava por golpe, ponto de impacto, queda própria):

1. **Flechas param de acertar acima de 4,5 m do chão** (`poderes.js:241`). O bípede, com 4,4 m, cabe. O mastro do artilheiro e tudo acima da canela do colosso seriam atravessados. É preciso uma altura por alvo.
2. **Cada alvo é um cilindro só**, com um raio (`combate.js:19`). Serve ao bípede. A escavadeira comprida e o colosso, cujo centro é o rio vazio entre as pernas, precisam de vários volumes ligados à mesma vida.
3. **A mira usa um ponto por alvo** (`poderes.js:85`): nos grandes, deve ir ao volume mais próximo ou à íris aberta.
4. **Os cones ignoram altura** (`combate.js:3-6`). O dano dos grandes precisa conferir a altura do jogador, ou a malhada acertaria quem voa a 50 m.

## Onde aparecem sem quebrar o jogo

Valem as regras dos pequenos: 2026 e 2071, só sem missão ativa, longe da operação, sem ferir bichos e pessoas, sem gravar no save. Nos grandes, mais estas:

- **Distâncias mínimas:** 200 m da tirolesa, dos inícios de missão e das construções; 40 m de bordas (o colosso fica no fundo e não se aplica); 15 m de estradas e trilhas.
- **Nunca** em cidade, vila, praça, escola, igreja ou área da operação, nem de noite.
- **Desistem** a 80 m do ponto deles, no bípede e na escavadeira, e a 120 m no artilheiro, que alcança 110. O colosso só sai pelo fim da rota.
- O ponto de entrada é conferido antes: inclinação, raio livre, água, árvore, construção, estrada e trilha. Se algo falhar, o robô não aparece.
- **2071 não tem cânion:** hoje são ruínas planas com 140 m de raio (`t3d/src/mundo/futuro/epilogo.js:3`). Bípede, escavadeira e artilheiro cabem; o colosso existe só em 2026.
- **Chegar ao fundo:** não encontrei, nos documentos e dados que li, um caminho a pé até o km 3,25 do Tigre Preto. Hoje a luta serviria só a quem voa.

| Lugar | Grupo sugerido |
|---|---|
| Campo aberto | 1 bípede; depois, com 1 batedor |
| Coxilha | 1 artilheiro e 1 rastreador |
| Margem de cascalho no fundo | 1 escavadeira |
| Rio Tigre Preto, km 3,25 a 5,85 | 1 colosso, sozinho (fora desta etapa) |
| Ruínas de 2071 | 1 grande e até 2 pequenos |

## Parâmetros em `data/robos/dificuldade.js`

Só especificação; o arquivo é do agente 18, está proposto em `combate.md` e ainda não existe. É o **mesmo arquivo** dos pequenos, com os mesmos níveis. Os grandes acrescentam campos na parte `base`:

| Campo | O que é | Bípede | Escavadeira | Artilheiro | Colosso |
|---|---|---|---|---|---|
| `vida` | nível normal | 840 | 900 | 600 | 1.500 |
| `golpes.*.dano` | por acerto | 80, 60, 45, 15 | 90, 70, 18 | 75, 45, 40, 45 | 100, 150, 60, 20 |
| `golpes.*.aviso` | segundos | 1,8; 1,7; 1,6; 1,4 | 1,9; 1,6; 1,4 | 2,2; 1,9; 1,6; 1,8 | 2,2; 2,9; 2,4; 1,6 |
| `golpes.*.piso` | aviso mínimo | 1,55; 1,5; 1,5; 1,2 | 1,55; 1,5; 1,2 | 1,75; 1,6; 1,5; 1,5 | 1,7; 2,1; 1,85; 1,2 |
| `recarga` | entre golpes, segundos | 3 | 3,5 | 4 | 5 |
| `passo` | metros e segundos | 1,5 e 1,3 | 2 e 2 | 1,6 e 1,6 | 9 e 4 |
| `alcance` | mínimo e máximo, metros | 0 e 8 | 0 e 12 | 18 e 110 | 0 e 25 |
| `raioDesiste` | metros | 80 | 80 | 120 | fim da rota |

- A ordem dos golpes é a das tabelas de cada robô.
- **No formato de `BASE`**, `[aviso, piso, dano, recarga, mínimo, máximo, medida]`. Visão, som e velocidade são propostas novas, a confirmar com o agente 18:

```js
bipede: { vida: 840, pausaPeca: 1.2, vel: [1.2, 1.2], visao: [40, 110], somM: 20, raioDesiste: 80, grupo: 1, ataques: {
  malhada: [1.8, 1.55, 80, 3, 0, 4, 2], ombrada: [1.7, 1.5, 60, 3, 3, 8, 1.5],
  vaivem: [1.6, 1.5, 45, 3, 0, 4, 4], telhas: [1.4, 1.2, 15, 3, 3, 8, 0] } },
escavadeira: { vida: 900, pausaPeca: 1.2, vel: [1, 1], visao: [35, 90], somM: 25, raioDesiste: 80, grupo: 1, ataques: {
  arrasto: [1.9, 1.55, 90, 3.5, 5, 12, 1.8], mordida: [1.6, 1.5, 70, 3.5, 0, 4, 4], cuspida: [1.4, 1.2, 18, 3.5, 4, 12, 0] } },
artilheiro: { vida: 600, pausaPeca: 1.2, vel: [1, 1], visao: [110, 180], somM: 15, raioDesiste: 120, grupo: 1, ataques: {
  bola: [2.2, 1.75, 75, 4, 18, 110, 3], trinca: [1.9, 1.6, 45, 4, 18, 110, 2.2], coice: [1.6, 1.5, 40, 4, 0, 4, 4],
  solta: [1.8, 1.5, 45, 4, 18, 40, 1.2] }, solta: { velMS: 5, giraGraus: 40, viveS: 8, flareM: 30 } },
colosso: { vida: 1500, pausaPeca: 1.2, vel: [2.2, 2.2], visao: [60, 110], somM: 40, grupo: 1, ataques: { // raioDesiste: a rota
  passo: [2.2, 1.7, 100, 5, 0, 12, 2.6], pilada: [2.9, 2.1, 150, 5, 0, 13, 5],
  enxurrada: [2.4, 1.85, 60, 5, 0, 25, 3.5], cascalho: [1.6, 1.2, 20, 5, 5, 25, 0] } },
```
- **Níveis:** os mesmos multiplicadores dos pequenos. O aviso final é o maior entre `aviso × reacao` e `piso`.
- **Exceções dos grandes:** `quantidade` sempre 1 e `avisosJuntos` sempre 1. Com pequenos no grupo, o limite de 2 avisos vale para todos juntos.
- **Fixos, fora dos níveis:** trava de estágio, pausa de 1,2 s, limites de 75%, 50% e 25%, atordoamento máximo.
- **Conferência no difícil (dano × 1,4):** a pilada tira 210 dos 500 de vida do jogador. Nenhum golpe vence com um acerto.

## Alinhado com `combate.md` (`36060fe`)

Os dois textos batem em vidas, estágios, avisos, pisos, raios de desistência, alturas dos golpes, flares, bola solta, atordoamento e colosso sem abrigo. Não encontrei divergência aberta. O colosso usa a regra nova: golpe dado de mais de 40 m acima do chão não o fere.

## Orçamento para celular

Metas de produção, **não medidas**. As distâncias de troca crescem com o tamanho, com folga de 10%.

| Robô | Perto, PC | Perto, celular | Médio | Longe | Trocas |
|---|---|---|---|---|---|
| Bípede | 9.000 | 6.000 | 2.800 | 500 | 25, 70 e 200 m |
| Escavadeira | 10.000 | 6.500 | 3.000 | 550 | 30, 80 e 200 m |
| Artilheiro | 8.000 | 5.000 | 2.500 | 450 | 30, 90 e 250 m |
| Colosso | 20.000 | 11.000 | 5.000 | 900 | 60, 200 e 1.200 m |

- **Celular:** vale o teto da família, 15 mil triângulos com todos os robôs juntos. Cabem 1 grande perto e até 2 pequenos em nível médio. O colosso vem sozinho.
- **PC:** 1 grande e até 3 pequenos, teto de 30 mil triângulos.
- **Chamadas de desenho:** os mesmos tetos da família, 24 no celular e 48 no PC, já com avisos, poeira, sombras e destroços. Corpo do bípede, até 8; escavadeira, 9; artilheiro, 8; colosso, 10.
- **Peças repetidas em instâncias:** telha, sapata, junta, canela, pico e pedra são uma malha cada. As quatro pernas do colosso usam os mesmos três segmentos.
- **Materiais:** os dois da família, mais o atlas de desgaste comum. A água do cocho usa a cor do vértice, sem transparência.
- **Sombras no celular:** nenhuma real. Uma elipse por pé, na malha instanciada comum, que **cresce enquanto o pé desce** e ajuda a ler o golpe. O colosso ganha mais duas faixas escuras, uma por portal.
- **Sombras no PC:** reais só no nível perto, de dia, com a malha média. A do colosso cobre mais que a área em volta do jogador; se estourar o custo, só as pernas projetam.
- **Poeira:** até 10 partículas por passo do bípede e 24 do colosso; metade no celular, dentro do limite que o agente 20 definir. Decalques na reserva comum de 6.
- **Zero luz dinâmica nova.** Peças rígidas, sem ossos. Peças caídas: até 6 no celular, por 6 s.
- O colosso no nível longe precisa aparecer da borda, a mais de 500 m. O corte de distância e a neblina atuais devem ser conferidos no celular antes de construir.

---

## Piloto dos grandes: bípede blindado

Escolhido pelo dono. Os motivos:

1. **Prova o que é difícil nos grandes, o peso**, com só duas pernas e em chão aberto.
2. **Cabe no combate de hoje:** 4,4 m de altura e um volume só. Os outros três dependem de mudanças no alvo.
3. **Mostra os três danos pedidos:** placa cai, braço falha e sensor apaga.
4. **Usa quatro formas de aviso** e estreia o cone duplo entre os robôs.
5. **Todos os personagens conseguem enfrentá-lo**, no campo, sem voar.
6. **Aproveita o Rastreador:** apoio do pé, faixa que fere no caminho, íris e queda de peças.

O colosso é o mais marcante, mas depende de vários volumes por alvo, de acesso ao fundo e de visão a longa distância. **Continua sem vaga de construção nesta etapa.** Ordem dos outros: bípede, escavadeira, artilheiro.

**Pronto quando:** se reconhece o bípede e cada golpe só pela sombra; nenhum pé escorrega, flutua ou afunda até 15° de inclinação; som, poeira e contato saem no mesmo instante; as três peças caem em 75%, 50% e 25% e mudam o comportamento; uma salva nunca derruba duas; a luta normal dura de 55 a 75 s; todo golpe pode ser evitado correndo, também no difícil; fica em 15 mil triângulos e 24 chamadas no celular; os testes atuais passam.

**Precisa de outros agentes:**
- 18: altura e volumes por alvo, altura no dano dos cones, regra de aparição, golpe de mais de 40 m de altura que não fere o colosso.
- 19: reação da bola solta aos flares, a até 30 m.
- 20: poeira, respingo e decalques. 07: som com atraso por distância e o zumbido da bola solta. 03: avisar se a mata ou o rio do trecho mudar.
- 15: na tabela única de avisos, a coluna dos robôs diz "nenhum" no cone duplo. Acrescentar vai e vem ali; malhada, bola, trinca, passo e pilada em círculo; a bola solta também, num **círculo que anda**, que a tabela ainda não prevê; ombrada, arrasto e enxurrada em faixa; mordida e coice em cone; telhas, cuspida e cascalho em leque.

## Decisões para o dono

1. O magenta vale também para os grandes?
2. Monjolo, zorra, pala, boleadeira e porteira combinam com a serra que você quer mostrar? Os termos vêm de conhecimento geral e devem ser conferidos antes de virar texto do jogo.

Só quando o colosso ganhar vaga: a luta fica para quem voa ou o jogo cria um jeito de descer ao fundo? Ele estreia primeiro como paisagem, sem lutar? Pode andar no Tigre Preto real?

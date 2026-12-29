# Robôs grandes: conceito

Agente 17 · só conceito, nenhum código de jogo foi alterado. Folha de silhuetas em escala: [`robos-grandes.svg`](robos-grandes.svg).

A linguagem visual, os materiais, o desgaste e os quatro estágios vêm de [`robos-pequenos.md`](robos-pequenos.md). As formas de aviso vêm da tabela única em [`chefoes.md`](chefoes.md). Aqui fica só o que muda por causa do tamanho.

"Hoje" descreve o código lido; todo o resto é proposta. Vida, dano, tempos e triângulos são valores iniciais, a calibrar jogando. Tudo é ficção. `poderes.js` e `combate.js` ficam em `t3d/src/mundo/poderes/`.

## Resumo

| Robô | Função | Tamanho | Vida (normal) | Luta alvo (normal) | Ponto fraco | Peças, na ordem |
|---|---|---|---|---|---|---|
| Bípede blindado | barra o caminho | 4,4 m de altura, 2,8 m de largura | 840 | 55 a 75 s | fivela do quadril | pala, braço da porteira, sensor da gola |
| Escavadeira de rocha | fecha espaço e empurra | 3,4 m de altura, 7,6 m de comprimento, 3,2 m de largura | 1.000 | 65 a 85 s | eixo da roda | caçamba, braço-gancho, picos da roda |
| Artilheiro | nega espaço de longe | 6,1 m de altura, 3,9 m entre os pés | 640 | 60 a 80 s | cubo do mastro | uma boleadeira, espora de trava, sensor do mastro |
| Colosso | evento do cânion | 24 m de altura, 23 m de largura, viga de 33 m | 1.600 | 150 a 180 s | nuca do pilão | comporta do cocho, trava de um joelho, sensor |

**Piloto recomendado: bípede blindado** (motivos no fim). O magenta `#ff2f9e` segue como **proposta**, ainda sem decisão do dono.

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
| Flecha com 3 perfurações (hipótese: base 50) | 87,5 | 131 |
| Salva de 6 micromísseis (hipótese: 25 cada) | 150 | 225 |
| Salva de 20 drones (hipótese: 10 cada) | 200 | 300 |

| Um estágio vale | Passeio | Normal | Difícil |
|---|---|---|---|
| Bípede | 147 | 210 | 273 |
| Escavadeira | 175 | 250 | 325 |
| Artilheiro | 112 | 160 | 208 |
| Colosso | 280 | 400 | 520 |

O que isso significa:
- **Algumas salvas passam de um estágio inteiro**, e no modo passeio, até um golpe só: a flecha na íris do artilheiro ou o especial de lobisomem na íris do bípede. Nesses casos a trava corta: cai **uma** peça, nunca duas.
- Um golpe menor também é cortado quando o estágio já está quase no fim.
- Nenhum texto deste documento promete derrubar duas peças ou vencer com um golpe. O mínimo para vencer é quatro golpes ou salvas.
- A trava vale para o robô inteiro. Acertar duas partes ao mesmo tempo não a contorna.

### Flecha contra blindagem
- **+25% por perfuração, até 3**, somando: 1,25, 1,5 e 1,75 vez. Se o agente 19 preferir multiplicar, o máximo vira 1,95; no bípede normal isso daria 146 na íris, ainda abaixo de um estágio.
- Conta como perfuração cada camada que a flecha atravessa antes de parar. Peça que já caiu não conta mais.
- Resultado: **a flecha rende mais contra o robô inteiro; a mira na íris rende mais no fim.** Ela fura e deixa a marca, mas a peça só cai no limite de vida.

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
| Vai e vem, cada cone | cone duplo | 1,4 m | 1,44 s | 1,6 s | 1,45 s |
| Arrasto | faixa de 3,6 m | 1,8 m | 1,51 s | 1,9 s | 1,55 s |
| Mordida | cone | 1,3 m | 1,42 s | 1,6 s | 1,45 s |
| Bola | círculo, raio 3 m | 3,0 m | 1,72 s | 2,2 s | 1,75 s |
| Trinca, cada círculo | círculo, raio 2,2 m | 2,2 m | 1,58 s | 1,9 s | 1,6 s |
| Coice | cone | 1,3 m | 1,42 s | 1,6 s | 1,45 s |
| Passo | círculo, raio 2,6 m | 2,6 m | 1,65 s | 2,2 s | 1,7 s |
| Pilada | círculo, raio 5 m | 5,0 m | 2,06 s | 2,9 s | 2,1 s |
| Enxurrada | faixa de 7 m | 3,5 m | 1,80 s | 2,4 s | 1,85 s |
| Telhas, cuspida e cascalho | leque | entre os riscos | estimado | 1,4 a 1,6 s | 1,2 s |

- **Contra quem voa:** golpes de chão não alcançam acima de 6 m. Cada grande tem um golpe que sobe (telhas, cuspida, bola, cascalho), com o aviso repetido como anel tracejado na altura do alvo. No alto, o anel tracejado só marca o lugar; o que fere são os riscos ou a bola.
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
| Colosso | 18,6 m | 3,5 s | 9 m | 0,5 s | 2,2 m/s |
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
- O pé procura o chão e a perna compensa o desnível: até 0,4 m no bípede e no artilheiro, 1,5 m no colosso. Sem apoio válido, o robô não dá o passo.
- A câmera treme pouco, conforme peso e distância, e fica parada se o jogador reduzir movimento. No celular há vibração curta, desligável.
- **O som viaja:** na borda, a 500 m, o passo do colosso é visto e só se ouve 1,5 s depois (500 ÷ 343). É barato e vende o tamanho.

### Duração das lutas
Mesma hipótese dos pequenos: quatro golpes de 25 a cada 8 s, um deles na íris, ou **cerca de 14 de dano por segundo**.

> duração = vida ÷ 14 + 3 pausas de 1,2 s + tempo sem poder acertar

| Robô | Vida ÷ 14 | Pausas | Sem poder acertar | Total | Passeio | Difícil |
|---|---|---|---|---|---|---|
| Bípede | 60 s | 3,6 s | 0 | **64 s** | 46 s | 82 s |
| Escavadeira | 71 s | 3,6 s | 0 | **75 s** | 54 s | 96 s |
| Artilheiro | 46 s | 3,6 s | 20 s de aproximação | **69 s** | 56 s | 83 s |
| Colosso | 114 s | 3,6 s | 48 s de caminhada | **166 s** | 132 s | 200 s |

- Aproximação do artilheiro: 60 m correndo levam 10 s; com os desvios, contei o dobro.
- Caminhada do colosso: 3 trechos de 4 passos, a 4 s por passo.
- Sem nenhum acerto na íris, o dano cai para 12,5 por segundo: o bípede leva 71 s e o colosso, 180 s.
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

Alcance de 18 a 110 m. A menos de 18 m só tem o coice. Pedra não atravessa parede, tronco ou morro: abrigo funciona.

**Ponto fraco:** cubo do mastro. Fica a 5,7 m, mas **depois de cada arremesso o mastro se dobra para apanhar pedra e o cubo desce a 1,6 m**, aberto por 1,4 s. Quem chegou perto acerta com qualquer personagem; quem tem mira pode tentar de longe.

**Dano por partes**
- 75%, uma boleadeira cai: acaba a trinca e o mastro gira desequilibrado.
- 50%, a espora de trava quebra: cada arremesso o empurra para trás e armar passa a levar 4 s.
- 25%, o sensor do mastro apaga: arremessa no último lugar em que viu o jogador.

**Entrada:** parece um banco com um poste deitado. O mastro sobe em 4 s e as bolas caem uma a uma, com tranco. O primeiro arremesso cai longe, de propósito, para apresentar o golpe.
**Derrota:** as bolas perdem altura, enrolam no mastro e o puxam para o chão devagar. As três pernas abrem.
**Som:** zumbido de cabo que sobe de tom com a altura das bolas. O **silêncio** marca o instante em que solta.
**Onde aparece:** coxilhas e ruínas de 2071, a 40 m ou mais de qualquer borda. O círculo nunca cai a menos de 15 m do vazio, em estrada, trilha ou construção, nem na direção da tirolesa. Bola fora dessas regras não é arremessada.

---

## 4. Colosso que caminha pelo cânion

**Função:** evento. Visto da borda, é paisagem que anda; no fundo, é uma luta sob as pernas dele.

**Silhueta:** **duas porteiras gigantes, uma mais larga que a outra**. Cada passo leva um portal por dentro do outro, com o rio correndo por baixo. Em cima vai um **monjolo**: a viga com um pilão numa ponta e um cocho d'água na outra, que a serra usou para socar grão.

**Originalidade:** não é gigante humano, bicho, fera de pedra, torre com cabeça nem castelo que anda. De frente, são dois portais; de lado, um compasso com uma viga em cima. Não tem pescoço, braços ou rosto.

**Peças e desgaste:** o cobre do pilão achatado embaixo, limo **cinza e ocre** no cocho, nunca verde, marcas horizontais de enchente nas pernas, telhas faltando no alto.

### Tamanho conferido no relevo real
Medi com o DEM do projeto (`data/terrain/elevacao`, 30 m) ao longo da linha do Rio Tigre Preto do KML. "Piso" é a faixa contínua até 10 m acima do rio; "parede", o ponto mais alto até 900 m para cada lado.

| Km do rio | Altitude do fundo | Piso | Largura a 30 m de altura | Parede de cada lado |
|---|---|---|---|---|
| 1,05 | 717 m | 90 m | 170 m | 302 e 300 m |
| 2,25 | 566 m | 70 m | 140 m | 472 e 478 m |
| 3,15 | 473 m | 90 m | 150 m | 564 e 613 m |
| 3,75 | 409 m | 70 m | 140 m | 534 e 662 m |
| 4,35 | 378 m | 80 m | 150 m | 707 e 721 m |
| 4,95 | 329 m | 80 m | 160 m | 751 e 472 m |

- **Caminho: km 3,0 a 5,4 do Tigre Preto.** O piso tem de 70 a 100 m e o colosso ocupa 23 m. A 24 m de altura, a largura do vale já passa de 100 m: a viga cabe.
- **Árvores:** o jogo não planta copas a menos de 62 unidades, 21 m, do eixo do rio (`t3d/src/cenario.js:364`). Sobram 42 m livres e ele usa 23: não derruba mata. A margem é de 9 m por lado, então as curvas fechadas precisam ser testadas.
- **Proporção:** 24 m contra 470 a 750 m de parede. Ele **nunca** aparece acima da borda. A 500 m, ocupa menos de 3 graus da visão: pequeno e nítido, o que mostra o tamanho do cânion, não o do robô.
- **Descida:** cerca de 160 m em 2,4 km, 7%. Os portais compensam alongando as pernas de baixo.
- **Longe de tudo:** o ponto mais próximo das trilhas do KML fica a cerca de 520 m e o do cabo da tirolesa, a cerca de 750 m, na horizontal.
- **Por que não o Itaimbezinho:** o piso mede de 50 a 140 m, mas a mata chega perto do rio e seria preciso abrir caminho nela. Fica como segunda opção.
- **Limite do método:** cada célula tem 30 m, então as larguras têm erro dessa ordem. Medi o DEM, não a malha final do jogo.

**Locomoção:** passo de 9 m em 3,5 s, com 0,5 s de pausa. O portal de trás balança, passa por dentro ou por fora do outro e pousa. O corpo só avança depois que os dois pés assentam. Com a água do rio nos pés, o respingo substitui a poeira. Vai e volta entre os dois limites; nunca sai do rio.

| Ataque | Aviso visual | Reação | Efeito |
|---|---|---|---|
| Passo | a sombra do pé e o círculo aparecem juntos | 2,2 s | 100 |
| Pilada | o cocho enche, três luzes redondas acendem e o pilão sobe; círculo | 2,9 s | 150 |
| Enxurrada | a comporta abre um palmo e pinga; faixa de 7 m por 25 m | 2,4 s | 60 e empurra 3 m rio abaixo |
| Cascalho | os portais tremem e pedras se soltam; leque, alcança até 40 m de altura | 1,6 s | 20 por pedra, até 4 |

A pilada segue a mecânica do monjolo: a água pesa, ergue o pilão, escorre, e ele cai. A queda livre de uma viga desse tamanho leva perto de 2 s, então o aviso longo é natural. O golpe bate cerca de 8 m à frente do centro.

**Ponto fraco:** nuca do pilão. No alto fica a 17 m ou mais, fechada. **Quando a pilada erra, o pilão fica no chão e a nuca para a 2,3 m de altura**, aberta por 1,4 s: alcançável a pé. Fora disso, as canelas recebem dano normal.

**Dano por partes**
- 75%, a comporta do cocho cai: acaba a enxurrada. O cocho vaza e demora mais a encher, então a pilada fica mais rara.
- 50%, a trava de um joelho falha: ele manca, cada passo leva 5 s e as placas daquela perna caem.
- 25%, o sensor apaga: a pilada vai ao último lugar em que viu o jogador.

**Entrada:** primeiro o som, 20 s antes. Depois gralhas sobem do vale, a água treme e os portais saem da neblina. Quem está na borda pode só assistir: ele não ataca ninguém acima de 60 m de altura.
**Derrota:** para com os dois portais abertos sobre o rio. O cocho esvazia, o pilão encosta no chão e a luz apaga de fora para dentro. Fica como um pórtico parado por 60 s e some na neblina, com o jogador a mais de 150 m. O rio não é bloqueado em nenhum momento.
**Som:** gongo grave abafado a cada passo, água correndo no cocho, rangido longo antes da pilada, eco nas paredes.
**Presença:** no máximo um, sozinho, sem robôs pequenos junto.

---

## Reação às habilidades do Pit

Mísseis, flecha, flares e o enxame de 20 drones ainda não existem. Em todos os casos vale a trava: **uma salva derruba no máximo uma peça**.

| Robô | 6 micromísseis | 20 drones | Flecha perfurante | Flares (3 s) |
|---|---|---|---|---|
| Bípede | ergue a porteira; de lado, acertam o pala | enroscam no pala, que se sacode para soltá-los | de frente: porteira, pala e quadril, 3 perfurações; sem as peças, 1 | olha para a luz e gira o corpo: as costas ficam livres |
| Escavadeira | a roda gira e quebra os que vêm de frente; pelos lados, acertam | entram na caçamba e as pedras caem antes da hora | de frente: roda, eixo e chassi, 3; de lado, 1 | puxa os ganchos para o lado errado |
| Artilheiro | não desvia, mas o giro das bolas derruba até 2 | atrapalham o giro: o próximo arremesso atrasa 2 s | assento e mastro, 2; no cubo, 1 e a íris | mira o flare: o círculo muda de lugar |
| Colosso | acertam placas; não o fazem parar | cercam o sensor: a próxima pilada vai ao último lugar visto | de frente, atravessa duas placas e a canela, 3 | vira a fenda para a luz; o passo já começado não muda |

- **Nunca preso:** atordoamento máximo de 3 s; no colosso, 1,5 s, sempre com os dois pés no chão. Um segundo flare em menos de 12 s vale metade.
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
- **Desistem** a 120 m do ponto deles; o colosso nunca deixa o trecho do rio.
- O ponto de entrada é conferido antes: inclinação, raio livre, água, árvore, construção, estrada e trilha. Se algo falhar, o robô não aparece.
- **2071 não tem cânion:** hoje são ruínas planas com 140 m de raio (`t3d/src/mundo/futuro/epilogo.js:3`). Bípede, escavadeira e artilheiro cabem; o colosso existe só em 2026.
- **Chegar ao fundo:** não encontrei, nos documentos e dados que li, um caminho a pé até o km 3,0 do Tigre Preto. Hoje a luta serviria só a quem voa. É a principal dúvida para o dono.

| Lugar | Grupo sugerido |
|---|---|
| Campo aberto | 1 bípede; depois, com 1 batedor |
| Coxilha | 1 artilheiro e 1 rastreador |
| Margem de cascalho no fundo | 1 escavadeira |
| Rio Tigre Preto, km 3,0 a 5,4 | 1 colosso, sozinho |
| Ruínas de 2071 | 1 grande e até 2 pequenos |

## Parâmetros em `data/robos/dificuldade.js`

Só especificação; o arquivo é do agente 18 e ainda não existe. É o **mesmo arquivo** dos pequenos, com os mesmos níveis. Os grandes acrescentam campos na parte `base`:

| Campo | O que é | Bípede | Escavadeira | Artilheiro | Colosso |
|---|---|---|---|---|---|
| `vida` | nível normal | 840 | 1.000 | 640 | 1.600 |
| `golpes.*.dano` | por acerto | 80, 60, 45, 15 | 90, 70, 18 | 75, 45, 40 | 100, 150, 60, 20 |
| `golpes.*.aviso` | segundos | 1,8; 1,7; 1,6; 1,4 | 1,9; 1,6; 1,4 | 2,2; 1,9; 1,6 | 2,2; 2,9; 2,4; 1,6 |
| `golpes.*.piso` | aviso mínimo | 1,55; 1,5; 1,45; 1,2 | 1,55; 1,45; 1,2 | 1,75; 1,6; 1,45 | 1,7; 2,1; 1,85; 1,2 |
| `recarga` | entre golpes, segundos | 3 | 3,5 | 4 | 5 |
| `passo` | metros e segundos | 1,5 e 1,3 | 2 e 2 | 1,6 e 1,6 | 9 e 4 |
| `alcance` | mínimo e máximo, metros | 0 e 8 | 0 e 12 | 18 e 110 | 0 e 25 |
| `raioDesiste` | metros | 120 | 120 | 120 | trecho do rio |

- A ordem dos golpes é a das tabelas de cada robô.
- **Níveis:** os mesmos multiplicadores dos pequenos. O aviso final é o maior entre `aviso × reacao` e `piso`.
- **Exceções dos grandes:** `quantidade` sempre 1 e `avisosJuntos` sempre 1. Com pequenos no grupo, o limite de 2 avisos vale para todos juntos.
- **Fixos, fora dos níveis:** trava de estágio, pausa de 1,2 s, limites de 75%, 50% e 25%, atordoamento máximo.
- **Conferência no difícil (dano × 1,4):** a pilada tira 210 dos 500 de vida do jogador. Nenhum golpe vence com um acerto.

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

## Piloto recomendado: bípede blindado

1. **Prova o que é difícil nos grandes, o peso**, com só duas pernas e em chão aberto.
2. **Cabe no combate de hoje:** 4,4 m de altura e um volume só. Os outros três dependem de mudanças no alvo.
3. **Mostra os três danos pedidos:** placa cai, braço falha e sensor apaga.
4. **Usa quatro formas de aviso** e estreia o cone duplo entre os robôs.
5. **Todos os personagens conseguem enfrentá-lo**, no campo, sem voar.
6. **Aproveita o Rastreador:** apoio do pé, faixa que fere no caminho, íris e queda de peças.

O colosso é o mais marcante, mas depende de vários volumes por alvo, de acesso ao fundo e de visão a longa distância. Fica por último. Ordem: bípede, escavadeira, artilheiro, colosso. Se o dono quiser o colosso cedo, ele pode estrear **só como paisagem**, andando sem lutar.

**Pronto quando:** se reconhece o bípede e cada golpe só pela sombra; nenhum pé escorrega, flutua ou afunda até 15° de inclinação; som, poeira e contato saem no mesmo instante; as três peças caem em 75%, 50% e 25% e mudam o comportamento; uma salva nunca derruba duas; a luta normal dura de 55 a 75 s; todo golpe pode ser evitado correndo, também no difícil; fica em 15 mil triângulos e 24 chamadas no celular; os testes atuais passam.

**Precisa de outros agentes:**
- 18: `dificuldade.js`, altura e volumes por alvo, altura no dano dos cones, regra de aparição.
- 19: base da flecha, soma ou multiplicação das perfurações, dano por míssil e por drone.
- 20: poeira, respingo e decalques. 07: som com atraso por distância. 03: conferir o trecho do rio na malha do jogo.
- 15: na tabela única de avisos, a coluna dos robôs diz "nenhum" no cone duplo. Acrescentar vai e vem ali; malhada, bola, trinca, passo e pilada em círculo; ombrada, arrasto e enxurrada em faixa; mordida e coice em cone; telhas, cuspida e cascalho em leque.

## Decisões para o dono

1. O bípede é o piloto dos grandes?
2. O magenta vale também para os grandes?
3. Colosso: luta só para quem voa, ou o jogo cria um jeito de descer ao fundo?
4. Colosso primeiro só como paisagem, sem luta?
5. Monjolo, zorra, pala, boleadeira e porteira combinam com a serra que você quer mostrar? Os termos vêm de conhecimento geral e devem ser conferidos antes de virar texto do jogo.
6. Ele pode andar no Tigre Preto real, ou prefere um trecho sem nome do rio?

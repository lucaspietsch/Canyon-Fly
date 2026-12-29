# Combate, inteligência e equilíbrio: conceito

Agente 18 · só conceito, nenhum código de jogo ou dado foi alterado. Completa [`chefoes.md`](chefoes.md) e [`robos-pequenos.md`](robos-pequenos.md); dos robôs grandes, usa os valores de `robos-grandes.md` (antigo commit `13cc09a`, perdido com a máquina anterior e em reconstrução na branch `equipe/17-robos-grandes`).

**Pilotos escolhidos pelo dono:** Rastreador (robô pequeno), Bípede blindado (robô grande) e Lobisomem (chefão).

"Hoje" descreve o código lido. O resto é proposta. Os tempos de luta vêm de uma **simulação simples, não de partidas**. `chefoes.js` e `regras.js` ficam em `t3d/src/mundo/lendas/`; `poderes.js` e `combate.js`, em `t3d/src/mundo/poderes/`. Distâncias em metros (1 m = 2,94 unidades).

**Chefão migrado** é o que está na lista `CHEFOES_NOVOS`; hoje, só o Lobisomem. Tudo o que este texto muda em chefões vale **só para migrados**. Gritador, Boitatá e Anhangá seguem com o código de hoje, em qualquer nível.

---

## 1. Como os inimigos percebem e decidem

### Estados

| Estado | Entra quando | Sai quando |
|---|---|---|
| Ronda | nada percebido | ouve ou vê algo |
| Suspeita | som, ou vulto por menos de 0,6 s | confirma (alerta) ou passam 5 s (ronda) |
| Alerta | alvo confirmado | recebe a vez de atacar, ou perde o alvo |
| Aviso | recebeu a vez; o rumo trava aqui | acaba o tempo de aviso |
| Golpe | fim do aviso | acertou (recarga) ou errou (janela) |
| Janela | errou **com o jogador ao alcance** | 1,4 s no normal |
| Cambaleio | caiu uma peça ou mudou a fase | 1,2 s (batedor 0,6 s; chefão 2 s) |
| Procura | perdeu o alvo | vai ao **último ponto percebido**; depois de 6 s no normal, ronda |
| Retirada | 80 m do ponto dele, missão iniciada ou alvo inalcançável | some fora da vista |

### Percepção
O alcance muda com o nível (`percepcao`). Parede e relevo cortam a visão; `linhaLivre` (`regras.js`) já faz a parte das paredes.

| Robô | Visão (alcance e abertura para cada lado) | Som | Perde o jogador quando |
|---|---|---|---|
| Batedor | 45 m, 70° | 20 m | ele entra sob copa ou telhado |
| Aranha | 30 m, 100° | 15 m | ele sai do paredão |
| Rastreador | cego | 35 m | ele anda devagar ou para |
| Enxame | 25 m, em toda a volta | 15 m | a distância passa de 25 m |

| Som do jogador | Até onde se ouve |
|---|---|
| parado ou andando (2,1 m/s) | 0 e 4 m |
| correndo (5,8 m/s) | 25 m |
| pouso ou queda | 30 m |
| tiro, golpe de área | 40 m |
| míssil | 60 m |

O robô ouve o menor valor entre o alcance do som e o dele. Voar a mais de 3 m não faz som de passo, mas **todo dano recebido entrega a direção do atirador**, no máximo a cada 4 s.

### Nunca preso, nunca na borda
Hoje a função que move os chefões ignora parede, água e desnível (`chefoes.js:77-82`). A regra nova vale para robôs e chefões migrados:

1. **Antes de cada passo**, testa cinco direções (frente, 30° e 60° para cada lado) a 0,5, 1 e 2 m (15 consultas): colisores, água funda, limite da zona e desnível. Usa a primeira livre, com preferência pelo lado anterior, para não tremer.
2. **Borda:** mais de 1 m de queda em 1 m é parede para quem anda. Margem de 2 m; 3 m durante um golpe. A aranha só passa pelo cabo ou pela rota de escalada.
3. **Investida:** a faixa inteira, mais 2 m de sobra, é conferida **antes do aviso**. Se não couber, encurta e desenha a faixa curta; abaixo de 5 m, escolhe outro golpe.
4. **Travou:** andou menos de 30% do esperado por 1,5 s, troca de lado; por 3 s, volta pelas últimas 8 posições boas; por 8 s, retira-se. Nunca se teleporta à vista. Chefão não se retira: volta ao centro da arena.
5. **Golpe só com o alvo ao alcance.** Hoje o chefão ataca de qualquer distância (`chefoes.js:132`), erra e ganha a janela de 1,5 vez de graça. Longe, ele se aproxima.

**Custo por quadro.** A busca completa roda 5 vezes por segundo, um robô por vez; entre elas, só a frente é testada (1 ou 2 consultas). A faixa da investida é conferida a cada metro, dividida em quadros antes do aviso. Teto do grupo inteiro: **24 consultas por quadro no PC e 12 no celular**; a busca completa (15) ocupa dois quadros no celular. O que passar do teto espera o quadro seguinte, com o robô parado. Colisores só da vizinhança de 10 m, refeita uma vez por segundo.

### Grupos
- **Vez de atacar:** 1 no passeio, 2 no normal e no difícil. Quem não tem a vez circula, à vista, sem avisar.
- 0,6 s entre dois avisos. Só **um** golpe de 45 ou mais por vez. Fora da tela, o robô não começa aviso sem som direcional.
- Um grande ocupa uma vez e dá um aviso de cada vez. Chefão luta só; robôs nunca entram na arena dele.
- A vez volta ao grupo no fim da recarga e passa a quem esperou mais.

### Quem voa por cima
- Hoje os golpes dos chefões ignoram a altura (`chefoes.js:83-87`). Para robôs e migrados: golpe de corpo alcança 3 m; salto e onda, 6 m.
- **Chefão migrado:** sem golpe ao alcance não há erro, e sem erro não há janela. Quem só voa não passa da primeira trava de fase.
- **Robô:** 8 s apanhando de alvo inalcançável, procura abrigo; em 20 s, retira-se sem recompensa.

---

## 2. `data/robos/dificuldade.js`

Especificação completa; o arquivo **não** foi criado. A simulação da seção 5 usa exatamente este bloco.

```js
// data/robos/dificuldade.js (proposta). Metros, segundos, pontos.
export const PADRAO = 'normal', CHAVE = 'canyonfly:dificuldade:v1';
export const FIXOS = {                      // iguais em todos os níveis
  reacaoMin: .9, atordoaMax: 3, reatordoaS: 10, tochaS: 1.5, pontoFraco: 1.5, meioCone: 40,
  travaGolpe: .2, avisoIntervalo: .6, territorioM: 80, desisteS: 20,
  flecha: { base: 80, cargaS: 1.5, perfura: .25, max: 3, modo: 'composto' }, // ou 'soma'
  fogoContinuo: { porSeg: 35, reserva: 100 },  // arma na mão, por alvo
  autonomos: { porSeg: 6, reserva: 25 },       // hologramas, avião, drones e cães atuais
  consultasPorQuadro: { celular: 12, pc: 24 },
  flare: { perdeTravaS: 1.5, iscaUmaVezS: 30 },  // recarga, custo e quantidade são do Pit
  enxamePorSalva: .25, tetoRobos: { celular: 3, pc: 6 },
};
export const NIVEIS = {
  passeio: { vida: .7, dano: .5, reacao: 1.4, recarga: 1.5, janela: 2.0, avisosJuntos: 1,
    grupo: [1, 1], percepcao: .7, memoriaS: 4, pecasEnxame: { pc: 12, celular: 12 } },
  normal: { vida: 1, dano: 1, reacao: 1, recarga: 1, janela: 1.4, avisosJuntos: 2,
    grupo: [1, 2], percepcao: 1, memoriaS: 6, pecasEnxame: { pc: 24, celular: 16 } },
  dificil: { vida: 1.3, dano: 1.4, reacao: .85, recarga: .8, janela: 1.2, avisosJuntos: 2,
    grupo: [2, 3], percepcao: 1.2, memoriaS: 8, pecasEnxame: { pc: 24, celular: 16 } },
};
// ataques: [aviso, piso, dano, recarga, alcance mínimo, alcance máximo, medida]
// medida: meia largura da faixa, raio do círculo ou anel, comprimento do cone; 0 = leque
export const BASE = {
  batedor: { vida: 100, vidaNivel: { dificil: 1 }, pausaPeca: .6, vel: [4, 11],
    visao: [45, 70], somM: 20, ataques: {
      mira: [1.5, 1.5, 0, 4, 6, 30, 1.7], rasante: [1.4, 1.4, 30, 3, 5, 18, 1.1], lascas: [1.2, 1.2, 12, 2.5, 4, 20, 0] } },
  aranha: { vida: 400, vidaNivel: { dificil: 1.25 }, pausaPeca: 1.2, vel: [2.5, 3.5],
    visao: [30, 100], somM: 15, ataques: {
      queda: [1.5, 1.5, 55, 4, 2, 10, 1.7], fincada: [1.45, 1.45, 40, 2.5, 0, 3.5, 3.5],
      cabo: [1.3, 1.3, 10, 6, 4, 14, .5] } },
  rastreador: { vida: 480, vidaNivel: { passeio: .65 }, pausaPeca: 1.2, vel: [1.5, 6], escutaCadaS: 4, escutaS: 1.2,
    visao: [0, 0], somM: 35, ataques: {
      arrancada: [1.4, 1.35, 60, 3.5, 5, 16, .8], varrida: [1.45, 1.45, 35, 2.5, 0, 3.5, 3.5],
      chamado: [1.8, 1.75, 20, 7, 0, 4.5, 4.5] } },
  enxame: { vida: 150, vidaNivel: { dificil: 1 }, vidaPeca: 10, pausaPeca: 1.2, vel: [3, 7],
    visao: [25, 180], somM: 15, ataques: {
      roda: [1.4, 1.4, 45, 3.5, 4, 14, 1.1], cerco: [1.5, 1.5, 8, 6, 0, 8, 1.7], grude: [1.2, 1.2, 5, 5, 2, 8, 0] } },
};
// Só os chefões desta lista usam as regras novas e os fatores abaixo.
// Fora dela, o chefão roda o código de hoje, em qualquer nível.
export const CHEFOES_NOVOS = ['lobisomem'];
export const CHEFOES = {
  passeio: { dano: .5, reacao: 1.4, recarga: 1.5, janela: 2.0, janelasPorFase: 2, tetoJanela: .18 },
  normal: { dano: 1, reacao: 1, recarga: 1, janela: 1.4, janelasPorFase: 3, tetoJanela: .125 },
  dificil: { dano: 1.4, reacao: .85, recarga: .8, janela: 1.2, janelasPorFase: 3, tetoJanela: .125 },
};
```

- **Contas:** vida = base × `vida` (ou `vidaNivel`); aviso = o maior entre `aviso × reacao` e `piso`; no chefão, o piso é o próprio `preparo` do JSON (o difícil não encurta o aviso) e o voo do salto não muda; som e visão × `percepcao`; dano × `dano`. A janela vem do nível.
- **Cone:** 40° para cada lado do rumo (`meioCone`); hoje, nos chefões, são cerca de 49° (`chefoes.js`, `impacto`), e os não migrados continuam assim. A medida do ataque conta até o centro do personagem.
- **Trocar o nível** vale no próximo encontro. A escolha fica em `CHAVE`, separada dos saves. Sem escolha ou com valor inválido: normal.
- **Batedor no difícil** mantém 100 de vida. Com 130, cada estágio passaria de 25 e pediria dois golpes, dobrando a luta. Ele fica difícil por reação, recarga e grupo.
- **Rastreador no passeio** usa 0,65: o estágio vale 78 e a flecha de 80 o fecha.
- **Enxame no difícil** mantém 150 no nó. Com 195, cada estágio passaria de 37,5 (um golpe na íris) e a luta subiria de 32 para 50 s.
- **Aranha no difícil** usa 1,25 de vida, para o estágio valer 125, cinco golpes exatos.
- **Grandes:** entram em `BASE` com o mesmo formato e os valores da tabela do agente 17, mais `grupo` fixo em 1 e `raioDesiste`. Não os copio aqui para não haver duas fontes.

### Avisos: conta de fuga e valores
**Tempo necessário = 1,2 s + distância até a saída ÷ 5,8 m/s** (conta do agente 17). O aviso vai do primeiro sinal **até o dano**. A distância é a do pior lugar possível:
- **faixa:** meia largura; **círculo:** raio;
- **anel:** raio menos 1,5 m, porque o corpo do inimigo impede ficar mais perto do centro. Não conto com a abertura;
- **cone de 40°:** o melhor entre sair de lado e recuar. No pior ponto dá 0,39 × comprimento.

| Piloto | Golpe | Medida | Saída | Precisa de | Aviso | Piso |
|---|---|---|---|---|---|---|
| Rastreador | arrancada | faixa de 1,6 m | 0,8 m | 1,34 s | 1,4 s | 1,35 s |
| | varrida | cone de 3,5 m | 1,37 m | 1,44 s | 1,45 s | 1,45 s |
| | chamado | anel de **4,5 m** | 3,0 m | 1,72 s | 1,8 s | 1,75 s |
| Lobisomem | garra | cone de 3,5 m | 1,37 m | 1,44 s | 1,45 s | igual |
| | emboscada | cone de 3,5 m | 1,37 m | 1,44 s | 1,5 s | igual |
| | uivo | anel de **6 m** | 4,5 m | 1,98 s | 2,0 s | igual |
| | investida | faixa de **2,8 m** | 1,4 m | 1,44 s | 1,45 s | igual |
| | dupla, 1ª garra | cone de 4 m | 1,57 m | 1,47 s | 1,5 s | igual |
| | dupla, 2ª garra | os dois cones, 65° no total | 1,9 m | 1,53 s | 2,4 s | igual |
| | salto | círculo de **2,5 m de raio** | 2,5 m | 1,63 s | 1,65 s | igual |

- **Uivo:** os 18 m do JSON não cabem: a 12 m do centro pediriam 2,23 s, e perto do lobo, mais. O dano e o empurrão ficam em 6 m; som, tremor e fuga dos moradores continuam indo longe.
- **Salto:** os 1,65 s já incluem 0,6 s de voo.
- **Dupla:** os dois cones aparecem juntos, virados 25° para cada lado. O segundo fica claro e só acende quando a primeira garra bate, 0,9 s antes da segunda.
- As medidas dos outros três robôs estão no bloco e passam na mesma conta. Leque não tem saída única: vale 1,2 s, estimado.

> **Quadro para decisão: avisos já aprovados que proponho alongar**
>
> | Inimigo | Golpe | Aprovado | Proposto |
> |---|---|---|---|
> | Rastreador (piloto) | arrancada | 1,2 s | **1,4 s** |
> | | varrida | 0,9 s | **1,45 s** |
> | | chamado | 1,4 s | **1,8 s**, anel de 4,5 m |
> | Lobisomem (piloto) | garra | 0,9 s | **1,45 s** |
> | | emboscada | 1,2 s | **1,5 s** |
> | | uivo | 1,4 s, 18 m | **2,0 s**, 6 m |
> | | investida | 1,2 s | **1,45 s** |
> | | dupla, 1ª garra | 0,9 s | **1,5 s** |
> | | dupla da última resistência | 1,1 s | **1,5 s** |
> | | salto | 1,1 s | **1,65 s** |
> | Batedor | rasante | 1,2 s | **1,4 s** |
> | | lascas | 1,0 s | **1,2 s** |
> | Aranha | queda | 1,3 s | **1,5 s** |
> | | fincada | 0,9 s | **1,45 s** |
> | | cabo | 1,1 s | **1,3 s** |
> | Enxame | roda | 1,2 s | **1,4 s** |
> | | grude | 1,0 s | **1,2 s** |
>
> Mira, cerco e a 2ª garra da dupla (0,9 s depois da primeira) ficam como aprovados. Nada em `robos-grandes.md` muda aqui.

### Ligação com os chefões
**Ativação por chefão.** `lendas/index.js` entrega as regras novas a `criarChefoes`. Sem elas, ou com o chefão fora de `CHEFOES_NOVOS`, roda o caminho de hoje, linha por linha.

| | Migrado (Lobisomem) | Não migrado (os outros três) |
|---|---|---|
| Altura, borda, golpe só ao alcance, investida pelo caminho | novo | **como hoje** |
| Trava de fase, `janelasPorFase`, `tetoJanela`, fase que não volta | sim | **não se aplicam** |
| Fatores de nível | sim | não: iguais nos três níveis |
| Limites de arma de mão e de autônomos | sim | não |
| Dano das armas atuais e trava de 0,2 s | seção 3 | como hoje |
| Mísseis, drones de 8, flecha e flares | seção 3 | só o canal novo (seção 3) |

- Os fatores multiplicam uma **cópia completa** do JSON. A de hoje é rasa (`chefoes.js:41`): sem copiar também as fases, o nível se acumularia a cada luta.
- Vida 600, limites 0,7 e 0,35 e o `vidaMult` de 1,5 das missões não mudam, em nenhum nível.
- Eventos de missão passam por cima das travas. Resultados `libertado`, `acalmado`, `fugiu` e `derrota` não mudam. Nenhuma missão exige um nível.

**O que muda em `lobisomem.json`**, no mesmo commit que o ativa:

| Ataque | Hoje | Passa a ser |
|---|---|---|
| Garra | `preparo` 0,8; alcance 3,5 | `preparo` 1,45 |
| **Emboscada (nova, fase 1)** | não existe | `preparo` 1,5; alcance 3,5; dano 65; recarga 3; usada até 15 m |
| Uivo | `preparo` 1,4; alcance 18 | `preparo` 2,0; alcance 6 |
| Investida (`carga`) | `preparo` 1,2; alcance 4 | `preparo` 1,45; `meiaLarguraM` 1,4 no lugar do alcance |
| Dupla (fases 2 e 3) | `preparo` 0,9; `impactos` [0, 0,24] | `preparo` 1,5; `impactos` **[0, 0,9]** |
| Salto | `preparo` 1,1; alcance 5; fere na saída | `preparo` 1,05 + 0,6 de voo; `raioM` 2,5; `impactos` [0,6] |
| Fase 3 | só `foge` | mais `curaNoMarco` 0,1 (seção 3) |

Dano, recarga e velocidade dos ataques atuais ficam. Na emboscada, ele some na névoa por 1,2 s, sem receber dano, e surge 3 m atrás do jogador, em ponto conferido pelas regras de borda; sem ponto seguro, usa a garra. O aviso conta a partir dos olhos acesos.

---

## 3. Regra única de dano

Uma função pura em `combate.js`, usada por robôs e chefões migrados. A chamada atual `dano(valor, elemento)` continua aceita; entra um terceiro dado, opcional: `{ id, projetil, tipo, parte, blindagens, ponto }`.

### Tipos de golpe (lista fechada)

| `tipo` | O que entra | Pontos | Limite em robô e migrado |
|---|---|---|---|
| `mao` | arma na mão, chute, garra do jogador, magia | 25; forte: ver abaixo | 35 por segundo, reserva de 100 |
| `autonomo` | hologramas, avião, os 4 drones e os cães atuais | 25 | 6 por segundo somados, reserva de 25 |
| `salva` | mísseis, 20 drones, flecha carregada | valor do dono | sem limite por segundo; um estágio por uso |
| `especial` | tecla H | 50 | sem limite por segundo; já tem 2,5 s de recarga e custo 50 |
| `antigo` | **qualquer chamada sem `tipo`**, ou com tipo desconhecido; a tocha | como hoje | trava única de 0,2 s por alvo |

Robôs e Lobisomem só estreiam quando **todas** as armas já passam `tipo`: como `antigo`, um tiro perfeito valeria 125 por segundo. Os quatro drones atuais, sem limite, valeriam 166 cada.

### Quanto vale cada golpe, por alvo

| Alvo | Comum | Forte | Especial | `salva` |
|---|---|---|---|---|
| Inimigo comum atual | 25 | 35 | 50 | valor do dono |
| Qualquer chefão | 25 | **25** | 50 | valor do dono |
| Robô (novo) | 25 | 35 | não há | valor do dono |

- **Forte em chefão vale 25 hoje e continua 25.** Os 35 só existem em `poderes.js:36`, que os chefões pulam; neles, todo valor até 5 vira 25 e o que passa de 5 entra como veio (`chefoes.js:66`). Robôs usam a tabela, nunca o valor cru.
- **Inimigos comuns.** `poderes.js:36` joga fora o valor recebido e aplica uma trava só: um míssil de 15 viraria 25, e a salva contaria uma vez. A função ganha uma entrada **antes** desse trecho: se `tipo` é `salva`, usa os pontos exatos e a trava por projétil, e chama o dano original. Todo o resto cai no trecho de hoje, sem alteração. Assim 6 mísseis tiram 90 dos 100 de vida, e as armas antigas não mudam.
- **Chefões não migrados** recebem a mesma entrada no começo de `acerta`. Fraqueza, contra-ataque de 1,5 e a fúria do Boitatá valem como hoje.
- As teclas dos poderes novos não podem ligar `S.forteAte` (`poderes.js`, em `tecla`): por 1,5 s, cada acerto dos hologramas em inimigos comuns subiria de 25 para 35.

### Ordem da conta em robôs e migrados

1. **Pontos** pela tabela acima.
2. **Repetição:** o mesmo `id` + `projetil` não conta duas vezes em 0,2 s. Seis mísseis no mesmo quadro são seis acertos. `antigo` usa a trava única.
3. **Limite por segundo** do tipo.
4. **Flecha.** Com carga total, a base é **80**. Cada blindagem furada sobe 25%, até 3, em leitura **composta: 80, 100, 125 e 156**. Somar daria 80, 100, 120 e 140; troca-se só `flecha.modo`. Conta placa ainda presa ou carrapicho inteiro no caminho; cópia falsa e peça caída não contam. Cada alvo recebe a flecha uma vez. "Ignora parte da armadura": placa nunca reduz a flecha, e furar ainda aumenta o dano.
5. **Multiplicadores:** elemento (prata 2), forma de lobo 2, íris ou peito aberto 1,5.
6. **Tetos:** janela do chefão, depois trava de estágio ou de fase. **O que sobra se perde.**

| Parte atingida | Efeito |
|---|---|
| Íris ou peito **aberto** | × 1,5 |
| Íris fechada, placa, corpo | × 1 |
| Placa, pata, bruaca | × 1, e é a peça que cai no próximo limite |
| Sem ponto de impacto (hoje) | corpo; as peças caem na ordem |

**Travas**
- **Estágio (robôs):** a vida para em 75, 50 e 25%. A peça cai e nada fere durante o cambaleio. Ninguém cai com menos de quatro golpes. Um uso cruza **um** limite só, mesmo que dure: os 20 drones ferem por até 8 s, mas param 1 ponto antes do segundo limite.
- **Fase (só migrados):** a vida para 1 ponto acima do limite até o jogador acertar o peito em `janelasPorFase` janelas. Cada janela tira no máximo 12,5% da vida (18% no passeio).
- **Fase nunca volta (migrados):** fase = maior entre a atual e a calculada.
- **Cura:** valor e teto são os da fase **em que ela começou**, igual à correção `386a09d`. Iniciada na fase 2, soma 60 (de 600) e para em 70% da vida, mesmo que a fase mude na espera. Exemplo do teste dela: 170 + 60 = 230. A barra pode passar de 35%, mas a fase continua a 3.
- **Cura no marco:** campo próprio, `curaNoMarco`, uma vez, com teto de 35%. Não usa `cura`, que dispara sozinha abaixo de metade da vida.
- **Golpe final do Lobisomem:** fora da janela a vida para em 10%. Quem já está abaixo disso não perde nem **ganha** vida (errei isso na primeira simulação; virou teste).
- **Enxame:** uma salva tira no máximo **um quarto das peças do início**: 6 de 24, 4 de 16, 3 de 12. Um míssil sozinho, até 4, dentro desse limite. Golpe simples, 1.

**Investida.** O dano é conferido a cada quadro, no segmento entre a posição anterior e a atual, com a largura desenhada. Fere uma vez por investida. Vale para investida, bote e arrancada; o **salto** só fere no círculo da queda. A janela só abre no fim, se não acertou ninguém. Mesmo resultado a 20 e a 60 quadros por segundo.

**Sinal de "peça caiu, sobra perdida".** Sem ele, o jogador acha que o golpe falhou. No instante da trava: a íris **fecha com um estalo**; um anel branco curto (0,3 s) corre da peça até a ponta do robô; a peça se solta. No cambaleio, a luz do corpo apaga e golpes ricocheteiam com faísca cinza e som seco. Quando a luz volta, ele pode ser ferido. A barra mostra três riscos fixos, nos limites. No Lobisomem, em vez de peça, o pelo se eriça e o X do peito pulsa: "acerte aqui para passar". Nada pisca, e o anel respeita "Reduzir brilho e clarões".

**Atordoamento (migrados).**

| Fonte | Primeira vez | Dentro dos 10 s seguintes |
|---|---|---|
| Fogo da tocha | 3 s, cancela o ataque e **corta a cura** | não atordoa nem cancela ataque, mas fere e **sempre corta a cura** |
| Crucifixo (`lendas/index.js:196`) | 4 s, como hoje | **sempre funciona**: já tem 30 s de recarga |
| Olhar (`aoOlhos`) | 2 s | não atordoa |

- Os 10 s contam do fim do último atordoamento, de qualquer fonte. O crucifixo é a exceção ao máximo de 3 s. Como hoje, ele pausa a cura, mas não a corta.
- **Tocha:** 1,5 s de recarga. Hoje ela não tem: cada toque renova os 3 s e dá 25 (`lendas/index.js:210`, `chefoes.js:63`), o que, por leitura, prende o Lobisomem até o fim.
- Nos não migrados, tocha, crucifixo e olhar ficam como hoje.

---

## 4. Reação às habilidades do Pit

Valores do **pedido do dono**, ainda não implementados. Nenhum é reduzido aqui; o equilíbrio é feito do lado dos inimigos.

| Habilidade | Valores | Recarga | Contra um alvo |
|---|---|---|---|
| Micromísseis | 6 por ataque, 15 cada, até 6 alvos | 5 s | 90; 135 no ponto fraco |
| Drones | 20 por uso, 8 cada, no máximo 8 s; **substituem o enxame de 50** | 18 s | 160 |
| Flecha | segurar até 1,5 s; 80 com carga total, +25% por blindagem, até 3 | 7 s | 80 a 156; 120 a 234 no ponto fraco |
| Flares | 8 por uso, infinitos, sem mana nem munição, usáveis no meio de outra habilidade | **3 s, fixa** | sem dano; trava perdida por 1,5 s |

A carga parcial da flecha não está no pedido. Suposição: cresce em linha reta, de 40 a 80.

**Reação é visível e tem custo:** só depois de 0,4 s do disparo e uma vez a cada 8 s. Quem está em aviso, golpe ou janela não reage.

| Inimigo | Mísseis | Drones | Flecha |
|---|---|---|---|
| Batedor | foge de lado; parte erra | sobe; perde altura se enroscar | tira um estágio e o derruba por 1 s |
| Aranha | recolhe patas | as patas da frente abatem alguns | fura a placa frontal (100) e vai ao carretel |
| Rastreador | desvia a viga | sacode bruacas e mostra a tampa | de lado fura a bruaca (100); de trás, a tampa aberta: **120, um estágio exato** |
| Enxame | espalha; um quarto por salva | um quarto por salva | fura até 3 carrapichos (156) |
| Lobisomem | salta de lado; tropeça se correr | gasta uma dupla e abre o peito | corta o espojar |

### Flares sem enfraquecer
- A regra anterior deste texto (0,75 s na repetição) **contrariava** o pedido e saiu. **Todo uso tira a trava por 1,5 s inteiros, sempre, também em chefões, migrados ou não** (nos não migrados, o rumo do próximo golpe usa o último ponto visto).
- **O que fazem:** projétil teleguiado próximo (suponho 30 m) troca o Pit por um flare; quem usa mira automática perde a trava. **O que não fazem:** parar tiro reto, golpe de corpo ou aviso já começado.
- **O problema:** usados sem parar, a cada 3 s, deixam só 1,5 s de trava em cada 3 s. Um inimigo que precisasse de mais que isso nunca atacaria.
- **A solução, do lado do inimigo:**
  1. A trava volta na hora, sem tempo de busca. Basta um instante para **começar** o aviso, porque o rumo trava ali.
  2. A recarga dos golpes continua correndo enquanto ele está sem trava.
  3. Sem trava, ele não para: usa um golpe que não depende dela (reto, de corpo ou de área) no último ponto percebido. **Todo inimigo precisa ter pelo menos um.**
- **Conta:** um golpe com mira automática atrasa no máximo 1,5 s e, em média, cerca de 0,4 s (metade dos golpes não atrasa; a outra metade, 0,75 s em média). O Pit fica protegido de tudo que é teleguiado, mas não fica invencível.
- **Isca é um bônus à parte:** o inimigo correr para o estalo ou a luz acontece uma vez a cada 30 s por inimigo, para não ser puxado sem fim. Isso não muda o 1,5 s.
- **Quem tem mira automática:** mira e lascas do batedor; bola do artilheiro. Rastreador e enxame perdem o som ou a luz que seguiam. Lobisomem só tem golpes de corpo e retos: por 1,5 s deixa de girar para o Pit.
- Investida contra um flare não abre a janela: ela só abre com o jogador ao alcance (seção 1).
- **Aviso:** nenhum inimigo descrito até agora dispara projétil teleguiado. Sem um, metade do valor dos flares não aparece no jogo.

---

## 5. Equilíbrio

### Hipóteses
- **Jogador mediano:** acerta 55% dos tiros no corpo, sai de 65% dos golpes e pega o ponto fraco em 60% das tentativas na janela. Iniciante: 40, 45 e 35%. Bom: 75, 85 e 80%.
- **Sem armadura:** uma tentativa de 25 por segundo, 300 de energia, 10 por tiro, 10 por segundo de volta. Para de atirar para desviar.
- **Pit:** as três habilidades assim que recarregam (custo suposto de 20 de mana cada), mais hologramas no teto de 6 por segundo. A flecha carrega 1,5 s inteiros, então sai a cada 8,5 s, e nesse tempo ele não usa as outras. Drones espalhados em 7 s. Acertam 4 de 6 mísseis, 11 de 20 drones e 6 de 10 flechas. Perfurações: 1 na aranha e no rastreador, 3 no bípede, na escavadeira e no colosso, 2 no artilheiro, menos as peças já caídas.
- **Na janela** (suposição): os primeiros 0,35 s são de reação, sem tiro. Contra robôs, segue uma tentativa por segundo; contra o Lobisomem, uma a cada 0,4 s, o ritmo do Carlão e perto do da Diully e do revólver (`data/poderes.js`). Alvo correndo entre marcos: metade do acerto.
- O simulador foi **reescrito** depois da perda da máquina, e todos os tempos abaixo são da nova versão. Ele fica fora do repositório.
- 2.000 lutas por linha. Um inimigo por vez. Sem terreno, câmera ou celular.

### Conta de base
**Golpes = 4 estágios × (vida ÷ 4 ÷ 25, arredondado para cima).** Tempo ≈ golpes × 2 s + 3 pausas + espera sem alcance.
Exemplo do Rastreador: 480 ÷ 4 = 120; 120 ÷ 25 = 4,8, ou 5 golpes; 5 × 4 = **20 golpes**; 20 × 2 + 3 × 1,2 = **43,6 s**. A simulação deu 44 s.

### Resultado no normal (mediana; entre parênteses, 8 em cada 10 lutas)

| Inimigo | Vida | Golpes pela conta | Sem armadura | Pit | Usos do Pit | Alvo |
|---|---|---|---|---|---|---|
| Batedor | **100** (era 120) | 4 | **6 s** (4 a 10) | 6 s (5 a 7) | 3 | 8 a 12 s |
| Aranha | **400** (era 360) | 16 | **34 s** (27 a 42) | 17 s (15 a 20) | 7 | 25 a 35 s |
| Rastreador | 480 | 20 | **44 s** (36 a 53) | 19 s (17 a 22) | 9 | 35 a 45 s |
| Enxame (24) | **150** no nó (era 120) | 4 na íris | **26 s** (12 a 42) | 32 s (22 a 42) | 13 | 20 a 30 s |
| Bípede | 840 | 36 | **71 s** (62 a 83) | 27 s (27 a 37) | 12 | 55 a 75 s |
| Escavadeira | 1.000 | 40 | **89 s** (78 a 103) | 32 s (27 a 40) | 13 | 65 a 85 s |
| Artilheiro | 640 | 28 | **78 s** (69 a 89) | 44 s (41 a 47) | 10 | 60 a 80 s |
| Colosso | 1.600 | 64 | **183 s** (169 a 199) | 100 s (91 a 106) | 20 | 150 a 180 s |
| Lobisomem com prata | 600 | ver abaixo | **76 s** (60 a 97) | 138 s (96 a 196) | 24 | 90 a 150 s |
| Lobisomem com prata | 900 | ver abaixo | **77 s** (63 a 100) | 140 s (98 a 204) | 25 | 90 a 150 s |

- **Vidas que subiram por causa da flecha:** aranha e nó-mestre. A flecha com carga total e o golpe comum fecham um estágio sem resto, e **o número de golpes de quem não tem armadura não muda**.
- **Rastreador volta a 480,** o valor aprovado. Com 500, a flecha perfeita na tampa (120) deixava 5 de vida no estágio de 125.
- **Sobra perdida:** na aranha, a flecha na íris (120) já passa do estágio de 100; com perfuração **e** íris (150 a 234), passa também no Rastreador e, com três, por pouco, no bípede. Pela trava aprovada, cai uma peça e o resto se perde. No batedor isso é sempre: o estágio dele é 25.
- **O alvo de tempo vale para quem não tem armadura.** O Pit vence a maioria dos robôs entre cerca de 35 e 56% desse tempo. No batedor empata, e no enxame demora mais (32 contra 26 s), por causa do teto de um quarto das peças por salva.
- **O batedor fica abaixo do alvo** (6 s, contra 8 a 12). A aproximação dele, voando de 6 a 30 m, não está na simulação. Não subo a vida: com 120 a luta dobraria para 13 s.
- **O Lobisomem com prata fica abaixo do alvo de 90 s, e esse número é incerto.** Depende do que se faz logo após esquivar: quem espera o peito abrir leva 76 s; quem atira no corpo antes da hora perde parte da janela e leva 109 s. Mantenho as 3 janelas e calibro jogando, antes de mexer em vida ou recarga.
- No Lobisomem o Pit demora mais: tem poucos golpes rápidos para a janela de 1,4 s. Os 138 s são de quem **guarda** flecha e mísseis para o peito aberto; soltando tudo assim que recarrega, 178 s. O Pit iniciante cai em cerca de 25 a 31% das lutas: é o maior risco a conferir no piloto. Essa linha **não** simula a corrida da fase 3.
- A escavadeira passa 4 s do alvo; o colosso, 3 s. Prefiro ajustar o alvo (até 90 s e até 190 s) a baixar a vida dos grandes.
- **Passeio e difícil, sem armadura:** batedor 7 e 6 s; aranha 28 e 43; rastreador 34 e 54; enxame 26 e 32.
- **Tiro perfeito** a cada 0,2 s contra o Rastreador: 11,6 s. É o piso teórico.

### Pendência 1: batedor (resolvida)
Com 120 de vida, cada estágio tem 30: o golpe de 25 deixa 5 e obriga um segundo. São 8 golpes para um alvo pensado para 4 ou 5. Nesta simulação deu 13 s, contra 6 s com 100 de vida.
**Solução: vida 100 e pausa de 0,6 s.** Cada estágio vale 25, um golpe comum. Os quatro estágios continuam aparecendo.
Consequência: "2 mísseis bastam" e "a flecha derruba no olho", de `robos-pequenos.md`, deixam de valer. Dois mísseis, ou uma flecha, tiram um estágio.

### O que muda em `robos-grandes.md` (`13cc09a`), sem eu editar

| Onde está | Hoje no texto | Passa a ser |
|---|---|---|
| Tabela de golpes, flecha | base 50; 87,5 e 131 na íris | base 80; 156 e 234 na íris |
| Tabela de golpes, 6 mísseis | 25 cada; 150 e 225 | 15 cada; 90 e 135 |
| Tabela de golpes, 20 drones | 10 cada; 200 e 300 | 8 cada; 160, sem íris; no máximo 8 s |
| "Flecha contra blindagem" | soma, 1,75 vez; "146 na íris, abaixo de um estágio" | composta, 1,95 vez; no bípede dá 234 contra estágio de 210: **a trava corta** |
| "Um segundo flare em menos de 12 s vale metade" | redução | sai: 1,5 s sempre, recarga de 3 s |
| "Flares (3 s)" | duração | 3 s é a recarga; a trava perdida é de 1,5 s |
| Artilheiro | todos os golpes de longe miram o jogador | sem trava, a bola cai no último ponto visto (a trinca não serve: acaba em 75%) |
| Pendência com o agente 19 | base, soma ou multiplicação, dano | respondida |

As vidas dos grandes ficam: 840, 1.000, 640 e 1.600. Continua certo que o mínimo é quatro golpes e que cai uma peça por vez.
Em `robos-pequenos.md` mudam as vidas em negrito, os avisos do quadro, o raio do chamado e os flares. Em `chefoes.md`, os avisos do Lobisomem, o raio do uivo e "flares uma vez por fase", que passa a valer só para a isca.

### Pendência 2: Lobisomem, fase 3 a pé, sem o Pit (resolvida no papel)
Simulei com posições: 7 marcos a 28 m, lobo a 9 m/s, parada de 2,5 s, jogador a 5,8 m/s. **Pior caso: sem prata e sem especial**, 150 s até o sol.

**Conta:** a fase tem 35% da vida e cada janela tira até 12,5%, então bastam **3 janelas cheias** (3 × 12,5 = 37,5%). Com 600, a janela cheia é 75: dois golpes de 37,5. Com 900, é 112,5: três golpes.

| Quem | 600 de vida | 900 de vida |
|---|---|---|
| Arqueiro mediano, do centro | 27 s, 100% vencem | 28 s, 100% |
| Corpo a corpo mediano | 38 s, 100% | 59 s, 100% |
| Arqueiro iniciante | 37 s, 100% | 49 s, quase 100% |
| Corpo a corpo iniciante | 68 s, 99% | 94 s, 95% |
| Gaudério em forma de lobo, mediano | 30 s, 100% | 31 s, 100% |
| Corpo a corpo que só corre atrás dele | 84 s, 100% | 95 s, quase 100% |

- **O 7º marco como última resistência é indispensável:** com 900, cerca de 94% das lutas de iniciantes de corpo a corpo chegam até ele.
- O tempo mínimo até o sol sobe de 120 para **150 s**. Para iniciantes de corpo a corpo com 900, a vitória vai de cerca de 82% para 95%.
- Ao terminar, o relógio volta ao valor **anterior**, e não ao padrão: "Sete encruzilhadas" já o altera (`missoes.js:93`).
- **Por que 3 janelas nas fases 1 e 2:** a medalha de prata é entregue antes da luta (`missoes.js`, missão "lobo") e dobra todo golpe comum. O especial (50, sem mirar) vira 100. Com 2 janelas por fase, a luta inteira fica em 56 s; com 3, em 76 s. Jogador bom: 59 s.
- **Risco de cair na luta inteira:** mediano, menos de 1% no normal e cerca de 3% no difícil; iniciante, de 2 a 3% no normal, com prata, ou perto de 9% se atirar sem esperar o peito abrir.

---

## 6. Testes e ordem

Arquivos `t3d/test/eq-18-*.test.mjs`, sem Three.js nem navegador, com relógio simulado.

| # | Prova |
|---|---|
| 1 | 6 mísseis no mesmo quadro tiram 90; o mesmo míssil duas vezes em 0,2 s tira 15 |
| 2 | chamada sem `tipo` = `antigo`: inimigo comum e chefão não migrado perdem exatamente o mesmo que antes, golpe a golpe; forte em chefão tira 25 |
| 3 | `salva` em inimigo comum: 6 mísseis tiram 90 e um drone, 8; em robô e migrado, `mao` respeita 35 por segundo e `autonomo`, 6; tipo desconhecido vira `antigo` |
| 4 | golpe de 9.999 tira um estágio; durante a pausa, zero; mínimo de quatro golpes; 20 drones em 8 s cruzam um limite só |
| 5 | flecha com carga total: 80, 100, 125, 156 e 156 com 0 a 4 blindagens; modo soma dá 140; cópia e peça caída não contam |
| 6 | 1,5 só com o ponto fraco aberto; 1 fora dele e um quadro depois de fechar |
| 7 | enxame: 6, 4 e 3 peças por salva com 24, 16 e 12 |
| 8 | fase não volta depois da cura; valor e teto da fase em que começou (170 + 60 = 230); vale com 600, 900 e nos limiares exatos; o teste `eq-23-chefao-cura` segue passando sem mudança |
| 9 | migrado não passa a fase sem as janelas; evento de missão passa; **não migrado: mesma luta gravada antes e depois, quadro a quadro, nos três níveis, sem usar os poderes novos** |
| 10 | investida fere quem está na faixa, uma vez, e poupa quem saiu; a 20 e 60 quadros por segundo |
| 11 | golpe fora da janela nunca aumenta a vida; o final é no peito |
| 12 | flares: recarga 3 s, 8 por uso, sem custo, no meio de outra habilidade; dez usos seguidos tiram 1,5 s **cada**; inimigo ainda ataca; tiro reto e corpo passam; aviso começado continua; fogo não repete o atordoamento em 10 s, mas corta a cura; crucifixo dá 4 s sempre |
| 13 | nenhum aviso abaixo do piso nos três níveis; a partir de cada ponto do desenho, parado, 1,2 s + distância ÷ 5,8 cabe no aviso (leque fora) |
| 14 | nunca mais avisos que `avisosJuntos`; 0,6 s entre eles; a vez sempre volta |
| 15 | mil caminhos sorteados com parede, água e borda: ninguém fica preso mais de 8 s, cai ou entra na margem; nunca passa de 24 consultas por quadro (12 no celular); o teste inteiro roda em até 10 s |
| 16 | Rastreador: andar devagar despista, correr entrega, voar não prende o robô |
| 17 | `dificuldade.js`: três níveis com as mesmas chaves, números válidos, valor inválido vira normal |
| 18 | os três níveis mantêm vida 600, limites 0,7 e 0,35 e resultados; saves de lendas idênticos antes e depois |
| 19 | fase 3 vencida em cada marco e depois do 7º, a pé, com 600 e 900; só o sol, a distância ou a derrota encerram |
| 20 | duração simulada de cada inimigo dentro do alvo, com 15% de folga; batedor e Lobisomem ficam fora até a calibração jogando |

**Teste atual a adaptar: `t3d/test/browser/lendas-game.cjs`.** Só por causa do Lobisomem:
- as missões "lobo" e "gauderio" encerram a luta com um golpe de vida × 2. A trava de fase segura esse golpe; e a luta natural não cabe nos 240 passos de 0,25 s (60 s). O teste precisa abrir a janela direto e acertar o peito, cerca de 9 vezes, com as pausas de fase no meio. Não medi se cabe em 240 passos; se não couber, aumenta-se o limite só para o Lobisomem;
- ele baixa a vida à mão e depois a devolve a 600 para a foto. A fase não volta mais, então a foto deve usar uma luta nova.

Os golpes de 25 com prata (50) e os outros três chefões continuam valendo como estão. Isso entra no passo 11, junto com a ativação. O arquivo não é do agente 18: o Coordenador escolhe quem adapta.

**No jogo, com imagem:** Rastreador em encosta e perto de borda; Lobisomem na Olaria e na 5ª encruzilhada; bípede em campo inclinado até 15°; celular; Pit e um personagem sem armadura.

### Ordem

**Comum**
1. Regra de dano em `combate.js` e testes 1 a 7 (agente 18).
2. `dificuldade.js` e teste 17 (18).
3. `poderes.js`: entrada de `salva` nos inimigos comuns e `tipo`, `id` e ponto de impacto em cada arma, uma por vez (19). Arma ainda não convertida é `antigo`. **Nem robô nem Lobisomem estreia antes de todas estarem convertidas.**

**Rastreador**
4. Movimento seguro e audição, com caixa simples no lugar do modelo; testes 15 e 16 (18).
5. Estados, vez de atacar, arrancada, varrida e chamado; testes 10, 13 e 14 (18).
6. Estágios e peças no modelo do agente 16; avisos no chão do agente 20.
7. Teste 20 e calibração jogando, antes de incluir um segundo robô.

**Lobisomem** (reaproveita 1, 2, 4 e 5)
8. `CHEFOES_NOVOS` ainda vazio e prova do teste 9 com os quatro chefões (15). Depois, investida pelo caminho, golpe só ao alcance, altura e tocha com recarga; testes 10 e 12 (15, com regras do 18).
9. Fase que não volta e travas em `regras.js`; testes 8, 9, 11 e 18 (18; ligação em `chefoes.js` pelo 15).
10. Estrela de 7 marcos, última resistência e relógio; teste 19 (15 e 13).
11. JSON novo, Lobisomem na lista, `lendas-game.cjs` adaptado e as duas missões do começo ao fim, com um save antigo.

**Bípede** (piloto dos grandes, escolhido pelo dono; só depois do passo 7)
12. Números do agente 17 em `BASE`, com os pisos dele; `grupo` 1 e um aviso por vez; testes 13, 14 e 17 (18).
13. Andar com peso em caixa simples: passo, giro lento e pé apoiado até 15°; teste 15 com o raio de 20 m livres dele (17 e 18).
14. Malhada e ombrada, que reaproveitam círculo e faixa; depois vai e vem e telhas. Altura: golpe de chão até 6 m, telhas alcançam quem voa; testes 10 e 13 (18).
15. Fivela aberta na malhada; pala, braço e sensor caem e mudam o comportamento; três blindagens de frente para a flecha; testes 4 e 5 (17 e 18).
16. Poeira, sombra e avisos (20), som (07) e limites do celular; teste 20, com alvo de 55 a 75 s, e calibração jogando.

Ele cabe na mira atual (4,4 m de altura, um volume só). Escavadeira, artilheiro e colosso esperam altura e volumes por alvo.

Mísseis, drones, flecha e flares entram depois do passo 7, um por vez, na ordem do agente 19.

## Decisões para o dono

1. **Ritmo do Pit:** vencer a maioria dos robôs em cerca de metade do tempo dos outros personagens está bom?
2. **Poderes antigos:** hologramas, avião, drones e cães de hoje podem ficar limitados a 6 de dano por segundo contra robôs e contra o Lobisomem? É o que mais muda para quem já joga.
3. **Duração dos avisos:** os alongados do quadro da seção 2 ou os originais?

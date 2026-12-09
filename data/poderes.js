/* PODERES DOS PERSONAGENS (CanyonFly). Tecla V (ou o botão na tela) usa o poder do personagem em uso. Tudo ajustável aqui.
   recarga: segundos entre usos · alcanceM: alcance em metros · cone: abertura da mira em graus (de cada lado da frente do personagem) */
export const PODERES = {
  tupa:   { id: "flechaRelampago", nome: "Arco de relâmpago", texto: "A: flecha de relâmpago — ao acertar, um raio cai no alvo. S: tempestade, um raio que salta entre até quatro inimigos.", recarga: .9, flechas: 1, dispersao: 0, alcanceM: 120, cone: 18, velocidadeMS: 95, gravidade: 4, danoInimigo: 1, encadeados: 4, saltoM: 14, quedaDano: .72, raioM: 5, alturaCeuM: 90, recargaTempestade: 2.8, teclas: { tempestade: "KeyS" } },   /* pedido do Lucas: arco de relâmpago, golpe básico = flecha de relâmpago */
  sepe:   { id: "arco",  nome: "Arco e flechas infinitas", texto: "Rajada de três flechas; cada flecha busca um alvo diferente no cone de mira.", recarga: .8, flechas: 3, dispersao: 5, alcanceM: 120, cone: 18, velocidadeMS: 85, gravidade: 9, danoInimigo: 1 },
  /* Diully (só transformada): V = TELECINESE — ergue o inimigo/objeto mirado com brilho dourado e segura no ar; V de novo = ARREMESSA longe · botão direito = erguer e
     segurar (solta ao largar) · teclas.chao = BATE no chão · teclas.labia = LÁBIA com o alvo mirado (pessoas: diálogo com chance de sucesso; se convence, desiste ou muda de lado). */
  diully: { id: "telecinese", nome: "Telecinese de Diully", texto: "Telecinese: ergue e arremessa; batida no chão e lábia.", recarga: .45, cargaSeg: 2, cargaBonus: .6, impactoM: 6, danoArea: 1, segurarMaxSeg: 8, alcanceM: 30, cone: 25, alturaM: 2.5, arremessoMS: 24, danoArremesso: 2, danoChao: 3, teclas: { chao: "KeyS", labia: "KeyD" },
    labia: { recarga: 4, alcanceM: 18, cone: 40, chance: .65 } },
  /* Krig (só transformado, no tempo antigo): V = investida em chamas · teclas.golpe = golpe no chão (empurra) · teclas.voo = liga/desliga o voo (vooM de altura, velocidadeVoo × a corrida) · teclas.rugido = rugido que atordoa animais e sombras sem ferir.
     (E, Q e F já são interagir, câmera e foto no jogo; por isso Y / U / I — troque aqui.) */
  krig:   { id: "investida", nome: "Fúria de Krig", texto: "Investida em chamas com rastro de impacto, golpe no chão, voo e rugido.", recarga: 1.2, trilhaRaioM: 2.5, trilhaDano: .6, alcanceM: 12, cone: 30, empurraM: 6, danoInimigo: 1, vooM: 5, velocidadeVoo: 2, rugidoM: 25, rugidoSeg: 4, teclas: { golpe: "KeyS", voo: "KeyD", rugido: "KeyF" } },
  /* Jackão (só transformado): V = tiro do fuzil (balas infinitas; recarga só animação a cada `pente` tiros) · botão direito do mouse = mirar (zoom) ·
     teclas.granada = granada (granadasPorZona por zona; recarregam ao trocar de zona; fumaça + empurrão, sem dano à mata) · teclas.oculos = óculos de RA
     (contorno e distância de inimigos escondidos até oculosM, através de mata e névoa) · teclas.choque = alterna munição de choque (atordoa animais e sombras sem ferir). */
  jackao: { id: "tiro", nome: "Fuzil do Jackão", texto: "Fuzil de balas infinitas com mira fixa, granadas infinitas, óculos de RA e munição de choque.", recarga: .18, focoSeg: .75, danoPrecisao: 2, choqueSaltos: 3, choqueSaltoM: 8, alcanceM: 140, cone: 5, coneMira: 2.5, pente: 30, recargaSeg: 1.6, danoInimigo: 1, granadasPorZona: 3, granadaM: 14, granadaRaioM: 7, granadaSeg: 1.6, oculosM: 150, choqueSeg: 4, teclas: { granada: "KeyS", oculos: "KeyD", choque: "KeyF" } },
  /* Mohr (só transformado): V = onda (puxa água de rio/arroio/poça num raio aguaPertoM — 1,6× mais forte — ou do chão úmido; empurra e derruba) ·
     teclas.avalanche = pedras e terra descem a encosta à frente (só com declive ≥ declivMin, senão avisa) · teclas.lama = lama prende os pés (imobiliza sombras e animais sem ferir). */
  mohr:   { id: "onda", nome: "Onda de Mohr", texto: "Onda que encharca; avalanche e lama ficam mais fortes nos alvos molhados.", recarga: 2.8, encharcadoSeg: 8, bonusEncharcado: 1.6, lamaBonusSeg: 2, alcanceM: 16, cone: 45, empurraM: 12, danoInimigo: 1, aguaPertoM: 25, fatorAgua: 1.6, avalancheM: 18, declivMin: .12, pedras: 16, lamaM: 10, lamaSeg: 4, quedaSeg: 1.4, teclas: { avalanche: "KeyS", lama: "KeyF" } },
  /* Mary (só transformada): V = bola de FOGO (mão direita) que explode em área — some ao tocar a mata (regra do Boitatá) · teclas.gelo = rajada de GELO (mão esquerda)
     que congela o alvo em cristais por geloSeg (imobiliza animais e sombras sem ferir) · teclas.combo = só em alvo congelado: explosão de VAPOR com dano e empurrão extras. */
  mary:   { id: "fogo", nome: "Fogo e Gelo de Mary", texto: "Fogo que explode em área, gelo que congela até três alvos e vapor nos congelados.", recarga: 1.2, geloAlvos: 3, alcanceM: 45, cone: 22, fogoRaioM: 5, danoInimigo: 1, geloM: 40, coneGelo: 18, geloSeg: 5, vaporRaioM: 8, vaporDano: 3, teclas: { gelo: "KeyD", combo: "KeyS" } },
  /* Kauling (só transformado): V = GRITO forte — anéis de som visíveis que ARREMESSAM os inimigos no cone e balançam a vegetação (rajada de vento) ·
     teclas.crescer = CRESCER crescerX vezes por crescerSeg s (câmera se afasta, passos pesados tremem a câmera, golpes mais fortes; encolhe sozinho dentro da mata = copas baixas) ·
     teclas.curto = grito curto que atordoa animais enfeitiçados e sombras sem ferir. Falas gaúchas ao usar. */
  kauling: { id: "grito", nome: "Grito do Kauling", texto: "Grito forte que arremessa, crescer 2,5× e grito curto que atordoa.", recarga: 2.2, pisaoM: 7, pisaoSeg: 1.25, pisaoRecarga: .8, alcanceM: 22, cone: 60, empurraM: 16, danoInimigo: 1, crescerX: 2.5, crescerSeg: 20, gritoCurtoM: 18, atordoaSeg: 4, teclas: { crescer: "KeyD", curto: "KeyF" },
    falas: ["Bah, tchê!", "Se aprochega!", "Mas que barbaridade!", "Capaz, índio velho!", "Tri legal, bah!"] },
  /* Carlão (só transformado): V = CHUTE da bola dourada — toque rápido: a bola acerta e VOLTA para o pé (encadeia chutes); segurar ≥ segurarSeg: a bola EXPLODE no impacto e
     outra nasce no pé na hora (infinito) · teclas.capoeira = golpes encadeados (ginga → meia-lua de compasso → martelo → armada) · teclas.rasteira = derruba e deixa no chão por rasteiraSeg (imobiliza animais sem ferir). */
  carlao: { id: "chute", nome: "Bola Dourada do Carlão", texto: "Toque chuta, segurar explode; capoeira em quatro golpes e rasteira.", recarga: .4, comboJanelaSeg: 3, finalizadorDano: 3, finalizadorM: 6, alcanceM: 40, cone: 25, bolaMS: 32, modoBola: "carga", segurarSeg: .35, explosaoRaioM: 4.5, danoInimigo: 1, danoExplosao: 2, capoeiraM: 4, capoeiraDano: 1, rasteiraM: 5, rasteiraSeg: 4, teclas: { capoeira: "KeyS", rasteira: "KeyF" },
    golpes: ["ginga", "meia-lua de compasso", "martelo", "armada"] },
  /* Pit (só transformado — armadura): V = HOLOGRAMA à frente (tipo atual: "lobo" azul = fraco · "assombracao" violeta = forte); eles seguem o Pit e atacam sozinhos quando
     um inimigo chega perto; somem após holoSeg ou quando a energia acaba (cada um custa holoCusto; recarrega holoRecarga/s) · teclas.tipo alterna fraco/forte ·
     teclas.hack = HACKEAR (portão trancado perto abre; máquinas/luzes da fábrica e da vila apagam por hackSeg) · teclas.tempo = PARAR O TEMPO por pararSeg (tudo congela; só o Pit se move). */
  pit:    { id: "holograma", nome: "CardPuter do Pit", texto: "Hologramas sem limite (clones, lobo-guará, assombração, Tupã), hackear e parar o tempo.", recarga: .8, focoSeg: 6, focoM: 45, focoBonus: 1.35, hackRecarga: 6, alcanceM: 30, cone: 30, maxHolos: 3, holoSeg: 30, holoCusto: 30, holoRecarga: 4, holoConsumoSeg: 1.5, holoDano: { lobo: .5, humano: .7, assombracao: 1.5 }, holoVelMS: 6, holoAlcanceM: 18, pararSeg: 5, pararRecarga: 20, hackM: 35, hackSeg: 25, teclas: { tipo: "Digit1", hack: "KeyR", tempo: "KeyT" } },
  /* GAUDÉRIO (pedido do Lucas): A revólver .38 ouro e prata (7 tiros, 5 s de recarga, balas infinitas) · S adaga + pala de escudo · D assovio (cavalo branco) · F lobisomem · G 5 balas de prata.
     Lobisomem: A garra dupla · S garra comprida esquerda · D garra comprida direita · F uivo (ondas vermelhas) · J volta. Dano ×2, custo ×0,5, vida ×2 (em poderes.js / status.js). */
  gauderio: { id: "revolver", nome: "Revólver .38 do Gaudério", texto: "A: revólver .38 banhado a ouro e prata (7 tiros, recarga de 5 s). S: adaga com o pala de escudo. D: assovia e vem o cavalo branco. F: lobisomem. G: 5 balas de prata (matam lobisomens e vampiros).",
    recarga: .32, alcanceM: 90, cone: 7, danoInimigo: 1, recargaSeg: 5, balasPrata: 5, adagaM: 3.6, adagaCone: 75, adagaRecarga: 1.4, escudoSeg: 1.2, cavaloDistM: 25, cavaloVel: 2.2, selaM: 1.05, loboVel: 1.35,
    garraM: 3.8, garraLongaM: 7, uivoM: 24, uivoCone: 120, uivoEmpurraM: 14, uivoRecarga: 4, teclas: { adaga: "KeyS", cavalo: "KeyD", lobo: "KeyF", prata: "KeyG", volta: "KeyJ" } },
  atiara: { id: "flechaExplosiva", nome: "Flecha explosiva", texto: "Uma flecha que explode ao acertar o alvo ou o chão: dano e empurrão em área (raio de 5 m).", recarga: 1.1, flechas: 1, dispersao: 0, alcanceM: 120, cone: 18, velocidadeMS: 80, gravidade: 9, danoInimigo: 2, raioExplosaoM: 5, empurraoM: 3 },   /* pedido do Lucas: troca o encantamento dos olhos pela flecha explosiva */
};
export const PODERES_CFG = { tecla: "KeyA",   /* CONTROLES (pedido do Lucas), na linha A S D F G H J K L Ç: A golpe básico · S D F G habilidades 1–4 · H habilidade especial (chefão) · J modo de poder (transformar) · K L Ç reservadas */ espantalhosDebug: 3 };
export const FALAS_LABIA = [
  "“Olha, eu entendo seu lado, mas me dá dois minutinhos que eu te explico direitinho.”",
  "“Confia em mim: é o melhor negócio que você vai fazer hoje.”",
  "“Ninguém sai perdendo aqui — é só a gente conversar com calma.”",
  "“Se eu estiver errado, o próximo cafezinho é por minha conta.”"
];

/* BARRAS DE STATUS (pedido do Lucas): ao lado do minimapa. Vida (vermelha) para todos; Stamina (verde) para lutadores e arqueiros; Mana (azul) para magos e invocadores.
   custoSimples = ataque simples (V / clique) · custoForte = ataques fortes (teclas extras de cada personagem) · regen = pontos por segundo. */
export const STATUS = {
  vida: { max: 500, regen: 10 }, stamina: { max: 300, regen: 10 }, mana: { max: 300, regen: 10 }, custoSimples: 10, custoForte: 20,
  /* dano nos inimigos (pedido do Lucas): cada acerto de ataque simples tira 25 de vida; forte 35 (a definir); ESPECIAL 50.
     Inimigo comum: 100 de vida. CHEFÃO: vida do personagem + 100 (600) e o dobro de mana (600). Perto de um chefão aparece a HABILIDADE ESPECIAL (tecla H):
     tira 50 de vida do chefão e consome 50 de stamina/mana. */
  danoSimples: 25, danoForte: 35, danoEspecial: 50, vidaInimigo: 100, chefe: { vidaExtra: 100, manaFator: 2 },
  especial: { tecla: "KeyH", custo: 50, alcanceM: 60, recarga: 2.5 },
  chefes: ["gritador", "boitata", "anhanga", "lobisomem", "capa"],      // id do alvo começa com um destes = chefão
  recurso: { sepe: "stamina", atiara: "stamina", krig: "stamina", carlao: "stamina", jackao: "stamina", kauling: "stamina", gauderio: "stamina",
             tupa: "mana", pit: "mana", diully: "mana", mary: "mana", mohr: "mana" }
};

/* LEGENDA DE COMANDOS (pedido do Lucas): fica ESCONDIDA; o botão "⌨ Comandos" na tela abre e fecha. Linha A S D F G H J. */
export const LEGENDAS = {
  comum: ["H — habilidade especial (perto de um chefão)", "M — mapa (toque num lugar: Viagem Rápida)", "O — missões · N — galeria · K — foto · F1 — ajuda", "WASD/setas ou joystick — andar · Espaço — pular"],
  pit: ["G — decolar / aura · G G ou L — pousar", "NO AR: W sobe · S desce enquanto segurar · W W — subida automática", "Setas — direção e deslocamento · E prepara Mach 3 enquanto segurado · A/D giram o corpo (horário/anti-horário) sem mudar a curva", "Q — holograma / invocar enxame · Q novamente — lançar na mira (até 500 m)", "1 — escolher holograma · R — invocar/enviar pelotão de hacking · F — Nano Shield (5 s) · T — parar o tempo", "Segure Espaço — acelerar · E + Espaço: Mach 3, até 4.000 km/h · Parado com Subir, a propulsão é vertical · Teto de voo: 720 m", "Enxame: acompanha a altura de Pit, com velocidade limitada a 200 km/h"],
  krig: ["A — investida em chamas", "S — golpe no chão", "D — voo (liga/desliga)", "F — rugido que atordoa"],
  carlao: ["A — chute da bola dourada (segure para explodir)", "S — capoeira (4 golpes)", "F — rasteira"],
  jackao: ["A — tiro do fuzil (mira fixa no centro)", "Botão direito — mirar com zoom", "S — granada (infinitas)", "D — óculos de realidade aumentada", "F — munição de choque"],
  diully: ["A — telecinese (ergue / arremessa)", "S — bate no chão", "D — lábia com quem está na mira"],
  mary: ["A — bola de fogo", "D — rajada de gelo (congela)", "S — vapor (só em alvo congelado)"],
  mohr: ["A — onda d'água", "S — avalanche na encosta", "F — lama que prende"],
  kauling: ["A — grito forte", "D — crescer 2,5×", "F — grito curto que atordoa"],
  tupa: ["A — flecha de relâmpago", "S — tempestade (raio encadeado)"],
  sepe: ["A — rajada de três flechas"],
  atiara: ["A — flecha explosiva"],
  gauderio: ["A — revólver .38 (7 tiros, recarga 5 s)", "S — adaga + pala de escudo", "D — assovio: cavalo branco (D de novo apeia)", "F — vira lobisomem", "G — 5 balas de prata (lobisomens e vampiros)"],
  gauderioLobo: ["A — garra dupla", "S — garra comprida (esquerda)", "D — garra comprida (direita)", "F — uivo com ondas vermelhas", "J — volta à forma humana"]
};

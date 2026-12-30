/* ============================================================================================================
   CONFIGURAÇÃO VISUAL DO CANYONFLY: todos os valores visuais ajustáveis ficam AQUI.
   Três níveis: baixo · medio · alto. O nível vem da qualidade escolhida no menu (Configurações → Qualidade visual,
   salva em localStorage "sgv:qualidade": baixa | media | alta) ou de ?q=baixa|media|alta no link.
   Assets: nenhum arquivo externo. Texturas de detalhe são geradas por código no carregamento (ruído próprio).

   Etapas do plano visual (cada uma acrescenta o seu bloco):
   • Visual 1 — materiais e luz: tone mapping, luz do céu (IBL), sombras em cascata e detalhe PBR.
   • Etapa 1 (plano cinema) — luz e céu: sol dourado no fim da tarde, sombras azuladas, sombra nítida no contato e difusa
     ao longe (suavidade por cascata), oclusão de ambiente (GTAO na tela, só no Alto) e sombra de contato sob o personagem.
   • Etapa 2 (plano cinema) — terreno e materiais: rocha por inclinação, estratos e erosão nos paredões, altitude, variação anti-repetição,
     balanço e translucidez das árvores. A geometria do relevo continua 100 % do DEM/KML (só shader).
   • Etapa 3 (plano cinema) — atmosfera e água: perspectiva aérea, névoa de vale por altitude, brilho do ar contra o
     sol e água com Fresnel, profundidade, ondas e espuma (blocos "atmosfera" e "agua").
   Inverno (geada/neve no topo): desligado; teste com ?inverno=1 no link ou localStorage "sgv:inverno" = "1".
   ============================================================================================================ */

export const NIVEIS_VISUAIS = {
  baixo: {
    /* tone mapping: "ACES" (contraste cinematográfico, quentes saturados) · "AgX" (mais neutro) · "nenhum" */
    toneMapping: "ACES",
    exposicao: 1.05,               // brilho geral depois do tone mapping
    ibl: {
      ligado: false,               // luz ambiente vinda do céu (PMREM do próprio céu); desligada no baixo
      intensidade: 0,
      intervaloS: 6,
      reducaoHemisferio: 0,        // quanto a luz de hemisfério antiga é reduzida quando o IBL entra (0–1)
      reducaoAmbiente: 0
    },
    sol: 1,                        // multiplicador da luz direta do sol sobre o valor do ciclo do dia
    cor: {
      solDourado: .6,              // quanto o sol esquenta (dourado) quando está baixo (0–1)
      altDouradoGraus: 45,         // abaixo desta altura do sol começa o dourado; máximo perto do horizonte
      sombraAzulada: .35           // a luz que preenche as sombras (céu/hemisfério) puxa para o azul (0–1)
    },
    oclusao: {
      gtao: false,                 // oclusão de ambiente na tela (fendas, sob a vegetação, contato); pesa (uma passada extra de profundidade): só no Alto
      raioM: 1.8,                  // alcance da oclusão, em metros
      intensidade: .7,
      resolucao: .5,               // fração da resolução da tela usada no cálculo (0.5 = metade, 4× mais leve)
      amostras: 12,
      alcanceM: 150,               // a oclusão só é calculada até esta distância do jogador (ao longe gera manchas)
      contato: true,               // mancha suave de oclusão sob os pés do personagem (barata, todos os níveis)
      contatoRaioM: .6,
      contatoOpacidade: .5
    },
    atmosfera: {
      ligado: true,                // névoa física em todos os materiais (substitui a névoa simples; a das lendas não muda)
      aereaPorKm: .08,             // perspectiva aérea: fração de "ar" acumulada por km (montanhas ao longe clareiam/azulam)
      mie: .25, mieExpoente: 8,    // brilho dourado do ar olhando para o lado do sol (raios de sol sutis)
      vale: { densidadePorKm: .9, alturaEscalaM: 160, altitudeFundoM: 450, litoral: { fator: .06, abaixoM: 110, normalM: 280 }, cor: [.78, .84, .9] }   // litoral: abaixo de abaixoM a névoa cai para `fator`; acima de normalM vale inteira · umidade no fundo do cânion: cai pela metade a cada ~110 m acima
    },
    agua: {
      ligado: true,                // água com Fresnel, cor pela profundidade, ondas e espuma (rios com atributo cfFluxo)
      corFundo: [.025, .09, .085], // meio do rio (linear)
      corRaso: [.17, .17, .12],    // margem rasa: leito de pedra/areia aparecendo
      ondas: .6, espuma: .8, velocidade: 1, opacidadeMin: .45
    },
    sombras: {
      cascatas: 0,                 // 0 = mantém a sombra única em volta do jogador (como antes)
      casasProjetam: false,        // casas, cercas e objetos do cenário também projetam sombra (mais caro)
      mapa: 1024,
      distanciaM: 0,
      suavidade: 2,
      suavidadePorCascata: [],     // [perto, meio, longe]: nítida no contato, difusa ao longe (vazio = usa "suavidade")
      transicaoSuave: false        // mistura entre cascatas (o modo do three deixa a sombra fraca nesta cena; fica desligado)
    },
    detalhe: {
      ligado: false,               // detalhe PBR gerado por código (relevo fino, rugosidade e oclusão por ruído)
      triplanar: false,
      escalaM: 1.4,                // tamanho do grão principal, em metros
      forcaNormal: 0,
      variacaoRugosidade: 0,
      oclusao: 0
    },
    terreno: {
      ligado: true,                // rocha por inclinação, altitude e variação de cor no relevo (só shader)
      rochaInclinacao: [.42, .64], // 1 − normal.y: começa a virar rocha em ~35°, rocha pura em ~50°
      corRocha: [.15, .14, .125], // basalto escuro (linear; basalto real reflete ~12–18 %)
      variacao: .10,               // manchas de cor em duas escalas (≈170 m e ≈40 m) contra a repetição
      altitudeUmidaM: 600,         // abaixo disso (fundo dos cânions) o verde fica mais úmido e denso
      altitudeForca: .7,
      estratos: 0,                 // faixas horizontais dos derrames de basalto nos paredões (0–1)
      estratosNormal: 0,           // saliência dos estratos na luz
      erosao: .7,                  // escorridos verticais de água nos paredões (0–1)
      antiRepeticao: 0,            // segunda amostra girada da textura do chão misturada por ruído (0–1)
      neve: { permitido: true, altitudeM: 1000, forca: .85 },  // só com o modo inverno ligado
      matoPlataformas: .5,         // mato nas cornijas/plataformas dos paredões (0–1)
      umidade: .5,                 // baixadas úmidas: chão e rocha mais escuros e mais lisos (rugosidade menor)
      soloExposto: .4,             // manchas de terra/poeira no campo plano
      barro: .4,                   // barro escuro onde está úmido
      tufos: 0,                    // tufos de capim e relevo fino perto da câmera (0 = desligado)
      detalheM: [25, 90]           // o detalhe fino vale até 25 m e some até 90 m (evita tremido ao longe)
    },
    vegetacao: {
      balanco: true,               // árvores do DEM e do Itaimbezinho balançam com o vento (as do parque já balançavam)
      translucidez: 0,             // folhas acesas contra o sol baixo (0 = desligado)
      claridadeFolhas: 1.15        // as copas eram escuras demais; cada árvore ainda ganha um tom próprio (±20 %)
    }
  },
  medio: {
    toneMapping: "ACES",
    exposicao: 1.05,
    ibl: { ligado: true, intensidade: .3, intervaloS: 5, reducaoHemisferio: .7, reducaoAmbiente: .75 },
    sol: 1.3,
    cor: { solDourado: .85, altDouradoGraus: 45, sombraAzulada: .6 },
    oclusao: { gtao: false, raioM: 1.8, intensidade: .7, resolucao: .5, amostras: 12, alcanceM: 150, contato: true, contatoRaioM: .6, contatoOpacidade: .5 },
    atmosfera: { ligado: true, aereaPorKm: .09, mie: .3, mieExpoente: 8, vale: { densidadePorKm: 1, alturaEscalaM: 160, altitudeFundoM: 450, litoral: { fator: .06, abaixoM: 110, normalM: 280 }, cor: [.78, .84, .9] } },
    agua: { ligado: true, corFundo: [.025, .09, .085], corRaso: [.17, .17, .12], ondas: .7, espuma: .9, velocidade: 1, opacidadeMin: .45 },
    sombras: { cascatas: 2, mapa: 1536, distanciaM: 260, suavidade: 1.4, suavidadePorCascata: [1, 3], transicaoSuave: false, casasProjetam: false },
    detalhe: { ligado: true, triplanar: false, escalaM: 2.2, forcaNormal: .22, variacaoRugosidade: .18, oclusao: .08 },
    terreno: { ligado: true, rochaInclinacao: [.42, .64], corRocha: [.15, .14, .125], variacao: .13, altitudeUmidaM: 600, altitudeForca: .7,
      estratos: .8, estratosNormal: .22, erosao: .8, antiRepeticao: .7, neve: { permitido: true, altitudeM: 1000, forca: .85 },
      matoPlataformas: .6, umidade: .55, soloExposto: .55, barro: .5, tufos: .8, detalheM: [25, 90] },
    vegetacao: { balanco: true, translucidez: .35, claridadeFolhas: 1.2 }
  },
  alto: {
    toneMapping: "ACES",
    exposicao: 1.05,
    ibl: { ligado: true, intensidade: .32, intervaloS: 3, reducaoHemisferio: .7, reducaoAmbiente: .75 },
    sol: 1.35,
    cor: { solDourado: .9, altDouradoGraus: 45, sombraAzulada: .65 },
    oclusao: { gtao: true, raioM: 1.8, intensidade: .75, resolucao: .5, amostras: 12, alcanceM: 150, contato: true, contatoRaioM: .6, contatoOpacidade: .5 },
    atmosfera: { ligado: true, aereaPorKm: .1, mie: .32, mieExpoente: 8, vale: { densidadePorKm: 1.1, alturaEscalaM: 160, altitudeFundoM: 450, litoral: { fator: .06, abaixoM: 110, normalM: 280 }, cor: [.78, .84, .9] } },
    agua: { ligado: true, corFundo: [.025, .09, .085], corRaso: [.17, .17, .12], ondas: .8, espuma: 1, velocidade: 1, opacidadeMin: .42 },
    sombras: { cascatas: 3, mapa: 2048, distanciaM: 520, suavidade: 1.4, suavidadePorCascata: [.8, 2.2, 4.5], transicaoSuave: false, casasProjetam: true },
    detalhe: { ligado: true, triplanar: true, escalaM: 2.2, forcaNormal: .28, variacaoRugosidade: .22, oclusao: .1 },
    terreno: { ligado: true, rochaInclinacao: [.42, .64], corRocha: [.15, .14, .125], variacao: .14, altitudeUmidaM: 600, altitudeForca: .7,
      estratos: 1, estratosNormal: .3, erosao: .9, antiRepeticao: .8, neve: { permitido: true, altitudeM: 1000, forca: .85 },
      matoPlataformas: .65, umidade: .6, soloExposto: .6, barro: .55, tufos: 1, detalheM: [30, 110] },
    vegetacao: { balanco: true, translucidez: .45, claridadeFolhas: 1.2 }
  }
};

/* ============================================================================================================
   PAREDÕES DE BASALTO (plano "paredões, rio e personagens", Etapa 1) — mundo/terreno/paredao-basalto.js
   A linha da borda (KML) e as altitudes de topo/base continuam sendo a fonte da verdade. Sobre ela nasce uma malha
   própria de paredão, soldada ao lábio do platô, com relevo 3D na direção da normal:
     • grande: contrafortes, reentrâncias e ravinas;
     • média: derrames de basalto empilhados (espessuras diferentes, degraus e platôs estreitos nos contatos,
       pequenos tetos), fraturas verticais, blocos e cicatrizes de queda;
     • fina: mapa de normais com microfissuras e juntas colunares (só em parte dos derrames).
   A malha é dividida em trechos com nível de detalhe por distância (árvore 1D: 120 m → 480 m → 1,9 km → 7,7 km).
   ============================================================================================================ */
export const PAREDOES = {
  ligado: true,
  /* espaçamento da malha em metros por nível de detalhe: [ao longo da borda, na vertical] (nível 0 = perto) */
  passo: {
    baixa: [[5, 6], [18, 20], [55, 60], [170, 160]],
    media: [[3.5, 4], [13, 13], [40, 40], [130, 120]],
    alta:  [[3, 3.5], [12, 12], [36, 36], [110, 100]]
  },
  noM: 120,                  // tamanho do menor trecho (nível 0); cada nível acima cobre 4 trechos
  refina: 1.1,               // o trecho se divide quando a câmera está a menos de refina × tamanho dele
  orcamentoMs: 7,            // tempo máximo por quadro para montar trechos novos
  cacheTrechos: 90,          // trechos montados guardados (voltar a um lugar não remonta)
  amplitude: 1,              // escala geral do relevo da rocha
  contrafortesM: 28,         // saliências/reentrâncias grandes ao longo da parede
  ravinasM: 44,              // profundidade das ravinas (cortes em V vindos do topo)
  derrameM: [9, 44],         // espessura dos derrames de basalto (min, max)
  recuoDerrameM: 8,          // quanto cada derrame avança/recua em relação aos vizinhos (degraus, platôs e tetos)
  colunarFracao: .33,        // fração dos derrames com disjunção colunar
  fraturasM: 2.8,            // profundidade das fraturas verticais
  blocosM: 1.2,              // relevo dos blocos
  cicatrizesM: 3.2,          // recuo das cicatrizes de queda (rocha fresca, mais clara)
  recuoMedioM: 7,            // compensa o recuo médio das ravinas/fraturas: a parede média fica no traçado do KML
  talus: { fracaoQueda: .055, maxM: 38, minM: 6, comprimento: 2.4, blocos: true },   // rampa de blocos caídos no pé
  tufos: { baixa: 0, media: 90, alta: 200 },   // plantas (samambaias/gravatás) por trecho próximo, só em platôs, fendas e pontos úmidos
  corBasalto: [.135, .134, .132],    // basalto cinza-escuro (multiplicado pelo tom de cada derrame)
  sombras: true              // os trechos próximos projetam sombra
};

/* ---------------- ITAIMBEZINHO (piloto: do vértice a 500 m depois das Andorinhas) ----------------
   Só este trecho usa estes valores: Fortaleza e demais cânions seguem PAREDOES. */
export const ITAIM = {
  liquen: .42,               // cobertura de líquen claro na rocha SECA (0 a 1; pedido: .35 a .50)
  liquenForca: .8,           // quanto o líquen cobre a cor da rocha
  pilotoM: 840,              // fim do trecho vertical (m desde o vértice); some em 350 m
  fundo: [[0, 684], [340, 622], [900, 619.5], [3400, 616], [3760, 612]],   // cota do fundo (m): sempre desce até a cota atual
  protegidoM: 1300,          // até aqui a borda, a parede e o fundo são os aprovados; em 300 m a parede passa a seguir o DEM
  solta: [1000, 2300], folgaMaxM: 60,   // depois do piloto o vale volta ao terreno atual, acima do rio rebaixado
  parede: { contrafortesM: 5, ravinasM: 7, recuoDerrameM: 3.6, fraturasM: 3.2, cicatrizesM: 3, recuoMedioM: 2.5, negativoM: 3.5 },
  talus: { fracao: .4, comprimento: 1.1 },   // tálus curto e íngreme
  andorinhas: { recorteM: 58, meiaLarguraM: 30, coneM: 0, larguraM: 15, pocoM: 5 },   // pocoM: água do poço acima do pé da parede
  vazao: { cheiaH: 6, secaH: 48, inicioH: 12 },        // horas de jogo desde a última chuva: até cheiaH = após chuva; depois de secaH = seca
  refina: .85, tufosM: 230                             // detalhe do paredão: distância de troca e alcance das moitas (m)
};

/* ---------------- VÉRTICE DO FORTALEZA: campo de altitude em volta do cânion e faixa da estrada ---------------- */
export const VERTICE = {
  manchas: .42,beiraU: 1500,           // força das manchas de banhado e turfeira no meio do campo (na beira da área chega a 1, como nos campos vizinhos)
  corSeca: [.33, .31, .14], capimSeco: 1,     // toque de capim seco, em manchas largas
  quedaU: 14,                          // u entre a borda e a lâmina das cascatas (passa por fora das saliências da rocha)
  vaoPistaU: 130, faixaU: 240,         // sob a estrada o planalto abre este vão; a faixa moldada (mais larga) cobre e se apoia nas bordas
  passoFaixaU: 22,                     // detalhe da faixa ao longo da estrada
  inclinacaoMaxPct: 12                // rampa máxima da estrada na área em escala real
};

/* ---------------- PICO DA JARARACA (coordenada do dono; altitude do DEM: SRTM 1039 m, cerca de 68 m abaixo do Mirante) ---------------- */
export const PICO_JARARACA = {
  nome: "Pico da Jararaca", lat: -29.068128, lon: -49.984006,
  altitudeM: 1039,                     // altura do cume; mude aqui para ajustar
  rumo: .27,                           // direção do dorso (rad, no plano do jogo): acompanha a borda
  meioComprimentoM: 95, meiaLarguraM: 72, irregularidadeM: 1.5,     // alcance da transição e ondulação dos ombros
  semArvoresM: 30,                     // o cume é rocha e campo; o capão real começa logo a leste
  rochaM: 62, pedras: 130,              // raio da rocha exposta e número de afloramentos
  cumeLivreM: 6, pedraPisavelM: .35    // no cume só lajes baixas; pedra mais alta que isso bloqueia o passo
};

/* ---------------- RECEBIMENTO DA TIROLESA: campo aberto, sem árvores ---------------- */
export const RECEBIMENTO = {
  centro: [0, 20.6],                   // deck de chegada (u)
  semArvoresM: 250,                    // raio sem nenhuma árvore
  corredorM: 60,                       // folga sem árvores para cada lado dos cabos, em todo o planalto
  soloExposto: 1, lajes: 110,          // força das manchas de solo e rocha; número de lajes soltas
  corPalha: [.225, .165, .088], corOliva: [.168, .158, .07],        // capim nativo (linear)
  capimBaixo: .7                       // altura do capim em volta do recebimento (1 = campo normal)
};

/* ---------------- MATA DO FORTALEZA: onde nasce é a máscara (terreno/mascara-fortaleza.js); aqui só a quantidade ---------------- */
export const MATA_FORTALEZA = {
  celulaPertoM: 5.6, celulaLongeM: 23,         // espaço entre árvores perto dos lugares visitados e no resto do planalto
  pertoM: 420,                                 // raio "perto" em volta do recebimento, do lançamento, do Pico e do vértice
  pertoEstradaM: 90,                           // e ao longo da estrada e das trilhas
  chancePerto: .62, chanceLonge: .8
};

/* ---------------- ESTRADA DE TERRA E CASCALHO ---------------- */
export const ESTRADA_TERRA = {
  terra: "#9a6246", umida: "92,52,36", seca: "196,150,116", trilho: "176,122,92", capim: "104,116,54",      // cores do chão batido (r,g,b) e do capim ralo do meio
  pedrisco: ["206,192,176", "150,134,120", "118,92,78", "222,210,196"],                                     // tons do cascalho
  ladrilhoM: 22, relevo: 1.6,                                                                                // metros até o desenho se repetir; força do relevo
  corValeta: [.24, .13, .075],                                                                               // terra das valetas (linear)
  pedrasPorM: 1.1, capimPorM: 6.5, pedra: [.36, .33, .30], capimVerde: [.24, .31, .10], capimSeco: [.46, .38, .19],
  densidade: { baixa: .3, media: .65, alta: 1 },                                                             // pedras e capim por qualidade
  margemVisivelU: 420, arameVisivelU: 480                                                                    // distância (u) em que margens e arame aparecem
};

/* ---------------- ETAPA 2: RIO DO CÂNION ----------------
   O caminho vem da drenagem calculada no DEM (dados/drenagem-itaimbezinho.js). Aqui ficam só as medidas do desenho. */
export const RIO = {
  passoM: 9,                 // distância entre pontos do eixo
  afastaParedeM: 75,         // o eixo procura ficar a pelo menos isto do pé do paredão (onde o vale permite)
  folgaParedeM: 28,          // espaço que as curvas nunca invadem
  curvaMaxM: 46,             // maior afastamento de uma curva em relação ao eixo da drenagem
  suavizaPerfilM: 140,       // suaviza o perfil da descida (os saltos do piso do cânion viram declive contínuo)
  larguraM: { estreito: 5, normal: 11, remanso: 25 },
  profundidadeM: { corredeira: .4, normal: .9, remanso: 2.1 },
  assimetria: .75,           // margem de fora mais funda, margem de dentro mais rasa
  praiaM: [2.5, 13],         // praia de seixos: margem de fora / margem de dentro das curvas
  ilhas: true,               // ilhas baixas de seixos nos remansos largos
  seixos: { baixa: 0, media: 420, alta: 900 },   // pedrinhas por célula de 450 m
  quedas: true               // filetes/cachoeiras só onde a drenagem do DEM cruza a borda
};

/* ---------------- ETAPA 4: PERSONAGENS COM ESQUELETO (GLB) — ver docs/PERSONAGENS-GLB.md ----------------
   Um personagem só troca de visual quando houver entrada aqui E o arquivo existir. Sem entrada: boneco atual.
   Exemplo:  pit: { arquivo: "assets/personagens/pit.glb", alturaM: 1.78, giro: 0, manter: [] }
     alturaM: altura real (o modelo é escalado por ela) · giro: correção se o modelo olhar para trás (radianos)
     manter: nomes de grupos do boneco antigo que continuam visíveis (ex.: efeitos presos ao corpo)
   Teste do caminho (manequim cinza com esqueleto, NÃO é arte final): ?glbteste=1 no link. */
export const PERSONAGENS_GLB = {
  pit: { arquivo: "assets/personagens/pit.glb", alturaM: 1.83 }   // piloto: corpo contínuo gerado por tools/pit-modelo (altura com capacete e bota). Apague a linha para voltar ao boneco antigo
};
if(typeof location !== "undefined" && /[?&]glbteste=1/.test(location.search)) PERSONAGENS_GLB.pit = { arquivo: "assets/personagens/teste/manequim.glb", alturaM: 1.78 };

/* ---------------- ROSTO DO PIT ----------------
   A forma e a quantidade de fios são ajustadas no gerador (tools/pit-modelo/cabeca.mjs, bloco ROSTO). Aqui fica o que muda na hora. */
export const ROSTO_PIT = {
  luzPele: .55,                // quanto a luz "passa" pela pele na borda da sombra (0 = desligado)
  luzFio: .60,                 // quanto o sol atravessa a barba por trás
  corteFio: .30,               // menor = fios mais grossos e cheios de longe; maior = mais finos
  brisa: .006                  // balanço da ponta da barba com o vento (metros)
};

/* ---------------- ARMADURA DO PIT ----------------
   Placas e malha técnica geradas por tools/pit-modelo/gera-armadura.mjs. Apague a linha `arquivo` para voltar à armadura antiga. */
export const ARMADURA_PIT = {
  arquivo: "assets/personagens/pit-armadura.glb",
  corLuz: 0x4dff38,            // cor da luz das fendas, do visor e dos propulsores
  luz: { parado: 1.5, voo: 3.6, pulso: .30, periodoS: 3.6 },   // força da luz (HDR: acima de 1 estoura de leve no tom); pulso = variação; periodoS = duração de cada pulso
  haloM: .038,                 // tamanho do halo em volta das fendas (unidades do jogo)
  danoS: .9,                   // quanto tempo a luz falha depois de levar dano
  aparelho: { pos: [0, -.095, .05], giro: [.35, 0, 0], escala: .8 },   // aparelho com tela na mão esquerda (metros e radianos, no osso da mão)
  transformacao: {
    curtaS: .9,                // duração da versão curta (no ar e em uso repetido)
    repeteS: 120,              // a versão completa volta a tocar depois deste tempo (segundos)
    danoVel: 3.5,              // levou dano no meio: a cena corre nesta velocidade até o fim
    arco: 2.35, aproxima: .30, // câmera: quanto gira em volta (radianos) e quanto chega perto
    tremorM: .035,             // tremor no pulso final (metros)
    particulas: 1              // quantidade de poeira e fagulhas
  }
};

export const ANIM_GLB = {
  clipes: {                    // nome do estado → nomes aceitos do clipe no GLB (primeiro o nome exato, depois "contém")
    parado: ["idle", "parado", "breathing idle"], andar: ["walk", "walking", "andar"], correr: ["run", "running", "correr"],
    pulo: ["jump", "pulo"], queda: ["fall", "falling", "queda"], pouso: ["land", "landing", "pouso"],
    vooEmPe: ["fly_idle", "voo_pe"], vooDiagonal: ["fly_forward", "voo_diagonal"], vooHorizontal: ["fly_fast", "voo_horizontal"]
  },
  andarMS: 2.2,                // velocidade (m/s) em que o clipe de andar roda a 1× (o jogo anda a ~3 m/s; o clipe acelera junto)
  correrMS: 6,                 // idem para correr (o jogo corre a ~9 m/s)
  transicao: 8,                // rapidez da mistura entre animações (maior = troca mais rápida)
  respiracao: .012,            // amplitude da respiração em repouso (dobra depois de correr)
  cabecaMax: .9,               // quanto a cabeça gira para acompanhar a câmera (radianos)
  ikPes: true, ikMaxM: .35,    // pés assentam em degraus/rampas até 35 cm (o quadril desce junto)
  ventoRoupa: .5,              // quanto o vento do jogo move ossos de roupa/cabelo (nomes com cloth, saia, capa, poncho, cabelo, hair…)
  lodM: [25, 70]               // malhas _LOD1 a partir de 25 m e _LOD2 a partir de 70 m
};

/* qualidade do jogo (baixa/media/alta) → nível visual */
export function nivelVisual(qualidade){
  const q = qualidade === "baixa" ? "baixo" : qualidade === "alta" ? "alto" : "medio";
  return { nome: q, ...NIVEIS_VISUAIS[q] };
}

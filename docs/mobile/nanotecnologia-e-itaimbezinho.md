# CanyonFly — nanotecnologia e evolução do mundo

Atualização de 2 de dezembro de 2026, sobre a arquitetura Three.js existente. O mundo, os dados KML, as missões, a carteira, o salvamento, os personagens e o voo continuam no projeto original. Não foi criada uma versão demonstrativa separada.

## Jogabilidade integrada

**Nano Shield:** Menu vermelho Ataques > Nano Shield; teclado **F**, quando Pit está transformado. F continua girando peças no modo Construir, onde poderes ficam bloqueados. Não foi ocupado o atalho 2 do relógio. A formação leva 0,45 s; depois há exatamente 5 s de proteção, desintegração e 20 s de recarga contados do fim da proteção. Repetir o comando não empilha nem renova o escudo. Configuração em `NANO_ESCUDO`.

A proteção intercepta `status.dano`, incluindo dano de oponentes, projéteis, explosões e ataques contínuos que usam esse sistema. A colisão de voo continua parando o personagem em um sólido, mas não registra morte enquanto o escudo absorve o impacto. Ataques dos chefes fornecem a origem do impacto e o escudo impede seu agarrão/empurrão durante a proteção. A redução de dano do Gaudério continua independente e preserva os metadados.

O efeito usa painéis hexagonais translúcidos instanciados, presos ao tronco, cabeça e membros. Não é uma esfera sólida. As peças seguem os pivôs de animação. Impactos propagam ondas a partir da posição recebida, com força limitada pela intensidade do dano. Há 48 partículas reutilizadas; a malha se forma e se desfaz gradualmente. O botão possui estado ativo, arco de duração e recarga.

**Hackear:** primeiro acionamento de R/Hackear libera os 30 microdrones; aguarde a saída e acione novamente mirando um dispositivo válido para enviar Alpha, depois Bravo e Charlie. Cada pelotão tem 10 unidades fixas. Alvos inválidos não consomem pelotões. A mira mantém o cone e o alcance de 35 m do hacking existente; os 30 m de interferência são medidos em 3D a partir de cada drone. São distâncias diferentes.

Cada pelotão passa por preparação, espera, deslocamento, scan, interferência de 30 s, retorno e recolhimento. Pode atuar sobre um alvo diferente. Pelotões recolhidos podem ser liberados novamente enquanto outros trabalham. Não há criação de unidades extras. O enxame explosivo de 50 unidades continua com gerenciamento independente.

Drones têm corpo metálico, asas, sensores luminosos e aproximadamente 5 cm de comprimento. São desenhados em três conjuntos instanciados: corpos, asas e LEDs. A iluminação distingue navegação, scan e retorno. O scan usa anéis tridimensionais, linhas e contorno temporário do alvo. A interface informa apenas nomes, tipos, identificações, estados e tempos do registro virtual.

As duas portas são ancoradas nos ombros e abrem/fecham mecanicamente na saída e no recolhimento. Drones retornam à posição atual do Pit, com velocidade limitada: Mach 3 pode deixá-los para trás até que Pit desacelere. Há tentativa de desvio e subida segura, sem teleportar para dentro do exoesqueleto. Perder uma entidade pelo streaming libera a interferência e inicia retorno. Trocar de personagem/encerrar o mundo limpa o estado e as referências.

**Interferência:** o registro central usa células espaciais de 30 m e conjuntos de proprietários por dispositivo. Apagar um dono não restaura um objeto ainda afetado por outro. O estado anterior é restaurado após a última interferência, inclusive no descarregamento. Luzes compartilhadas recebem controle individual para não apagar outros postes fora do alcance.

Integrações presentes: luminárias da praça, lanternas da avenida Getúlio Vargas, iluminação da Rua Coberta, automóveis brasileiros do trânsito e celulares efetivamente usados por visitantes. Automóveis param de avançar e retomam o percurso após a falha; NPCs próximos podem parar para observar, e visitantes podem reagir ao celular sem resposta. Objetos registrados por missões mantêm a API `registraHackeavel` e seus callbacks. O registro permite adaptar novos dispositivos sem acoplar o poder ao módulo da missão.

**Limite intencional:** o termômetro atual é uma placa analógica; janelas sem iluminação simulada, estabelecimentos sem eletrônica implementada e oponentes sem sensores/minimapas virtuais não foram convertidos artificialmente em dispositivos. Objetos marcados como não eletrônicos ou imunes são excluídos. A habilidade não usa redes, aparelhos reais nem serviços externos.

## Itaimbezinho e Rio do Boi

As profundidades de modelagem são 300 m no vértice, 500 m na curva e 720 m no portal, com transições suaves pela progressão geográfica. Há transição de entrada a partir da conexão norte; o planalto não é multiplicado verticalmente. As bordas continuam derivadas dos KMLs enviados. O Fortaleza mantém seu perfil anterior.

Paredões receberam amostras geométricas intermediárias, fraturas, estratos, manchas de umidade, musgo e perturbação procedural das normais. Topo e fundo têm tonalidade e sombreamento distintos, mantendo a iluminação e a atmosfera dependentes do ciclo existente. Não foi adicionado um passe pesado de reflexão ou uma câmera secundária.

Campos do topo têm agrupamentos esparsos de árvores e araucárias apropriadas ao planalto. Paredões muito inclinados não recebem árvores. A mata úmida se concentra no fundo e nos pés, com variação de escala, orientação e cor, samambaias e xaxins. A distribuição é determinística. Vegetação respeita o leito do rio e o afastamento necessário das pedras.

O rio tem 233 amostras no eixo desta versão, largura e profundidade variáveis, água translúcida azul-esverdeada, leito rebaixado, pedras, blocos e espuma em trechos de corredeira. O nível da água é monotonicamente descendente. As ondulações procedurais usam a progressão ao longo do curso, em vez de uma direção fixa no mapa. Pedras têm apoio calculado pelas faces reais de sua geometria, inclusive quando atravessam divisas de células.

**Limitação geográfica:** o eixo do Rio do Boi é uma interpretação procedural ajustada para permanecer dentro das bordas recebidas, não uma hidrografia levantada. Duas consultas de referência OpenStreetMap/Overpass não produziram dados utilizáveis nesta sessão (erro 502 e timeout). O eixo e as cotas deverão ser conferidos com referência hidrográfica adequada antes de serem descritos como reprodução geográfica exata. Os valores 300/500/720 m são parâmetros de modelagem solicitados, não medições topográficas certificadas.

Mapa grande e minimapa usam a mesma cartografia do terreno virtual: quadrículas com altura e classificação de superfície, cores de vegetação/rocha/água, bordas detalhadas e o mesmo rio da malha. Pontos de interesse, trilhas e cachoeiras previamente cadastrados são preservados. Nenhuma cachoeira adicional foi inventada sem localização de referência.

## Animação, observação e navegação

A passada do Pit agora acompanha o deslocamento efetivo, suaviza velocidade/intensidade e distingue postura humana e robótica. Braços, tronco, joelhos e transferência de peso acompanham a cadência; o apoio dos pés existente continua aplicado ao terreno. Isso reduz o deslizamento, mas não constitui um sistema completo de captura de movimento ou travamento de cada pé por IK.

A postura aérea guarda sua interpolação independentemente da pose terrestre, mantém a pilotagem anterior e suaviza braços, inclinação, curvas, voo estacionário e retorno da postura no pouso. O corpo fica predominantemente vertical ao pairar e adota postura aerodinâmica na aceleração, com pequenos ajustes de equilíbrio.

Após mais de 5 s parado, Pit procura NPCs, veículos, animais e aves próximos em movimento. As consultas são espaçadas, usam listas carregadas, frustum e poucas verificações de oclusão. Cabeça/pescoço usam ângulos limitados e interpolados; ombros contribuem discretamente. Sem alvo, observa o horizonte com variação temporal. Movimentar, pular, usar habilidade, transformar, combater ou voar cancela a observação. Esse sistema não escreve a direção do jogador nem a câmera.

Com destino marcado e Pit voando, a seta é menor e ciano, há distância restante e o percurso usa setas azuis orientadas sobre o terreno. As matrizes seguem a inclinação e descartam projeção em paredões verticais. Dentro do cânion, rotas próximas do rio podem acompanhá-lo. O sistema não pilota Pit automaticamente. Remover/alcançar o destino oculta os indicadores. O modo terrestre mantém a apresentação anterior.

Os controles novos participam do editor de HUD existente, incluindo posição, tamanho, transparência, nomes, visibilidade e restauração; os perfis e preferências anteriores não são apagados. A distância do destino também é reposicionável.

## Componentes, funções e arquivos

| Área | Arquivos / funções principais |
|---|---|
| Escudo | `mundo/nano/escudo.js`: estado, duração, absorção, cancelamento e recarga; `escudo-visual.js`: painéis articulados, partículas e impacto localizado |
| Dispositivos | `mundo/nano/dispositivos.js`: `criarDispositivos`, registro espacial, aquisição/liberação por dono, restauração e integração com eletrônica carregada |
| Hacking | `mundo/nano/hack-estado.js`: `criarHackNano`, pelotões, alcance, scan, interferência, retorno e recuperação; `hack-visual.js`: instâncias, portas, LEDs, scan e HUD |
| Integração de Pit | `poderes/pit.js`, `pit-mobilidade.js`, `pit-colisao.js`, `status.js`, `gauderio.js` e `lendas/chefoes.js`: comandos, dano real, metadados e proteção em colisões |
| Personagem | `nano/observacao.js`, `andar.js`, `personagens/pit-visual.js`, `transformacao.js`: cadência, postura, observação e interrupções; `pit-voo.js`: transições aéreas |
| Terreno | `terreno/itaim-perfil.js`, `itaim-rio.js`, `bordas-perfil.js`, `bordas-itaimbezinho.js`: profundidades, biomas, rio, rochas, apoio e streaming |
| Navegação | `navegacao-aerea.js`, `minimapa.js`: rotas, matrizes de setas e cartografia compartilhada |
| Mundo e cidade | `mundo/index.js`, `cidade/canteiro-avenida.js`, `centro.js`, `transito.js`, `veiculos.js`, `npcs-centro.js`, `lugares/praca.js`, `gente/gente.js`: registro e comportamento das entidades existentes |
| HUD e comandos | `mobile-acoes.js`, `mobile-hud.js`, `mobile-visual.js`, `data/poderes.js`: botão de escudo, pelotões, indicadores e ajuda |
| Entrega | bundle `t3d/dist/trolley3d.min.js`, versão em `index.html`, HTML único e pacote ZIP atualizados |

Todos os caminhos de componentes acima são relativos a `t3d/src`, salvo `data/poderes.js` e os arquivos de entrega.

## Eventos para áudio oficial futuro

O barramento existente `pit.mobilidade.eventos` fornece transições de escudo, impactos com intensidade/posição, formação/desintegração, preparação/espera/deslocamento/scan/interferência/retorno/recolhimento de pelotões, inicialização individual e abertura/fechamento de compartimentos. `hackNano.audioContinuo` fornece estado, posição, potência e atenuação por pelotão para manter fontes contínuas sem recriá-las a cada frame.

O Itaimbezinho fornece estados de correnteza, corredeira, floresta de fundo, vento nos paredões e saída da região; uma transição encerra o estado anterior. Metadados incluem posição, distância, atenuação e tipo de reverberação. As aves e cachoeiras já existentes mantêm seus sistemas atuais. Não foram adicionados sons provisórios, música nova nem reinstalado ruído de vento.

## Testes e limites de validação

189 testes aprovados. Executados: suíte Node completa (`npm --prefix t3d test`), build esbuild, verificações de sintaxe/empacotamento e leitura de volta dos artefatos. Os testes novos cobrem:

- Formação, proteção exata de 5 s, recarga, não empilhamento, dano real e colisão sem morte, mantendo o sólido.
- Pool de 30, três grupos de dez, um envio por comando, alvos distintos/inválidos, alcance 3D de 30 m, interferência de 30 s, sobreposição/restauração, streaming, retorno a Pit e espera durante Mach 3.
- Integração do módulo real de Pit com objetos Three.js: malha do escudo, instâncias de drones, portas dos ombros, preservação de teclas sustentadas e independência do enxame.
- Registro de luzes reais e restauração de materiais compartilhados sem afetar outra luz.
- Observação após 5 s, interrupção, limites de cabeça, passada por deslocamento e números finitos na inicialização.
- Profundidades aplicadas ao KML, rio descendente dentro das bordas, leito/rochas/vegetação, cartografia, apoio físico nas 54 pedras verificadas e descarte de células.
- Direção/inclinação das setas e recusa de projeção em parede; testes anteriores de física, voo, mapas, economia, missões e layouts permanecem na suíte.

A integração Three.js em Node valida lógica e estrutura dos objetos; não renderiza pixels nem compila os shaders em uma GPU. **A conferência visual, o toque em aparelhos iOS/Android e a medição de FPS móvel continuam pendentes**, pois a infraestrutura de navegador disponibilizada para esta sessão não está disponível. Não se declara aprovação desses critérios.

A medição Node de referência está em `artifacts/nanotech/terreno-verificacao.json`: 25 células, cerca de 4 mil árvores, 2,6 mil rasteiras, 54 rochas, 7 conjuntos de água e cerca de 50 mil vértices de geometrias compartilhadas contabilizados. O tempo de montagem é informado no JSON e não equivale a FPS. Drones usam três chamadas instanciadas, partículas têm pool fixo, vegetação é compartilhada, consultas são escalonadas e a seleção de células considera apenas vizinhanças. Não foram prometidos ganhos de desempenho sem medição no aparelho.

Os dois avisos preexistentes de chaves duplicadas `ceu`/`zq` continuam no build. Faltam validação visual e de desempenho em aparelhos, conferência hidrográfica do rio e expansão dos adaptadores para entidades eletrônicas que ainda não existem no mundo. Reflexos de água usam iluminação/material e ondulações; não há reflexão planar em tempo real adicionada.

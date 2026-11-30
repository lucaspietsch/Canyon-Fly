# Revisão de Pit, vilas e Fortaleza

Base: `origin/main` em `d512f50`. Entrega isolada no branch `feat/pit-voo-vilas-fortaleza`.

## Controles finais de Pit

| Tecla | Efeito |
| --- | --- |
| G | Decolar; em voo, alternar aura manual |
| G G / L | Pousar |
| W / S | Subir / descer enquanto segurar |
| W W | Subida automática; S cancela |
| A / D | Sem ação de giro durante o voo |
| Setas | Deslocamento e direção do voo |
| E | Multiplicar a velocidade do voo por 3 enquanto segurar |
| Shift | Usar a velocidade de corrida; Shift + E ultrapassa 1.200 km/h |
| Espaço | Segurar para acelerar para a frente até 4.000 km/h; aumenta chamas e explosões visuais |
| Q | Projetar o holograma selecionado; com enxame em formação, lançar o enxame |
| 1 | Selecionar enxame, clones, lobo, assombração, Tupã, avião, drones ou cães-robô |
| R / T | Hackear / parar o tempo |

O voo conserva a altitude absoluta ao passar sobre o cânion. A subida é de 22 m/s, com limite superior de 180 m acima do planalto/terreno mais alto. O fundo profundo do vale não provoca queda automática da altitude. Ao soltar a aceleração, a velocidade diminui com resposta de 1,05/s, preservando o controle direcional. O mergulho inclina a cabeça para baixo.

Atualização: A/D não giram mais o corpo. Espaço inicia o avanço mesmo sem seta para cima, com aceleração gradual e teto de 4.000 km/h, inclusive junto de E e Shift. Ao soltar, continua a frenagem com embalo.

O efeito visual supersônico começa em 1.200 km/h. Com Espaço surgem pulsos de explosão mais fortes e frequentes conforme a velocidade cresce; são efeitos visuais sem dano. Chamas e rastros crescem com a velocidade; E também exibe a aura. Os raios têm ramificações progressivamente finas e reaproveitam a geometria. Rastros e ondas usam pools limitados, sem criar uma malha por quadro.

Enxame: 50 drones, dois desenhos instanciados para corpos/asas, velocidade total limitada a 200 km/h. A formação prioriza a altura de Pit. Pit pode se afastar horizontalmente ao ultrapassar a velocidade do enxame. Mira livre limitada a 500 m a partir de Pit, com interseção de terreno/colisores e alvo automático em inimigo visível à frente. O segundo Q lança o enxame, inclusive se o tipo selecionado tiver sido alterado. O tempo de viagem considera a posição efetiva dos drones.

Colisões de voo são verificadas no segmento completo entre quadros, contra pisos, paredões e sólidos visíveis da cidade/vilas. A partir de 120 km/h, o impacto zera e restaura a vida imediatamente, registra `pit:colisao`, mantém o voo e a altura, e para o deslocamento junto ao contato. Há dois segundos de proteção contra repetição da morte. O afastamento de 0,7 m evita reaparecer dentro da parede. As antigas barreiras invisíveis do parque não viram paredes de voo.

## Paisagem e apoio

- Fundo de montanhas removido do restante do horizonte. O setor norte/nordeste fica na cota do fundo do cânion. A malha dos paredões existentes foi preservada.
- Solo do vale completado com malhas adjacentes e grade uniforme, incluindo o intervalo que faltava entre os trechos oeste e principal e a continuação nordeste.
- Mata de folhas largas nas encostas/fundo; não foram usadas araucárias nesses novos conjuntos. Blocos com três níveis de detalhe e instâncias compartilhadas limitam o custo.
- Colinas artificiais mais baixas/largas e ondulação procedural da estrada suavizada. O relevo do DEM não foi achatado.
- Apoio em triângulos das superfícies desenhadas, com índice espacial e invalidação por alteração da geometria/transformação. Aplicado ao jogador, moradores e gaúchos da vila. Superfícies explícitas de interiores/passarelas, decks e escadas continuam válidas. Pouso em parede íngreme é recusado.
- A casinha removida é o placeholder `Casa genérica branca #106`, ao lado da Rua Coberta. Conferir com Lucas se ele se referia a outra construção.
- Favos da vidraça verde: linhas amarelas mais largas, emissão amarela com pulso de oito segundos, sem novas luzes dinâmicas.
- Minimapa reduz o zoom progressivamente com a velocidade; o mapa grande mantém sua escala.

## Vilas, raia e fauna

- Gaúchos: tórax e cintura com perfil, bombachas e botas definidas; azul-marinho, bordô e verde militar. Preservados os campos do rig usados pelo Gaudério e pelas lendas. Franjas do pala foram agrupadas para reduzir desenhos.
- Moradores passeiam em rotas curtas quando há espaço livre; param perto do jogador, gesticulam e variam a prosa. Hotspots acompanham suas posições.
- Santana: pedestres e tropa seguem percurso fechado com retornos contínuos, sem inverter a ordem dos integrantes; conversas param a tropa.
- Raia: aceleração, chegada interpolada, desaceleração, curvas e retorno por fora das cercas. Vencedor depende do tempo, não da ordem do array. Rebanho segue circuitos estáveis.
- Público: 44 figuras articuladas instanciadas. Quatro moradores podem usar rig detalhado próximo, com interação. Acompanham os cavalos com a cabeça e reagem à chegada.
- Cavalos/mulas: corpo arredondado, pescoço e focinho definidos, olhos/narinas, joelhos e marcha dependente da velocidade.
- Fauna do passado nasce mais perto, com mais veados, quatis e graxains; quantidade reduzida no perfil leve.

## Verificação

```sh
npm --prefix t3d run build
npm --prefix t3d test
python -m http.server 8065 --bind 127.0.0.1
node t3d/test/browser/voo-vilas-game.cjs
# Acrescentar CAPTURE_VIDEO=1 para exportar sequências PNG dos vislumbres laterais.
```

99 testes automatizados aprovados. O navegador registrou 4.000 km/h com Espaço para Pit, 200 km/h para o enxame e renascimento com vida restaurada. A paisagem foi verificada separadamente no bundle real, incluindo três malhas de solo, 45 blocos de mata com LOD e o neon da Rua Coberta.

Os testes automatizados cobrem entrada sustentada/automática, altitude sobre o vale, continuidade das rotas, chegada/retorno da corrida, apoio em triângulos/invalidação e colisão/renascimento. O teste de navegador usa o bundle real e registra velocidades, apoio, enxame, colisão e vila; as capturas dos três gaúchos usam os rigs reais em uma cena de apresentação.

A compilação ainda informa duas chaves duplicadas preexistentes (`ceu` e `zq`). A verificação em Chromium com renderização por software não é medição de FPS no notebook do Lucas. Conferir a experiência no aparelho dele antes de aumentar distâncias ou quantidades.

Integração: revisar e incorporar o branch preservando as alterações mais recentes do Claude. Não foi feita alteração direta do `main`.

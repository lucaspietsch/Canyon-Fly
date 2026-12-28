# Topografia real: Cânion Fortaleza

## O erro
A altitude real nunca tinha sido aplicada ali. O planalto era uma laje plana a 1.032 m, as paredes tinham 450 m fixos e o fundo era uma constante (cerca de 131 m). Não era escala, recorte, datum nem coordenada trocada.
Havia um segundo erro: fora do cânion, o jogo lia o DEM com o deslocamento de Cambará (a estrada é encurtada), uns 8 km fora do lugar. Um terreno errado chegava a tapar a vista do lançamento.

## Dados
| Item | Valor |
|---|---|
| Fonte principal | SRTM 30 m (tiles Terrarium), `data/terrain/elevacao.*` |
| Leste, sem cobertura SRTM | Copernicus GLO-30, `data/terrain/fortaleza-leste.*` |
| Datum | WGS84 (lat/lon) e geoide EGM96 no SRTM, EGM2008 no Copernicus |
| Projeção no jogo | equirretangular local, referência −29,06594 / −49,96361 (`mundo/resgate/kml.js`: `latLonParaMundo`, `mundoParaLatLon`) |
| Escala | 1 m = 2,94 unidades na vertical e 2,927 na horizontal: sem exagero |
| Nível de referência | chão do recebimento = 1.032,35 m, o mesmo da estrada e da cidade |

A unidade continua 2,94 por metro. Mudar para 1 unidade = 1 metro não alteraria a proporção e obrigaria a refazer física, saves e missões.

## Antes e depois (altitude em metros; entre parênteses, diferença para o DEM)
| Ponto | DEM | Antes | Agora |
|---|---:|---:|---:|
| Recebimento | 1026 | 1033 (+8) | 1033 (+8) |
| Estacionamento | 1031 | 1032 (+2) | 1032 (+2) |
| Deck do lançamento | 1089 | 1032 (-56) | 1089 (+0) |
| Mirante do Fortaleza (fim da trilha) | 1098 | 1032 (-66) | 1098 (-0) |
| Trilha do mirante, ponto 35 | 1107 | 1032 (-74) | 1100 (-6) |
| Trilha do mirante, ponto 20 | 1052 | 1032 (-20) | 1051 (-0) |
| Borda leste | 1101 | 1032 (-69) | 1101 (+0) |
| Borda norte | 1075 | 1032 (-43) | 1078 (+3) |
| Rio Tigre Preto, ponto 5 | 794 | 445 (-350) | 872 (+77) |
| Rio Tigre Preto, ponto 10 | 689 | 190 (-499) | 708 (+19) |
| Rio Tigre Preto, ponto 15 | 530 | 136 (-394) | 525 (-5) |
| Rio Tigre Preto, ponto 20 | 480 | 139 (-341) | 474 (-6) |
| Rio Tigre Preto, ponto 25 | 409 | 139 (-270) | 409 (+0) |
| Rio Tigre Preto, ponto 30 | 372 | 134 (-238) | 370 (-2) |
| Rio Tigre Preto, ponto 35 | 331 | 134 (-197) | 322 (-9) |
| Arroio Fortaleza, ponto 4 | 924 | 101 (-823) | 892 (-32) |
| Arroio Fortaleza, ponto 5 | 881 | 160 (-721) | 867 (-14) |
| Arroio Fortaleza, ponto 6 | 778 | 146 (-632) | 765 (-12) |
| Arroio Fortaleza, ponto 7 | 737 | 144 (-593) | 728 (-9) |
| Arroio Gravatá, ponto 8 | 545 | 376 (-169) | 516 (-30) |
| Arroio Gravatá, ponto 14 | 405 | 137 (-268) | 401 (-4) |

Medição em 7.000 pontos do cânion: fora das paredes (declive até 60 %), erro mediano de 0,5 m e 94 % dos pontos dentro de 10 m. O que passa disso fica junto às paredes e ao leito alargado dos rios.

![Perfil transversal](fortaleza-perfil.png)

Junto à borda o jogo é diferente do DEM de propósito: a célula de 30 m borra a parede vertical, e o jogo mantém a parede na linha da borda do KML.

## Tirolesa
| Item | Antes | Agora |
|---|---:|---:|
| Altitude do lançamento | 1.032 m | 1.089 m |
| Cabo | reta quase horizontal | catenária, flecha de 12,5 m |
| Velocidade máxima | 35 km/h fixos no painel | cerca de 62 km/h |
| Chegada nas molas | — | cerca de 41 km/h |
| Duração | 42 s fixos | cerca de 49 s |

Massa, atrito, arrasto e flecha são estimativas de física, não dados do equipamento real (`t3d/src/mundo/tirolesa-fisica.js`, `t3d/src/portico.js`).

## Para confirmar
1. **Borda sul entre o recebimento e a cascata** (KML, x −623 a 498): a linha passa onde SRTM e Copernicus dão 737 a 924 m, 110 a 300 m abaixo da borda. Parece desenhada fora da borda real.
2. KML "Caminho sem título" (2 pontos) e um marcador sem nome: não usados.
3. Oeste do cânion (x menor que −5.200, na nascente): é zona de ligação, porque a estrada encurtada o cruza. Ali a altura não é fiel.
4. Dados reais do cabo: comprimento, flecha e velocidade. No jogo o vão tem cerca de 700 m na horizontal.

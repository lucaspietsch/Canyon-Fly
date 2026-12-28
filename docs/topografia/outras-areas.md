# Topografia real: Itaimbezinho, cidades e vilas

Medição por área: DEM do ponto real comparado com o chão do jogo, em metros.

| Área | Fonte do DEM | Altitude real | Erro mediano antes | Erro mediano agora | Até 10 m agora |
|---|---|---|---:|---:|---:|
| Itaimbezinho (fora das paredes) | Copernicus GLO-30, 30 m (novo) | 93 a 1.033 m | 0,4 * | 0,0 | 91 % |
| Vila Ouro Verde | SRTM 30 m | 863 a 1.040 m | 10,9 | 0,2 | 77 % |
| Antiga Olaria | SRTM 30 m | 857 a 1.112 m | 0,1 | 0,1 | 90 % |
| Parque Industrial | SRTM 30 m | 860 a 1.089 m | 0,1 | 0,1 | 90 % |
| Vila Santana | SRTM 30 m | 906 a 1.033 m | 0,1 | 0,1 | 100 % |
| Vila Oswaldo Kroeff | SRTM 30 m | 969 a 1.114 m | 0,0 | 0,0 | 100 % |
| Cambará do Sul | SRTM 30 m | 932 a 1.072 m | 0,2 | 0,2 | 100 % |
| Jaquirana | regional | 783 a 1.018 m | 0,1 | 0,1 | 100 % |
| Praia Grande | regional | 32 a 296 m | 0,0 | 0,0 | 100 % |
| Jacinto Machado | regional | 33 a 625 m | 0,0 | 0,0 | 99 % |

\* Medido já com o fundo lido do DEM; os 10 % piores passavam de 100 m, até cerca de 750 m, por causa do segundo erro abaixo.

## O que estava errado no Itaimbezinho
1. A profundidade era uma rampa inventada por latitude (300, 500 e 720 m). O DEM dá, conforme o trecho, até 160 m a mais ou 290 m a menos.
2. O DEM usado tinha 60 m, grosso demais para um cânion estreito: no mirante ele mostrava 26 m de queda onde o de 30 m mostra cerca de 280 m.
3. A mais de 750 m da borda o chão ficava sem dono e virava uma laje a 1.032 m, inclusive dentro do vale, onde o real chega a cerca de 280 m.

O pé da parede, o fundo e o Rio do Boi agora saem do DEM, e o rio sempre desce.

## Vila Ouro Verde
O pátio plano da fábrica era um círculo de 425 m de raio que achatava parte da vila. Agora segue o polígono da fábrica no KML. O erro que sobra é o próprio pátio, plano de propósito.

## Divisas e litoral
O campo em volta das cidades partia da altura errada e abria degraus na divisa. Agora parte da altura do vizinho, e a passagem entre os deslocamentos das cidades é gradual. Inclinação máxima encontrada nas divisas (queda ÷ distância, entre um estado intermediário desta correção e o final): Praia Grande 97 → 1,0; Jacinto Machado 55 → 0,9; Jaquirana 9 → 0,6. Perto da fábrica restam valores de até 16, medidos incluindo telhados e estruturas.
O céu acompanha a altitude (no litoral ele ficava preso à altura do planalto) e a névoa de vale afina abaixo de 280 m (`atmosfera.vale.litoral` em `t3d/src/visual-config.js`).

## Para confirmar
1. As bordas do KML do Itaimbezinho nem sempre coincidem com a quebra real do relevo: em alguns trechos a queda do DEM começa 100 a 300 m além da linha, ou a linha já passa dentro do vale. O KML foi mantido; nesses trechos a parede fica baixa e o resto da descida vira encosta.
2. O número de 720 m usado antes não aparece como queda local neste DEM. Se houver uma fonte melhor, ela entra no lugar.
3. Cidades e vilas mantêm a posição aproximada pela estrada encurtada; a altitude é a real de cada ponto.

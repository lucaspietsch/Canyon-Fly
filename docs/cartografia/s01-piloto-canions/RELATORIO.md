# Setor 1, piloto: Cambará, cânions, Praia Grande, Jacinto Machado e Torres

31/12/2026, **versão 2**: corrige o nome do rio do Itaimbezinho e registra a licença do Sentinel-2. A cobertura é a mesma da versão 1, porque o MapBiomas continua com a cota do Drive cheia (seção 7). Só pesquisa: nada do jogo mudou. Coordenadas reais, em lat/lon WGS84.

**Resultado:** as 10 camadas estão no zip. A conferência deu **34 acertos em 48 pontos**, 12 erros e 2 sem leitura. A cobertura do solo é uma versão provisória feita por mim com o Sentinel-2, porque o MapBiomas e o OpenStreetMap não puderam ser baixados. Tudo o que é "provável" leva `confirmar: true`.

| Mapa | Arquivo |
|---|---|
| Geral | [s01_mapa-geral.png](s01_mapa-geral.png) |
| Cobertura | [s01_mapa-cobertura.png](s01_mapa-cobertura.png) |
| Relevo | [s01_mapa-relevo.png](s01_mapa-relevo.png) |
| Água | [s01_mapa-agua.png](s01_mapa-agua.png) |

## 1. Área e cidades
Retângulo entre cerca de −50,42 e −48,98 de longitude e −28,80 e −29,45 de latitude, cortado a 10 km da costa: 7.494 km², dos quais 6.244 de terra e lagoas. São 34 municípios, 22 sedes, 109 localidades e 78 bairros dentro do setor (IBGE).

A última coluna é a distância entre a sede do IBGE (Localidades 2022) e a coordenada de terceiro usada na Fase 0. **Vale a do IBGE.**

| Sede | Lat, lon (IBGE) | População 2022 | Hab./km² | Diferença (km) |
|---|---|---:|---:|---:|
| Araranguá (SC) | -28.9352, -49.4854 | 71.922 | 238 | 0.62 |
| Balneário Arroio do Silva (SC) | -28.9875, -49.4132 | 15.820 | 167 | 1.27 |
| Balneário Gaivota (SC) | -29.1569, -49.5793 | 15.669 | 107 | 0.66 |
| Balneário Rincão (SC) | -28.8310, -49.2310 | 15.981 | 252 | 0.41 |
| Cambará do Sul (RS) | -29.0481, -50.1455 | 6.361 | 5 | 0.12 |
| Dom Pedro de Alcântara (RS) | -29.3690, -49.8482 | 2.562 | 33 | 0.73 |
| Ermo (SC) | -28.9861, -49.6429 | 2.269 | 35 | 0.09 |
| Jacinto Machado (SC) | -28.9992, -49.7626 | 10.624 | 25 | 0.35 |
| Jaquirana (RS) | -28.8835, -50.3607 | 3.690 | 4 | 0.39 |
| Mampituba (RS) | -29.2138, -49.9364 | 3.131 | 20 | 0.52 |
| Maracajá (SC) | -28.8467, -49.4539 | 7.815 | 124 | 0.64 |
| Meleiro (SC) | -28.8306, -49.6356 | 7.006 | 38 | 0.72 |
| Morrinhos do Sul (RS) | -29.3684, -49.9332 | 3.071 | 18 | 1.18 |
| Morro Grande (SC) | -28.8028, -49.7213 | 3.010 | 12 | 0.24 |
| Passo de Torres (SC) | -29.3251, -49.7218 | 12.897 | 139 | 1.69 |
| Praia Grande (SC) | -29.1975, -49.9507 | 8.270 | 29 | 0.66 |
| Santa Rosa do Sul (SC) | -29.1355, -49.7203 | 9.792 | 65 | 1.02 |
| Sombrio (SC) | -29.1145, -49.6332 | 29.991 | 209 | 0.72 |
| São João do Sul (SC) | -29.2241, -49.8104 | 8.668 | 47 | 0.97 |
| Timbé do Sul (SC) | -28.8326, -49.8469 | 5.386 | 16 | 0.64 |
| Torres (RS) | -29.3398, -49.7255 | 41.751 | 258 | 1.04 |
| Turvo (SC) | -28.9276, -49.6781 | 13.043 | 55 | 0.49 |

População e densidade são do município inteiro. Bairros: o IBGE não traz nenhum para Cambará nem para Torres.

## 2. O que há em cada área
Perfil de oeste a leste na latitude do Itaimbezinho (−29,16):

| Faixa | Altitude | O que aparece |
|---|---|---|
| Planalto, 0 a 40 km | 870 a 980 m | Campo aberto e ondulado (54 a 88 % de cada trecho), blocos grandes de silvicultura, matas nas dobras do terreno e na beira dos rios |
| Borda e escarpa, 40 a 45 km | mediana de 257 m, com queda desde a borda | Mata contínua (84 %), paredes e cânions |
| Pé da serra, 45 a 50 km | cerca de 50 m | Pasto, mata e roças pequenas |
| Planície, 50 a 60 km | 7 a 20 m | Arroz provável (65 % no primeiro trecho), depois lavouras misturadas |
| Lagoas, 65 a 75 km | 0 a 5 m | Lagoa do Sombrio, campo úmido na margem |
| Costa, 75 a 82 km | 3 a 7 m | Restinga, pasto, cordão de cidades de praia, areia |

Cobertura em terra: floresta 36 %, campo ou pastagem 34 %, arroz provável 9 %, outra lavoura 6 %, silvicultura provável 6 %, cidade 3 %, campo úmido 3 %, água doce 2 %, inverno 1 %, praia e solo 0,3 % cada.

- **Planalto (Cambará, Jaquirana):** campo no centro e no sul; mata e plantio mais fechados no norte, no vale do Rio das Antas. Altitude máxima medida: 1.249 m.
- **Borda da serra:** entre 834 e 1.069 m na maior parte (percentis 10 e 90). A linha soma 527 km porque segue cada recorte da grade; não é distância de viagem.
- **Praia Grande e Jacinto Machado:** mosaico de arroz entre morros com mata. Jacinto Machado tem 3.750 ha de banana e Praia Grande 360 ha (IBGE PAM 2025), mas o satélite não separa bananal de mata ou pasto.
- **Torres e litoral:** Lagoa Itapeva, Rio Mampituba com foz entre Torres e Passo de Torres, molhes, e os poucos costões do setor. O resto da costa é praia reta com dunas.

### Rios e lagoas
| Rio | km no setor | Largura mediana (m) |
|---|---:|---:|
| Tainhas | 84 | 56 |
| das Antas | 84 | 91 |
| Mampituba (3 trechos nas fontes) | 69, 42 e 28 | 53, 51 e 33 |
| Jundiá | 51 | estreito demais para medir |
| Camisa | 50 | 33 |
| Araranguá | 33 | 111 |
| Itoupava | 27 | 55 |

Os trechos do Mampituba vêm de duas bases e se sobrepõem na divisa; não somar. A largura vale só onde a fonte desenha as duas margens. Foz no mar: Mampituba e Araranguá são as principais; Urussanga e Rio da Lagoinha também tocam a costa. Lagoas: Sombrio 4.573 ha, Itapeva 2.720 (parte no setor), Caverá 941, Esteves 341, Jacaré 218, Faxinal 151, Mãe Luzia 144, Serra 116.

### Cânions e vales encaixados
Critério: mais de 250 m abaixo da superfície que liga as bordas. São 54; os nove maiores:

| Nome | Rio | Área (ha) | Borda máx. (m) | Fundo (m) | Fundura máx. (m) |
|---|---|---:|---:|---:|---:|
| sem nome na fonte | Arroio Josafaz | 1238 | 1027 | 221 | 592 |
| sem nome na fonte | Arroio Faxinalzinho | 761 | 1015 | 219 | 568 |
| Fortaleza | Arroio Segredo | 587 | 1139 | 230 | 762 |
| sem nome na fonte | Arroio do Pinto | 584 | 1048 | 290 | 571 |
| Itaimbezinho | Rio do Boi (IBGE: Rio Pavão) | 410 | 1002 | 210 | 564 |
| sem nome na fonte | Rio Fortuna | 392 | 1226 | 298 | 635 |
| sem nome na fonte | sem nome | 314 | 1004 | 276 | 524 |
| sem nome na fonte | Rio Pai José | 302 | 1124 | 249 | 649 |
| sem nome na fonte | Arroio da Barra | 246 | 942 | 243 | 573 |

Só Itaimbezinho e Fortaleza têm nome, pelo KML do Lucas. Os rios têm o nome do IBGE, menos um: **o rio do Itaimbezinho é o Rio do Boi**, por decisão do Lucas em 31/12/2026. O nome vale em 8,9 km, da cabeceira do cânion (−29,1594, −50,0803) até a saída (−29,2037, −50,0553). O campo `nome_ibge` guarda "Rio Pavão". O IBGE também tem um "Rio do Boi" a uns 15 km dali (perto de −29,12, −49,92): é outro rio. O contorno sai recortado porque o critério perde o trecho onde o cânion se abre. A grade de 30 m suaviza paredes verticais.

### Vias
BR-101 (cruza o setor pela planície), BR-285 (trecho junto à BR-101), ERS-020, ERS-427, ERS-439, ERS-484, ERS-486, ERS-494, ERS-389, RSC-453, SC-108, SC-285, SC-290, SC-443, SC-445, SC-446, SC-447 e SC-449. 224 pontes, 34 viadutos e 2 túneis. **Nenhuma ferrovia** nas bases do IBGE dentro do setor. O piso das rodovias gaúchas vem como "Desconhecido" na fonte.

## 3. Cores por estação
Mediana medida no Sentinel-2, longe das bordas de cada ambiente, sem nuvem. Em cada célula, a primeira cor é a **real do material** (reflectância convertida para sRGB, para usar como albedo) e a segunda é a mesma **clareada 3 vezes**, só para enxergar.

| Ambiente | Verão, 04/03/2026 | Outono, 28/04/2026 | Inverno, 01/08/2026 | Primavera, 25/09/2026 |
|---|---|---|---|---|
| Campo do planalto | `#3f4433` `#6b7459` | `#3b3e2a` `#666a4a` | `#494234` `#7b705b` | `#4e4839` `#847a62` |
| Pastagem da planície | `#3d4a36` `#697d5d` | `#3b452d` `#667550` | `#484736` `#79795e` | `#494e39` `#7c8363` |
| Mata ombrófila densa (encosta) | `#263827` `#446146` | `#203019` `#3b5330` | `#233020` `#40543b` | `#283824` `#486142` |
| Mata do planalto | `#233122` `#40553e` | `#1f2a16` `#394a2b` | `#212b1d` `#3d4b36` | `#283222` `#47573d` |
| Silvicultura provável | `#223123` `#3e553f` | `#1b2813` `#334725` | `#1e281a` `#374831` | `#252e1e` `#425138` |
| Arroz provável | `#54503f` `#8d876c` | `#554a3a` `#8e7d64` | `#4e4337` `#83725f` | `#574f3e` `#92866b` |
| Outra lavoura (planície) | `#535241` `#8b896f` | `#5a4e3e` `#96836b` | `#504739` `#867963` | `#5b5342` `#978b70` |
| Lavoura do planalto | `#3b4231` `#667155` | `#464130` `#776f54` | `#494535` `#7b755c` | `#544b3c` `#8d7e67` |
| Pasto ou lavoura de inverno | `#444838` `#737a60` | `#3a412b` `#646f4d` | `#2e452c` `#51764e` | `#3f4a33` `#6c7e59` |
| Corte raso ou solo | `#584b42` `#927f71` | `#51463b` `#897765` | `#544840` `#8d7a6d` | `#5a4f45` `#978575` |
| Campo úmido ou banhado | `#3a4231` `#647056` | `#373c28` `#5f6847` | `#3d382c` `#69614e` | `#403f30` `#6d6b55` |
| Praia e duna | `#9c8f7e` `#fee9d0` | `#988b79` `#f8e4c8` | `#928474` `#efd9c0` | `#918473` `#edd8be` |
| Cidade | `#5c594e` `#999483` | `#555244` `#8f8a74` | `#555145` `#8e8876` | `#5c594c` `#9a9480` |
| Lagoas e rios | `#353730` `#5c6054` | `#2d3020` `#50543a` | `#303128` `#545647` | `#3e392f` `#6b6252` |
| Mar (mais de 1 km da costa) | `#2b4445` `#4b7475` | `#142f31` `#285255` | `#223d3c` `#3d6867` | `#2e4540` `#51766d` |

- **O campo do planalto muda mais que tudo:** verde no verão, oliva no outono, castanho-palha no inverno e na primavera. A mata quase não muda.
- **O pasto de inverno faz o contrário:** é o verde mais vivo de agosto, em manchas retas no campo seco.
- **O plantio é um pouco mais escuro que a mata nativa** e muito mais liso. A diferença aparece sobretudo no infravermelho.
- As cores são de uma data por estação e de um ano só. Cena de março é fim de verão. O mar depende do dia e das plumas dos rios.

## 4. Talhões
Medidos a 10 m em cinco recortes de 6 × 6 km. São **unidades de cor uniforme**: um lote com quadras de arroz conta como vários. Azimute a partir do norte.

| Recorte (centro) | Lavoura | Área típica (ha) | Comprimento × largura típicos (m) | Direções mais comuns |
|---|---:|---|---|---|
| Jacinto Machado (−28,981, −49,735) | 67 % | 0,8 a 1,6 | 145 × 78 | sem domínio: 140-150° e 0-10°, cada uma 12 % |
| Turvo (−28,925, −49,655) | 37 % | 0,7 a 1,4 | 140 × 75 | 40-50° (33 %) |
| Praia Grande (−29,215, −49,905) | 59 % | 0,8 a 1,6 | 140 × 77 | 40-70° (39 %) |
| Sombrio (−29,075, −49,665) | 26 % | 0,8 a 1,7 | 142 × 76 | 120-140° (52 %) |
| Cambará, sudoeste (−29,12, −50,22) | 6 % | 0,8 a 1,7 | 148 × 81 | sem domínio |

- **Forma:** retângulos de cerca de 2 para 1, juntos em faixas compridas e paralelas que saem da estrada ou do rio em ângulo reto. De 5 a 16 % já são faixas com mais de 3 para 1.
- **A direção muda de vale para vale**, porque segue o rio e a estrada. Em Jacinto Machado há dois feixes: diagonal a oeste do rio, quase norte-sul a leste.
- **Planalto:** pouca lavoura, manchas isoladas, sem malha.
- **Plantio de árvores:** blocos grandes de borda reta, cortados por estradinhas, com faixas de mata deixadas nos cursos de água.

### Culturas (IBGE PAM 2025, hectares do município inteiro)
| Município | Arroz | Banana | Milho | Soja | Fumo | Outras |
|---|---:|---:|---:|---:|---:|---|
| Cambará do Sul | | | 600 | 550 | | batata 500, maçã 40 |
| Jacinto Machado | 8.056 | 3.750 | 700 | | 500 | |
| Praia Grande | 4.536 | 360 | | | | |
| Torres | 3.050 | | | 350 | | |
| Turvo | 11.850 | | 730 | 600 | 550 | |
| Araranguá | 5.527 | | 700 | 600 | 1.150 | mandioca 640 |
| Sombrio | 1.340 | 525 | 810 | 330 | 850 | mandioca 580, maracujá 550 |

Só entram valores acima de 300 ha, mais a maçã de Cambará. Os 33 municípios com dado estão na camada 07.

## 5. Transições
- **Campo para mata:** borda seca e recortada, sem degradê largo. Quase metade da borda do campo é com mata.
- **Campo para plantio:** linha reta. O plantio divide a borda meio a meio entre campo e mata.
- **Planalto para escarpa:** o campo chega até a borda em muitos trechos e a mata começa na queda. No Itaimbezinho e ao sul, a mata avança no planalto.
- **Escarpa para planície:** mata, depois pasto e roça no pé da serra, depois arroz no plano. O arroz provável fica entre 2 e 59 m de altitude (percentis 10 e 90).
- **Arroz para lagoa:** faixa de campo úmido em volta das lagoas do Sombrio, Caverá e Jacaré.
- **Planície para mar:** pasto e restinga, dunas, cidade de praia, areia, mar, em poucos quilômetros.

## 6. Conferência
48 pontos sorteados por classe (seed **20261231**), comparados com a cena de **29/03/2026**, que não entrou na classificação. Li cada ponto sem ver a classe do mapa; só depois comparei. Nada foi ajustado após o resultado.

**34 acertos (71 %), 12 erros, 2 sem leitura.** Limites: quem leu foi quem fez o mapa; a leitura usou um satélite só; o sorteio dá peso igual a classes pequenas, então 71 % não é a exatidão da área. Uma cena de março não separa arroz de outra lavoura nem pasto de inverno de campo, então esses pares valeram como um grupo.

| Classe | Acertos | Classe | Acertos |
|---|---|---|---|
| Área urbana | 4 de 4 | Floresta | 4 de 6 |
| Arroz provável (como lavoura) | 5 de 5 | Praia ou duna | 2 de 3 |
| Solo ou corte raso | 3 de 3 | Outra lavoura | 3 de 5, 1 sem leitura |
| Silvicultura provável | 4 de 5 | Campo ou pastagem | 3 de 6, 1 sem leitura |
| Água doce | 3 de 4 | Campo úmido | 2 de 4 |
| | | Pasto de inverno | 1 de 3 |

A maior parte dos erros está em borda de talhão ou de mata. As classes fracas são campo, campo úmido e pasto de inverno.

<details><summary>Os 48 pontos</summary>

| # | Lat, lon | Mapa | Lido na cena de 29/03/2026 | Resultado |
|---:|---|---|---|---|
| 1 | -29.34973, -49.90711 | campo úmido ou banhado provável | úmido | acerto |
| 2 | -29.00239, -50.06622 | silvicultura provável | silvicultura (borda de talhão) | acerto |
| 3 | -28.94669, -49.49645 | área urbana | urbano | acerto |
| 4 | -29.19481, -50.26876 | solo exposto ou corte raso | solo (corte raso dentro do plantio) | acerto |
| 5 | -29.02743, -49.67374 | outra lavoura temporária | lavoura | acerto |
| 6 | -29.03597, -50.27173 | campo ou pastagem | campo | acerto |
| 7 | -29.18626, -49.69227 | água doce | água | acerto |
| 8 | -29.42057, -50.29292 | pasto ou lavoura de inverno | campo | acerto |
| 9 | -28.93451, -49.96526 | floresta | campo (junto à mata) | ERRO |
| 10 | -29.32474, -49.79266 | pasto ou lavoura de inverno | floresta (faixa arborizada estreita) | ERRO |
| 11 | -28.99983, -49.58704 | outra lavoura temporária | não deu para decidir (sede rural, telhado e quintal) | sem leitura |
| 12 | -28.92729, -49.39477 | área urbana | urbano (casas ao longo da estrada) | acerto |
| 13 | -29.19954, -50.12492 | floresta | floresta | acerto |
| 14 | -28.8894, -49.55552 | arroz irrigado provável | lavoura | acerto |
| 15 | -29.13772, -49.71138 | área urbana | urbano | acerto |
| 16 | -28.85007, -49.25246 | praia ou duna | urbano (encostado na praia) | ERRO |
| 17 | -29.08931, -49.6 | floresta | campo (entre faixas de árvores) | ERRO |
| 18 | -28.89018, -50.39315 | silvicultura provável | silvicultura (borda) | acerto |
| 19 | -28.90932, -49.49535 | arroz irrigado provável | lavoura | acerto |
| 20 | -29.03921, -49.67893 | campo ou pastagem | lavoura (roça pequena) | ERRO |
| 21 | -29.16982, -50.25516 | campo ou pastagem | campo | acerto |
| 22 | -29.2749, -49.85089 | outra lavoura temporária | lavoura | acerto |
| 23 | -29.16901, -50.20786 | silvicultura provável | campo (na borda da mata) | ERRO |
| 24 | -28.86126, -49.7958 | arroz irrigado provável | lavoura | acerto |
| 25 | -29.32967, -49.88158 | água doce | úmido (planta aquática na beira da lagoa) | ERRO |
| 26 | -29.10445, -50.31749 | solo exposto ou corte raso | solo | acerto |
| 27 | -28.98608, -49.72825 | campo ou pastagem | não deu para decidir (quintal ou árvores entre galpões) | sem leitura |
| 28 | -28.95196, -49.39008 | campo úmido ou banhado provável | areia (duna com vegetação rala) | ERRO |
| 29 | -28.9131, -50.28244 | silvicultura provável | silvicultura (borda) | acerto |
| 30 | -28.99913, -50.14551 | floresta | floresta | acerto |
| 31 | -28.87346, -49.55061 | arroz irrigado provável | lavoura | acerto |
| 32 | -29.2075, -49.72306 | água doce | água | acerto |
| 33 | -29.05483, -49.84532 | floresta | floresta | acerto |
| 34 | -29.1058, -49.62361 | área urbana | urbano | acerto |
| 35 | -29.16012, -49.71357 | campo úmido ou banhado provável | úmido (margem de lagoa) | acerto |
| 36 | -28.98688, -49.96946 | solo exposto ou corte raso | solo | acerto |
| 37 | -29.39574, -49.95032 | floresta | floresta (pode ser bananal) | acerto |
| 38 | -29.30117, -50.24535 | pasto ou lavoura de inverno | lavoura | ERRO |
| 39 | -29.21857, -50.2583 | campo ou pastagem | campo | acerto |
| 40 | -29.14797, -49.56569 | praia ou duna | areia | acerto |
| 41 | -28.95023, -49.79416 | arroz irrigado provável | lavoura | acerto |
| 42 | -29.28402, -49.90514 | campo úmido ou banhado provável | lavoura (parcela com valas) | ERRO |
| 43 | -28.9603, -50.37181 | água doce | água (rio) | acerto |
| 44 | -29.13757, -49.75271 | campo ou pastagem | lavoura | ERRO |
| 45 | -28.99548, -49.6027 | outra lavoura temporária | lavoura | acerto |
| 46 | -29.44434, -49.80568 | praia ou duna | areia (duna frontal) | acerto |
| 47 | -29.0878, -49.62837 | outra lavoura temporária | urbano | ERRO |
| 48 | -29.15121, -50.13171 | silvicultura provável | silvicultura (manchas dentro da mata) | acerto |

</details>

**Segunda prova, contra o IBGE:** nos 17 municípios inteiros dentro do setor, o arroz do mapa soma 38.202 ha e a PAM 2025 dá 47.248 ha. Em Cambará, o plantio soma 15.851 ha e a PEVS 2025 dá 17.120 ha. **Na planície o mapa quase não acha silvicultura:** Balneário Gaivota e Passo de Torres têm 2.028 e 2.450 ha no IBGE e zero no mapa; ali ela está dentro de "floresta".

## 7. CONFIRMAR
1. **Toda a cobertura do solo**, com o MapBiomas Coleção 11 quando o download abrir.
2. **Silvicultura da planície**, hoje misturada na floresta.
3. **Espécie do plantio:** "pinus provável" só onde o IBGE marca pinus na área e mais de 80 % do plantio do município é pinus. No resto, sem espécie.
4. **Arroz:** deduzido de solo alagado em agosto ou setembro na planície.
5. **Banana, maçã, uva, milho e soja:** sem localização, só o total por município.
6. **Campo nativo ou pasto plantado:** não se separam. O tipo "estepe" vem do IBGE em 1:250.000.
7. **Turfeiras e vassourais:** nenhuma das fontes lidas tem essa classe. Não foram mapeados.
8. **Mata de galeria e restinga:** deduzidas da vegetação do IBGE e da distância aos rios.
9. **Banhado:** o IBGE marca 6.114 ha de área com influência de rio ou lagoa; o satélite, 19.900 ha de campo úmido. As duas versões estão nas camadas 04 e 06.
10. **Onde o Rio do Boi muda de nome fora do cânion.** O IBGE usa "Rio Pavão" na linha inteira. Rio acima do cânion (até 1,4 km na base de SC e 8,7 km na do RS) e nos 7,9 km depois da saída, até o Mampituba, ficou o nome do IBGE.
11. **Nomes dos outros 52 cânions.**
12. **Costões:** 13 ha pelo critério de encosta junto ao mar; provavelmente faltam os menores.
13. **Barras:** posição de uma data só, sem profundidade.
14. **Idade das bases:** estradas e rios catarinenses vêm de fotos de 2010 a 2012.

### Como destravar o MapBiomas
O que falta é um arquivo só: `coverage_coverage-30m_2025.tif` (1,1 GB, Coleção 11, ano 2025, Brasil inteiro).
1. Abra https://brasil.mapbiomas.org/downloads/mapas-para-download-geotiff/ (menu Downloads, "Mapas para download (GeoTIFF)").
2. Clique em **Brasil**, depois em `coverage` e `coverage-30m`.
3. Baixe o arquivo de 2025. Link direto: https://drive.google.com/file/d/1ti9jhOCv4Gzlk1PSrgBXJVVFHMIEsx8a/view

A cota é do arquivo, então o Drive pode recusar também no navegador. Os de 2022, 2023 e 2024 e a pasta `bosque-atlantico` (2022, 354 MB) deram o mesmo aviso. Na pasta de cobertura do Brasil não há mapa de 10 m nem recorte por estado ou bioma. Outro caminho oficial, com arquivo bem menor: menu Downloads, "Baixe mapas recortados (GeoTIFF) via Google Earth Engine". O script do MapBiomas exporta a Coleção 11 (Cobertura 30m) por estado, município ou área desenhada; exige conta gratuita no Earth Engine. Bastam Rio Grande do Sul e Santa Catarina, ano 2025.

### O que se perde sem o OpenStreetMap
Ruas locais, bairros de Cambará e Torres, trilhas, piso das estradas gaúchas, obras viárias recentes e nomes de atrações. `download.geofabrik.de` está liberado, mas derrubou a conexão em todas as tentativas.

## 8. Proposta para caber no jogo (não aplicada)
Altitude 1:1 e só as distâncias menores. O efeito é que toda encosta fica mais íngreme:

| Redução das distâncias | Setor 1 | Área total | Encosta de 5° vira | 15° vira | 30° vira |
|---|---:|---:|---:|---:|---:|
| 1:1 | 7.494 km² | 41.310 km² | 5° | 15° | 30° |
| 1:3 | 833 km² | 4.590 km² | 15° | 39° | 60° |
| 1:5 | 300 km² | 1.652 km² | 24° | 53° | 71° |
| 1:10 | 75 km² | 413 km² | 41° | 70° | 80° |

Recomendo **redução variável**:
- **1:1** nos cânions, na borda da serra e no centro das cidades, para a forma real não mudar.
- **Entre 1:3 e 1:5** no recheio repetido: campo entre cidades, arroz, plantio e mar.
- Passagem gradual entre as duas, só em terreno plano, para a encosta não entortar.
- Rios e estradas são reduzidos no comprimento, nunca na largura; talhões, casas e árvores mantêm o tamanho e diminuem em número.
- Os dados guardados continuam em coordenada real; a redução é uma função única, com ida e volta, aplicada ao carregar.

O fator depende da velocidade de voo e do limite de memória, que não testei.

## 9. Fontes e como refazer
Fontes, anos e licenças: [CREDITOS.md](CREDITOS.md). Os GeoJSON somam 14 MB e ficam só no zip. Ordem dos scripts em `tools/cartografia/`: `dem_recorte`, `s2_mosaico`, `sidra`, `camadas_ibge`, `cobertura_s2`, `camadas_s2`, `talhoes10`, `medidas`, `mapas`, `conferencia`. O uso de cada um está no topo do arquivo.

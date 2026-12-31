# Bordas Fortaleza → Itaimbezinho

Fontes: KML (4), (5) e (6) enviados pelo jogador, preservados nesta pasta. O arquivo (6) contém as duas linhas anteriores e uma terceira: deduplicação por coordenadas, 13 + 137 + 125 = **275 vértices**. A cópia canônica fica em `data/kml/bordas-itaimbezinho.kml`. Não se fecha artificialmente esse traçado: continuam sendo linhas abertas. Somente os intervalos menores que 100 m entre extremos consecutivos são unidos.

A linha é densificada e arredondada antes da geração do terreno; extremos preservados, quinas suavizadas dentro de poucos metros da referência. Elevação regional SRTM, amostrada a 60 m e armazenada em Int16, cobre todos os vértices e margem de 2 km. Esse DEM estabelece alturas; a borda KML fornece a posição mais precisa dos paredões, perdida em uma grade grossa. Na cabeceira estreita do Itaimbezinho, o DEM praticamente preenche o vão: aplica-se um perfil de referência visual de 350 m, aumentando gradualmente até 700 m para jusante, somente nessa região do traçado. Essa profundidade é uma aproximação artística explícita, passível de substituição por levantamento mais preciso. O perfil concentra o desnível do lábio em 5 m horizontais e faz transição gradual para o talude e vale. As alturas e o detalhe fino são aproximações, não levantamento topográfico nem fotogrametria.

A triangulação inclui pontos dos lábios e interseções compartilhadas nas divisas das células de 450 m. O piso caminhável interpola os mesmos triângulos do desenho. Preservam-se os polígonos originais do Fortaleza. Fora do corredor conhecido, continua valendo o terreno anterior; não se inventam novas bordas para os trechos ainda não enviados.

Células próximas recebem árvores e piso detalhado. Uma faixa distante mantém somente terreno, agrupado em lotes para reduzir chamadas à GPU. Monta-se uma célula por quadro; ao sair do raio ativo, geometrias e instâncias são liberadas. Materiais e modelos de árvores são compartilhados. Folhosas ocupam encostas e vale; araucárias exigem planalto, distância mínima do lábio e declive baixo. A mata segue a referência visual fornecida, sem transferir araucárias para os paredões.

Acesso: Menu → Viajar → Cânion Itaimbezinho. A chegada é no Mirante do Vértice, de frente para a Cachoeira das Andorinhas (veja o piloto abaixo).

Validação: testes de deduplicação, extremos e arredondamento, perfil vertical, cobertura do DEM, vértices compartilhados entre células e piso coincidente com os triângulos. O teste em navegador verifica carregamento por proximidade, descarte, araucárias restritas ao topo e captura do cenário.

## Piloto: do vértice a 500 m depois das Andorinhas (km 0 a 0,8)

Decisões do dono (30/12/2026): 300 m de profundidade nas Andorinhas, contra o DEM, que tem a fenda entupida; KML completo como borda; trilhas em 1:1; o arroio Perdizes forma as Andorinhas e o Preá, a Véu da Noiva (ainda não feita).

- **Borda:** KML completo (`docs/cidade/kml/itaimbezinho-borda-completa.kml`) do vértice ao km 1,3, emendado na linha antiga onde as duas quase coincidem. Gerado por `tools/itaimbezinho_piloto.py`. Dali para baixo a borda é a antiga até o dono aprovar o piloto.
- **Fundo:** cotas em `ITAIM.fundo` (`visual-config.js`): 684 m no vértice, 622 m nas Andorinhas, 616 m no km 3,4. Sempre desce. Do km 1 ao 2,3 o vale volta aos poucos ao terreno anterior; depois só o rio fica mais baixo, até o km 3,8.
- **Paredes:** a malha de basalto do Fortaleza com pouco avanço (`ITAIM.parede`), leve negativo só no desenho e tálus curto. A colisão continua no terreno. Fortaleza e demais cânions usam os valores antigos.
- **Líquen:** `ITAIM.liquen` (0,42) é a fração da rocha seca coberta. Some no escorrimento, na junta e na cicatriz nova.
- **Água:** o arroio Perdizes desce cerca de 50 m entre lajes até a borda; a queda tem cerca de 200 m; o Rio do Boi nasce no pé dela.
- **Trilha do Vértice:** KML do dono, 1:1, com os mirantes do Vértice e das Andorinhas. O Mirante do Vértice fica na borda sul, a cerca de 150 m da ponta: da ponta exata, a saliência da borda norte do KML esconde a queda.
- **Não é levantamento topográfico:** as cotas do fundo são a medida pedida, não a do DEM.

Testes: `t3d/test/eq-03-itaimbezinho-piloto.test.mjs`.

## Relevo: regra do gerador de paredões (todas as bordas do KML)

Código: `t3d/src/mundo/terreno/borda-dem.js` (linha), `bordas-perfil.js` (altura do chão), `bordas-itaimbezinho.js` (malha e parede). Teste: `t3d/test/eq-25-paredoes.test.mjs`.

1. **O KML diz por onde a borda passa; o DEM diz onde a escarpa está.** Procura-se a quebra mais íngreme do DEM, a até 270 m para cada lado, e dela sobe-se até a **quebra superior**, onde o planalto começa a cair. É ali que passa o topo. (O DEM de 30 m deita a rocha: a parte mais íngreme fica no meio da escarpa.)
2. **Só há parede com escarpa funda no DEM:** 35° ou mais em 60 m, 60 m ou mais de queda, vão do lado baixo, por 150 m ou mais. Fora disso `par` = 0 e o chão é a encosta do DEM. Nas pontas a parede some em 110 m.
3. **Rocha em cima, tálus embaixo.** Cerca de 2/3 do desnível em rocha vertical (de 45% a 72%, conforme a inclinação do DEM) e o resto em tálus de 30° a 40°, até o pé da escarpa. O tálus nunca passa por cima do DEM, e a rocha não desce mais de 15 m abaixo do DEM dos 190 m à frente.
4. **Vértice sem dono usa o DEM**, nunca a altura do planalto. Era a causa das paredes retas de 450 m a leste.
5. **Nunca abertura sem parede.** O terreno só abre onde há parede desenhada; onde ela não está montada, a cortina guardada na célula volta como forro de rocha (`atualizaForro`). Parede, forro e terreno distante têm `userData.semCorte`: o corte por distância os escondia além de 2,7 km e aparecia o céu.
6. **Além do alcance** (`ALCANCE_BORDAS`: 2.200 m na baixa, 3.100 m nas outras) a malha distante dos campos desenha as células na altura do DEM e desce por baixo delas quando são montadas.
7. **Cor clara só na rocha**, e longe da borda (420 a 700 m) a cor da célula passa para a do campo vizinho.
8. **Quedas:** o KML diz quais afluentes despencam; a água cai no ponto mais baixo da borda nova, no paredão mais perto.

**Exceção:** o piloto do Itaimbezinho até o km 1,3 (`ITAIM.protegidoM`) mantém a borda e o fundo aprovados; em 300 m passa para a regra acima. O Fortaleza tem terreno e paredes próprios (`mundo/index.js`, `relevo-fortaleza.js`) e não segue esta regra.

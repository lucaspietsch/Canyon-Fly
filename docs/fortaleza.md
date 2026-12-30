# Cânion Fortaleza — paredes e Floresta Ombrófila Mista

Atualização visual inspirada na referência enviada, preservando o traçado georreferenciado do cânion, trilhas, rio e áreas construídas.

## Paredões

Fraturas verticais mais contínuas, colunas e reentrâncias no relevo, contatos entre derrames, mapa de normais mais definido e variação de basalto exposto, umidade e líquens. Faces com iluminação mais angular reduzem o aspecto arredondado. O primeiro anel da parede permanece preso à linha da borda, sem afastar a rocha do topo do platô.

## Mata no topo

Araucárias emergentes de 24–36 m, com tronco alto, galhos curvos ascendentes em candelabro e copa larga e achatada. Acompanhadas de folhosas de 12–19 m, podocarpos, árvores médias e sub-bosque. Copas sólidas com contorno mais suave e variações de porte/cor; a vegetação deixa de depender de grandes formas geométricas facetadas.

Na área do Fortaleza, árvore só nasce onde a máscara de vegetação diz “mata” (ver abaixo). Os capões inventados junto às bordas foram retirados. As raízes ficam na altura real do topo, nas duas margens.

O nível de detalhe distante foi ampliado para a mata da margem oposta continuar visível. Geometria sólida perto e silhuetas distantes usam instâncias. A floresta das encostas ganhou copas compostas e distribuição mais cheia, em verdes mais profundos.

Trata-se de uma representação procedural e estilizada da formação florestal, não de um inventário botânico ou reconstrução fotográfica.

## Pico da Jararaca

Fica em -29.068128, -49.984006, com cume a 1039 m, 65 m abaixo do Mirante (1104 m). A cota e a área sem árvores (30 m) são ajustadas em `PICO_JARARACA`, em `t3d/src/visual-config.js`. Tem nome no mapa. Dois modelos de elevação foram comparados: SRTM 1039 m e Copernicus GLO-30 1045 m para o Pico; 1107 m e 1102 m para o Mirante.

## Recebimento da tirolesa

Sem árvores num raio de 250 m do deck nem no corredor dos cabos sobre o planalto, em todas as qualidades. Os valores estão em `RECEBIMENTO`, em `visual-config.js`. O chão é campo nativo baixo, com terra exposta e lajes de rocha.

## Máscara de vegetação

Quatro classes: mata, campo, rocha e solo/estrada. A base vem do ESA WorldCover 2021 (CC BY 4.0) e do relevo Copernicus GLO-30; ver `CREDITOS.md`. Vale só para a área do Fortaleza.

Para corrigir à mão, acrescente um polígono em `data/mascaras/correcao-fortaleza.json` (o próprio arquivo traz um exemplo) e rode `python3 tools/topografo/gera_mascara.py`. A borda do jogo não coincide exatamente com a real: nessa faixa, o topo usa a classe do planalto vizinho.

## Rios

Cada rio tem uma linha suave só, em `t3d/src/mundo/terreno/rio-fortaleza.js`, usada pelo relevo, pela água e pelo mapa. A água nunca sobe no sentido da corrente, e o arroio Fortaleza entra no Tigre Preto sem falha.

## Verificação da primeira versão (paredões e mata)

25 testes unitários passaram: linha superior do paredão ancorada, fraturas determinísticas, geometria/normais válidas, araucárias maiores que o restante da mata, níveis de detalhe, elegibilidade e altura das raízes nas duas margens, capões determinísticos dentro de terra firme e intervalos de campo preservados.

No bundle completo, quatro vistas foram renderizadas pelo motor do jogo. Árvores confirmadas nas duas margens, incluindo milhares de instâncias no platô norte; araucárias presentes em todos os cenários. Sem erros JavaScript ou erros de compilação dos shaders detectados. A quantidade exata varia conforme qualidade e distribuição da vegetação.

## Capturas do jogo

Feitas antes da máscara de vegetação; a distribuição das árvores mudou.

![Panorama](media/fortaleza/panorama.png)

![Paredões](media/fortaleza/paredoes.png)

![Mata no topo](media/fortaleza/floresta.png)

![Araucárias](media/fortaleza/araucarias.png)

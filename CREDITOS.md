# Créditos e origem dos assets visuais

Todo o visual do plano "cinema" é gerado por código, sem arquivos de terceiros:

| Item | Origem | Licença |
|---|---|---|
| Céu, nuvens, sol, lua e estrelas | Shader próprio (`t3d/src/mundo/ciclo.js`) | Próprio |
| Luz do céu (IBL) | Gerada em tempo real a partir do céu do jogo (PMREM do three.js) | Próprio |
| Textura de detalhe PBR (ruído) | Gerada por código no carregamento (`mundo/visual/luz-cinema.js`) | Próprio |
| Mancha de contato sob o personagem | Gradiente desenhado em canvas | Próprio |
| Sombras em cascata | `CSM` dos exemplos do three.js | MIT (three.js) |
| Oclusão de ambiente | `GTAOPass` dos exemplos do three.js | MIT (three.js) |
| Névoa física, névoa de vale e água | Shaders próprios (`mundo/visual/atmosfera-cinema.js`) | Próprio |
| Paredões de basalto (malha, material, tálus e plantas) | Gerado por código (`mundo/terreno/paredao-basalto.js`) a partir das bordas KML e das altitudes do DEM | Próprio |
| Traçado do rio do cânion e quedas-d'água | Drenagem D8 calculada por `tools/drenagem_itaimbezinho.py` sobre SRTM 30 m (tiles Terrarium, AWS Open Data) | SRTM: domínio público (NASA/USGS); tiles: Mapzen/Tilezen, com atribuição |
| Relevo a leste do Fortaleza (`data/terrain/fortaleza-leste.*`), onde o SRTM do projeto não cobre | Copernicus DEM GLO-30 (AWS Open Data), recortado por `tools/gera_relevo_fortaleza.py` | Licença Copernicus DEM (uso livre com atribuição): © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved |
| Relevo do Cânion Itaimbezinho em 30 m (`data/terrain/itaimbezinho-30m.*`) | Copernicus DEM GLO-30 (AWS Open Data), recortado por `tools/gera_dem_itaimbezinho.py` | Licença Copernicus DEM (uso livre com atribuição): © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved |
| Relevo do Cânion Fortaleza no jogo (`t3d/src/mundo/dados/relevo-fortaleza.js`) | Amostrado do DEM do projeto por `tools/gera_relevo_fortaleza.py` | SRTM (domínio público) + Copernicus (linha acima) |
| Personagem Pit (corpo, roupa, relevo e animações) | Gerado por código em `tools/pit-modelo` → `assets/personagens/pit.glb`. Ferramentas: glTF-Transform e meshoptimizer (MIT), só no gerador | Próprio |
| Armadura do Pit (malha técnica, 74 placas, luz) | Desenho original gerado por código em `tools/pit-modelo/gera-armadura.mjs` → `assets/personagens/pit-armadura.glb`. Mesmas ferramentas do Pit | Próprio |
| Terreno, rocha e capim | Shaders próprios (`mundo/visual/terreno-cinema.js`) | Próprio |
| Manequim de teste com esqueleto (`assets/personagens/teste/manequim.glb`) | Gerado por código (`tools/manequim-glb/gera.html`), só para `?glbteste=1` | Próprio |
| Cabeça do Pit (malha base, orelhas e expressões) | Malha, alvos e expressões do MakeHuman (http://www.makehumancommunity.org), ajustados neste projeto e exportados em `tools/pit-modelo/dados/rosto-base.json`; pele, barba, sobrancelhas, cílios e capacete gerados por código | CC0 1.0 (malha base); próprio (restante) |
| Carregador GLB e decodificador Meshopt | `GLTFLoader` e `meshopt_decoder` dos exemplos do three.js | MIT (three.js) |

three.js © 2010-2024 three.js authors, licença MIT (https://github.com/mrdoob/three.js/blob/dev/LICENSE).

Assets futuros (modelos GLB de personagens, texturas fotográficas) só entram com licença que permita uso no jogo, listados aqui com autor, link e licença.

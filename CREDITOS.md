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

three.js © 2010-2024 three.js authors, licença MIT (https://github.com/mrdoob/three.js/blob/dev/LICENSE).

Assets futuros (modelos GLB de personagens, texturas fotográficas) só entram com licença que permita uso no jogo, listados aqui com autor, link e licença.

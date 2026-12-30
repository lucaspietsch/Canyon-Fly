# Topógrafo, Cânion Fortaleza: pedido do Lucas (30/12/2026, texto original)

Vista do anexo 2: centro -29.0651839, -49.9786203, escala de 500 m na barra. Os anexos (tela do jogo e imagem de satélite) ficam fora do repositório.

Crie o subagente "topografo" em .claude/agents/ e entregue a ele as correções abaixo. Ele edita só terreno, borda, rios, máscara de vegetação e mapa do jogo, em worktree própria que parta da branch de trabalho atual. O Supervisor avalia; ele não aprova o próprio trabalho.
Anexos: 1) mapa do jogo, com minha posição na seta vermelha; 2) satélite do Cânion Fortaleza.

FASE 0: DIAGNÓSTICO (não altere nada ainda)
1. Localize o Pico da Jararaca em latitude -29.068128, longitude -49.984006. Converta para o jogo e marque.
2. Marque também a seta vermelha do anexo 1 e converta para lat/lon. Se os dois pontos ficarem a mais de 100 m, PARE e me mostre ambos em vista de cima, com os nomes próximos. Não escolha sozinho.
3. Alinhe jogo, DEM e satélite por 5 pontos: vértice do Fortaleza, Pedra do Segredo, ponta da fenda lateral, Mirante do Fortaleza e recebimento da tirolesa. Informe o erro de cada um em metros.
4. Informe a altitude do DEM e a do jogo no Mirante e no Pico.
5. Mostre tudo e espere meu OK.

CORREÇÃO 1: PICO DA JARARACA
- Deve ficar alguns metros ABAIXO do ponto mais alto do Mirante do Fortaleza, nunca acima.
- Valor inicial: 10 m abaixo, em parâmetro ajustável. Se o DEM indicar diferença maior que 20 m, mostre os dois valores e peça minha decisão.
- Modele o pico com cume definido, borda rochosa e queda para o cânion. Não levante só um ponto: ajuste o entorno com transição natural, sem cone, degrau ou platô artificial.
- Preserve as altitudes já aprovadas do Mirante e da tirolesa.
- Coloque o nome "Pico da Jararaca" no mapa.

CORREÇÃO 2: RECEBIMENTO DA TIROLESA
- Remova TODAS as árvores do recebimento e arredores. Elas não existem no local real.
- Use campo nativo baixo, solo exposto e rocha. Zona sem árvores inicial de 60 m em volta e em todo o corredor dos cabos, em parâmetro ajustável.
- Aplique na regra de distribuição, para as árvores não voltarem ao gerar o mapa. Remova também sombras, colisões e impostors órfãos.
- Liste os outros erros visuais encontrados ali, com print, antes de corrigi-los.

CORREÇÃO 3: MATA E CAMPO NO FORTALEZA
- Crie uma máscara com quatro classes: mata, campo, rocha e solo/estrada. Árvore só nasce em "mata"; no campo, apenas capões que existam de fato.
- Use o anexo 2 como referência visual: tons marrons são campo; verde-escuro com textura é mata. Não confunda sombra dos paredões com mata.
- Para gerar a máscara, use fonte aberta (ex.: Sentinel-2 ou MapBiomas), com licença registrada. Não use a imagem do Google como textura nem baixe seus blocos.
- Marque as áreas duvidosas e me pergunte. Vou enviar outro print com o que é mata e o que não é: ele terá prioridade sobre a máscara.

CORREÇÃO 4: RIOS NO MAPA
- No anexo 1, o rio da fenda lateral cruza a borda fora da ponta da fenda e há uma falha no encontro com o principal. Corrija a ligação e o traçado pela drenagem do DEM.
- Troque os segmentos retos por curvas naturais. O rio 3D e o do mapa usam a mesma linha.

VALIDAÇÃO
- Tabela antes/depois: altitude do Pico, do Mirante e a diferença entre eles.
- Testes: Pico abaixo do Mirante; zero árvores na zona do recebimento e no corredor; árvores só na classe "mata"; rio sempre descendo e sem falhas.
- Prints: Pico visto do Mirante, Mirante visto do Pico, recebimento do chão e do alto, e vista de cima ao lado do satélite. Um vídeo curto sobrevoando os três pontos.
- Um commit por correção. Atualize a wiki, gere um novo HTML jogável e não faça merge na main sem meu OK.

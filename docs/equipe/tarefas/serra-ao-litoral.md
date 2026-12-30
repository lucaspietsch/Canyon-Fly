# Da serra ao litoral: pedido do Lucas (30/12/2026, texto original)

Coloque esta tarefa no FIM da fila: comece só depois das anteriores aprovadas. Entregue ao subagente "topografo", com apoio dos agentes de vegetação/fazendas e de desempenho. O Supervisor avalia.
Anexo: vista de um cânion olhando para o litoral, com paredões que não existem na realidade.

FASE 0: DIAGNÓSTICO (não altere nada ainda)
1. Reproduza o print e identifique cada parede solta: objeto, arquivo, função que a gera, posição e altitude da base e do topo.
2. Descubra a causa. Hipóteses a testar: parede criada ao longo de linha de borda errada ou aberta; altura fixa do planalto usada onde o terreno já desceu; área sem DEM; LOD distante do terreno mais baixo que a malha da parede; compressão de distância aplicada ao terreno e não às paredes.
3. Explique também as pontas brancas serrilhadas na borda e a fenda rasa à direita.
4. Gere 5 perfis do DEM, do planalto ao mar: Itaimbezinho > Praia Grande > Torres, Fortaleza > Jacinto Machado > litoral, e mais 3 cânions. Compare com o jogo.
5. Mostre tudo em vista de cima e espere meu OK.

REGRA DO RELEVO
- Sequência obrigatória para leste: planalto > borda > paredão > encosta com mata > vales e morros baixos > planície > litoral > mar em 0 m.
- Depois da borda, a altitude geral só diminui. Morros e contrafortes que existem no DEM permanecem, mas nada volta à altura do planalto.
- Parede só existe onde o DEM tem escarpa: topo colado na borda, base colada no terreno. Proibida parede flutuante, solta, de face única ou sem terreno atrás.
- Corrija o gerador, não apague só os objetos do print.

FORMATO DA ESCARPA
- Nos trechos de paredão profundo: 2/3 superiores verticais em rocha e 1/3 inferior em DIAGONAL, coberto de mata densa.
- Essa parte diagonal é tálus: inclinação de 30 a 45°, irregular, com ravinas, blocos caídos e transição suave para o vale.
- A proporção varia conforme o DEM; não repita o mesmo perfil em toda a serra.
- Rocha no padrão aprovado, com derrames em camadas. Elimine a textura esticada com aparência de madeira.
- Contrafortes cobertos de mata avançam para leste e vão baixando, com vales e rios entre eles.

PLANÍCIE
- Terreno quase plano, com leve caída para o mar e alguns morros isolados.
- Grandes áreas de ARROZ IRRIGADO ao redor de Praia Grande e Jacinto Machado: quadros nivelados, separados por taipas baixas, com canais, estradas de terra e galpões.
- Estágios por quadro, conforme a estação: solo preparado, lâmina d'água refletindo o céu, verde jovem, verde denso, dourado e colhido.
- Perto da câmera, plantas em instancing que balançam ao vento; ao longe, textura com brilho d'água. Garças e marrecas nos quadros alagados.
- Matas ribeirinhas, sítios e as cidades nas posições reais, com volume simples visto do alto. Sem nomes de proprietários.
- Rio Mampituba e afluentes seguem do pé da serra ao mar, sempre descendo.

LITORAL
- Lagoas costeiras, restinga, dunas, faixa de areia e mar.
- Torres na posição real, com seus morros e falésias de rocha junto ao mar, que são exceção à planície.
- Onda, espuma e linha d'água naturais. O horizonte termina no mar, nunca em parede.

ESCALA E DISTÂNCIA
- Altitudes em 1:1. A distância entre a serra e o litoral pode ser reduzida só na planície, por partes, mantendo direção e ordem dos lugares. Não comprima a escarpa.
- Terreno, paredes, rios, estradas e plantas usam a mesma função de conversão.
- Do alto: perspectiva aérea azulada, planície nítida em dia limpo e mar visível. A neblina não serve para esconder erro.

DESEMPENHO E VALIDAÇÃO
- Terreno distante em LOD contínuo, sem fresta, com paredes e terreno trocando de LOD juntos. Perda máxima de 10% do FPS na Média.
- Teste automático em todos os cânions: topo e base de cada parede a menos de 2 m do terreno; nenhuma parede a leste da escarpa fora do DEM; nada acima do planalto; mar em 0 m.
- Em cada cânion, prints da borda olhando para norte, sul, leste e oeste. Repita o ângulo do anexo e mostre antes e depois.
- Vídeo do Pit voando do Itaimbezinho a Praia Grande e Torres, sem corte.
- PILOTO: só o corredor Itaimbezinho > Praia Grande. Espere meu OK para os demais.
- Um commit por etapa, wiki atualizada, novo HTML jogável e sem merge na main sem meu OK.

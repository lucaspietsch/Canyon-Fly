---
name: padrao-visual
description: Padrão visual obrigatório do Canyon Fly. Use SEMPRE que a tarefa criar, mudar, planejar ou avaliar algo que aparece na tela - modelo 3D, material, textura, luz, sombra, céu, clima, cenário, terreno, vegetação, água, construção, veículo, personagem, animal, robô, animação, efeito, partícula, explosão ou câmera - mesmo que o pedido não cite o padrão.
---

# Padrão visual, versão prática

Documento completo, que vale em caso de dúvida: `docs/padrao-visual.md`. O que já existe no jogo: `docs/equipe/auditoria-visual.md`.

## 1. Antes de criar, escreva 5 linhas
Referência real · técnicas que se aplicam · técnicas que não, e por quê · custo em FPS · como vou provar que melhorou.

## 2. Escolha as técnicas pelo que vai fazer
| Vou mexer em | Aplique |
|---|---|
| Rocha, casca, asfalto, tecido, armadura, pele, penas | Normal map e roughness próprio; nada liso de perto |
| Folha, pena, orelha, asa, pele | Luz atravessando contra o sol |
| Capim, flor, pedra, folha, lavoura | Instancing com variação de tamanho, cor e rotação, por bioma, com seed fixa |
| Noite, rua, casa, veículo, robô, nave | Luz só de fonte que existe na cena |
| Água, rua molhada, poça, arroz | Reflexo planar só na superfície principal; nas outras, SSR ou céu |
| Voo, corrida, veículo | Peso e inércia; blur pela velocidade, personagem nítido, HUD fora, com opção de desligar |
| Lugar ou época | A paleta dela: 2027 natural e quente, 2071 contrastada com néon contido, cânions reais, 1950 em sépia |
| Tudo | PBR, oclusão, sombra com a silhueta real, ar entre a câmera e o fundo |

Procedural é proibido em relevo, cânions, rios, estradas reais, centro de Cambará e rostos. As técnicas 9 a 11 estão reservadas: não invente.

## 3. Regras que mais reprovam
- Forma primeiro: nenhum efeito esconde modelo feito de caixas ou esferas.
- Bloom, blur e brilho exagerados são defeito.
- Não desfaça o que já foi aprovado.
- Confira a nitidez e informe resolução interna, pixel ratio e antialiasing.
- Cada técnica tem chave em `t3d/src/visual-config.js`, com valor em baixo, medio e alto. Média é a referência; perda máxima de 10% do FPS.

## 4. Antes de entregar
Passe pela lista do Supervisor em `docs/padrao-visual.md` e entregue as provas: mesmo ângulo antes e depois, de dia e de noite, de perto, de longe e em movimento, FPS medido e, se a técnica for nova, ligada e desligada.

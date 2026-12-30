# Auditoria visual do Canyon Fly (30/12/2026)

Só leitura, feita **pelo código** da branch `fix/estabilidade-e-planicie`. Não houve print novo nem medição de FPS nesta auditoria. Régua: `docs/padrao-visual.md`, nível Média.

**Tem** = existe e está ligado · **Fraco** = existe, mas não chega ao padrão · **Falta** = não existe no código · **—** = não se aplica.

| Parte do jogo | 1 Normal | 2 Céu ilumina | 3 Espalhar | 4 Luz atravessa | 5 Luz com origem | 6 Reflexo planar | 7 Blur | 8 Paleta | 12 Procedural | Base (PBR, oclusão, sombra, ar) |
|---|---|---|---|---|---|---|---|---|---|---|
| Campo e chão | Tem (ruído) | Tem | Tem | Falta no capim | — | — | Falta | Fraco | Fraco: turfeira sem seed | Tem |
| Paredões e pedras | Tem | Tem | Tem | — | — | — | Falta | Fraco | Relevo fino inventado sobre o DEM | Tem |
| Árvores | Fraco: casca lisa | Tem | Tem | Tem | — | — | Falta | Fraco | Tem | Fraco: não projetam sombra real |
| Rios, poços e cascatas | Tem (ondas) | Fraco: cor do céu, sem imagem | — | — | — | Falta | Falta | Fraco | Traçado pelo DEM | Tem |
| Estradas | Fraco: asfalto da cidade | Tem | Tem | — | Fraco | Falta (molhada) | Falta | Fraco | Traçado pelo KML | Tem |
| Centro e vilas | Fraco: fachada pintada | Tem | Fraco | — | Fraco: o poste brilha e não ilumina | Falta | Falta | Fraco | Traçado real; casas a refazer | Fraco: caixas |
| Veículos | Fraco | Tem | — | — | Falta: farol não acende | — | Falta | Fraco | — | Fraco: caixas |
| Pit (modelo novo) | Tem | Tem | — | Fraco: brilho de pele, sem luz através | Fraco: jato azul-violeta | — | Falta | Fraco | Rosto por referência | Tem |
| Outros personagens | Fraco | Tem | Fraco | Falta | — | — | Falta | Fraco | — | Fraco: peças simples |
| Mamíferos | Tem (pelo em relevo) | Tem | — | Falta nas orelhas | — | — | Falta | Fraco | — | Fraco: formas simples |
| Aves e insetos | Falta nas penas | Tem | Tem (andorinhas) | Falta nas asas | — | — | Falta | Fraco | — | Fraco |
| Lendas e chefões | Falta | Tem | — | Falta | Tem | — | Falta | Tem (névoa própria) | — | Fraco |
| Poderes e explosões | — | — | Tem | — | Tem | — | Falta | Tem (verde) | — | Fraco |
| Céu, sol e noite | — | Tem: céu próprio que muda com a hora | — | — | Tem: sol e lua | — | — | Fraco | Estrelas | Tem |
| Anos 1950 | Igual ao presente | Tem | Tem | Tem | Fraco | — | Falta | Tem (sépia) | — | Fraco |
| 2071 | Ainda é só o cenário-base | Tem | Fraco | — | Falta | Falta | Falta | Falta | Falta seed registrada | Fraco |

"Paleta fraca" = hoje existe só o ajuste geral (ACES, sol dourado, sombra azulada) e o sépia de 1950; não há paleta própria por lugar e época.

## Nitidez hoje
| Qualidade | Pixel ratio inicial | Limite | Antialiasing no PC |
|---|---|---|---|
| Baixa | 0,75 | mínimo 0,5 | desligado |
| Média | 1,25 | mínimo 0,75 | ligado |
| Alta | 2 | mínimo 0,75 | ligado |

- O valor nunca passa do pixel ratio da tela: num monitor comum (1), Média e Alta usam 1. O máximo é 2 no PC e 1,5 no celular.
- No modo automático o jogo ajusta a cada 2 s: abaixo de 28 FPS desce 0,25; acima de 52 sobe 0,25.
- **No celular o antialiasing está sempre desligado** e, em aparelho fraco, a imagem começa em 0,75. Motivo registrado no código: leveza. É a causa mais provável de imagem pixelada.
- A oclusão de ambiente é calculada em meia resolução, só na Alta, por custo.
- Onde muda: `t3d/src/desempenho.js`, `t3d/src/resolucao.js` e `t3d/src/trolley3d.js` (linhas 82 a 92 e 1009).

## Conflitos entre o padrão e o jogo de hoje
1. **Baixa pede normal maps**, mas o detalhe fino está desligado na Baixa (`detalhe.ligado: false`).
2. **Média pede tudo**, mas a oclusão na tela, o triplanar e a sombra das casas só existem na Alta.
3. **Céu HDRI × "nenhum arquivo externo"** (`visual-config.js`): hoje o próprio céu do jogo ilumina a cena e muda com a hora. Um HDRI fotográfico seria fixo e pesaria no download.
4. **Procedural proibido em cânions**, mas o relevo fino dos paredões (fraturas, ravinas, derrames) é gerado por código sobre a borda do KML e as alturas do DEM.
5. **Seed fixa:** a turfeira sorteia com `Math.random`, então pode mudar a cada partida.
6. **Propulsores:** o padrão da armadura é verde, mas a luz do jato no voo é azul-violeta (`pit-voo.js:42`).
7. **Chave por técnica:** normal, luz do céu, sombra, oclusão, água e vento têm. Blur, reflexo planar, paleta por lugar e luzes práticas ainda não existem.
8. **Bloom:** não existe no jogo, então não há exagero a corrigir.

## As 10 melhorias de maior impacto e menor custo
Custos são estimativas; cada uma precisa de medição na sua leva.

| # | Melhoria | Por quê | Custo em FPS |
|---|---|---|---|
| 1 | Sombra das árvores próximas com a silhueta da copa | Hoje nenhuma árvore projeta sombra; o campo parece recortado | Médio |
| 2 | Luz real nos postes mais próximos (poucas por vez) e poça de luz nos demais | O poste brilha e não ilumina o chão | Baixo |
| 3 | Farol e lanterna dos veículos acendendo à noite | Regra 5; só troca de material e feixe curto | Muito baixo |
| 4 | Paleta por lugar e época no fim do shader, pelo mesmo caminho do sépia | Uma mudança alcança o jogo inteiro | Muito baixo |
| 5 | Luz atravessando o capim, igual à das folhas | O capim ocupa boa parte da tela | Muito baixo |
| 6 | Antialiasing leve no celular e início em 1 nos aparelhos médios | Tira o serrilhado | Baixo a médio |
| 7 | Normal map na Baixa, só no detalhe de perto | Cumpre o padrão no celular | Baixo |
| 8 | Normal map na casca, no asfalto e nas fachadas | São as superfícies lisas mais vistas de perto | Baixo |
| 9 | Jato do Pit em verde, proporcional ao empuxo | Coerência com a armadura | Nenhum |
| 10 | Seed fixa na turfeira e registro das seeds | Cenário igual em toda partida e prints comparáveis | Nenhum |

Ficam para depois, por custo maior: reflexo planar, blur por velocidade e refazer casas, carros e personagens feitos de peças simples. Este último é o de maior impacto de todos, mas já está na fila.

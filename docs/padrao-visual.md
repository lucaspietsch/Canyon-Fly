# Padrão visual permanente do Canyon Fly

Definido pelo Lucas em 30/12/2026. Vale para toda edição e toda criação nova, de qualquer agente. **Este é o único lugar das regras visuais:** se outro documento disser algo diferente, vale este. Resumo de uso: `.claude/skills/padrao-visual/SKILL.md`. Estado atual do jogo: `docs/equipe/auditoria-visual.md`.

## Técnicas e onde usar
1. **Normal maps:** volume em penas, rocha, casca, tecido, pele, armadura e asfalto. Nada de superfície lisa vista de perto.
2. **Céu HDRI:** o céu ilumina a cena e aparece nos reflexos, coerente com hora, clima e posição do sol.
3. **Instance scattering:** capim, flores, pedras, folhas e lavouras aos milhares, com variação de tamanho, cor e rotação, seguindo os biomas.
4. **Subsurface scattering:** luz atravessando folhas, penas, orelhas, pele e asas contra o sol.
5. **Practical lights:** a luz da noite vem de fontes que existem na cena (postes, janelas, faróis, vitrines, armadura, nave). Nada iluminado sem origem.
6. **Planar reflection:** rua molhada, lagos, arroz alagado e poças. Só na superfície principal da vista; nas outras, SSR ou reflexo do céu.
7. **Motion blur:** proporcional à velocidade, com o personagem nítido, HUD fora do efeito e opção de desligar.
8. **Color grade:** uma paleta por época e lugar. 2027 natural e quente; 2071 mais contrastada, com néon contido; cânions fiéis ao real.
9. *Reservado.* O Lucas enviará depois. Não invente.
10. *Reservado.* O Lucas enviará depois. Não invente.
11. *Reservado.* O Lucas enviará depois. Não invente.
12. **Geração procedural:** com seed fixa e registrada. Permitida em vegetação, pedras, bairros novos de 2071 e multidões. **Proibida** em relevo, cânions, rios, estradas reais, centro de Cambará e rostos, que seguem dados e referências.

**Base, sempre presente:** PBR com roughness correto, oclusão de ambiente, sombras suaves com a silhueta real do objeto, dispersão atmosférica e partículas iluminadas.

## Regras de ouro
- Forma primeiro, efeito depois. Nenhum efeito esconde modelo feito de caixas ou esferas.
- Fidelidade acima de enfeite: o real da região sempre vence.
- Só use a técnica onde ela melhora a imagem. Bloom, blur e brilho exagerados são defeito.
- Movimento conta como realismo: peso, inércia e articulação correta.
- Não desfaça o que já foi aprovado.
- Verifique a nitidez: resolução interna, pixel ratio e antialiasing. Imagem pixelada anula todo o resto. Informe o valor atual e o motivo dele.

## Qualidade
| Nível | O que tem |
|---|---|
| Baixa | Normal maps, sombras simples, scattering reduzido, sem reflexo planar nem blur |
| Média | Tudo, em custo moderado. É a referência de aprovação |
| Alta | Densidade, reflexos e sombras completos |

- Cada técnica tem chave própria em `t3d/src/visual-config.js`, para ligar e desligar. Técnica nova entra lá, com valor nos três níveis.
- Perda máxima de 10% do FPS por leva na Média.

## Antes de criar, responda em 5 linhas
1. Qual a referência real?
2. Quais técnicas se aplicam?
3. Quais não, e por quê?
4. Quanto custa em FPS?
5. Como vou provar que melhorou?

## Lista do Supervisor (reprova se faltar algo)
- [ ] Antes e depois no mesmo ângulo, de dia e de noite
- [ ] De perto, de longe e em movimento
- [ ] Técnicas aplicáveis usadas, com as ausentes justificadas
- [ ] Toda luz tem origem e toda sombra combina com a forma
- [ ] Sem repetição visível, plástico, flutuação ou serrilhado
- [ ] Fiel à referência e às decisões da wiki
- [ ] FPS medido
- [ ] Print comparando com cada técnica ligada e desligada, quando ela for nova

## Decisões já aprovadas que este padrão preserva
Relevo pelo DEM e KML; rosto do Pit; armadura verde oliva; explosões verde fosforescente; biomas, luz, atmosfera e clima atuais; anos 1950 em sépia; no máximo 3 clarões de tela cheia por segundo e opção de efeito reduzido.

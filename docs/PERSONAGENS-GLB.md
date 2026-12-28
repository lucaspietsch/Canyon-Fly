# Personagens com esqueleto (GLB): especificação dos arquivos

Etapa 4 do plano visual "cinema". O jogo já sabe carregar e animar personagens com esqueleto.
O módulo é `t3d/src/mundo/personagens/avatar-glb.js` e a configuração fica em `t3d/src/visual-config.js`, em `PERSONAGENS_GLB` e `ANIM_GLB`.

Um personagem só troca de visual quando duas coisas acontecem juntas:
1. O arquivo existe.
2. Há uma entrada para ele em `PERSONAGENS_GLB`.

Sem isso, ele continua com o boneco atual, e missões, poderes, transformações e saves seguem iguais.

**Por que arquivo e não código:** gente realista (pele, rosto, cabelo, roupa com caimento) não se faz com cilindros e esferas no código. Precisa de modelo esculpido, texturizado e com esqueleto, feito numa ferramenta 3D ou comprado ou licenciado.

## Pit (piloto, já no jogo)

`assets/personagens/pit.glb` é gerado por código em `tools/pit-modelo` (sem modelo nem textura de terceiros):
- `anatomia.mjs`: formas do corpo, rosto, roupa e equipamento como volumes (campos de distância), que viram superfície contínua;
- `esqueleto.mjs`: 24 ossos, pesos por posição e os 6 clipes (a duração do passo sai da passada, para o pé não patinar);
- `gera.mjs`: cores, relevo fino, 3 níveis de detalhe (55 mil, 16 mil e 6 mil triângulos) e o arquivo final;
- `estudio.html`: visualizador, aberto pelo servidor na raiz do repositório.

Para refazer: `cd tools/pit-modelo && npm install && ln -sfn ../../../t3d/node_modules/three node_modules/three && npm run gera`.

Continuam com o corpo anterior: a armadura e o voo do Pit, o operador na tirolesa e o Pit que acompanha as missões do Dia 1.
Para desligar o piloto, apague a linha `pit` de `PERSONAGENS_GLB` em `t3d/src/visual-config.js`.

## Teste do caminho

Abra o jogo com `?glbteste=1` no link. O Pit vira um **manequim cinza com capa**. Ele não é arte final; serve só para provar o caminho completo:
- carregamento;
- esqueleto e animações;
- IK dos pés;
- respiração;
- cabeça acompanhando a câmera;
- capa reagindo ao vento.

O manequim é gerado por código em `tools/manequim-glb/gera.html` e fica em `assets/personagens/teste/manequim.glb`.

## Um arquivo por personagem

Coloque os arquivos em `assets/personagens/<id>.glb`, onde `<id>` é `pit`, `diully`, `gauderio`, `kauling`, `mary`, `carlao`, `jackao`, `mohr`, `krig`, `sepe`, `tupa` ou `atiara`. Depois acrescente em `PERSONAGENS_GLB`:

```js
pit: { arquivo: "assets/personagens/pit.glb", alturaM: 1.78 }
```

### Requisitos do arquivo

**Formato**
- glTF 2.0 binário (`.glb`). Compressão Meshopt é aceita (`gltfpack -cc`).
- FBX não: converta no Blender (Arquivo, Exportar, glTF 2.0).

**Unidade e pose**
- 1 unidade = 1 metro, Y para cima, personagem olhando para +Z.
- Pose de repouso em T ou A.
- Pés no chão (y = 0).

**Esqueleto**
- Humanoide com nomes do Mixamo: `Hips`, `Spine`, `Spine1`, `Spine2`, `Neck`, `Head`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `LeftToeBase`, os equivalentes `Right…`, braços `LeftShoulder`, `LeftArm`, `LeftForeArm` e `LeftHand`.
- O prefixo `mixamorig:` é aceito. Nomes do Rigify/Unreal (`pelvis`, `thigh_l`, `calf_l`, `foot_l`) também.

**Ossos de roupa e cabelo**
- Ossos extras cujo nome contenha `cloth`, `saia`, `capa`, `poncho`, `cabelo`, `hair`, `lenco` ou `alca` viram molas.
- Eles balançam com o vento do jogo e com o movimento. Use cadeias de 2 a 4 ossos.

**Malha**
- Uma malha com pele (skinned), até 4 ossos por vértice.
- Até 30 mil triângulos.
- LODs opcionais na mesma cena, com nomes terminando em `_LOD1` (~8 mil) e `_LOD2` (~3 mil). Eles trocam a 25 m e a 70 m.

**Materiais e texturas**
- Materiais PBR do glTF: baseColor, normal, ORM (oclusão, rugosidade, metal), 2048 px no máximo (1024 no celular, na Etapa 7).
- O **nome do material** define o acabamento extra:

  | Nome contém | Acabamento |
  |---|---|
  | `pele`, `skin` ou `rosto` | Pele com brilho avermelhado e especular baixo |
  | `olho`, `eye` ou `cornea` | Córnea com verniz |
  | `cabelo`, `hair`, `barba` ou `sobrancelha` | Anisotropia; mechas em cartões com alpha |
  | `roupa`, `tecido`, `cloth`, `camisa`, `calca`, `jaqueta` ou `poncho` | Brilho de fibra (sheen) |
  | Qualquer outro | Mantém o material do arquivo |

### Animações (clipes no mesmo arquivo)

O nome do clipe é procurado primeiro exato e depois por "contém":

| Estado do jogo | Nome do clipe | Observação |
|---|---|---|
| parado | `Idle` | Com respiração leve; o jogo acrescenta mais respiração depois de correr |
| andar | `Walk` | Ciclo no lugar (sem andar para frente), passo a ~2,2 m/s |
| correr | `Run` | Ciclo no lugar, ~6 m/s |
| pulo | `Jump` | Toca uma vez |
| queda | `Fall` | Em loop |
| pouso | `Land` | Toca uma vez ao tocar o chão |
| voo do Pit | `Fly_Idle`, `Fly_Forward`, `Fly_Fast` | Em pé, diagonal e horizontal (Mach) |

- Clipes **sem deslocamento da raiz** ("in place"): quem move o personagem é a física do jogo.
- A velocidade do clipe é ajustada à velocidade real, então o pé não desliza.

### Feito pelo jogo, não precisa estar no arquivo

- Transição suave entre os clipes.
- Velocidade dos passos casada com o deslocamento.
- Respiração.
- Cabeça seguindo a câmera.
- IK de duas articulações nas pernas: pé assenta em degrau e rampa até 35 cm, e o quadril desce junto.
- Roupa e cabelo com mola e vento.
- Sombra projetada e recebida.

## De onde tirar os modelos (com licença)

1. **Fazer no Blender:** licença própria, o melhor caminho para personagens com identidade. Para o esqueleto, use o Rigify ou envie ao Mixamo.
2. **Gerador de corpo com licença livre:** MakeHuman (saídas CC0) ou o Human Generator do Blender (verifique a licença da versão). Depois rigging e animações.
3. **Animações do Mixamo** (Adobe): uso em jogos permitido sem royalties pelos termos da Adobe. Não redistribua os arquivos crus fora do jogo.
4. **Lojas** (Sketchfab, CGTrader, Fab): só com licença que permita uso em jogo. Registre autor, link e licença em `CREDITOS.md`.

**Regras do projeto**
- Não copiar personagens ou veículos de outros jogos ou filmes.
- Pessoas reais só com autorização.
- Todo arquivo novo vai listado em `CREDITOS.md`.

## Ainda não coberto

- **Transformações:** a armadura do Pit e as formas de poder precisam de um GLB próprio, por exemplo `pit-armadura.glb`. Enquanto não houver, com GLB o corpo antigo (inclusive a armadura) fica escondido.
- **Rosto:** expressões faciais e fala (morph targets) não estão no plano.
- **NPCs das multidões:** continuam instanciados. Personagens GLB para NPC exigem um caminho próprio, com instâncias e animação na GPU, por desempenho.

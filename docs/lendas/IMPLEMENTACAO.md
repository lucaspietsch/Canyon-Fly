# Lendas da serra — implementação integrada

Base: `integracao/cidade-e-codex` em `401c767`. Esta entrega fica em branches de trabalho; não altera `main` nem a publicação que o Claude está fazendo.

## Arquitetura reaproveitada

- NPCs: hotspots de `cen.hotspots`, ação E e modelos de gaúchos existentes.
- Missões: `data/missoes/lendas.js` acrescenta seis missões ao registro atual. As cenas usam o mesmo diretor, painéis, escolhas, objetivos, cancelamento e save de missões. Apenas as lendas novas respeitam seus pré-requisitos no modo livre; as missões anteriores mantêm seu comportamento.
- Horário: o calendário, o dia da semana e a iluminação da lua continuam em `ciclo.js`. `luaCheia()` desloca a fase do ciclo astronômico existente. As condições usam `moonFrac`, a fração iluminada, e não a idade normalizada da lua.
- Combate: chefões entram no registro de alvos existente. Seus valores de vida e fraquezas não passam pela conversão antiga que atribuía 600 de vida a todo chefão. Balas de prata de Gaudério continuam funcionando nos alvos antigos e dão dano dobrado no novo selvagem.
- Modelos: Lobisomem, Gritador, Boitatá e Anhangá reaproveitam os modelos anteriores. Durante o encontro, a IA antiga da Olaria é suspensa e as árvores permanecem. A forma tatu existe somente no novo encontro de Anhangá; não substitui o lobisomem no elenco da floresta.
- Trilha: usa as faixas existentes de terror, Boitatá e Anhangá. A atenuação temporária não modifica o volume salvo pelo jogador.
- Saves: `canyonfly:lendas:v1` é aditivo. Inventário, causos, escolhas, respeito, marca, moedas e mudas ficam separados dos saves antigos. O diretor continua salvando a missão/etapa. Ao recarregar, a cena da etapa recomeça; a luta em andamento não é serializada quadro a quadro.

## Como jogar

1. Entre na Vila Santana de **1950**. Use **Caderno de Lendas → Marcar Roda de Causos** para encontrá-la perto do salão paroquial.
2. Entre **20h e 23h**, aproxime-se de um participante e pressione **E**. E também passa cada frase. Há 19 causos nos quatro grupos.
3. Depois dos causos de um grupo, abra **Missões** no caderno ou use **O**, o atalho atual do jogo. As lendas aparecem no mesmo painel das missões existentes.
4. O lobo voltou: Honório, medalha, tocha na Capela Santa Ana, espera da lua cheia, pegadas e encontro na Olaria. E, de perto, usa a tocha contra o selvagem.
5. Sete encruzilhadas: exclusiva de Gaudério; transformação existente, rota com prazo de oito minutos, encontro na quinta passagem e escolha sobre Bento Ramires. A rota usa cruzamentos reais das ruas carregadas; se houver apenas seis, retorna ao primeiro na sétima passagem. Não inventa outro cruzamento no mapa.
6. A viração: pegue o lampião, encontre e escolte o tropeiro. Na volta, escolha silêncio ou responda ao eco três vezes dentro das janelas de dez segundos. Depois do duelo, escolha o tesouro ou a cruz da mãe.
7. Fogo na serra: siga as luzes, resolva o acampamento e apague os focos com E ou o botão Ação da lenda. A barra é de **fúria**, e armas não a reduzem. O banhado protege dos ataques. Os últimos três focos só podem ser apagados quando a fúria chega a 30%.
8. A sombra branca: siga as pegadas reais, decida sobre as armadilhas, encontre a criança e enfrente Anhangá. Animais soltos reduzem a vida inicial do encontro.
9. Trovão sobre o capão: exclusiva de Tupã; liberte os cinco moradores com raios, enfrente a versão mais forte e escolha expulsão ou pacto.

### Comandos sem conflito

- **G**: gritar com personagens que não usam G para outra habilidade.
- **Shift+G**: gritar com qualquer personagem. O voo de Pit e a prata de Gaudério continuam em G.
- **E**: ações locais, tocha, apagamento de fogo, avançar diálogo e escapar do agarrão.
- **Shift+R**: faro do Gaudério em forma de lobo, seis segundos.
- **Shift+Espaço**: salto longo do Gaudério em forma de lobo.
- No toque: botões Gritar e Ação da lenda; Faro e Salto longo aparecem na forma lupina.
- Recompensas utilizáveis no caderno: crucifixo, galho branco, muda, Lua Cheia, Malacara e Chuva de Tupã, quando obtidos.
- Caderno → **Reduzir brilho e clarões** salva a preferência. Clareamento gradual; sem intermitência rápida no efeito novo.

### Atalhos de teste

Abra **F3** e depois:

| Atalho | Destino |
|---|---|
| Ctrl+Shift+1 | Roda de Causos, 21h |
| Ctrl+Shift+2 | Lobisomem, meia-noite de lua cheia |
| Ctrl+Shift+3 | Gritador, serração |
| Ctrl+Shift+4 | Boitatá |
| Ctrl+Shift+5 | Anhangá |

O atalho do Boitatá inicia apenas a criatura; para testar os focos e o banhado, inicie **Fogo na serra**. Os testes de combate podem ser chamados pelo console `ctl.mundo.lendas.chefes`, sem editar saves. `ctl.mundo.lendas.esperaNoite()` prepara sexta à meia-noite e lua cheia. `ctl.mundo.lendas.tempestade = 15` inicia chuva por 15 segundos.

## NPCs e adaptações

| Pedido | Implementação |
|---|---|
| Seu Anselmo | Reutiliza o morador histórico existente. Também conta os causos do poncho cinza. |
| Seu Honório | Reutiliza o bolicheiro da vila nova do Claude. |
| Gaúcho de poncho marrom | Joaquim, morador existente de Santana. |
| Lenhadores | Lauro, ferreiro da vila, conta esses relatos como equivalente local. As frentes de corte continuam dependendo dos locais reais definidos para a extração. |
| Vigia do pavilhão | Representação simples do narrador já existente no hotspot do pavilhão. |
| Dona Lurdes | Representação de moradora de 1950 junto à roda; não move o NPC de 2026 para o passado. |
| Seu Teodoro | Novo sacristão simples, conforme permitido no pedido. |

A reunião reposiciona moradores disponíveis; os representantes adicionais só aparecem quando a roda está ativa. Ao sair, os habitantes retomam suas rotinas anteriores.

## Novo chefão por dados

Adicione um JSON em `data/chefoes/` e execute `npm run build` em `t3d`. O script `chefoes-build.mjs` valida e gera o registro automaticamente. Não edite o arquivo gerado `index.js`.

Campos: `id`, `nome`, `modelo` (opcional: lobisomem, gritador, boitata ou anhanga), `vida`, `barra`, `aparece`, `arena`, `musica`, `fraquezas`, `resistencias`, `fases`, `final`. Cada fase tem `acima` (fração de vida), ataques com aviso, preparo, alcance, dano e recarga; também pode ter `evento`, acionado por `chefes.evento(nome)`. Mecânicas inéditas ainda exigem comportamento novo; os JSONs permitem combinar os comportamentos implementados.

Eventos de integração ambiental: `M.missoes.emite('natureza:caca', {femea, filhote})`, `natureza:araucaria`, `natureza:incendio`, `natureza:muda`, `natureza:apaga`, `natureza:solta`. As missões novas emitem os eventos de conservação. O jogo atual não oferece uma ação geral de abater fêmeas/filhotes ou derrubar árvores pelo jogador; por isso não se atribui ao jogador a extração feita por NPCs.

## Desempenho e limites desta versão

- Buffer ambiental fixo de 96 pontos, sem segunda câmera para reflexos; o banhado usa representação simplificada.
- Modelos carregados ao iniciar o encontro; uma aparição/chefão por vez. Silhuetas falsas de Anhangá compartilham geometria.
- Faro limitado a oito marcadores; Olhos da Mata guia até um veado ferido e um ninho; três falsos cervos; tempestade de duração limitada.
- A abertura de Gaudério trava o controle por dois segundos, enquadra a lua e inclina o personagem antes da transformação. As demais aberturas e finais usam os diálogos do diretor atual; podem receber direção cinematográfica adicional.
- O susto do Gaudério usa direção do olhar e visibilidade pelos colisores; seis bloqueios com tochas são reaproveitados e removidos ao cancelar. A furtividade do acampamento usa os mesmos obstáculos simplificados. Anhangá chama dois animais que empurram sem ferir. Não há navegação sofisticada de multidões ou verificação de oclusão por cada triângulo do cenário.
- Fogo, névoa, reflexo e montaria espectral têm representação leve. A missão pode ser jogada e suas escolhas são persistidas; há espaço para refinar essas apresentações.
- Os testes automatizados validam regras e integração, não desempenho em um notebook/celular físico. Não há promessa de FPS sem medição no aparelho.

## Verificação

```sh
cd t3d
npm ci --cache /tmp/canyon-npm-cache
npm run build
npm test
# Em outro terminal, na raiz do repositório:
python -m http.server 8065 --bind 0.0.0.0
# Dentro de t3d:
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium node test/browser/lendas-game.cjs
node test/browser/chefoes-regressao.cjs
```

O teste de navegador usa o jogo e o diretor reais. Movimentos, acertos e deslocamento do acompanhante são controlados para verificar etapas, escolhas e recompensas de modo determinístico. Ele não substitui uma partida manual para avaliar dificuldade, navegação, animação e tempo de escolta.

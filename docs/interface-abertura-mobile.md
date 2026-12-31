# Abertura e HUD mobile

A abertura usa uma ilustração conceitual própria do cânion com Pit, otimizada em WebP (~187 KiB), e marca/menu em HTML, CSS e SVG. A imagem é arte da abertura; o cenário jogável continua sendo renderizado pelo Three.js. A cena 3D só é montada depois de Jogar ou Continuar.

- **Jogar:** prepara o mundo e abre a escolha de personagem, preservando os saves existentes.
- **Continuar:** fica disponível quando existe progresso de missões válido neste navegador; utiliza a restauração existente e mantém a escolha de personagem.
- **Configurações:** resolução até 20%, identificação/troca de controles por toque ou teclado e acesso à música/volume. O editor livre da HUD continua dentro do menu do jogo.
- **Créditos:** ambientação e faixa de abertura. O indicador de salvamento descreve o armazenamento local efetivamente existente.
- **Sair:** pausa a música e informa que a aba pode ser fechada. Voltar ao menu retoma o áudio após o toque.

O carregamento combina progresso da transferência do pacote (0–70%) com etapas reais: montagem da cena, dados de terreno, preparação dos personagens e controles, quadros renderizados e escolha de personagem. A tela permanece acima do cenário até essa preparação terminar. Falhas oferecem uma tentativa nova, sem apagar o progresso.

A faixa antiga `audio/ambiente.mp3` foi substituída por `audio/canyon-drift.mp3`, mantendo o identificador interno `ambiente` para compatibilidade com as cenas. Canyon Drift inicia a abertura e o rodízio do cenário. A música só é carregada após interação; volume, silenciamento, atenuação e músicas de cenas especiais continuam funcionando.

Os controles mobile mantêm os arcos, joystick analógico ampliado, SVG próprios, feedback de toque, recarga, modos terrestre/aéreo, multitoque e editor de posição/tamanho/transparência. O velocímetro acompanha a identidade grafite, dourado e ciano e usa brilho estático. Os layouts personalizados na chave `canyonfly:hud-mobile:v2` são preservados.

Código visual: `jogo/abertura.css`, `jogo/abertura.js`, `t3d/src/mobile-visual.js`. Inicialização existente: `index.html`. Gerar HTML com os recursos embutidos:

```sh
node tools/gerar-html-jogavel.cjs /caminho/Canyon-Fly-jogavel.html
```

Validação da abertura em 1366×768, 844×390, 568×320, 390×844 e 320×568: dimensões e limites dos botões, ações dos menus, resolução persistente, música real, sair/retornar, checkpoint e passagem pelo carregamento. Os testes existentes da HUD verificam arcos, pressão contínua, multitoque, habilidades e editor interativo. Testes em navegador usam Chromium com emulação de toque.

## Dois jeitos de começar (31/12/2026)
**Jogar** entra direto no modo missão (hoje, o Dia 1), com o Pit, o objetivo sempre na tela e sem os pontos de início das outras missões. Com progresso salvo, pergunta entre continuar, começar do zero (com confirmação) ou ir para o mundo livre. **Escolher Personagem** abre a tela de sempre. **Continuar** volta ao lugar salvo.

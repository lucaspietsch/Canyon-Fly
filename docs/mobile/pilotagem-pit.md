# Pilotagem e HUD de Pit — 2 de dezembro de 2026

Implementação sobre o motor existente, sem recriar o mundo ou substituir poderes.

## Uso

Pit começa humano em nova partida. Transformar (J) mantém a transformação existente. Voar (G) prepara os propulsores, acende os jatos e sobe até 30 m acima do apoio inicial; Pousar ocupa o mesmo controle e mantém as verificações de terreno firme do jogo.

Acelerar usa propulsão normal progressiva (90 m/s; 150 m/s em corrida). Turbo 3× no mobile prepara/desprepara Mach 3: o mesmo acelerador muda nome, SVG e cor. No teclado E continua sustentado, junto com Espaço. O máximo horizontal de alta velocidade continua em 4.000 km/h. A componente vertical é limitada a 400 km/h (111,111 m/s), inclusive durante a decolagem; a aproximação da altura alvo reduz a velocidade sem ultrapassagem.

No mobile, o joystick no chão mantém o movimento analógico. No ar, esquerda/direita giram; puxar sobe, empurrar desce. Em movimento controla pitch e curvas com roll. Quanto maior a velocidade, menor a velocidade angular. Soltar o acelerador desacelera, estabiliza e permite pairar automaticamente. Os atalhos W/S permanecem; seus controles visuais são opcionais em Botões disponíveis > HUD aérea. Pairar independente foi removido.

Ataques abre/fecha quatro poderes radiais existentes, sem limpar dedos ativos ou interromper o voo: invocar/lançar holograma/enxame, trocar holograma, hackear e parar tempo. As demais variantes continuam acessíveis pela seleção de holograma original. Não foram criados ataques novos.

Menu > Configurações > Controles · Pilotagem aérea permite inverter o eixo, mudar sensibilidades vertical/horizontal/de curvas, zona morta e suavização. O mesmo painel aparece ao selecionar o joystick no editor. No editor, salvar/cancelar/desfazer/refazer abrangem as preferências; Testar HUD usa o rascunho. A chave de layout v2 e personalizações explícitas anteriores são mantidas; a pilotagem usa canyonfly:pilotagem:v1. Missões e carteira não são regravadas por essa atualização. O salvamento atual de missões não contém forma/voo para restaurar.

## Arquivos e funções

- `t3d/src/pilotagem.js`: `pilota`, saneamento/persistência e painel de configuração; funções puras de manche, pitch/yaw/roll, zona morta e curvas.
- `t3d/src/andar.js`: `passo`, entrada aérea contextual, integração de altitude e joystick; `atualizaPadMobile`, agrupamento e mudança de estágio sem reconstruir controles pressionados.
- `t3d/src/mobile-acoes.js`: ações contextuais e disponibilidade opcional; `mobile-layout.js`: distribuição responsiva/radial; `mobile-visual.js`: SVG Mach 3/espadas e cores/feedback; `mobile-menu.js` e `ajustes-jogador.js`: configurações acessíveis.
- `t3d/src/mobile-hud.js`: controles novos registrados no editor, minimapa reposicionável, grupos seguem seu botão quando não individualmente posicionados, preferências do joystick e persistência.
- `t3d/src/mundo/poderes/pit-mobilidade.js`: `voo`, `altura`, estágios de decolagem, `preparaTurbo`, velocidade horizontal/vertical, intervenção e estabilização.
- `t3d/src/mundo/personagens/transformacao.js`: escolha inicial humana; transformação manual original mantida.
- `t3d/src/mundo/poderes/pit-voo.js`: pose de pilotagem, energia/anel de ignição em pool, potência progressiva dos jatos e velocímetro por deslocamento físico em três eixos.
- `t3d/src/mundo/minimapa.js`: rumo horizontal suavizado, seta fixa à frente, N/S/L/O; pontos de interesse originais preservados.
- `t3d/src/mundo/poderes/pit-colisao.js` e `terreno/campos.js`: varredura também considera árvores instanciadas identificadas; teto sólido coberto pelos testes.
- `t3d/src/mundo/poderes/pit-eventos.js` e `pit.js`: eventos de áudio para inicialização, ignição, decolagem, voo, aceleração, turbo, Mach 3, choque, desaceleração, pouso, transformações, holograma e ataques. Não adicionam sons.

## Integração futura de áudio

`ctl.mundo.poderes.pit.mobilidade.eventos.assina(fn)` retorna função para desligar a assinatura. Também há `window` CustomEvent `canyonfly:pit-audio`. Transições contínuas emitem `<estado>:fim` antes do próximo estado; estados repetidos não reiniciam o som. `eventos.continuo` fornece velocidade em m/s, potência, estágio e voo. Um integrador pode manter uma única fonte de áudio contínua e modular ganho/frequência sem criar cópias a cada quadro. Os arquivos oficiais permanecem por integrar.

## Verificação

Suíte Node completa: física, ignição antes de subir, aproximação de 30 m, subida acelerada, teto vertical de 400 km/h independente dos 4.000 horizontais, intervenção, altitude absoluta ao cruzar cânion, W/S e A/D, limites e pouso, inversão, diagonais, curvas lentas/rápidas, estabilização, preferências, começo humano, captura independente de ponteiros, tetos/árvores e emissão de áudio sem duplicação. Layouts calculados para 844×390, 568×320, 667×375, 915×412, 1024×768, 390×844 e 320×568, com controles padrão e painel de ataques aberto.

169 testes aprovados. `index.html` e `data/poderes.js` também atualizam a explicação dos atalhos. Build esbuild realizado. Os dois avisos preexistentes de chaves duplicadas `ceu`/`zq` continuam.

A conferência visual em navegador e o teste em aparelhos iOS/Android não foram realizados nesta sessão: a infraestrutura de navegador do ambiente não está disponível. O teste de multitoque automatizado usa Pointer Events simulados no módulo de entrada; não substitui teste em dispositivo. Não há garantia de aprovação desses critérios físicos até essa conferência.

# CanyonFly — áudio oficial do Pit

Atualização de 2 de dezembro de 2026. Os 33 originais foram identificados, cadastrados e ligados aos estados existentes. Não há arquivos ausentes ou incompatíveis na biblioteca recebida. Isto não significa que houve escuta ou teste em aparelhos: a validação realizada é descrita ao final.

## Como acessar

No jogo: **Menu → Configurações → Áudio**. Há silêncio geral e volumes de música, propulsores, voo, aceleração, Mach 3, barreira do som, transformações, poderes, enxame, microdrones, hacking, ambiente, entidades/veículos e interface. Reverberação, intensidade dinâmica e velocidade de referência do som também são ajustáveis. Os controles alteram a mixagem durante a partida e são persistidos em `canyonfly:audio:v1`; o volume anterior da música é migrado. O silêncio próprio da música continua independente do silêncio geral.

Para testar sem executar poderes: **Áudio → Avançado e diagnóstico → Testar os 33 áudios**. A tabela mostra nome real, formato, duração, estado de carga e categoria, com Reproduzir/Pausar/Parar, loop e volume individual persistido. O cabeçalho informa vozes ativas, ambiente e memória do cache. Fechar interrompe somente os testes. Nenhum botão permanente foi acrescentado à HUD.

## Biblioteca e correspondência

Todos são MP3 estéreo, 48.000 Hz, identificados pelo conteúdo por FFprobe. Os arquivos 21, 23 e 25 chegaram sem extensão: os nomes e bytes foram preservados. O motor usa fetch + decodeAudioData, sem depender da extensão; o HTML os embute com MIME audio/mpeg. O catálogo JSON inclui SHA-256, tamanho, pico e média dBFS de cada original.

| Nº | Nome real | Duração (s) | Formato | Uso / evento |
|---|---|---:|---|---|
| 01 | 01 — Inicialização dos propulsores.mp3 | 4.512 | mp3 | propulsores:inicializacao; entrada real em preparação |
| 02 | 02 — Ignição dos jatos.mp3 | 3.504 | mp3 | jatos:ignicao; mudança de fase |
| 03 | 03 — Decolagem vertical até 30 metros.mp3 | 6.000 | mp3 | decolagem; início da elevação |
| 04 | 04 — Voo estacionário.mp3 | 12.000 | mp3 | voo estacionário / aproximação, com saída ao contato |
| 05 | 05 — Voo normal.mp3 | 12.000 | mp3 | deslocamento efetivo acima de 2 m/s, sem aceleração sustentada |
| 06 | 06 — Pressionar Acelerar.mp3 | 4.008 | mp3 | borda de entrada de ACELERAR, uma vez por pressão |
| 07 | 07 — Aceleração contínua.mp3 | 10.008 | mp3 | ACELERAR sustentado sem estágio Mach 3 |
| 08 | 08 — Ativação do Turbo 3×.mp3 | 3.504 | mp3 | turbo3x: ativo; preparação, sem executar Mach 3 |
| 09 | 09 — Ativação do Mach 3.mp3 | 4.992 | mp3 | entrada efetiva na propulsão Mach 3 (Turbo + ACELERAR) |
| 10 | 10 — Rompimento da barreira do som.mp3 | 4.512 | mp3 | deslocamento 3D cruza velocidadeSom (343 m/s por padrão); histerese de 15 m/s |
| 11 | 11 — Mach 3 contínuo.mp3 | 12.000 | mp3 | propulsão Mach 3 sustentada |
| 12 | 12 — Desativação do Mach 3.mp3 | 4.992 | mp3 | saída da propulsão Mach 3 |
| 13 | 13 — Subida durante o voo.mp3 | 4.008 | mp3 | trajetória vertical ascendente acima de 3 m/s |
| 14 | 14 — Subida de alta velocidade em Mach 3.mp3 | 4.992 | mp3 | subida acelerada em estágio Mach 3, inclusive durante decolagem |
| 15 | 15 — Mergulho em direção ao solo.mp3 | 4.008 | mp3 | trajetória descendente abaixo de −4 m/s |
| 16 | 16 — Curvas aéreas.mp3 | 4.008 | mp3 | entrada de curva real para esquerda/direita; velocidade >4 m/s e giro >0,6 rad/s |
| 17 | 17 — Estabilização aérea.mp3 | 3.504 | mp3 | entrada em pairar / recuperação estável após manobra |
| 18 | 18 — Aproximação do solo.mp3 | 6.000 | mp3 | pouso aceito pela mecânica; não em solicitação recusada |
| 19 | 19 — Contato com o solo.mp3 | 4.512 | mp3 | sola visível alcança terreno (tolerância numérica de 2 cm), após pedido de pouso |
| 20 | 20 — Desligamento dos propulsores.mp3 | 4.008 | mp3 | fim do pouso ou desligamento na destransformação |
| 21 | 21 — Humano para robô | 7.008 | mp3 | transformacao:robotica; canal exclusivo de transformação |
| 22 | 22 — Robô para humano.mp3 | 6.000 | mp3 | transformacao:humana; substitui 21 com fade curto |
| 23 | 23 — Trocar holograma | 3.792 | mp3 | holograma:troca; alteração realmente executada |
| 24 | 24 — Invocar enxame.mp3 | 4.992 | mp3 | enxame de 50 unidades torna-se ativo |
| 25 | 25 — Enxame ativo | 12.000 | mp3 | enxame ativo; centro e quantidade das unidades existentes |
| 26 | 26 — Recolher enxame.mp3 | 4.992 | mp3 | enxame:recolhimento ao encerrar voo/destransformar; não a cada impacto natural |
| 27 | 27 — Parar o tempo.mp3 | 6.000 | mp3 | M.congelado torna-se verdadeiro |
| 28 | 28 — Tempo congelado.mp3 | 13.992 | mp3 | M.congelado permanece verdadeiro |
| 29 | 29 — Restaurar o tempo.mp3 | 4.992 | mp3 | M.congelado torna-se falso |
| 30 | 30 — Iniciar hacking.mp3 | 4.008 | mp3 | pelotão passa a escaneando ao chegar ao alvo |
| 31 | 31 — Processamento do hacking.mp3 | 7.992 | mp3 | escaneando/hackeando; canal independente por pelotão, no máximo dois audíveis |
| 32 | 32 — Hacking concluído.mp3 | 3.000 | mp3 | hacking:confirmacao somente após registro de interferência aplicado, uma vez por ciclo/pelotão |
| 33 | 33 — Hacking bloqueado.mp3 | 3.000 | mp3 | hacking:bloqueado em ordem rejeitada; intervalo mínimo de 1,5 s |

O enxame antigo não tem botão de recolhimento manual. O efeito 26 acompanha seu encerramento real ao pousar/destransformar. Impactos que consomem as unidades apenas encerram o loop 25; não foi inventada uma habilidade de recolhimento. Os pelotões de hacking permanecem separados desse enxame.

## Componentes e integração

- `t3d/src/audio/engine.js`: CanyonFly Audio Engine; Web Audio, cache, prioridade, fades, loops, fontes espaciais, filtro e mixagem. Sem alterações na física para acomodar duração dos clipes.
- `config.js`: preferências normalizadas e persistência, inclusive volumes por arquivo.
- `pit-catalogo.js` e `docs/audio/catalogo-pit.json`: inventário real, nomes, formato, duração, hashes e níveis.
- `pit-estado.js`: tradutor de transições, deslocamento efetivo em metros, manobras, histerese sônica, pouso, enxame, tempo e pelotões.
- `pit-audio.js`: adaptador somente leitura do mundo, posição/orientação da câmera, solas visíveis e ambiente acústico. Registrado ao fim das partes do mundo, após as atualizações de poderes e dispositivos; continua executando enquanto o tempo está congelado.
- `painel.js`: ajustes no menu e diagnóstico avançado.
- `eventos-futuros.js`: contrato sem arquivos fictícios para escudo, compartimentos, drones e ambiente. Escudo, compartimentos e pelotões já publicam seus estados; novos sons poderão assiná-los. Ambiente recebe apenas nomes reservados e metadados existentes, sem novos ruídos.
- `audio/trilha.js`: preserva rodízio e preferências existentes; acrescenta mixagem externa, mute geral já na abertura, duck temporário e roteamento dos dois players para ganhos Web Audio quando suportado. Não há multiplicação dupla do volume nativo e do ganho. Essa ligação permite controlar a música também onde o volume de HTMLMediaElement tem restrições.
- `ajustes-jogador.js` e `mundo/index.js`: acesso pelo menu e ciclo de vida do adaptador.
- `pit-mobilidade.js`: VOAR(true) durante voo já ativo não reinicia preparação. Nenhum limite, força, velocidade, colisão ou duração de fase foi alterado.
- `pit.js`, `pit-voo.js`, `nano/hack-estado.js`: eventos de rejeição, recolhimento e confirmação após interferência realmente aplicada; sem consumo adicional de pelotões.
- `personagens/pit-visual.js`: identifica as solas com metadado, sem modificar sua geometria.
- Saídas antigas encaminhadas a barramentos da categoria no mesmo AudioContext: fotos, cascata, aves, sapinhos, capivaras, turfeira, praça, fábrica, criaturas, resgate, Gaudério, Jackão, Kauling e Mohr. Vento e avião continuam com sua emissão anteriormente desativada; suas saídas também respeitam o mixer se futuramente reativadas. Nenhum áudio genérico novo foi sintetizado.
- `tools/gerar-html-jogavel.cjs`: inclui os três MP3 sem extensão no HTML; `tools/auditar-audio-pit.py`: auditoria reproduzível dos 33 originais.
- `t3d/test/pit-audio.test.mjs`: testes novos de catálogo, motor, transições, regressões e ponte musical.

## Regras de reprodução e desempenho

O gesto do usuário desbloqueia AudioContext/resume. O jogo não aguarda sons para carregar. Os efeitos essenciais 01–04 são pré-carregados em série após o desbloqueio; os demais são solicitados ao usar. Uma falha aparece no diagnóstico e não bloqueia a partida. Cargas atrasadas são invalidadas por identidade de pedido; efeitos pontuais atrasados mais de 1,2 s são descartados para não tocar fora de contexto.

Cache PCM com orçamento de 24 MiB e descarte LRU de buffers não utilizados. Buffers em reprodução ficam protegidos: o orçamento é um alvo de cache, não um limite absoluto da memória total do navegador. Originais comprimidos embutidos no HTML e buffers temporários de decodificação também ocupam memória. Há até 12 vozes oficiais estáveis, com sobreposição breve durante fades; prioridade alta para o rompimento sônico. Loops preteridos retornam quando uma voz fica disponível, e não são reiniciados a cada frame. Sons antigos mantêm seus próprios limites de instâncias.

Loops usam os mesmos dados PCM recebidos, com costura linear de 80 ms entre final e início. Transições contínuas fazem crossfade de aproximadamente 320 ms. Parâmetros de ganho, filtro e taxa variam suavemente conforme potência e deslocamento efetivo. As etapas de decolagem usam seus tempos originais (preparação de 0,35 s e ignição de 0,45 s): os clipes mais longos são encerrados com fade na mudança de fase, em vez de atrasar a física. A compatibilidade artística desses cortes e das emendas precisa de escuta em jogo.

PannerNode usa posições em metros e orientação da câmera, modelo equalpower e distância inversa. Reverberação leve compartilhada por delay filtrado com realimentação moderada: campo, mata, cidade e cânion têm intensidades diferentes. É uma aproximação econômica, não simulação acústica por traçado de raios nem uma gravação de reverberação real. As saídas oficiais passam por compressor suave; picos de arquivos mais fortes são reduzidos por ganho de segurança, sem alterar os originais. Não foi feita normalização artística por escuta.

Tempo parado reduz progressivamente ambiente e entidades a 8% de seus ganhos configurados; sons do Pit e poderes continuam. Ao restaurar, os barramentos voltam suavemente aos volumes salvos. Música recebe duck breve em eventos fortes. Troca de aba suspende contextos, silencia saídas e pausa música; retorno tenta resume e novo gesto pode ser necessário por política do navegador. Mute geral não destrói preferências de categoria.

## Verificação realizada e limites

- FFprobe individual: formato, codec, estéreo, 48 kHz e duração dos 33 arquivos.
- FFmpeg: decodificação integral dos 33, sem erros; análise de pico e média dBFS. SHA-256 e tamanho conferidos contra o catálogo e originais preservados.
- Testes automatizados Node incluem os 33 caminhos/hashes, ausência de extensão, persistência/migração, fontes e buffers deduplicados, exclusão de cargas antigas, emenda de loop, orçamento de cache, prioridades e recuperação do loop, falha HTTP, shots expirados, pausa/retomada, mute/reverb/legados/música e visibilidade.
- Estados de voo: sequência 01/02/03, estabilização, 04/05, 06/07, preparo 08 sem executar Mach, 09/11/12, velocidade real para 10 com histerese, subida normal/Mach, mergulho, curva nos dois sentidos, pouso cancelado e contato somente pela sola visível. Repetir VOAR(true) não reinicia a sequência.
- Poderes: transformações exclusivas, holograma somente na troca, enxame separado dos três pelotões, invocação/recolhimento, tempo parado/restauração, scan dos três pelotões, confirmação única após interferência aplicada, rejeição sem consumo e encerramento normal sem falso erro 33.
- Testes usam um AudioContext instrumentado para verificar o agendamento e o grafo; FFmpeg valida a mídia real. Esses testes não comprovam a audição resultante em Web Audio de Safari/Chrome.
- Build de produção e geração do HTML verificadas; os dois avisos antigos de chaves duplicadas (`ceu` e `zq`) continuam. A embalagem é verificada por leitura e comparação dos arquivos.

Não houve teste de audição, browser interativo, iPhone, Android, tablet ou medição de FPS nesta sessão: não havia ferramenta de navegador do ambiente disponível. Os caminhos de gesto, suspensão e ganhos seguem Web Audio e são testados em simulação, mas a homologação nos aparelhos continua pendente. Abra a versão atualizada, toque na tela para liberar o áudio e use o diagnóstico para ajustar a mixagem por escuta.

Arquivos seguintes pendentes: sons específicos de Nano Shield, impactos, compartimentos, drones individuais, retorno/recolhimento dos pelotões, Rio do Boi, corredeiras, mata, veículos e NPCs. Há eventos/metadados preparados, sem arquivos inexistentes ou sons substitutos. A biblioteca atual de música e fauna já existente foi preservada.

Biblioteca adicionada: 4,792,653 bytes (4.57 MiB) comprimidos; decodificar tudo simultaneamente custaria aproximadamente 72.8 MiB de PCM, por isso o carregamento é progressivo. O HTML único contém todos os originais para funcionar sem servidor e fica maior (~39,2 MiB); no site eles são buscados conforme o uso.

Resultado da suíte final: **211 testes passaram (189 anteriores + 22 novos)**. Build concluído e HTML único gerado com 63 recursos, incluindo os 33 MP3 íntegros.
